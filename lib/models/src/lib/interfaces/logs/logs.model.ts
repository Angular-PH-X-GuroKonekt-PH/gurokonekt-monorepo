import { UserFlatInterface } from "../user/user.model";

export enum LogsActionType {
  Create = "create",
  Read = "read",
  Update = "update",
  Delete = "delete",
  SignIn = "signin",
  SignUp = "signup",
  Signout = "signout",
  ResendEmailConfirmation = "resend_email_confirmation",
  UpdatePassword = "update_password",
  ForgotPassword = "forgot_password",
  ResetPassword = "reset_password",
  VerifyResetPin = "verify_reset_pin",
  DeactivateAccount = "deactivate_account",
  AdminForceCancelBooking = "admin_force_cancel_booking",
  AdminActivateMentee = "admin_activate_mentee",
  AdminDeactivateMentee = "admin_deactivate_mentee",
  AdminRejectMentee = "admin_reject_mentee",
  AdminResendVerification = "admin_resend_verification",
  AdminApproveMentor = "admin_approve_mentor",
  AdminRejectMentor = "admin_reject_mentor",
  AdminDeactivateMentor = "admin_deactivate_mentor",
  AdminFeatureMentor = "admin_feature_mentor",
  AdminUnfeatureMentor = "admin_unfeature_mentor",
  PasskeyRegister = "passkey_register",
  PasskeyRename = "passkey_rename",
  PasskeyRemove = "passkey_remove",
  SignInPasskey = "signin_passkey",
  SignInGoogle = "signin_google",
  GoogleConnect = "google_connect",
  GoogleDisconnect = "google_disconnect",
  AdminAddNotificationRecipient = "admin_add_notification_recipient",
  AdminRemoveNotificationRecipient = "admin_remove_notification_recipient",
  AdminApproveMentorReactivation = "admin_approve_mentor_reactivation",
  AdminRejectMentorReactivation = "admin_reject_mentor_reactivation",
  AccountAutoDeleted = "account_auto_deleted",
  AdminUpdateBadge = "admin_update_badge",
  AdminAwardBadge = "admin_award_badge",
  AdminUpdateAuthSettings = "admin_update_auth_settings",
  PasswordSet = "password_set",
}

export interface LogsInterface {
    id: string;
    actionType: LogsActionType;
    targetId: string;
    details: string;
    metadata: unknown | null;
    ipAddress: string;
    userAgent: string;
    createdAt: string;
    updatedAt: string;
    createdBy: UserFlatInterface;
    updatedBy: UserFlatInterface;
}