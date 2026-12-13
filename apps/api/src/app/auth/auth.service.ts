import { Injectable, Logger } from '@nestjs/common';
import { RegisterMenteeDto, RegisterMentorDto, ResendConfirmationEmailDto, ResponseDto, SelectFields, SignInWithGoogleDto, SignInWithPasswordDto, UpdatePasswordDto, ForgotPasswordDto, CompletePasswordResetDto, ResetPasswordDto, VerifyResetPinDto, VerifyPasswordChangeDto, RefreshTokenDto, RegisterMenteeWithGoogleDto, RegisterMentorWithGoogleDto } from '@gurokonekt/models';
import { ResponseStatus, API_RESPONSE, RESEND_EMAIL_CONFIRMATION, UserRole, UserStatus, LogsActionType,
  ResendOTPTypes, REDIRECT_LINKS, IMAGES_ALLOWED_TYPES,
  GoogleRegistrationRequiredInterface, GoogleRegistrationTokensInterface, GoogleRegistrationPrefillInterface,
} from '@gurokonekt/models';
import { SupabaseService } from '../supabase/supabase.service';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { MailService } from '../mail/mail.service';
import {
  AuthResponseFactory,
  AuthValidationService,
  AuthLoggingService,
  AuthRateLimiterService,
  AuthErrorHandlerService,
  AUTH_RATE_LIMITS,
  signInRateLimitFor,
  withVerificationEmailQuery,
} from './helpers';
import bcrypt from 'bcrypt';
import { randomBytes } from 'node:crypto';
import type { User, UserIdentity } from '@supabase/supabase-js';

// Same set the JWT guard rejects. Inactive users may still sign in so they can
// reach Profile Settings and reactivate their account.
const BLOCKED_SIGNIN_STATUSES: UserStatus[] = [UserStatus.Banned, UserStatus.Suspended, UserStatus.Deleted];

/** A Google identity younger than this was created by the sign-in in progress. */
const NEW_LINK_WINDOW_MS = 2 * 60 * 1000;

/**
 * The Google identity Supabase attached to an existing password account
 * during this sign-in, or null. Accounts created with Google, and Google
 * identities connected earlier, are left alone.
 */
export function findNewGoogleLink(user: User, now: Date = new Date()): UserIdentity | null {
  const identities = user.identities ?? [];
  const google = identities.find((identity) => identity.provider === 'google');
  const hasOtherMethod = identities.some((identity) => identity.provider !== 'google');
  if (!google || !hasOtherMethod || !google.created_at) {
    return null;
  }
  return now.getTime() - new Date(google.created_at).getTime() <= NEW_LINK_WINDOW_MS ? google : null;
}

const GOOGLE_AVATAR_TIMEOUT_MS = 5_000;
const GOOGLE_AVATAR_MAX_BYTES = 5 * 1024 * 1024; // same limit as avatar uploads

// The form fields both registration routes share (Google has no email/password fields).
type MenteeAccountFields = Omit<RegisterMenteeDto, 'email' | 'password' | 'confirmPassword' | 'emailRedirectTo'>;
type MentorAccountFields = Omit<RegisterMentorDto, 'email' | 'password' | 'confirmPassword' | 'emailRedirectTo' | 'files'>;

/**
 * With email confirmation on, Supabase `signUp` does not fail for an address
 * it already knows; it returns a placeholder user with no identities. That
 * happens when someone started registering with Google and now tries the
 * password form with the same email.
 */
function isExistingAuthUser(user: User): boolean {
  return Array.isArray(user.identities) && user.identities.length === 0;
}

/** Payload of a JWT that has already been verified elsewhere. */
function decodeJwtClaims(token: string): Record<string, unknown> {
  try {
    return JSON.parse(Buffer.from(token.split('.')[1] ?? '', 'base64url').toString('utf8'));
  } catch {
    return {};
  }
}

/** The Google profile photo URL, only when it is served from Google's image host. */
function googleAvatarUrl(user: User): string | null {
  const raw = user.user_metadata?.['avatar_url'] ?? user.user_metadata?.['picture'];
  if (typeof raw !== 'string') return null;
  try {
    const url = new URL(raw);
    return url.protocol === 'https:' && url.hostname.endsWith('.googleusercontent.com') ? url.toString() : null;
  } catch {
    return null;
  }
}

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly supabase: SupabaseService,
    private readonly storage: StorageService,
    private readonly validation: AuthValidationService,
    private readonly logging: AuthLoggingService,
    private readonly rateLimiter: AuthRateLimiterService,
    private readonly errorHandler: AuthErrorHandlerService,
    private readonly mailService: MailService,
  ) {}

  /**
   * Register Mentee - Simplified with helper services
   * Uses enterprise patterns: Factory, Validation, Logging, Error Handling
   */
  async registerMentee(dto: RegisterMenteeDto, ipAddress: string, userAgent: string, origin?: string): Promise<ResponseDto> {
    try {
      const normalizedEmail = this.validation.normalizeEmail(dto.email);

      // Check if user already exists
      if (await this.validation.userExists(normalizedEmail)) {
        return AuthResponseFactory.errorByKey('USER_ALREADY_EXISTS');
      }

      // Create user in Supabase Auth
      const emailRedirectTo = withVerificationEmailQuery(
        dto.emailRedirectTo ?? `${origin ?? ''}${REDIRECT_LINKS.VERIFY_EMAIL}`,
        normalizedEmail
      );
      const { data, error } = await this.supabase.client.auth.signUp({
        email: normalizedEmail,
        password: dto.password,
        options: { emailRedirectTo },
      });

      if (error || !data?.user?.id) {
        return error
          ? this.errorHandler.handleSupabaseError(error)
          : AuthResponseFactory.errorByKey('NO_DATA_RETURNED_ON_AUTH');
      }

      if (isExistingAuthUser(data.user)) {
        return AuthResponseFactory.errorByKey('EMAIL_REGISTERED_WITH_GOOGLE');
      }

      await this.requireEmailVerification(data.user);

      // Create mentee in DB
      const hashPassword = await this.validation.hashPassword(dto.password);
      const mentee = await this.createMenteeAccount(data.user.id, normalizedEmail, hashPassword, dto);

      // Log signup activity
      await this.logging.log({
        actionType: LogsActionType.SignUp,
        targetId: mentee.id,
        details: `Mentee account registered with email: ${mentee.email}`,
        metadata: { role: mentee.role },
        ipAddress,
        userAgent,
        createdById: mentee.id,
      });

      return AuthResponseFactory.successByKey('REGISTER_MENTEE', { auth: data, user: mentee });
    } catch (error) {
      return this.errorHandler.handleDatabaseError(error);
    }
  }

  // register mentor
  /**
   * Flow: 
   * 1. check if user exist in user table
   * 2. if exist return error else continue
   * 3. check if required fields are present
   * 4. if missing return error else continue
   * 5. check fields are valid:
   *  - email format
   *  - valid phone number and unique with pattern +[country code][number]
   *  - enters a valid Password (min 8 chars, must include uppercase + number + special character)
   *  - enters a valid Confirm Password (must match)
   *  - selects a valid Country
   *  - selects a valid Timezone
   *  - can optionally select Preferred Language (with default English)
   *  - can select multiple Areas of expertise (must select at least one)
   *  - enters Years of Expertise
   *  - enters LinkedIn Profile URL (optional)
   *  - Uploads verification documents (accepts pdf & image format only, max. 10MB)
   *  - checks the Accept Terms & Conditions (checkbox)
   * 6. if invalid return error else continue
   * 7. register mentor in auth and user and MentorProfile table with user status pending_approval
   * 8. uploaded file to 'mentor_documents' bucket in supabase storage
   * 9. save the data to the DocumentAttachment table 
   * 10. if error occured, return error else return success with status 200
   * */ 
  async registerMentor(dto: RegisterMentorDto, files: Express.Multer.File[], ipAddress: string, userAgent: string, origin?: string): Promise<ResponseDto> {
    // Normalize email to lowercase and trim whitespace
    const normalizedEmail = dto.email.toLowerCase().trim();

    try {
      // Check if user already exists
      if (await this.validation.userExists(normalizedEmail)) {
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.USER_ALREADY_EXISTS.code,
          message: API_RESPONSE.ERROR.USER_ALREADY_EXISTS.message,
          data: null,
        };
      }

      const emailRedirectTo = withVerificationEmailQuery(
        dto.emailRedirectTo ?? `${origin ?? ''}${REDIRECT_LINKS.VERIFY_EMAIL}`,
        normalizedEmail
      );
      const { data, error } = await this.supabase.client.auth.signUp({
        email: normalizedEmail,
        password: dto.password,
        options: { emailRedirectTo },
      });

      if (error) {
        this.logger.error(error.message, error.stack);
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.INTERNAL_SERVER_ERROR.code,
          message: API_RESPONSE.ERROR.INTERNAL_SERVER_ERROR.message,
          data: error
        }
      }

      if (!data?.user?.id) {
        this.logger.error(API_RESPONSE.ERROR.NO_DATA_RETURNED_ON_AUTH.message);
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.INTERNAL_SERVER_ERROR.code,
          message: API_RESPONSE.ERROR.NO_DATA_RETURNED_ON_AUTH.message,
          data: null,
        };
      }

      if (isExistingAuthUser(data.user)) {
        return AuthResponseFactory.errorByKey('EMAIL_REGISTERED_WITH_GOOGLE');
      }

      await this.requireEmailVerification(data.user);

      const authId = data.user.id;
      const hashPassword = await bcrypt.hash(dto.password, 10);
      const transaction = await this.createMentorAccount(authId, normalizedEmail, hashPassword, dto, {
        ipAddress,
        userAgent,
      });

      // Not awaited: the mentor should not wait on SMTP, and a mail failure
      // must not fail a registration that has already been saved.
      void this.notifyAdminsOfNewMentor(transaction.user);

      let uploadResult = null;
      if (files?.length) {
        uploadResult = await this.storage.uploadDocument(
          files,
          authId,
          UserRole.Mentor,
        );
      }
      
      return {
        status: ResponseStatus.Success,
        statusCode: API_RESPONSE.SUCCESS.REGISTER_MENTOR.code,
        message: API_RESPONSE.SUCCESS.REGISTER_MENTOR.message,
        data: {
          session: data.session,
          user: transaction.profile,
          documents: uploadResult?.data ?? []
        }
      }
    } catch (error: any) {
      if (error?.code === 'P2002') {
        this.logger.error(`${API_RESPONSE.ERROR.USER_ALREADY_EXISTS.message} (${normalizedEmail}) — DB constraint`);
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.USER_ALREADY_EXISTS.code,
          message: API_RESPONSE.ERROR.USER_ALREADY_EXISTS.message,
          data: null,
        };
      }
      this.logger.error(error.message, error.stack);
      return {
        status: ResponseStatus.Error,
        statusCode: API_RESPONSE.ERROR.REGISTER_MENTOR.code,
        message: API_RESPONSE.ERROR.REGISTER_MENTOR.message,
        data: error
      }
    }
  }

  /**
   * Flow:
   * 1. check if request > 3 times in a day from the same ip or email
   * 2. if true return 429 else continue
   * 3. check if request duration < 60s from the last request
   * 4. if true return 429 else continue
   * 5. check if user exist in users db
   * 6. if not exist return error else continue
   * 7. check if user is already confirmed AND has successfully signed in
   * 8. if they never signed in, clear premature Auth confirmation and resend
   * 9. if they have signed in, return already-confirmed else send confirmation email
   * 10. save the activity to logs
   * */ 
  async resendEmailSignUpConfirmation(input: ResendConfirmationEmailDto, ipAddress: string, userAgent: string, origin?: string): Promise<ResponseDto> {
    try {
      const normalizedEmail = this.validation.normalizeEmail(input.email);
      if (process.env.NODE_ENV !== 'test') {
        const todayStart = new Date();
        const todayEnd = new Date();
        todayStart.setUTCHours(0, 0, 0, 0);
        todayEnd.setUTCHours(23, 59, 59, 999);

        // Count resend attempts today by email and IP
        const attemptsTodayByEmail = await this.prisma.db.logs.count({
          where: {
            actionType: LogsActionType.ResendEmailConfirmation,
            metadata: { path: ['email'], equals: normalizedEmail },
            createdAt: { gte: todayStart, lte: todayEnd },
          },
        });

        const attemptsTodayByIp = await this.prisma.db.logs.count({
          where: {
            actionType: LogsActionType.ResendEmailConfirmation,
            ipAddress,
            createdAt: { gte: todayStart, lte: todayEnd },
          },
        });

        if (attemptsTodayByEmail >= RESEND_EMAIL_CONFIRMATION.MAX_ATTEMPTS_PER_DAY ||
            attemptsTodayByIp >= RESEND_EMAIL_CONFIRMATION.MAX_ATTEMPTS_PER_DAY) {
          await this.prisma.db.logs.create({
            data: {
              actionType: LogsActionType.ResendEmailConfirmation,
              targetId: "",
              details: API_RESPONSE.ERROR.RESEND_VERIFICATION_LIMIT_REACHED.message,
              metadata: { email: normalizedEmail },
              ipAddress,
              userAgent,
              createdById: null
            }
          });

          return {
            status: ResponseStatus.Error,
            statusCode: API_RESPONSE.ERROR.RESEND_VERIFICATION_LIMIT_REACHED.code,
            message: API_RESPONSE.ERROR.RESEND_VERIFICATION_LIMIT_REACHED.message,
            data: null,
          };
        }

        // Check last attempt time
        const lastAttempt = await this.prisma.db.logs.findFirst({
          where: {
            actionType: LogsActionType.ResendEmailConfirmation,
            metadata: { path: ['email'], equals: normalizedEmail },
          },
          orderBy: { createdAt: 'desc' },
        });

        if (lastAttempt) {
          const secondsSinceLast = (Date.now() - lastAttempt.createdAt.getTime()) / 1000;
          if (secondsSinceLast < RESEND_EMAIL_CONFIRMATION.MIN_INTERVAL_SECONDS) {
            const waitSeconds = Math.ceil(
              RESEND_EMAIL_CONFIRMATION.MIN_INTERVAL_SECONDS - secondsSinceLast
            );
            return {
              status: ResponseStatus.Error,
              statusCode: API_RESPONSE.ERROR.RESEND_VERIFICATION_TOO_SOON.code,
              message: `Please wait ${waitSeconds} seconds before requesting another verification email.`,
              data: null,
            };
          }
        }
      }

      // Check user in DB
      const user = await this.prisma.db.user.findUnique({
        where: { email: normalizedEmail },
      });

      if (!user) {
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.USER_NOT_FOUND.code,
          message: API_RESPONSE.ERROR.USER_NOT_FOUND.message,
          data: input,
        };
      }

      const { data: userData, error: fetchError } = await this.supabase.clientAdmin.auth.admin.getUserById(user.id);
      
      if (fetchError || !userData) {
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.USER_NOT_FOUND.code,
          message: API_RESPONSE.ERROR.USER_NOT_FOUND.message,
          data: fetchError,
        };
      }

      // Auth can mark the mailbox confirmed without the user clicking a valid
      // link (autoconfirm, scanners). That is not the same as completing
      // verification. Only treat it as done if they have already signed in.
      if (userData.user.email_confirmed_at) {
        if (await this.hasSuccessfulSignIn(user.id)) {
          return {
            status: ResponseStatus.Error,
            statusCode: API_RESPONSE.ERROR.EMAIL_ALREADY_CONFIRMED.code,
            message: API_RESPONSE.ERROR.EMAIL_ALREADY_CONFIRMED.message,
            data: null,
          };
        }

        const { error: unconfirmError } =
          await this.supabase.clientAdmin.auth.admin.updateUserById(user.id, {
            email_confirm: false,
          });
        if (unconfirmError) {
          this.logger.error(unconfirmError.message, unconfirmError.stack);
          return {
            status: ResponseStatus.Error,
            statusCode: API_RESPONSE.ERROR.INTERNAL_SERVER_ERROR.code,
            message: API_RESPONSE.ERROR.INTERNAL_SERVER_ERROR.message,
            data: unconfirmError,
          };
        }
      }

      // Resend email via Supabase
      const emailRedirectTo = withVerificationEmailQuery(
        input.emailRedirectTo ?? `${origin ?? ''}${REDIRECT_LINKS.VERIFY_EMAIL}`,
        normalizedEmail
      );
      const { data, error } = await this.supabase.client.auth.resend({
        type: ResendOTPTypes.SignUp,
        email: normalizedEmail,
        options: { emailRedirectTo },
      });

      // Log the attempt
      await this.prisma.db.logs.create({
        data: {
          actionType: LogsActionType.ResendEmailConfirmation,
          targetId: user.id,
          details: error
            ? this.isSupabaseEmailRateLimitError(error)
              ? API_RESPONSE.ERROR.RESEND_VERIFICATION_RATE_LIMITED.message
              : API_RESPONSE.ERROR.INTERNAL_SERVER_ERROR.message
            : API_RESPONSE.SUCCESS.CONFIRMATION_EMAIL_SENT.message,
          metadata: { email: normalizedEmail },
          ipAddress,
          userAgent,
          createdById: user.id,
        },
      });

      if (error) {
        if (this.isSupabaseEmailRateLimitError(error)) {
          return {
            status: ResponseStatus.Error,
            statusCode: API_RESPONSE.ERROR.RESEND_VERIFICATION_RATE_LIMITED.code,
            message: API_RESPONSE.ERROR.RESEND_VERIFICATION_RATE_LIMITED.message,
            data: error,
          };
        }

        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.INTERNAL_SERVER_ERROR.code,
          message: API_RESPONSE.ERROR.INTERNAL_SERVER_ERROR.message,
          data: error,
        };
      }

      return {
        status: ResponseStatus.Success,
        statusCode: API_RESPONSE.SUCCESS.CONFIRMATION_EMAIL_SENT.code,
        message: API_RESPONSE.SUCCESS.CONFIRMATION_EMAIL_SENT.message,
        data: data || true,
      };
    } catch (error: any) {
      this.logger.error(error.message, error.stack);
      return {
        status: ResponseStatus.Error,
        statusCode: API_RESPONSE.ERROR.INTERNAL_SERVER_ERROR.code,
        message: API_RESPONSE.ERROR.INTERNAL_SERVER_ERROR.message,
        data: error,
      };
    }
  }

  /**
   * Sign In with Google. The web app gets an ID token from Google Identity
   * Services; Supabase verifies it and links it to the existing auth user with
   * the same verified email, so the returned id is the Gurokonekt user id.
   *
   * Only existing mentees and mentors can use it — registration stays
   * email/password, and admins keep their stricter password-only login.
   * Attempts are logged as `SignInGoogle`, never `SignIn`, so they cannot
   * count toward (or clear) the password lockout.
   */
  async signInWithGoogle(input: SignInWithGoogleDto, ipAddress: string, userAgent: string): Promise<ResponseDto> {
    try {
      const { data, error } = await this.supabase.client.auth.signInWithIdToken({
        provider: 'google',
        token: input.idToken,
        nonce: input.nonce,
      });

      if (error || !data?.user || !data?.session) {
        // Only Supabase's reason is logged — never the token itself.
        this.logger.warn(`Google sign-in rejected: ${error?.message ?? 'no session returned'}`);
        await this.logging.log({
          actionType: LogsActionType.SignInGoogle,
          targetId: '',
          details: API_RESPONSE.ERROR.SIGNIN_GOOGLE_FAILED.message,
          metadata: { outcome: 'failed', reason: error?.code ?? 'no_session' },
          ipAddress,
          userAgent,
        });
        return AuthResponseFactory.errorByKey('SIGNIN_GOOGLE_FAILED');
      }

      const email = data.user.email;
      let userData = await this.prisma.db.user.findUnique({
        where: { id: data.user.id },
        select: SelectFields.getUserCredentialsSelect(),
      });

      if (!userData) {
        // A new person: send them through registration so they end up with the
        // same details as everyone else. The Supabase session proves the Google
        // identity until the registration form is submitted.
        await this.logging.log({
          actionType: LogsActionType.SignInGoogle,
          targetId: '',
          details: API_RESPONSE.SUCCESS.SIGN_WITH_GOOGLE_REGISTRATION_REQUIRED.message,
          metadata: { email, outcome: 'registration_required' },
          ipAddress,
          userAgent,
        });
        const registrationRequired: GoogleRegistrationRequiredInterface = {
          registrationRequired: true,
          registration: {
            registrationToken: data.session.access_token,
            refreshToken: data.session.refresh_token,
          },
          prefill: this.buildGooglePrefill(data.user, input.idToken),
        };
        return AuthResponseFactory.successByKey('SIGN_WITH_GOOGLE_REGISTRATION_REQUIRED', registrationRequired);
      }

      // Supabase links a Google login to an existing account just because the
      // emails match. A matching email alone is not enough to take over an
      // account with a password, so a link made by this very sign-in is undone
      // and the person connects Google from Settings after signing in normally.
      const newGoogleLink = findNewGoogleLink(data.user);
      if (newGoogleLink && !(await this.isApprovedGoogleLink(userData.id, newGoogleLink))) {
        const undone = await this.supabase.unlinkIdentityWithSession(data.session, newGoogleLink);
        await this.logging.log({
          actionType: LogsActionType.SignInGoogle,
          targetId: userData.id,
          details: API_RESPONSE.ERROR.GOOGLE_NOT_CONNECTED.message,
          metadata: { email, outcome: 'failed', reason: 'google_not_connected', unlinked: undone ? 'true' : 'false' },
          ipAddress,
          userAgent,
          createdById: userData.id,
        });
        return AuthResponseFactory.errorByKey('GOOGLE_NOT_CONNECTED');
      }

      const blockKey =
        userData.role === UserRole.Admin
          ? 'SIGNIN_GOOGLE_NOT_AVAILABLE'
          : BLOCKED_SIGNIN_STATUSES.includes(userData.status as UserStatus)
            ? 'SIGNIN_ACCOUNT_BLOCKED'
            : this.getMentorSignInBlock(userData);

      if (blockKey) {
        await this.logging.log({
          actionType: LogsActionType.SignInGoogle,
          targetId: userData.id,
          details: API_RESPONSE.ERROR[blockKey].message,
          metadata: { email, status: userData.status, outcome: 'failed' },
          ipAddress,
          userAgent,
          createdById: userData.id,
        });
        return AuthResponseFactory.errorByKey(blockKey);
      }

      userData = await this.syncMenteeProfileCompletion(userData);

      await this.logging.log({
        actionType: LogsActionType.SignInGoogle,
        targetId: userData.id,
        details: API_RESPONSE.SUCCESS.SIGN_WITH_GOOGLE.message,
        metadata: { email, outcome: 'success' },
        ipAddress,
        userAgent,
        createdById: userData.id,
      });

      return AuthResponseFactory.successByKey('SIGN_WITH_GOOGLE', {
        user: userData,
        session: data.session,
        redirectUrl: null,
      });
    } catch (error) {
      return this.errorHandler.handleUnexpectedError(error, 'INTERNAL_SERVER_ERROR');
    }
  }

  /**
   * Register a Mentee with Google. Completes the registration that
   * `signInWithGoogle` started for a new Google account: the email comes from
   * the verified Google identity, the remaining fields from the form, and
   * there is no password. Google already verified the email, so the mentee is
   * signed in straight away and continues to profile setup like any new user.
   */
  async registerMenteeWithGoogle(dto: RegisterMenteeWithGoogleDto, ipAddress: string, userAgent: string): Promise<ResponseDto> {
    try {
      const registrant = await this.resolveGoogleRegistrant(dto);
      if (!registrant) {
        return AuthResponseFactory.errorByKey('GOOGLE_REGISTRATION_SESSION_INVALID');
      }

      const { authUser, session } = registrant;
      const email = this.validation.normalizeEmail(authUser.email ?? '');
      if (await this.isAlreadyRegistered(authUser.id, email)) {
        return AuthResponseFactory.errorByKey('USER_ALREADY_EXISTS');
      }

      const mentee = await this.createMenteeAccount(authUser.id, email, await this.unusablePasswordHash(), dto);
      await this.importGoogleAvatar(authUser, mentee.id, UserRole.Mentee);

      await this.logging.log({
        actionType: LogsActionType.SignUp,
        targetId: mentee.id,
        details: `Mentee account registered with Google: ${mentee.email}`,
        metadata: { role: mentee.role, provider: 'google' },
        ipAddress,
        userAgent,
        createdById: mentee.id,
      });

      return AuthResponseFactory.successByKey('REGISTER_MENTEE', { user: mentee, session });
    } catch (error) {
      return this.errorHandler.handleDatabaseError(error);
    }
  }

  /** True when this is the Google account the user connected in Settings. */
  private async isApprovedGoogleLink(userId: string, identity: UserIdentity): Promise<boolean> {
    const user = await this.prisma.db.user.findUnique({
      where: { id: userId },
      select: { googleIdentityId: true },
    });
    return !!user?.googleIdentityId && user.googleIdentityId === identity.identity_id;
  }

  /**
   * Register a Mentor with Google. Same as the email/password mentor flow
   * (documents, pending_approval, admin review) minus email and password.
   * No session is returned: the mentor signs in with Google once approved.
   */
  async registerMentorWithGoogle(
    dto: RegisterMentorWithGoogleDto,
    files: Express.Multer.File[],
    ipAddress: string,
    userAgent: string
  ): Promise<ResponseDto> {
    try {
      const registrant = await this.resolveGoogleRegistrant(dto);
      if (!registrant) {
        return AuthResponseFactory.errorByKey('GOOGLE_REGISTRATION_SESSION_INVALID');
      }

      const { authUser } = registrant;
      const email = this.validation.normalizeEmail(authUser.email ?? '');
      if (await this.isAlreadyRegistered(authUser.id, email)) {
        return AuthResponseFactory.errorByKey('USER_ALREADY_EXISTS');
      }

      const { user, profile } = await this.createMentorAccount(
        authUser.id,
        email,
        await this.unusablePasswordHash(),
        dto,
        { ipAddress, userAgent, provider: 'google' }
      );
      // Same admin alert as password registration (#429); never awaited.
      void this.notifyAdminsOfNewMentor(user);
      const uploadResult = files?.length
        ? await this.storage.uploadDocument(files, authUser.id, UserRole.Mentor)
        : null;
      await this.importGoogleAvatar(authUser, authUser.id, UserRole.Mentor);

      return AuthResponseFactory.successByKey('REGISTER_MENTOR', {
        user: profile,
        documents: uploadResult?.data ?? [],
      });
    } catch (error) {
      return this.errorHandler.handleDatabaseError(error);
    }
  }

  /**
   * Turns the registration tokens from `signInWithGoogle` back into the Google
   * auth user. Long forms (mentor documents) can outlive the 1-hour access
   * token, so an expired one is renewed with the refresh token. Returns null
   * unless the tokens belong to a live Supabase user that signed in with Google.
   */
  private async resolveGoogleRegistrant(
    tokens: GoogleRegistrationTokensInterface
  ): Promise<{ authUser: User; session: { access_token: string; refresh_token?: string } } | null> {
    let accessToken = tokens.registrationToken;
    let refreshToken = tokens.refreshToken;

    let { data, error } = await this.supabase.clientAdmin.auth.getUser(accessToken);
    if ((error || !data?.user) && refreshToken) {
      const refreshed = await this.supabase.client.auth.refreshSession({ refresh_token: refreshToken });
      if (refreshed.error || !refreshed.data.session) {
        return null;
      }
      accessToken = refreshed.data.session.access_token;
      refreshToken = refreshed.data.session.refresh_token;
      ({ data, error } = await this.supabase.clientAdmin.auth.getUser(accessToken));
    }

    if (error || !data?.user?.email) {
      return null;
    }

    const providers: string[] = data.user.app_metadata?.['providers'] ?? [data.user.app_metadata?.['provider']];
    if (!providers.includes('google')) {
      return null;
    }

    return { authUser: data.user, session: { access_token: accessToken, refresh_token: refreshToken } };
  }

  private async isAlreadyRegistered(authId: string, email: string): Promise<boolean> {
    const existing = await this.prisma.db.user.findFirst({
      where: { OR: [{ id: authId }, { email }] },
      select: { id: true },
    });
    return !!existing;
  }

  /**
   * Google users sign in through Google and have no password. The column is
   * required, so it gets a random hash nobody knows; "Forgot password" lets
   * them set a real one later.
   */
  private unusablePasswordHash(): Promise<string> {
    return bcrypt.hash(randomBytes(32).toString('hex'), 10);
  }

  /**
   * Registration prefill from the Google profile. The ID token was verified by
   * Supabase moments ago, so its claims are trusted here; they carry the
   * given/family name split that Supabase's user metadata lacks.
   */
  private buildGooglePrefill(authUser: User, idToken: string): GoogleRegistrationPrefillInterface {
    const claims = decodeJwtClaims(idToken);
    const metadata = authUser.user_metadata ?? {};
    const fullName = String(claims['name'] ?? metadata['full_name'] ?? metadata['name'] ?? '').trim();
    const [firstFromFull = '', ...restOfName] = fullName ? fullName.split(/\s+/) : [];

    return {
      email: authUser.email ?? '',
      firstName: String(claims['given_name'] ?? firstFromFull),
      lastName: String(claims['family_name'] ?? restOfName.join(' ')),
      avatarUrl: googleAvatarUrl(authUser),
    };
  }

  /**
   * Saves the Google profile photo as the new user's avatar. Best effort: a
   * missing or unreachable photo never fails the registration. Only Google's
   * own image host is fetched, so a tampered URL cannot make the API call out
   * elsewhere.
   */
  private async importGoogleAvatar(authUser: User, userId: string, role: UserRole): Promise<void> {
    const url = googleAvatarUrl(authUser);
    if (!url) return;

    try {
      // Google serves 96px by default; ask for a size that suits profile pages.
      const response = await fetch(url.replace(/=s\d+-c$/, '=s400-c'), {
        signal: AbortSignal.timeout(GOOGLE_AVATAR_TIMEOUT_MS),
      });
      const mimetype = response.headers.get('content-type')?.split(';')[0].trim() ?? '';
      if (!response.ok || !IMAGES_ALLOWED_TYPES.includes(mimetype)) {
        this.logger.warn(`Skipped Google profile photo for ${userId}: ${response.status} ${mimetype}`);
        return;
      }

      const buffer = Buffer.from(await response.arrayBuffer());
      if (buffer.length === 0 || buffer.length > GOOGLE_AVATAR_MAX_BYTES) {
        this.logger.warn(`Skipped Google profile photo for ${userId}: ${buffer.length} bytes`);
        return;
      }

      const extension = mimetype === 'image/jpeg' ? 'jpg' : mimetype.split('/')[1];
      const file = {
        fieldname: 'avatar',
        originalname: `google-avatar.${extension}`,
        mimetype,
        buffer,
        size: buffer.length,
      } as Express.Multer.File;
      await this.storage.uploadAvatar([file], userId, role);
    } catch (error) {
      this.logger.warn(`Could not import Google profile photo for ${userId}: ${(error as Error).message}`);
    }
  }

  /**
   * Creates the mentee row. Shared by email/password and Google registration
   * so both produce exactly the same account.
   */
  private createMenteeAccount(authId: string, email: string, hashPassword: string, dto: MenteeAccountFields) {
    return this.prisma.db.user.create({
      data: {
        id: authId,
        firstName: dto.firstName,
        middleName: dto.middleName ?? null,
        lastName: dto.lastName,
        suffix: dto.suffix ?? null,
        email,
        country: dto.country,
        language: dto.language,
        timezone: dto.timezone,
        phoneNumber: dto.phoneNumber ?? null,
        hashPassword,
        role: UserRole.Mentee,
        status: UserStatus.Active,
        createdById: authId,
        updatedById: authId,
      },
      select: SelectFields.getUserCredentialsSelect(),
    });
  }

  /**
   * Creates the mentor row, mentor profile and sign-up log in one transaction,
   * pending admin approval. Shared by email/password and Google registration.
   */
  private createMentorAccount(
    authId: string,
    email: string,
    hashPassword: string,
    dto: MentorAccountFields,
    context: { ipAddress: string; userAgent: string; provider?: 'google' }
  ) {
    return this.prisma.db.$transaction(async (tx) => {
      const mentor = await tx.user.create({
        data: {
          id: authId,
          firstName: dto.firstName,
          middleName: dto.middleName ?? null,
          lastName: dto.lastName,
          suffix: dto.suffix ?? null,
          email,
          country: dto.country,
          language: dto.language ?? 'en',
          timezone: dto.timezone,
          phoneNumber: dto.phoneNumber,
          hashPassword,
          role: UserRole.Mentor,
          status: UserStatus.PendingApproval,
          isMentorProfileComplete: false,
          createdById: authId,
          updatedById: authId
        },
        select: SelectFields.getUserCredentialsSelect()
      });

      const mentorProfile = await tx.mentorProfile.create({
        data: {
          userId: authId,
          areasOfExpertise: dto.areasOfExpertise,
          yearsOfExperience: dto.yearsOfExperience ?? null,
          linkedInUrl: dto.linkedInUrl ?? null,
          skills: [],
          availability: [],
          updatedById: authId
        },
        select: SelectFields.getMentorProfileSelect()
      });

      await tx.logs.create({
        data: {
          actionType: LogsActionType.SignUp,
          targetId: mentor.id,
          details: `Mentor registration submitted for approval`,
          metadata: {
            role: UserRole.Mentor,
            areasOfExpertise: dto.areasOfExpertise,
            ...(context.provider ? { provider: context.provider } : {}),
          },
          ipAddress: context.ipAddress ?? '',
          userAgent: context.userAgent ?? '',
          createdById: mentor.id,
        },
      });

      return { user: mentor, profile: mentorProfile };
    });
  }

  /**
   * Pending mentors are still under review and rejected mentors may not sign
   * in. Returns the matching error key, or null when sign-in may continue.
   */
  private getMentorSignInBlock(user: {
    role: string;
    status: string;
  }): 'SIGNIN_MENTOR_PENDING_REVIEW' | 'SIGNIN_MENTOR_REJECTED' | null {
    if (user.role !== UserRole.Mentor) return null;
    if (user.status === UserStatus.PendingApproval || user.status === UserStatus.PendingReview) {
      return 'SIGNIN_MENTOR_PENDING_REVIEW';
    }
    if (user.status === UserStatus.Rejected) return 'SIGNIN_MENTOR_REJECTED';
    return null;
  }

  /**
   * A mentee only counts as profile-complete when a MenteeProfile row exists.
   * Corrects the stored flag if it disagrees and returns the up-to-date user.
   */
  private async syncMenteeProfileCompletion<T extends { id: string; role: string; isProfileComplete: boolean }>(
    userData: T
  ): Promise<T> {
    if (userData.role !== UserRole.Mentee) return userData;

    const menteeProfile = await this.prisma.db.menteeProfile.findUnique({
      where: { userId: userData.id },
      select: { id: true },
    });
    const effectiveIsProfileComplete = userData.isProfileComplete === true && !!menteeProfile;
    if (userData.isProfileComplete === effectiveIsProfileComplete) return userData;

    await this.prisma.db.user.update({
      where: { id: userData.id },
      data: { isProfileComplete: effectiveIsProfileComplete },
    });
    return { ...userData, isProfileComplete: effectiveIsProfileComplete };
  }

  /**
   * Sign In with Password - Simplified with enterprise services
   * Uses rate limiting, validation, and logging helpers
   */
  async signInWithPassword(input: SignInWithPasswordDto, ipAddress: string, userAgent: string, origin?: string): Promise<ResponseDto> {
    try {
      // Looked up before the rate limit check because the lockout policy is
      // role-dependent: admins escalate, everyone else gets a flat 24 hours.
      // An unknown email falls back to the flat policy, so the check runs
      // identically whether or not the address exists.
      const user = await this.validation.getUserByEmail(input.email);

      // Rate limit check
      if (process.env.NODE_ENV !== 'test') {
        const policy = signInRateLimitFor(user?.role);
        const rateLimitError = await this.rateLimiter.checkTieredRateLimit(
          {
            actionType: LogsActionType.SignIn,
            tiers: policy.tiers,
            countWindowMs: policy.countWindowMs,
            errorKey: 'SIGNIN_ATTEMPT_TOO_MANY_ATTEMPTS',
            lockoutMessageTemplate: policy.lockoutMessageTemplate,
            // Completing a password reset proves mailbox control, so it
            // releases the lockout without waiting out the timer. Both reset
            // flows count: the link-based one (ResetPassword) and the PIN one
            // (VerifyResetPin).
            resetActionTypes: [
              LogsActionType.SignIn,
              LogsActionType.ResetPassword,
              LogsActionType.VerifyResetPin,
            ],
          },
          input.email
        );
        if (rateLimitError) return rateLimitError;
      }

      // Validate user exists
      if (!user) {
        await this.logging.log({
          actionType: LogsActionType.SignIn,
          targetId: '',
          details: API_RESPONSE.ERROR.USER_NOT_FOUND.message,
          metadata: { email: input.email, outcome: 'failed' },
          ipAddress,
          userAgent,
        });
        return AuthResponseFactory.errorByKey('SIGNIN_ATTEMPT_INVALID_CREDENTIALS');
      }

      // Attempt Supabase login
      const { data, error } = await this.supabase.client.auth.signInWithPassword({
        email: input.email,
        password: input.password,
      });

      // Only treat as unverified when Supabase explicitly reports it.
      // Wrong passwords leave data.user null, so checking !email_confirmed_at
      // first would misclassify invalid credentials as "email not verified".
      if (error?.code === 'email_not_confirmed') {
        await this.logging.log({
          actionType: LogsActionType.SignIn,
          targetId: user.id,
          details: API_RESPONSE.ERROR.SIGNIN_ATTEMPT_EMAIL_NOT_VERIFIED.message,
          metadata: { email: input.email, outcome: 'failed' },
          ipAddress,
          userAgent,
          createdById: user.id,
        });
        return AuthResponseFactory.errorByKey('SIGNIN_ATTEMPT_EMAIL_NOT_VERIFIED');
      }

      if (error || !data?.user) {
        await this.logging.log({
          actionType: LogsActionType.SignIn,
          targetId: user.id,
          details: API_RESPONSE.ERROR.SIGNIN_ATTEMPT_INVALID_CREDENTIALS.message,
          metadata: { email: input.email, outcome: 'failed' },
          ipAddress,
          userAgent,
          createdById: user.id,
        });
        return AuthResponseFactory.errorByKey('SIGNIN_ATTEMPT_INVALID_CREDENTIALS');
      }

      if (!data.user.email_confirmed_at) {
        await this.logging.log({
          actionType: LogsActionType.SignIn,
          targetId: user.id,
          details: API_RESPONSE.ERROR.SIGNIN_ATTEMPT_EMAIL_NOT_VERIFIED.message,
          metadata: { email: input.email, outcome: 'failed' },
          ipAddress,
          userAgent,
          createdById: user.id,
        });
        return AuthResponseFactory.errorByKey('SIGNIN_ATTEMPT_EMAIL_NOT_VERIFIED');
      }

      // Sync mentee profile completion state
      let userData = await this.prisma.db.user.findUnique({
        where: { id: data.user.id },
        select: SelectFields.getUserCredentialsSelect(),
      });

      if (userData) {
        // Gate mentor sign-in on approval status. Approved mentors continue
        // through the normal flow.
        const mentorBlock = this.getMentorSignInBlock(userData);
        if (mentorBlock) {
          await this.logging.log({
            actionType: LogsActionType.SignIn,
            targetId: user.id,
            details: API_RESPONSE.ERROR[mentorBlock].message,
            metadata: { email: input.email, status: userData.status, outcome: 'failed' },
            ipAddress,
            userAgent,
            createdById: user.id,
          });
          return AuthResponseFactory.errorByKey(mentorBlock);
        }

        userData = await this.syncMenteeProfileCompletion(userData);
      }

      // Log successful login
      await this.logging.log({
        actionType: LogsActionType.SignIn,
        targetId: user.id,
        details: API_RESPONSE.SUCCESS.SIGN_WITH_PASSWORD.message,
        metadata: { email: input.email, outcome: 'success' },
        ipAddress,
        userAgent,
        createdById: user.id,
      });

      const redirectUrl =
        userData?.role === UserRole.Admin && !userData?.isProfileComplete
          ? `${origin ?? ''}${REDIRECT_LINKS.ADMIN_DASHBOARD}`
          : null;

      return AuthResponseFactory.successByKey('SIGN_WITH_PASSWORD', {
        user: userData,
        session: data.session,
        redirectUrl,
      });
    } catch (error) {
      return this.errorHandler.handleUnexpectedError(error, 'INTERNAL_SERVER_ERROR');
    }
  }

  /**
   * Refresh access token using a Supabase refresh token.
   * Each successful refresh invalidates the previous refresh token.
   */
  async refreshToken(input: RefreshTokenDto): Promise<ResponseDto> {
    try {
      const { data, error } = await this.supabase.client.auth.refreshSession({
        refresh_token: input.refreshToken,
      });

      if (error || !data.session?.access_token || !data.session?.refresh_token) {
        return AuthResponseFactory.errorByKey('REFRESH_TOKEN_INVALID');
      }

      return AuthResponseFactory.successByKey('REFRESH_TOKEN', {
        accessToken: data.session.access_token,
        refreshToken: data.session.refresh_token,
      });
    } catch (error) {
      return this.errorHandler.handleUnexpectedError(error, 'INTERNAL_SERVER_ERROR');
    }
  }

  /**
   * Returns the authenticated user for the token's `sub`, in the same shape the
   * login response uses. The client stores identity in localStorage; without a
   * way to re-check it, a stale snapshot can pin a user to a page they have
   * already finished (issue #395). The id comes from the verified JWT, never
   * from the caller.
   */
  async getSession(userId: string): Promise<ResponseDto> {
    try {
      const user = await this.prisma.db.user.findUnique({
        where: { id: userId },
        select: SelectFields.getUserCredentialsSelect(),
      });

      if (!user) {
        return AuthResponseFactory.errorByKey('USER_NOT_FOUND');
      }

      return AuthResponseFactory.successByKey('GET_SESSION', {
        id: user.id,
        email: user.email,
        fullName: `${user.firstName} ${user.lastName}`,
        role: user.role,
        isProfileComplete: user.isProfileComplete,
        isMentorProfileComplete: user.isMentorProfileComplete,
      });
    } catch (error) {
      return this.errorHandler.handleUnexpectedError(error, 'INTERNAL_SERVER_ERROR');
    }
  }

  /**
   * Update Password (authenticated Mentee/Mentor) - Simplified
   * Uses rate limiting and validation helpers
   */
  async updatePassword(dto: UpdatePasswordDto, ipAddress: string, userAgent: string): Promise<ResponseDto> {
    try {
      // Rate limit incorrect password attempts
      if (process.env.NODE_ENV !== 'test') {
        const rateLimitError = await this.rateLimiter.checkRateLimit(
          {
            actionType: LogsActionType.UpdatePassword,
            maxAttempts: AUTH_RATE_LIMITS.UPDATE_PASSWORD.maxIncorrectAttemptsPerDay,
            timeWindowMs: 86400000,
            errorKey: 'UPDATE_PASSWORD_TOO_MANY_ATTEMPTS',
          },
          dto.userId,
          'userId'
        );
        if (rateLimitError) return rateLimitError;
      }

      // Validate user exists
      const user = await this.prisma.db.user.findUnique({
        where: { id: dto.userId },
        select: { id: true, email: true, hashPassword: true },
      });
      if (!user) return AuthResponseFactory.errorByKey('USER_NOT_FOUND');

      // Verify current password
      const isValid = await this.validation.validatePassword(dto.currentPassword, user.hashPassword);
      if (!isValid) {
        await this.logging.log({
          actionType: LogsActionType.UpdatePassword,
          targetId: user.id,
          details: API_RESPONSE.ERROR.PASSWORD_INCORRECT.message,
          metadata: { userId: dto.userId },
          ipAddress,
          userAgent,
          createdById: user.id,
        });
        return AuthResponseFactory.errorByKey('PASSWORD_INCORRECT');
      }

      // Validate passwords match
      if (!this.validation.validatePasswordMatch(dto.newPassword, dto.confirmPassword)) {
        return AuthResponseFactory.errorByKey('PASSWORD_MISMATCH');
      }

      const pendingHashPassword = await this.validation.hashPassword(dto.newPassword);
      await this.prisma.db.user.update({
        where: { id: user.id },
        data: { pendingHashPassword, pendingPasswordChangeAt: new Date() },
      });

      // Send OTP via Supabase
      const { error: otpError } = await this.supabase.client.auth.signInWithOtp({
        email: user.email,
        options: { shouldCreateUser: false },
      });

      if (otpError) {
        await this.prisma.db.user.update({
          where: { id: user.id },
          data: { pendingHashPassword: null, pendingPasswordChangeAt: null },
        });
        return this.errorHandler.handleSupabaseError(otpError);
      }

      return AuthResponseFactory.successByKey('INITIATE_PASSWORD_CHANGE');
    } catch (error) {
      return this.errorHandler.handleUnexpectedError(error, 'UPDATE_PASSWORD');
    }
  }

  async verifyPasswordChange(dto: VerifyPasswordChangeDto, ipAddress: string, userAgent: string): Promise<ResponseDto> {
    try {
      const user = await this.prisma.db.user.findUnique({
        where: { id: dto.userId },
        select: { id: true, email: true, pendingHashPassword: true, pendingPasswordChangeAt: true },
      });

      if (!user) {
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.USER_NOT_FOUND.code,
          message: API_RESPONSE.ERROR.USER_NOT_FOUND.message,
          data: null,
        };
      }

      if (!user.pendingHashPassword || !user.pendingPasswordChangeAt) {
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.PASSWORD_CHANGE_TOKEN_INVALID.code,
          message: API_RESPONSE.ERROR.PASSWORD_CHANGE_TOKEN_INVALID.message,
          data: null,
        };
      }

      // Enforce 15-minute expiry
      const fifteenMinutesAgo = new Date(Date.now() - 15 * 60 * 1000);
      if (user.pendingPasswordChangeAt < fifteenMinutesAgo) {
        await this.prisma.db.user.update({
          where: { id: user.id },
          data: { pendingHashPassword: null, pendingPasswordChangeAt: null },
        });
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.PASSWORD_CHANGE_TOKEN_EXPIRED.code,
          message: API_RESPONSE.ERROR.PASSWORD_CHANGE_TOKEN_EXPIRED.message,
          data: null,
        };
      }

      // Verify Supabase OTP
      const { error: otpError } = await this.supabase.client.auth.verifyOtp({
        email: user.email,
        token: dto.pin,
        type: 'email',
      });

      if (otpError) {
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.PASSWORD_CHANGE_TOKEN_INVALID.code,
          message: API_RESPONSE.ERROR.PASSWORD_CHANGE_TOKEN_INVALID.message,
          data: null,
        };
      }

      // Verify newPassword matches the pending hash (tamper-prevention)
      const isPasswordMatch = await bcrypt.compare(dto.newPassword, user.pendingHashPassword);
      if (!isPasswordMatch) {
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.PASSWORD_MISMATCH.code,
          message: API_RESPONSE.ERROR.PASSWORD_MISMATCH.message,
          data: null,
        };
      }

      // Apply to Supabase Auth
      const { error: supabaseError } = await this.supabase.clientAdmin.auth.admin.updateUserById(
        user.id,
        { password: dto.newPassword },
      );

      if (supabaseError) {
        this.logger.error(supabaseError.message, supabaseError.stack);
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.INTERNAL_SERVER_ERROR.code,
          message: API_RESPONSE.ERROR.INTERNAL_SERVER_ERROR.message,
          data: supabaseError,
        };
      }

      // Apply to DB and clear pending fields
      await this.prisma.db.user.update({
        where: { id: user.id },
        data: {
          hashPassword: user.pendingHashPassword,
          pendingHashPassword: null,
          pendingPasswordChangeAt: null,
        },
      });

      await this.prisma.db.logs.create({
        data: {
          actionType: LogsActionType.UpdatePassword,
          targetId: user.id,
          details: API_RESPONSE.SUCCESS.UPDATE_PASSWORD.message,
          metadata: { userId: dto.userId },
          ipAddress,
          userAgent,
          createdById: user.id,
        },
      });

      return {
        status: ResponseStatus.Success,
        statusCode: API_RESPONSE.SUCCESS.UPDATE_PASSWORD.code,
        message: API_RESPONSE.SUCCESS.UPDATE_PASSWORD.message,
        data: null,
      };
    } catch (error: any) {
      this.logger.error(error.message, error.stack);
      return {
        status: ResponseStatus.Error,
        statusCode: API_RESPONSE.ERROR.UPDATE_PASSWORD.code,
        message: API_RESPONSE.ERROR.UPDATE_PASSWORD.message,
        data: error,
      };
    }
  }

  /**
   * Forgot Password — sends a secure reset link to the user's email.
   * Flow:
   * 1. Verify email exists in DB
   * 2. Send password reset link via Supabase (redirects to frontend reset page)
   */
  async forgotPassword(dto: ForgotPasswordDto, ipAddress: string, userAgent: string, origin?: string): Promise<ResponseDto> {
    try {
      const normalizedEmail = this.validation.normalizeEmail(dto.email);

      const user = await this.prisma.db.user.findUnique({
        where: { email: normalizedEmail },
      });

      if (!user) {
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.USER_NOT_FOUND.code,
          message: API_RESPONSE.ERROR.USER_NOT_FOUND.message,
          data: null,
        };
      }

      const redirectTo = `${origin ?? ''}${REDIRECT_LINKS.RESET_PASSWORD}`;

      const { error } = await this.supabase.client.auth.resetPasswordForEmail(normalizedEmail, {
        redirectTo,
      });

      if (error) {
        this.logger.error(error.message, error.stack);
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.INTERNAL_SERVER_ERROR.code,
          message: API_RESPONSE.ERROR.INTERNAL_SERVER_ERROR.message,
          data: error,
        };
      }

      await this.prisma.db.logs.create({
        data: {
          actionType: LogsActionType.ForgotPassword,
          targetId: user.id,
          details: API_RESPONSE.SUCCESS.FORGOT_PASSWORD_EMAIL_SENT.message,
          metadata: { email: normalizedEmail },
          ipAddress,
          userAgent,
          createdById: user.id,
        },
      });

      return {
        status: ResponseStatus.Success,
        statusCode: API_RESPONSE.SUCCESS.FORGOT_PASSWORD_EMAIL_SENT.code,
        message: API_RESPONSE.SUCCESS.FORGOT_PASSWORD_EMAIL_SENT.message,
        data: null,
      };
    } catch (error: any) {
      this.logger.error(error.message, error.stack);
      return {
        status: ResponseStatus.Error,
        statusCode: API_RESPONSE.ERROR.RESET_PASSWORD.code,
        message: API_RESPONSE.ERROR.RESET_PASSWORD.message,
        data: error,
      };
    }
  }

  /**
   * Completes a password reset using the recovery access token issued by Supabase.
   * The token proves access to the reset email, so no additional PIN is required.
   */
  async completePasswordReset(
    dto: CompletePasswordResetDto,
    ipAddress: string,
    userAgent: string,
  ): Promise<ResponseDto> {
    try {
      if (dto.newPassword !== dto.confirmPassword) {
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.PASSWORD_MISMATCH.code,
          message: API_RESPONSE.ERROR.PASSWORD_MISMATCH.message,
          data: null,
        };
      }

      const { data, error } = await this.supabase.client.auth.getUser(dto.accessToken);

      if (error || !data.user) {
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.RESET_PASSWORD.code,
          message: 'The password reset link is invalid or has expired.',
          data: null,
        };
      }

      const user = await this.prisma.db.user.findUnique({
        where: { id: data.user.id },
        select: { id: true },
      });

      if (!user) {
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.USER_NOT_FOUND.code,
          message: API_RESPONSE.ERROR.USER_NOT_FOUND.message,
          data: null,
        };
      }

      const { error: updateError } =
        await this.supabase.clientAdmin.auth.admin.updateUserById(data.user.id, {
          password: dto.newPassword,
        });

      if (updateError) {
        this.logger.error(updateError.message, updateError.stack);
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.INTERNAL_SERVER_ERROR.code,
          message: API_RESPONSE.ERROR.INTERNAL_SERVER_ERROR.message,
          data: null,
        };
      }

      const hashPassword = await bcrypt.hash(dto.newPassword, 10);

      await this.prisma.db.user.update({
        where: { id: data.user.id },
        data: { hashPassword },
      });

      await this.prisma.db.logs.create({
        data: {
          actionType: LogsActionType.ResetPassword,
          targetId: data.user.id,
          details: API_RESPONSE.SUCCESS.UPDATE_PASSWORD.message,
          // 'success' marks this as a lockout reset point — completing a
          // reset clears any accumulated failed sign-in attempts. The PIN-send
          // step logs the same action type without an outcome, so only a
          // genuinely completed reset counts here.
          metadata: { email: data.user.email, outcome: 'success' },
          ipAddress,
          userAgent,
          createdById: data.user.id,
        },
      });

      return {
        status: ResponseStatus.Success,
        statusCode: API_RESPONSE.SUCCESS.UPDATE_PASSWORD.code,
        message: API_RESPONSE.SUCCESS.UPDATE_PASSWORD.message,
        data: null,
      };
    } catch (error: any) {
      this.logger.error(error.message, error.stack);
      return {
        status: ResponseStatus.Error,
        statusCode: API_RESPONSE.ERROR.RESET_PASSWORD.code,
        message: API_RESPONSE.ERROR.RESET_PASSWORD.message,
        data: null,
      };
    }
  }

  /**
   * Legacy PIN flow: validates the new password then sends a PIN to the user's email.
   * Called after the user clicks the reset link and fills in the new password form.
   * Flow:
   * 1. Validate confirmPassword matches newPassword
   * 2. Verify email exists in DB
   * 3. Send 6-digit OTP (PIN) via Supabase signInWithOtp
   */
  async resetPassword(dto: ResetPasswordDto, ipAddress: string, userAgent: string): Promise<ResponseDto> {
    try {
      if (dto.newPassword !== dto.confirmPassword) {
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.PASSWORD_MISMATCH.code,
          message: API_RESPONSE.ERROR.PASSWORD_MISMATCH.message,
          data: null,
        };
      }

      const user = await this.prisma.db.user.findUnique({
        where: { email: dto.email },
      });

      if (!user) {
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.USER_NOT_FOUND.code,
          message: API_RESPONSE.ERROR.USER_NOT_FOUND.message,
          data: null,
        };
      }

      // Send OTP as PIN via Supabase (valid per Supabase OTP expiry, capped at 20 min in verifyResetPin)
      const { error } = await this.supabase.client.auth.signInWithOtp({
        email: dto.email,
        options: { shouldCreateUser: false },
      });

      if (error) {
        this.logger.error(error.message, error.stack);
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.INTERNAL_SERVER_ERROR.code,
          message: API_RESPONSE.ERROR.INTERNAL_SERVER_ERROR.message,
          data: error,
        };
      }

      await this.prisma.db.logs.create({
        data: {
          actionType: LogsActionType.ResetPassword,
          targetId: user.id,
          details: API_RESPONSE.SUCCESS.RESET_PASSWORD_PIN_SENT.message,
          metadata: { email: dto.email },
          ipAddress,
          userAgent,
          createdById: user.id,
        },
      });

      return {
        status: ResponseStatus.Success,
        statusCode: API_RESPONSE.SUCCESS.RESET_PASSWORD_PIN_SENT.code,
        message: API_RESPONSE.SUCCESS.RESET_PASSWORD_PIN_SENT.message,
        data: null,
      };
    } catch (error: any) {
      this.logger.error(error.message, error.stack);
      return {
        status: ResponseStatus.Error,
        statusCode: API_RESPONSE.ERROR.RESET_PASSWORD.code,
        message: API_RESPONSE.ERROR.RESET_PASSWORD.message,
        data: error,
      };
    }
  }

  /**
   * Legacy PIN flow: validates the PIN (OTP) and updates the password.
   * Flow:
   * 1. Validate confirmPassword matches newPassword
   * 2. Verify OTP via Supabase verifyOtp
   * 3. Check the PIN was issued within the last 20 minutes (via Logs)
   * 4. Hash newPassword, update Supabase + DB
   */
  async verifyResetPin(dto: VerifyResetPinDto, ipAddress: string, userAgent: string): Promise<ResponseDto> {
    try {
      if (dto.newPassword !== dto.confirmPassword) {
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.PASSWORD_MISMATCH.code,
          message: API_RESPONSE.ERROR.PASSWORD_MISMATCH.message,
          data: null,
        };
      }

      // Verify OTP issued by resetPassword step
      const { data, error } = await this.supabase.client.auth.verifyOtp({
        email: dto.email,
        token: dto.pin,
        type: 'email',
      });

      if (error || !data.user) {
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.RESET_PIN_INVALID.code,
          message: API_RESPONSE.ERROR.RESET_PIN_INVALID.message,
          data: null,
        };
      }

      // Enforce 20-minute expiry via the ResetPassword log entry
      const twentyMinutesAgo = new Date(Date.now() - 20 * 60 * 1000);
      const recentResetLog = await this.prisma.db.logs.findFirst({
        where: {
          actionType: LogsActionType.ResetPassword,
          metadata: { path: ['email'], equals: dto.email },
          createdAt: { gte: twentyMinutesAgo },
        },
        orderBy: { createdAt: 'desc' },
      });

      if (!recentResetLog) {
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.RESET_PIN_INVALID.code,
          message: API_RESPONSE.ERROR.RESET_PIN_INVALID.message,
          data: null,
        };
      }

      const newHashPassword = await bcrypt.hash(dto.newPassword, 10);

      // Update password in Supabase
      const { error: updateError } = await this.supabase.clientAdmin.auth.admin.updateUserById(
        data.user.id,
        { password: dto.newPassword },
      );

      if (updateError) {
        this.logger.error(updateError.message, updateError.stack);
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.INTERNAL_SERVER_ERROR.code,
          message: API_RESPONSE.ERROR.INTERNAL_SERVER_ERROR.message,
          data: updateError,
        };
      }

      // Update hashed password in DB
      await this.prisma.db.user.update({
        where: { id: data.user.id },
        data: { hashPassword: newHashPassword },
      });

      await this.prisma.db.logs.create({
        data: {
          actionType: LogsActionType.VerifyResetPin,
          targetId: data.user.id,
          details: API_RESPONSE.SUCCESS.UPDATE_PASSWORD.message,
          // 'success' marks this as a lockout reset point — completing a
          // reset clears any accumulated failed sign-in attempts.
          metadata: { email: dto.email, outcome: 'success' },
          ipAddress,
          userAgent,
          createdById: data.user.id,
        },
      });

      return {
        status: ResponseStatus.Success,
        statusCode: API_RESPONSE.SUCCESS.UPDATE_PASSWORD.code,
        message: API_RESPONSE.SUCCESS.UPDATE_PASSWORD.message,
        data: null,
      };
    } catch (error: any) {
      this.logger.error(error.message, error.stack);
      return {
        status: ResponseStatus.Error,
        statusCode: API_RESPONSE.ERROR.RESET_PASSWORD.code,
        message: API_RESPONSE.ERROR.RESET_PASSWORD.message,
        data: error,
      };
    }
  }

  async signOut(): Promise<ResponseDto> {
    try {
      const { error } = await this.supabase.client.auth.signOut();
      if (error) {
        this.logger.error(error.message, error.stack);
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.INTERNAL_SERVER_ERROR.code,
          message: API_RESPONSE.ERROR.INTERNAL_SERVER_ERROR.message,
          data: error
        }
      }
      return {
        status: ResponseStatus.Success,
        statusCode: API_RESPONSE.SUCCESS.SIGN_OUT.code,
        message: API_RESPONSE.SUCCESS.SIGN_OUT.message,
        data: true
      }
    } catch (error: any) {
      this.logger.error(error.message, error.stack);
      return {
        status: ResponseStatus.Error,
        statusCode: API_RESPONSE.ERROR.INTERNAL_SERVER_ERROR.code,
        message: API_RESPONSE.ERROR.INTERNAL_SERVER_ERROR.message,
        data: error
      }
    }
  }

  async adminResendEmailConfirmation(userId: string, adminId: string, ipAddress: string, userAgent: string): Promise<ResponseDto> {
    try {
      const user = await this.prisma.db.user.findUnique({ where: { id: userId }, select: { id: true, email: true, role: true } });

      if (!user) {
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.USER_NOT_FOUND.code,
          message: API_RESPONSE.ERROR.USER_NOT_FOUND.message,
          data: null,
        };
      }

      const { data: supabaseUser, error: fetchError } = await this.supabase.clientAdmin.auth.admin.getUserById(user.id);

      if (fetchError || !supabaseUser) {
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.USER_NOT_FOUND.code,
          message: API_RESPONSE.ERROR.USER_NOT_FOUND.message,
          data: null,
        };
      }

      if (supabaseUser.user.email_confirmed_at) {
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.EMAIL_ALREADY_CONFIRMED.code,
          message: API_RESPONSE.ERROR.EMAIL_ALREADY_CONFIRMED.message,
          data: null,
        };
      }

      const { error } = await this.supabase.client.auth.resend({
        type: ResendOTPTypes.SignUp,
        email: user.email,
        options: {
          emailRedirectTo: withVerificationEmailQuery(
            REDIRECT_LINKS.VERIFY_EMAIL,
            user.email
          ),
        },
      });

      await this.prisma.db.logs.create({
        data: {
          actionType: LogsActionType.AdminResendVerification,
          targetId: userId,
          details: error
            ? API_RESPONSE.ERROR.ADMIN_RESEND_VERIFICATION.message
            : API_RESPONSE.SUCCESS.ADMIN_RESEND_VERIFICATION.message,
          metadata: { email: user.email, adminId },
          ipAddress,
          userAgent,
          createdById: adminId,
        },
      });

      if (error) {
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.ADMIN_RESEND_VERIFICATION.code,
          message: API_RESPONSE.ERROR.ADMIN_RESEND_VERIFICATION.message,
          data: error,
        };
      }

      return {
        status: ResponseStatus.Success,
        statusCode: API_RESPONSE.SUCCESS.ADMIN_RESEND_VERIFICATION.code,
        message: API_RESPONSE.SUCCESS.ADMIN_RESEND_VERIFICATION.message,
        data: null,
      };
    } catch (error: any) {
      this.logger.error(error.message, error.stack);
      return {
        status: ResponseStatus.Error,
        statusCode: API_RESPONSE.ERROR.INTERNAL_SERVER_ERROR.code,
        message: API_RESPONSE.ERROR.INTERNAL_SERVER_ERROR.message,
        data: error,
      };
    }
  }

  /**
   * Emails active admin accounts and the extra addresses on the Admin Portal
   * notification list. The same address is only included once. Never throws.
   */
  private async notifyAdminsOfNewMentor(mentor: {
    id: string;
    firstName: string;
    middleName?: string | null;
    lastName: string;
    email: string;
    createdAt: Date;
  }): Promise<void> {
    try {
      const [recipients, admins] = await Promise.all([
        this.prisma.db.adminNotificationRecipient.findMany({ select: { email: true } }),
        this.prisma.db.user.findMany({
          where: { role: UserRole.Admin, status: UserStatus.Active },
          select: { email: true },
        }),
      ]);
      const seen = new Set<string>();
      const emails: string[] = [];
      for (const email of [...recipients, ...admins].map((person) => person.email.trim()).filter(Boolean)) {
        const key = email.toLowerCase();
        if (seen.has(key)) continue;
        seen.add(key);
        emails.push(email);
      }
      if (!emails.length) {
        this.logger.warn(`No admin notification recipients configured — skipped new mentor email for ${mentor.email}`);
        return;
      }

      const adminPortalUrl = process.env['ADMIN_PORTAL_URL']?.trim().replace(/\/+$/, '');
      if (!adminPortalUrl) {
        this.logger.warn('ADMIN_PORTAL_URL is not set — new mentor email will not include a review link');
      }

      await this.mailService.sendNewMentorRegistrationEmail(
        emails,
        {
          fullName: [mentor.firstName, mentor.middleName, mentor.lastName].filter(Boolean).join(' '),
          email: mentor.email,
          registeredAt: mentor.createdAt,
        },
        adminPortalUrl
          ? `${adminPortalUrl}/mentor-management?mentorId=${encodeURIComponent(mentor.id)}`
          : null,
      );
    } catch (error: any) {
      this.logger.error(`Failed to send new mentor email for ${mentor.email}: ${error?.message}`, error?.stack);
    }
  }

  /**
   * Registration must not leave the mailbox confirmed. Admin approval is a
   * separate step; email verification only happens when the user clicks a
   * valid confirmation link.
   */
  private async requireEmailVerification(user: {
    id: string;
    email_confirmed_at?: string | null;
  }): Promise<void> {
    if (!user.email_confirmed_at) {
      return;
    }

    const { error } = await this.supabase.clientAdmin.auth.admin.updateUserById(
      user.id,
      { email_confirm: false },
    );
    if (error) {
      this.logger.error(error.message, error.stack);
    }
  }

  private async hasSuccessfulSignIn(userId: string): Promise<boolean> {
    const log = await this.prisma.db.logs.findFirst({
      where: {
        actionType: LogsActionType.SignIn,
        createdById: userId,
        metadata: { path: ['outcome'], equals: 'success' },
      },
      select: { id: true },
    });
    return !!log;
  }

  private isSupabaseEmailRateLimitError(error: {
    status?: number;
    code?: string;
    message?: string;
  } | null | undefined): boolean {
    if (!error) {
      return false;
    }

    const code = (error.code ?? '').toLowerCase();
    const message = (error.message ?? '').toLowerCase();

    return (
      error.status === 429 ||
      code.includes('rate_limit') ||
      code === 'over_email_send_rate_limit' ||
      message.includes('rate limit') ||
      message.includes('too many requests') ||
      message.includes('email rate') ||
      message.includes('security purposes') ||
      message.includes('only request this after') ||
      message.includes('you can only request')
    );
  }
}
