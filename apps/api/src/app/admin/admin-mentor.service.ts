import { Injectable, Logger } from '@nestjs/common';
import {
  API_RESPONSE,
  AdminRejectMentorDto,
  ListMentorsQueryDto,
  LogsActionType,
  MentorAccess,
  ResponseDto,
  ResponseStatus,
  SelectFields,
  SetMentorFeaturedDto,
  UserRole,
  UserStatus,
} from '@gurokonekt/models';
import { PrismaService } from '../prisma/prisma.service';
import { MailService } from '../mail/mail.service';

@Injectable()
export class AdminMentorService {
  private readonly logger = new Logger(AdminMentorService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
  ) {}

  async getMentors(query: ListMentorsQueryDto): Promise<ResponseDto> {
    try {
      const {
        status = 'all',
        search,
        dateFrom,
        dateTo,
        isFeatured,
        sortBy = 'createdAt',
        sortOrder = 'desc',
        page = 1,
        limit = 20,
      } = query;

      const where: Record<string, unknown> = { role: UserRole.Mentor };

      if (typeof isFeatured === 'boolean') {
        // `none` rather than `some: { isFeatured: false }` so a mentor with no
        // profile row still counts as "not featured".
        where['mentorProfiles'] = isFeatured
          ? { some: { isFeatured: true } }
          : { none: { isFeatured: true } };
      }

      if (status !== 'all') {
        if (status === 'pending') {
          where['status'] = { in: [UserStatus.PendingApproval, UserStatus.PendingReview] };
        } else if (status === 'approved') {
          where['status'] = UserStatus.Approved;
        } else if (status === 'rejected') {
          where['status'] = UserStatus.Rejected;
        } else if (status === 'inactive') {
          where['status'] = UserStatus.Inactive;
        }
      }

      if (dateFrom || dateTo) {
        where['createdAt'] = {
          ...(dateFrom ? { gte: new Date(dateFrom) } : {}),
          ...(dateTo ? { lte: new Date(dateTo) } : {}),
        };
      }

      if (search?.trim()) {
        const term = search.trim();
        where['OR'] = [
          { firstName: { contains: term, mode: 'insensitive' } },
          { lastName: { contains: term, mode: 'insensitive' } },
          { email: { contains: term, mode: 'insensitive' } },
        ];
      }

      const skip = (page - 1) * limit;

      const [mentors, total] = await Promise.all([
        this.prisma.db.user.findMany({
          where,
          select: {
            ...SelectFields.getUserCredentialsSelect(),
            mentorProfiles: {
              select: { isFeatured: true, featuredAt: true },
              take: 1,
            },
          },
          orderBy: { [sortBy]: sortOrder },
          skip,
          take: limit,
        }),
        this.prisma.db.user.count({ where }),
      ]);

      const data = mentors.map((mentor) => ({
        id: mentor.id,
        firstName: mentor.firstName,
        middleName: mentor.middleName,
        lastName: mentor.lastName,
        email: mentor.email,
        status: mentor.status,
        isMentorApproved: mentor.isMentorApproved,
        isMentorProfileComplete: mentor.isMentorProfileComplete,
        isProfileComplete: mentor.isProfileComplete,
        createdAt: mentor.createdAt.toISOString(),
        avatarUrl: mentor.avatarAttachments[0]?.publicUrl ?? null,
        isFeatured: mentor.mentorProfiles[0]?.isFeatured ?? false,
        featuredAt: mentor.mentorProfiles[0]?.featuredAt?.toISOString() ?? null,
      }));

      return {
        status: ResponseStatus.Success,
        statusCode: API_RESPONSE.SUCCESS.ADMIN_GET_MENTORS.code,
        message: API_RESPONSE.SUCCESS.ADMIN_GET_MENTORS.message,
        data: {
          data,
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      };
    } catch (error: any) {
      this.logger.error(error.message, error.stack);
      return {
        status: ResponseStatus.Error,
        statusCode: API_RESPONSE.ERROR.ADMIN_GET_MENTORS.code,
        message: API_RESPONSE.ERROR.ADMIN_GET_MENTORS.message,
        data: error,
      };
    }
  }

  async getMentorById(mentorId: string): Promise<ResponseDto> {
    try {
      const mentor = await this.prisma.db.user.findFirst({
        where: { id: mentorId, role: UserRole.Mentor },
        select: {
          ...SelectFields.getUserCredentialsSelect(),
          mentorProfiles: {
            select: SelectFields.getMentorProfileOnlySelect(),
            take: 1,
          },
          documentAttachments: {
            select: SelectFields.getDocumentAttachmentSelect(),
          },
        },
      });

      if (!mentor) {
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.USER_NOT_FOUND.code,
          message: API_RESPONSE.ERROR.USER_NOT_FOUND.message,
          data: null,
        };
      }

      return {
        status: ResponseStatus.Success,
        statusCode: API_RESPONSE.SUCCESS.ADMIN_GET_MENTOR.code,
        message: API_RESPONSE.SUCCESS.ADMIN_GET_MENTOR.message,
        data: {
          id: mentor.id,
          firstName: mentor.firstName,
          middleName: mentor.middleName,
          lastName: mentor.lastName,
          email: mentor.email,
          phoneNumber: mentor.phoneNumber,
          country: mentor.country,
          language: mentor.language,
          timezone: mentor.timezone,
          status: mentor.status,
          isMentorApproved: mentor.isMentorApproved,
          isMentorProfileComplete: mentor.isMentorProfileComplete,
          isProfileComplete: mentor.isProfileComplete,
          createdAt: mentor.createdAt.toISOString(),
          avatarUrl: mentor.avatarAttachments[0]?.publicUrl ?? null,
          mentorProfile: mentor.mentorProfiles[0] ?? null,
          documentAttachments: mentor.documentAttachments,
        },
      };
    } catch (error: any) {
      this.logger.error(error.message, error.stack);
      return {
        status: ResponseStatus.Error,
        statusCode: API_RESPONSE.ERROR.ADMIN_GET_MENTOR.code,
        message: API_RESPONSE.ERROR.ADMIN_GET_MENTOR.message,
        data: error,
      };
    }
  }

  async getMentorRejectionLog(mentorId: string): Promise<ResponseDto> {
    try {
      const mentor = await this.prisma.db.user.findFirst({
        where: { id: mentorId, role: UserRole.Mentor },
        select: { id: true },
      });

      if (!mentor) {
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.USER_NOT_FOUND.code,
          message: API_RESPONSE.ERROR.USER_NOT_FOUND.message,
          data: null,
        };
      }

      const log = await this.prisma.db.adminRejectionLog.findFirst({
        where: { mentorId },
        orderBy: { createdAt: 'desc' },
        select: {
          id: true,
          mentorId: true,
          adminId: true,
          reason: true,
          createdAt: true,
        },
      });

      if (!log) {
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.MENTOR_REJECTION_LOG_NOT_FOUND.code,
          message: API_RESPONSE.ERROR.MENTOR_REJECTION_LOG_NOT_FOUND.message,
          data: null,
        };
      }

      return {
        status: ResponseStatus.Success,
        statusCode: API_RESPONSE.SUCCESS.ADMIN_GET_MENTOR_REJECTION_LOG.code,
        message: API_RESPONSE.SUCCESS.ADMIN_GET_MENTOR_REJECTION_LOG.message,
        data: { ...log, createdAt: log.createdAt.toISOString() },
      };
    } catch (error: any) {
      this.logger.error(error.message, error.stack);
      return {
        status: ResponseStatus.Error,
        statusCode: API_RESPONSE.ERROR.ADMIN_GET_MENTOR_REJECTION_LOG.code,
        message: API_RESPONSE.ERROR.ADMIN_GET_MENTOR_REJECTION_LOG.message,
        data: error,
      };
    }
  }

  async getMentorDeactivationFeedback(mentorId: string): Promise<ResponseDto> {
    try {
      const mentor = await this.prisma.db.user.findFirst({
        where: { id: mentorId, role: UserRole.Mentor },
        select: { id: true },
      });

      if (!mentor) {
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.USER_NOT_FOUND.code,
          message: API_RESPONSE.ERROR.USER_NOT_FOUND.message,
          data: null,
        };
      }

      const feedback = await this.prisma.db.deactivationFeedback.findUnique({
        where: { userId: mentorId },
        select: { id: true, userId: true, reason: true, createdAt: true },
      });

      return {
        status: ResponseStatus.Success,
        statusCode: API_RESPONSE.SUCCESS.ADMIN_GET_MENTOR_DEACTIVATION_FEEDBACK.code,
        message: API_RESPONSE.SUCCESS.ADMIN_GET_MENTOR_DEACTIVATION_FEEDBACK.message,
        data: feedback
          ? { ...feedback, createdAt: feedback.createdAt.toISOString() }
          : null,
      };
    } catch (error: any) {
      this.logger.error(error.message, error.stack);
      return {
        status: ResponseStatus.Error,
        statusCode: API_RESPONSE.ERROR.ADMIN_GET_MENTOR_DEACTIVATION_FEEDBACK.code,
        message: API_RESPONSE.ERROR.ADMIN_GET_MENTOR_DEACTIVATION_FEEDBACK.message,
        data: error,
      };
    }
  }

  async approveMentor(mentorId: string, adminId: string, ipAddress: string, userAgent: string): Promise<ResponseDto> {
    try {
      const mentor = await this.prisma.db.user.findFirst({
        where: { id: mentorId, role: UserRole.Mentor },
        select: { id: true, firstName: true, email: true, status: true },
      });

      if (!mentor) {
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.USER_NOT_FOUND.code,
          message: API_RESPONSE.ERROR.USER_NOT_FOUND.message,
          data: null,
        };
      }

      const pendingStatuses: UserStatus[] = [UserStatus.PendingApproval, UserStatus.PendingReview];
      if (!pendingStatuses.includes(mentor.status as UserStatus)) {
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.MENTOR_INVALID_STATUS_FOR_APPROVE.code,
          message: API_RESPONSE.ERROR.MENTOR_INVALID_STATUS_FOR_APPROVE.message,
          data: null,
        };
      }

      await this.prisma.db.user.update({
        where: { id: mentorId },
        data: { status: UserStatus.Approved, isMentorApproved: true, updatedById: adminId },
      });

      await this.prisma.db.logs.create({
        data: {
          actionType: LogsActionType.AdminApproveMentor,
          targetId: mentorId,
          details: API_RESPONSE.SUCCESS.ADMIN_APPROVE_MENTOR.message,
          metadata: { mentorId },
          ipAddress,
          userAgent,
          createdById: adminId,
        },
      });

      const webAppUrl = (process.env['WEB_APP_URL'] ?? 'http://localhost:4200').trim().replace(/\/+$/, '');
      this.mailService.sendMentorApprovalEmail(mentor.email, mentor.firstName, `${webAppUrl}/login`);

      return {
        status: ResponseStatus.Success,
        statusCode: API_RESPONSE.SUCCESS.ADMIN_APPROVE_MENTOR.code,
        message: API_RESPONSE.SUCCESS.ADMIN_APPROVE_MENTOR.message,
        data: null,
      };
    } catch (error: any) {
      this.logger.error(error.message, error.stack);
      return {
        status: ResponseStatus.Error,
        statusCode: API_RESPONSE.ERROR.ADMIN_APPROVE_MENTOR.code,
        message: API_RESPONSE.ERROR.ADMIN_APPROVE_MENTOR.message,
        data: error,
      };
    }
  }

  async rejectMentor(mentorId: string, dto: AdminRejectMentorDto, adminId: string, ipAddress: string, userAgent: string): Promise<ResponseDto> {
    try {
      const mentor = await this.prisma.db.user.findFirst({
        where: { id: mentorId, role: UserRole.Mentor },
        select: { id: true, firstName: true, email: true, status: true },
      });

      if (!mentor) {
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.USER_NOT_FOUND.code,
          message: API_RESPONSE.ERROR.USER_NOT_FOUND.message,
          data: null,
        };
      }

      const pendingStatuses: UserStatus[] = [UserStatus.PendingApproval, UserStatus.PendingReview];
      if (!pendingStatuses.includes(mentor.status as UserStatus)) {
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.MENTOR_INVALID_STATUS_FOR_REJECT.code,
          message: API_RESPONSE.ERROR.MENTOR_INVALID_STATUS_FOR_REJECT.message,
          data: null,
        };
      }

      await this.prisma.db.user.update({
        where: { id: mentorId },
        data: { status: UserStatus.Rejected, isMentorApproved: false, updatedById: adminId },
      });

      await this.prisma.db.adminRejectionLog.create({
        data: { mentorId, adminId, reason: dto.reason },
      });

      await this.prisma.db.logs.create({
        data: {
          actionType: LogsActionType.AdminRejectMentor,
          targetId: mentorId,
          details: API_RESPONSE.SUCCESS.ADMIN_REJECT_MENTOR.message,
          metadata: { mentorId, reason: dto.reason },
          ipAddress,
          userAgent,
          createdById: adminId,
        },
      });

      this.mailService.sendMentorRejectionEmail(mentor.email, mentor.firstName, dto.reason);

      return {
        status: ResponseStatus.Success,
        statusCode: API_RESPONSE.SUCCESS.ADMIN_REJECT_MENTOR.code,
        message: API_RESPONSE.SUCCESS.ADMIN_REJECT_MENTOR.message,
        data: null,
      };
    } catch (error: any) {
      this.logger.error(error.message, error.stack);
      return {
        status: ResponseStatus.Error,
        statusCode: API_RESPONSE.ERROR.ADMIN_REJECT_MENTOR.code,
        message: API_RESPONSE.ERROR.ADMIN_REJECT_MENTOR.message,
        data: error,
      };
    }
  }

  async deactivateMentor(mentorId: string, adminId: string, ipAddress: string, userAgent: string): Promise<ResponseDto> {
    try {
      const mentor = await this.prisma.db.user.findFirst({
        where: { id: mentorId, role: UserRole.Mentor },
        select: { id: true, firstName: true, email: true, status: true },
      });

      if (!mentor) {
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.USER_NOT_FOUND.code,
          message: API_RESPONSE.ERROR.USER_NOT_FOUND.message,
          data: null,
        };
      }

      if (mentor.status !== UserStatus.Approved) {
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.MENTOR_INVALID_STATUS_FOR_DEACTIVATE.code,
          message: API_RESPONSE.ERROR.MENTOR_INVALID_STATUS_FOR_DEACTIVATE.message,
          data: null,
        };
      }

      await this.prisma.db.user.update({
        where: { id: mentorId },
        data: { status: UserStatus.Inactive, updatedById: adminId },
      });

      await this.prisma.db.logs.create({
        data: {
          actionType: LogsActionType.AdminDeactivateMentor,
          targetId: mentorId,
          details: API_RESPONSE.SUCCESS.ADMIN_DEACTIVATE_MENTOR.message,
          metadata: { mentorId },
          ipAddress,
          userAgent,
          createdById: adminId,
        },
      });

      this.mailService.sendMentorDeactivationEmail(mentor.email, mentor.firstName);

      return {
        status: ResponseStatus.Success,
        statusCode: API_RESPONSE.SUCCESS.ADMIN_DEACTIVATE_MENTOR.code,
        message: API_RESPONSE.SUCCESS.ADMIN_DEACTIVATE_MENTOR.message,
        data: null,
      };
    } catch (error: any) {
      this.logger.error(error.message, error.stack);
      return {
        status: ResponseStatus.Error,
        statusCode: API_RESPONSE.ERROR.ADMIN_DEACTIVATE_MENTOR.code,
        message: API_RESPONSE.ERROR.ADMIN_DEACTIVATE_MENTOR.message,
        data: error,
      };
    }
  }

  /**
   * Marks a mentor as featured on the public site, or removes them.
   *
   * Featuring requires the mentor to pass `MentorAccess.isApprovedMentor` — the
   * same rule the public endpoint re-applies at read time. Un-featuring is
   * always permitted so an admin can retract a mentor whose status has since
   * changed.
   *
   * No email or notification is sent: this is internal merchandising, not an
   * account-status change the mentor needs to be told about.
   */
  async setMentorFeatured(
    mentorId: string,
    dto: SetMentorFeaturedDto,
    adminId: string,
    ipAddress: string,
    userAgent: string,
  ): Promise<ResponseDto> {
    try {
      const mentor = await this.prisma.db.user.findFirst({
        where: { id: mentorId, role: UserRole.Mentor },
        select: {
          id: true,
          role: true,
          status: true,
          isMentorApproved: true,
          isMentorProfileComplete: true,
          mentorProfiles: { select: { id: true }, take: 1 },
        },
      });

      if (!mentor) {
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.USER_NOT_FOUND.code,
          message: API_RESPONSE.ERROR.USER_NOT_FOUND.message,
          data: null,
        };
      }

      const profileId = mentor.mentorProfiles[0]?.id;
      if (!profileId) {
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.MENTOR_PROFILE_NOT_FOUND.code,
          message: API_RESPONSE.ERROR.MENTOR_PROFILE_NOT_FOUND.message,
          data: null,
        };
      }

      if (dto.isFeatured && !MentorAccess.isApprovedMentor(mentor)) {
        return {
          status: ResponseStatus.Error,
          statusCode: API_RESPONSE.ERROR.MENTOR_INVALID_STATUS_FOR_FEATURE.code,
          message: API_RESPONSE.ERROR.MENTOR_INVALID_STATUS_FOR_FEATURE.message,
          data: null,
        };
      }

      const featuredAt = dto.isFeatured ? new Date() : null;

      await this.prisma.db.mentorProfile.update({
        where: { id: profileId },
        data: {
          isFeatured: dto.isFeatured,
          featuredAt,
          updatedById: adminId,
        },
      });

      await this.prisma.db.logs.create({
        data: {
          actionType: dto.isFeatured
            ? LogsActionType.AdminFeatureMentor
            : LogsActionType.AdminUnfeatureMentor,
          targetId: mentorId,
          details: API_RESPONSE.SUCCESS.ADMIN_SET_MENTOR_FEATURED.message,
          metadata: { mentorId, isFeatured: dto.isFeatured },
          ipAddress,
          userAgent,
          createdById: adminId,
        },
      });

      return {
        status: ResponseStatus.Success,
        statusCode: API_RESPONSE.SUCCESS.ADMIN_SET_MENTOR_FEATURED.code,
        message: API_RESPONSE.SUCCESS.ADMIN_SET_MENTOR_FEATURED.message,
        data: {
          mentorId,
          isFeatured: dto.isFeatured,
          featuredAt: featuredAt?.toISOString() ?? null,
        },
      };
    } catch (error: any) {
      this.logger.error(error.message, error.stack);
      return {
        status: ResponseStatus.Error,
        statusCode: API_RESPONSE.ERROR.ADMIN_SET_MENTOR_FEATURED.code,
        message: API_RESPONSE.ERROR.ADMIN_SET_MENTOR_FEATURED.message,
        data: error,
      };
    }
  }

  /** Inactive mentors who asked to come back and are waiting for an admin. */
  async getReactivationRequests(): Promise<ResponseDto> {
    try {
      const requests = await this.prisma.db.accountActivationRequest.findMany({
        where: { status: 'pending', user: { role: UserRole.Mentor, status: UserStatus.Inactive } },
        select: {
          reason: true,
          createdAt: true,
          user: {
            select: {
              id: true,
              firstName: true,
              lastName: true,
              email: true,
              deactivatedAt: true,
              deactivationFeedback: { select: { reason: true } },
            },
          },
        },
        orderBy: { createdAt: 'asc' },
      });

      return {
        status: ResponseStatus.Success,
        statusCode: API_RESPONSE.SUCCESS.ADMIN_GET_REACTIVATION_REQUESTS.code,
        message: API_RESPONSE.SUCCESS.ADMIN_GET_REACTIVATION_REQUESTS.message,
        data: requests.map((r) => ({
          mentorId: r.user.id,
          firstName: r.user.firstName,
          lastName: r.user.lastName,
          email: r.user.email,
          reactivationReason: r.reason,
          deactivationReason: r.user.deactivationFeedback?.reason ?? null,
          deactivatedAt: r.user.deactivatedAt?.toISOString() ?? null,
          requestedAt: r.createdAt.toISOString(),
        })),
      };
    } catch (error: any) {
      this.logger.error(error.message, error.stack);
      return {
        status: ResponseStatus.Error,
        statusCode: API_RESPONSE.ERROR.ADMIN_GET_REACTIVATION_REQUESTS.code,
        message: API_RESPONSE.ERROR.ADMIN_GET_REACTIVATION_REQUESTS.message,
        data: error,
      };
    }
  }

  async approveReactivation(mentorId: string, adminId: string, ipAddress: string, userAgent: string): Promise<ResponseDto> {
    try {
      const mentor = await this.findMentorWithPendingReactivation(mentorId);
      if (!mentor) return this.reactivationNotPending();

      // Return the mentor to where they were before deactivating: approved if an
      // admin had already approved them, otherwise back into the approval queue.
      const restoredStatus = mentor.isMentorApproved ? UserStatus.Approved : UserStatus.PendingApproval;

      await this.prisma.db.$transaction(async (tx) => {
        await tx.accountActivationRequest.update({
          where: { userId: mentorId },
          data: { status: 'approved', reviewedAt: new Date(), reviewedById: adminId, reviewNote: null },
        });
        await tx.user.update({
          where: { id: mentorId },
          data: { status: restoredStatus, deactivatedAt: null, updatedById: adminId },
        });
        await tx.logs.create({
          data: {
            actionType: LogsActionType.AdminApproveMentorReactivation,
            targetId: mentorId,
            details: API_RESPONSE.SUCCESS.ADMIN_APPROVE_MENTOR_REACTIVATION.message,
            metadata: { mentorId, restoredStatus },
            ipAddress,
            userAgent,
            createdById: adminId,
          },
        });
      });

      this.mailService.sendMentorReactivationApprovedEmail(mentor.email, mentor.firstName);

      return {
        status: ResponseStatus.Success,
        statusCode: API_RESPONSE.SUCCESS.ADMIN_APPROVE_MENTOR_REACTIVATION.code,
        message: API_RESPONSE.SUCCESS.ADMIN_APPROVE_MENTOR_REACTIVATION.message,
        data: { status: restoredStatus },
      };
    } catch (error: any) {
      this.logger.error(error.message, error.stack);
      return {
        status: ResponseStatus.Error,
        statusCode: API_RESPONSE.ERROR.ADMIN_APPROVE_MENTOR_REACTIVATION.code,
        message: API_RESPONSE.ERROR.ADMIN_APPROVE_MENTOR_REACTIVATION.message,
        data: error,
      };
    }
  }

  async rejectReactivation(
    mentorId: string,
    dto: AdminRejectMentorDto,
    adminId: string,
    ipAddress: string,
    userAgent: string,
  ): Promise<ResponseDto> {
    try {
      const mentor = await this.findMentorWithPendingReactivation(mentorId);
      if (!mentor) return this.reactivationNotPending();

      const reason = dto.reason.trim();

      // The account stays inactive; the mentor can submit a new request later.
      await this.prisma.db.$transaction(async (tx) => {
        await tx.accountActivationRequest.update({
          where: { userId: mentorId },
          data: { status: 'rejected', reviewedAt: new Date(), reviewedById: adminId, reviewNote: reason },
        });
        await tx.logs.create({
          data: {
            actionType: LogsActionType.AdminRejectMentorReactivation,
            targetId: mentorId,
            details: API_RESPONSE.SUCCESS.ADMIN_REJECT_MENTOR_REACTIVATION.message,
            metadata: { mentorId, reason },
            ipAddress,
            userAgent,
            createdById: adminId,
          },
        });
      });

      this.mailService.sendMentorReactivationRejectedEmail(mentor.email, mentor.firstName, reason);

      return {
        status: ResponseStatus.Success,
        statusCode: API_RESPONSE.SUCCESS.ADMIN_REJECT_MENTOR_REACTIVATION.code,
        message: API_RESPONSE.SUCCESS.ADMIN_REJECT_MENTOR_REACTIVATION.message,
        data: null,
      };
    } catch (error: any) {
      this.logger.error(error.message, error.stack);
      return {
        status: ResponseStatus.Error,
        statusCode: API_RESPONSE.ERROR.ADMIN_REJECT_MENTOR_REACTIVATION.code,
        message: API_RESPONSE.ERROR.ADMIN_REJECT_MENTOR_REACTIVATION.message,
        data: error,
      };
    }
  }

  private findMentorWithPendingReactivation(mentorId: string) {
    return this.prisma.db.user.findFirst({
      where: {
        id: mentorId,
        role: UserRole.Mentor,
        status: UserStatus.Inactive,
        activationRequest: { is: { status: 'pending' } },
      },
      select: { id: true, firstName: true, email: true, isMentorApproved: true },
    });
  }

  private reactivationNotPending(): ResponseDto {
    return {
      status: ResponseStatus.Error,
      statusCode: API_RESPONSE.ERROR.REACTIVATION_REQUEST_NOT_PENDING.code,
      message: API_RESPONSE.ERROR.REACTIVATION_REQUEST_NOT_PENDING.message,
      data: null,
    };
  }
}
