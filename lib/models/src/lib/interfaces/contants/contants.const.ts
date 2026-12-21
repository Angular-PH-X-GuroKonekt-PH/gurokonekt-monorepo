export const API_RESPONSE = {
  SUCCESS: {
    /**
     * SERVICES
     * */
    SUPABASE_SERVICE: {
      code: 200,
      message: 'Supabase service executed successfully',
    },
    PRISMA_SERVICE: {
      code: 200,
      message: 'Database service executed successfully',
    },

    /**
     * AUTH
     * */
    REGISTER_MENTEE: {
      code: 201,
      message: 'Mentee registered successfully',
    },
    REGISTER_MENTOR: {
      code: 201,
      message: 'Mentor registered successfully',
    },
    SIGN_WITH_GOOGLE: {
      code: 200,
      message: 'Signed in with Google successfully',
    },
    PASSKEY_REGISTRATION_OPTIONS: {
      code: 200,
      message: 'Passkey registration started',
    },
    PASSKEY_REGISTERED: {
      code: 201,
      message: 'Your passkey has been added.',
    },
    PASSKEYS_LISTED: {
      code: 200,
      message: 'Passkeys retrieved successfully',
    },
    PASSKEY_RENAMED: {
      code: 200,
      message: 'Passkey renamed.',
    },
    PASSKEY_REMOVED: {
      code: 200,
      message: 'Passkey removed. It can no longer be used to sign in.',
    },
    PASSKEY_AUTHENTICATION_OPTIONS: {
      code: 200,
      message: 'Passkey sign-in started',
    },
    SIGN_WITH_PASSKEY: {
      code: 200,
      message: 'Signed in with passkey successfully',
    },
    SIGN_IN_METHODS_LISTED: {
      code: 200,
      message: 'Sign-in methods retrieved successfully',
    },
    GOOGLE_CONNECTED: {
      code: 200,
      message: 'Google is now connected. You can use it to sign in.',
    },
    GOOGLE_DISCONNECTED: {
      code: 200,
      message: 'Google has been disconnected from your account.',
    },
    AUTH_SETUP_STATUS: {
      code: 200,
      message: 'Sign-in setup status retrieved successfully',
    },
    PASSWORD_SET: {
      code: 200,
      message: 'Password set. You can now sign in with your email and password.',
    },
    AUTH_SETTINGS_RETRIEVED: {
      code: 200,
      message: 'Authentication settings retrieved successfully',
    },
    AUTH_SETTINGS_UPDATED: {
      code: 200,
      message: 'Authentication settings saved. They apply to every account right away.',
    },
    SIGN_WITH_GOOGLE_REGISTRATION_REQUIRED: {
      code: 200,
      message: 'Finish creating your GuroKonekt account to continue.',
    },
    SIGN_WITH_PASSWORD: {
      code: 200,
      message: 'Signed in with password successfully',
    },
    UPDATE_PASSWORD: {
      code: 200,
      message: 'Your password has been updated!',
    },
    INITIATE_PASSWORD_CHANGE: {
      code: 200,
      message: 'A confirmation PIN has been sent to your email.',
    },
    FORGOT_PASSWORD_EMAIL_SENT: {
      code: 200,
      message: 'Password reset link sent to your email',
    },
    RESET_PASSWORD_PIN_SENT: {
      code: 200,
      message: 'PIN code sent to your email',
    },
    SIGN_OUT: {
      code: 200,
      message: 'Signed out successfully',
    },
    CONFIRMATION_EMAIL_SENT: {
      code: 200,
      message: 'Confirmation email sent successfully',
    },
    REFRESH_TOKEN: {
      code: 200,
      message: 'Token refreshed successfully',
    },
    GET_SESSION: {
      code: 200,
      message: 'Session retrieved successfully',
    },

    UPLOAD_FILES: {
      code: 200,
      message: 'Files uploaded successfully',
    },
    UPLOAD_AVATAR: {
      code: 200,
      message: 'Avatar uploaded successfully',
    },

    UPDATE_USER_STATUS: {
      code: 200,
      message: 'User status updated successfully',
    },
    UPDATE_USER_ROLE: {
      code: 200,
      message: 'User role updated successfully',
    },
    UPDATE_USER_PROFILE: {
      code: 200,
      message: 'User profile updated successfully',
    },
    GET_USER_PROFILE: {
      code: 200,
      message: 'User profile get successfully',
    },
    GET_MENTOR_DASHBOARD: {
      code: 200,
      message: 'Mentor dashboard data retrieved successfully',
    },
    GET_MENTEE_DASHBOARD: {
      code: 200,
      message: 'Mentee dashboard data retrieved successfully',
    },
    GET_MENTEE_BOOKING_OVERVIEW: {
      code: 200,
      message: 'Mentee booking overview retrieved successfully',
    },

    /**
     * NOTIFICATIONS
     */
    CREATE_NOTIFICATION: {
      code: 201,
      message: 'Notification created successfully',
    },
    GET_NOTIFICATIONS: {
      code: 200,
      message: 'Notifications retrieved successfully',
    },
    GET_NOTIFICATION: {
      code: 200,
      message: 'Notification retrieved successfully',
    },
    UPDATE_NOTIFICATION: {
      code: 200,
      message: 'Notification updated successfully',
    },
    DELETE_NOTIFICATION: {
      code: 200,
      message: 'Notification deleted successfully',
    },

    /**
     * BOOKINGS
     */
    CREATE_BOOKING: {
      code: 201,
      message: 'Booking created successfully',
    },
    GET_BOOKINGS: {
      code: 200,
      message: 'Bookings retrieved successfully',
    },
    GET_BOOKING: {
      code: 200,
      message: 'Booking retrieved successfully',
    },
    UPDATE_BOOKING: {
      code: 200,
      message: 'Booking updated successfully',
    },
    DELETE_BOOKING: {
      code: 200,
      message: 'Booking deleted successfully',
    },
    GET_MENTOR_BOOKINGS: {
      code: 200,
      message: 'Mentor bookings retrieved successfully',
    },

    /**
     * SEARCH
     */
    GET_MENTORS: {
      code: 200,
      message: 'Mentors retrieved successfully',
    },
    GET_RECOMMENDED_MENTORS: {
      code: 200,
      message: 'Recommended mentors retrieved successfully',
    },
    GET_MENTOR_PROFILE: {
      code: 200,
      message: 'Mentor profile retrieved successfully',
    },
    GET_SEARCH_META: {
      code: 200,
      message: 'Search options retrieved successfully',
    },
    APPROVE_BOOKING: {
      code: 200,
      message: 'Booking approved successfully',
    },
    REJECT_BOOKING: {
      code: 200,
      message: 'Booking rejected successfully',
    },
    CANCEL_BOOKING: {
      code: 200,
      message: 'Session cancelled successfully',
    },
    COMPLETE_BOOKING: {
      code: 200,
      message: 'Session marked as completed',
    },

    /**
     * REVIEWS
     */
    CREATE_REVIEW: {
      code: 201,
      message: 'Review submitted successfully',
    },
    GET_REVIEW: {
      code: 200,
      message: 'Review retrieved successfully',
    },
    GET_REVIEWS: {
      code: 200,
      message: 'Reviews retrieved successfully',
    },

    /**
     * MENTOR DOWNGRADE
     */
    MENTOR_DOWNGRADE_INITIATED: {
      code: 200,
      message:
        'Account downgrade initiated. A confirmation email has been sent.',
    },
    MENTOR_DOWNGRADED: {
      code: 200,
      message: 'Account successfully downgraded to Mentee access',
    },

    /**
     * AVAILABILITY
     */
    GET_AVAILABILITY: {
      code: 200,
      message: 'Availability retrieved successfully',
    },
    UPDATE_AVAILABILITY: {
      code: 200,
      message: 'Availability updated successfully',
    },
    ADD_AVAILABILITY_SLOT: {
      code: 200,
      message: 'Availability slot added successfully',
    },
    DELETE_AVAILABILITY_SLOT: {
      code: 200,
      message: 'Availability slot deleted successfully',
    },
    UPDATE_SESSION_DURATION: {
      code: 200,
      message: 'Session duration updated successfully',
    },

    /**
     * ACCOUNT DEACTIVATION
     */
    DEACTIVATION_INITIATED: {
      code: 200,
      message: 'Deactivation confirmation email sent',
    },
    DEACTIVATION_TOKEN_VALID: {
      code: 200,
      message: 'Deactivation token is valid',
    },
    ACCOUNT_DEACTIVATED: {
      code: 200,
      message: 'Account deactivated successfully',
    },

    /**
     * ADMIN BOOKING MANAGEMENT
     */
    ADMIN_GET_BOOKINGS: {
      code: 200,
      message: 'Booking list retrieved successfully',
    },
    ADMIN_GET_BOOKING: {
      code: 200,
      message: 'Booking details retrieved successfully',
    },
    ADMIN_FORCE_CANCEL_BOOKING: {
      code: 200,
      message: 'Booking force-cancelled successfully',
    },

    /**
     * ADMIN MENTEE MANAGEMENT
     */
    ADMIN_GET_MENTEES: {
      code: 200,
      message: 'Mentee list retrieved successfully',
    },
    ADMIN_GET_MENTEE: {
      code: 200,
      message: 'Mentee profile retrieved successfully',
    },
    ADMIN_ACTIVATE_MENTEE: {
      code: 200,
      message: 'Mentee account activated successfully',
    },
    ADMIN_DEACTIVATE_MENTEE: {
      code: 200,
      message: 'Mentee account deactivated successfully',
    },
    ADMIN_REJECT_MENTEE: {
      code: 200,
      message: 'Mentee account rejected successfully',
    },
    ADMIN_RESEND_VERIFICATION: {
      code: 200,
      message: 'Verification email resent successfully',
    },
    ADMIN_GET_REJECTION_LOG: {
      code: 200,
      message: 'Rejection log retrieved successfully',
    },

    /**
     * ADMIN DASHBOARD
     */
    ADMIN_GET_DASHBOARD: {
      code: 200,
      message: 'Dashboard metrics retrieved successfully',
    },
    ADMIN_GET_GROWTH_CHART: {
      code: 200,
      message: 'Growth chart data retrieved successfully',
    },

    /**
     * ADMIN ANNOUNCEMENTS
     */
    ADMIN_BROADCAST_ANNOUNCEMENT: {
      code: 200,
      message: 'Announcement broadcast successfully',
    },
    ADMIN_GET_ANNOUNCEMENTS: {
      code: 200,
      message: 'Announcements retrieved successfully',
    },

    /**
     * ADMIN REPORTS
     */
    ADMIN_GET_REPORTS_OVERVIEW: {
      code: 200,
      message: 'Platform overview report retrieved successfully',
    },
    ADMIN_GET_REPORTS_SESSIONS: {
      code: 200,
      message: 'Session report retrieved successfully',
    },
    ADMIN_GET_REPORTS_MENTORS: {
      code: 200,
      message: 'Mentor report retrieved successfully',
    },

    /**
     * ADMIN ROLES
     */
    ADMIN_GET_ROLES: {
      code: 200,
      message: 'Admin roles retrieved successfully',
    },
    ADMIN_GET_NOTIFICATION_RECIPIENTS: {
      code: 200,
      message: 'Notification recipients retrieved successfully',
    },
    ADMIN_ADD_NOTIFICATION_RECIPIENT: {
      code: 201,
      message: 'Notification recipient added successfully',
    },
    ADMIN_REMOVE_NOTIFICATION_RECIPIENT: {
      code: 200,
      message: 'Notification recipient removed successfully',
    },
    ADMIN_GET_REACTIVATION_REQUESTS: {
      code: 200,
      message: 'Reactivation requests retrieved successfully',
    },
    ADMIN_APPROVE_MENTOR_REACTIVATION: {
      code: 200,
      message: 'Mentor reactivated successfully',
    },
    ADMIN_REJECT_MENTOR_REACTIVATION: {
      code: 200,
      message: 'Mentor reactivation request rejected',
    },
    GET_ACTIVATION_REQUEST: {
      code: 200,
      message: 'Activation request retrieved successfully',
    },

    /**
     * ADMIN MENTOR MANAGEMENT
     */
    ADMIN_GET_MENTORS: {
      code: 200,
      message: 'Mentor list retrieved successfully',
    },
    ADMIN_GET_MENTOR: {
      code: 200,
      message: 'Mentor profile retrieved successfully',
    },
    ADMIN_APPROVE_MENTOR: {
      code: 200,
      message: 'Mentor account approved successfully',
    },
    ADMIN_REJECT_MENTOR: {
      code: 200,
      message: 'Mentor account rejected successfully',
    },
    ADMIN_DEACTIVATE_MENTOR: {
      code: 200,
      message: 'Mentor account deactivated successfully',
    },
    ADMIN_GET_MENTOR_REJECTION_LOG: {
      code: 200,
      message: 'Mentor rejection log retrieved successfully',
    },
    ADMIN_GET_MENTOR_DEACTIVATION_FEEDBACK: {
      code: 200,
      message: 'Mentor deactivation feedback retrieved successfully',
    },
    ADMIN_SET_MENTOR_FEATURED: {
      code: 200,
      message: 'Mentor featured status updated successfully',
    },
    PUBLIC_GET_FEATURED_MENTORS: {
      code: 200,
      message: 'Featured mentors retrieved successfully',
    },
    CREATE_INQUIRY: {
      code: 201,
      message: 'Thank you for reaching out. We will get back to you soon.',
    },
    ADMIN_GET_INQUIRIES: {
      code: 200,
      message: 'Inquiries retrieved successfully',
    },
    GET_MY_BADGES: { code: 200, message: 'Achievements retrieved successfully' },
    UPDATE_FEATURED_BADGES: { code: 200, message: 'Featured badges updated successfully' },
    ADMIN_GET_BADGES: { code: 200, message: 'Badges retrieved successfully' },
    ADMIN_UPDATE_BADGE: { code: 200, message: 'Badge updated successfully' },
    ADMIN_AWARD_BADGE: { code: 201, message: 'Badge awarded successfully' },
    ADMIN_EVALUATE_BADGES: { code: 200, message: 'Badge progress re-evaluated successfully' },
  },
  ERROR: {
    /**
     * SERVICES
     * */
    SUPABASE_SERVICE: {
      code: 500,
      message: 'Supabase service error',
    },
    SUPABASE_CREDENTIALS_NOT_FOUND: {
      code: 500,
      message: 'Supabase credentials not found',
    },
    PRISMA_SERVICE: {
      code: 500,
      message: 'Database service error',
    },

    /**
     * AUTH
     * */
    REGISTER_MENTEE: {
      code: 500,
      message: 'Failed to register mentee',
    },
    REGISTER_MENTOR: {
      code: 500,
      message: 'Failed to register mentor',
    },
    USER_ALREADY_EXISTS: {
      code: 409,
      message: 'User already exists',
    },
    PHONE_NUMBER_ALREADY_EXISTS: {
      code: 409,
      message: 'Phone number already exists',
    },
    USER_NOT_FOUND: {
      code: 404,
      message: 'User not found',
    },
    EMAIL_ALREADY_CONFIRMED: {
      code: 400,
      message: 'Email address is already confirmed',
    },
    SIGNIN_ATTEMPT_INVALID_CREDENTIALS: {
      code: 401,
      message: 'Invalid login credentials',
    },
    SIGNIN_ATTEMPT_EMAIL_NOT_VERIFIED: {
      code: 403,
      message: 'Email address is not verified',
    },
    SIGNIN_ATTEMPT_TOO_MANY_ATTEMPTS: {
      code: 429,
      message:
        'Too many failed login attempts. Try again later, or reset your password to regain access now.',
    },
    PASSKEY_NOT_AVAILABLE: {
      code: 403,
      message: 'Passkeys are not available for this account.',
    },
    PASSKEY_CHALLENGE_EXPIRED: {
      code: 400,
      message: 'Passkey setup timed out. Please try again.',
    },
    PASSKEY_VERIFICATION_FAILED: {
      code: 400,
      message: "We couldn't verify this passkey. Please try again.",
    },
    PASSKEY_ALREADY_REGISTERED: {
      code: 409,
      message: 'This passkey is already added.',
    },
    PASSKEY_NOT_FOUND: {
      code: 404,
      message: 'Passkey not found.',
    },
    PASSKEY_REAUTH_REQUIRED: {
      code: 403,
      message: 'For your security, please sign in again to remove a passkey.',
    },
    PASSKEY_SIGNIN_FAILED: {
      code: 401,
      message: "We couldn't sign you in with this passkey. Please try again or use another sign-in method.",
    },
    SIGNIN_GOOGLE_FAILED: {
      code: 401,
      message: 'Google sign-in failed. Please try again.',
    },
    GOOGLE_REGISTRATION_SESSION_INVALID: {
      code: 401,
      message: 'Your Google sign-up has expired. Please continue with Google again.',
    },
    EMAIL_REGISTERED_WITH_GOOGLE: {
      code: 409,
      message:
        'This email is already registered. If you signed up with Google, use Continue with Google instead.',
    },
    SIGNIN_GOOGLE_NOT_AVAILABLE: {
      code: 403,
      message: 'Google sign-in is not available for this account. Please sign in with your email and password.',
    },
    SIGNIN_ACCOUNT_BLOCKED: {
      code: 403,
      message: 'This account cannot sign in. Please contact support if you believe this is a mistake.',
    },
    GOOGLE_NOT_CONNECTED: {
      code: 403,
      message:
        'This email already has a GuroKonekt account. Sign in with your password, then connect Google in Settings > Sign-in methods.',
    },
    GOOGLE_ALREADY_LINKED: {
      code: 409,
      message: 'This Google account is already connected to another GuroKonekt account.',
    },
    GOOGLE_LINK_FAILED: {
      code: 400,
      message: "We couldn't connect your Google account. Please try again.",
    },
    GOOGLE_LINKING_UNAVAILABLE: {
      code: 503,
      message: "Connecting Google isn't available right now. Please try again later.",
    },
    GOOGLE_NOT_LINKED: {
      code: 404,
      message: "Google isn't connected to this account.",
    },
    GOOGLE_DISCONNECT_NOT_ALLOWED: {
      code: 400,
      message: "Google is the only way to sign in to this account, so it can't be disconnected.",
    },
    SIGN_IN_METHOD_REAUTH_REQUIRED: {
      code: 403,
      message: 'For your security, please sign in again to change how you sign in.',
    },
    AUTH_SETUP_REQUIRED: {
      code: 403,
      message: 'Finish setting up how you sign in before using GuroKonekt.',
    },
    AUTH_SETUP_STATUS: {
      code: 500,
      message: "We couldn't check your sign-in setup. Please try again.",
    },
    PASSWORD_ALREADY_SET: {
      code: 409,
      message: 'This account already has a password. Use "Forgot password?" to change it.',
    },
    PASSWORD_SET: {
      code: 500,
      message: "We couldn't set your password. Please try again.",
    },
    AUTH_SETTINGS_RETRIEVED: {
      code: 500,
      message: 'Failed to retrieve authentication settings',
    },
    AUTH_SETTINGS_UPDATED: {
      code: 500,
      message: 'Failed to save authentication settings',
    },
    SIGNIN_MENTOR_PENDING_REVIEW: {
      code: 403,
      message:
        'Your application is still being reviewed by the admins. Please wait for an update, an email will be sent to you.',
    },
    SIGNIN_MENTOR_REJECTED: {
      code: 403,
      message:
        'Your mentor application has been rejected. Please contact support if you believe this is a mistake.',
    },
    REFRESH_TOKEN_INVALID: {
      code: 401,
      message: 'Refresh token is invalid or expired. Please log in again.',
    },
    // 400, not 401: the user is signed in, they just typed the wrong password.
    // The web app treats any 401 on a signed-in request as an expired session
    // and logs the user out (issue #80).
    PASSWORD_INCORRECT: {
      code: 400,
      message: 'Password incorrect',
    },
    UPDATE_PASSWORD_TOO_MANY_ATTEMPTS: {
      code: 429,
      message: 'Too many incorrect password attempts. Try again later.',
    },
    UPDATE_PASSWORD: {
      code: 400,
      message: 'Failed to update password',
    },
    PASSWORD_CHANGE_TOKEN_INVALID: {
      code: 400,
      message: 'Invalid PIN code for password change.',
    },
    PASSWORD_CHANGE_TOKEN_EXPIRED: {
      code: 400,
      message: 'PIN has expired. Please restart the password change process.',
    },
    RESET_PIN_INVALID: {
      code: 400,
      message: 'Invalid or expired PIN code',
    },
    RESET_PASSWORD: {
      code: 400,
      message: 'Failed to reset password',
    },
    PASSWORD_REGEX_MISMATCH: {
      code: 400,
      message:
        'Password must be minimum 8 characters, include uppercase, lowercase, number, and symbol',
    },
    PASSWORD_MISMATCH: {
      code: 400,
      message: 'Password and confirm password must match',
    },
    INVALID_PHONE_FORMAT: {
      code: 400,
      message: 'Invalid phone number format',
    },
    INVALID_URL: {
      code: 400,
      message: 'Invalid URL',
    },
    NO_DATA_RETURNED_ON_AUTH: {
      code: 400,
      message: 'Authentication service did not return user ID',
    },

    /**
     * STORAGE
     * */
    UNSUPPORTED_FILE_TYPE: {
      code: 400,
      message: 'Unsupported file type',
    },
    INVALID_BUCKET_NAME: {
      code: 400,
      message: 'Invalid or missing bucket name',
    },
    UPLOAD_FILES: {
      code: 400,
      message: 'Error uploading file, please try again',
    },
    UPLOAD_AVATAR: {
      code: 400,
      message: 'Error uploading avatar, please try again',
    },

    MISSING_REQUIRED_FIELDS: {
      code: 400,
      message: 'Missing required fields',
    },
    INTERNAL_SERVER_ERROR: {
      code: 500,
      message: 'Internal server error',
    },
    TOO_MANY_REQUESTS: {
      code: 429,
      message: 'Too many requests. Please try again later',
    },
    RESEND_VERIFICATION_LIMIT_REACHED: {
      code: 429,
      message:
        'You have reached the daily limit for verification emails. Please try again tomorrow.',
    },
    RESEND_VERIFICATION_TOO_SOON: {
      code: 429,
      message: 'Please wait before requesting another verification email.',
    },
    RESEND_VERIFICATION_RATE_LIMITED: {
      code: 429,
      message:
        'Too many verification emails were requested. Please wait a while before trying again.',
    },

    UPDATE_USER_STATUS: {
      code: 400,
      message: 'Failed to update user status',
    },
    UPDATE_USER_ROLE: {
      code: 400,
      message: 'Failed to update user role',
    },
    UPDATE_USER_PROFILE: {
      code: 400,
      message: 'Failed to update user profile',
    },
    GET_USER_PROFILE: {
      code: 400,
      message: 'Failed to get user profile',
    },
    USER_ACCESS_DENIED: {
      code: 403,
      message: 'Access denied: user does not match the authenticated account',
    },
    GET_MENTOR_DASHBOARD: {
      code: 500,
      message: 'Failed to get mentor dashboard data',
    },
    MENTOR_NOT_APPROVED: {
      code: 403,
      message: 'Access denied: mentor account is not verified or approved',
    },
    MENTOR_PROFILE_INCOMPLETE: {
      code: 403,
      message: 'Access denied: mentor profile is not complete',
    },
    GET_MENTEE_DASHBOARD: {
      code: 500,
      message: 'Failed to get mentee dashboard data',
    },
    GET_MENTEE_BOOKING_OVERVIEW: {
      code: 500,
      message: 'Failed to get mentee booking overview',
    },
    MENTEE_ACCESS_DENIED: {
      code: 403,
      message: 'Access denied: account does not have mentee privileges',
    },

    /**
     * NOTIFICATIONS
     */
    CREATE_NOTIFICATION: {
      code: 500,
      message: 'Failed to create notification',
    },
    GET_NOTIFICATIONS: {
      code: 500,
      message: 'Failed to get notifications',
    },
    GET_NOTIFICATION: {
      code: 500,
      message: 'Failed to get notification',
    },
    UPDATE_NOTIFICATION: {
      code: 500,
      message: 'Failed to update notification',
    },
    DELETE_NOTIFICATION: {
      code: 500,
      message: 'Failed to delete notification',
    },
    NOTIFICATION_NOT_FOUND: {
      code: 404,
      message: 'Notification not found',
    },
    NOTIFICATION_ACCESS_DENIED: {
      code: 403,
      message:
        'Access denied: notification does not belong to the authenticated user',
    },

    /**
     * BOOKINGS
     */
    CREATE_BOOKING: {
      code: 500,
      message: 'Failed to create booking',
    },
    GET_BOOKINGS: {
      code: 500,
      message: 'Failed to get bookings',
    },
    GET_BOOKING: {
      code: 500,
      message: 'Failed to get booking',
    },
    UPDATE_BOOKING: {
      code: 500,
      message: 'Failed to update booking',
    },
    DELETE_BOOKING: {
      code: 500,
      message: 'Failed to delete booking',
    },
    BOOKING_NOT_FOUND: {
      code: 404,
      message: 'Booking not found',
    },
    BOOKING_ACCESS_DENIED: {
      code: 403,
      message:
        'Access denied: booking does not belong to the authenticated user',
    },
    GET_MENTOR_BOOKINGS: {
      code: 500,
      message: 'Failed to get mentor bookings',
    },
    APPROVE_BOOKING: {
      code: 500,
      message: 'Failed to approve booking',
    },
    REJECT_BOOKING: {
      code: 500,
      message: 'Failed to reject booking',
    },
    CANCEL_BOOKING: {
      code: 500,
      message: 'Failed to cancel session',
    },
    COMPLETE_BOOKING: {
      code: 500,
      message: 'Failed to complete booking',
    },
    BOOKING_INVALID_TRANSITION: {
      code: 400,
      message: 'Invalid booking status transition',
    },

    /**
     * REVIEWS
     */
    CREATE_REVIEW: {
      code: 500,
      message: 'Failed to submit review',
    },
    GET_REVIEWS: {
      code: 500,
      message: 'Failed to retrieve reviews',
    },
    REVIEW_BOOKING_NOT_FOUND: {
      code: 404,
      message: 'Booking not found',
    },
    REVIEW_ACCESS_DENIED: {
      code: 403,
      message: 'Access denied: you cannot review or view this booking',
    },
    REVIEW_BOOKING_NOT_COMPLETED: {
      code: 400,
      message: 'Only completed sessions can be reviewed',
    },
    REVIEW_ALREADY_EXISTS: {
      code: 409,
      message: 'You have already reviewed this session',
    },
    REVIEW_INVALID_QUERY: {
      code: 400,
      message: 'Provide exactly one of bookingId or mentorId',
    },

    /**
     * MENTOR DOWNGRADE
     */
    MENTOR_DOWNGRADE_NOT_MENTOR: {
      code: 403,
      message: 'Access denied: only mentor accounts can be downgraded',
    },
    MENTOR_DOWNGRADE_FAILED: {
      code: 500,
      message: 'Failed to downgrade mentor account',
    },

    /**
     * AVAILABILITY
     */
    GET_AVAILABILITY_FAILED: {
      code: 500,
      message: 'Failed to retrieve availability',
    },
    UPDATE_AVAILABILITY_FAILED: {
      code: 500,
      message: 'Failed to update availability',
    },
    ADD_AVAILABILITY_SLOT_FAILED: {
      code: 500,
      message: 'Failed to add availability slot',
    },
    DELETE_AVAILABILITY_SLOT_FAILED: {
      code: 500,
      message: 'Failed to delete availability slot',
    },
    AVAILABILITY_OVERLAP: {
      code: 400,
      message: 'Time slots overlap with an existing slot on the same day',
    },
    AVAILABILITY_INVALID_RANGE: {
      code: 400,
      message: 'Invalid time range: start time must be before end time',
    },
    AVAILABILITY_SLOT_NOT_FOUND: {
      code: 404,
      message: 'Availability slot not found',
    },
    AVAILABILITY_DUPLICATE_DAY: {
      code: 400,
      message: 'Availability schedule contains duplicate day entries',
    },
    AVAILABILITY_FRAME_TOO_SHORT: {
      code: 400,
      message:
        'Each time frame must be at least as long as the session duration',
    },
    SET_SESSION_DURATION_FAILED: {
      code: 500,
      message: 'Failed to update session duration',
    },

    /**
     * BOOKING CONFLICTS
     */
    BOOKING_SCHEDULE_CONFLICT: {
      code: 409,
      message: 'The mentor already has a booking scheduled at this time',
    },
    BOOKING_OUTSIDE_AVAILABILITY: {
      code: 400,
      message: "The selected time is outside the mentor's available hours",
    },
    BOOKING_MENTOR_NOT_AVAILABLE_DAY: {
      code: 400,
      message: 'The mentor is not available on the selected day',
    },
    BOOKING_SLOT_TOO_SHORT: {
      code: 400,
      message:
        "The selected time frame does not fit a full session within the mentor's available window",
    },
    BOOKING_SESSION_IN_PAST: {
      code: 400,
      message: 'The selected session date and time is already in the past',
    },
    BOOKING_BACKDATED_NOT_ACTIONABLE: {
      code: 400,
      message:
        'This booking request has expired because its session date has already passed',
    },

    /**
     * ACCOUNT DEACTIVATION
     */
    DEACTIVATION_TOKEN_INVALID: {
      code: 400,
      message: 'Invalid or expired deactivation token',
    },
    DEACTIVATION_PASSWORD_INCORRECT: {
      code: 400,
      message: 'Password incorrect',
    },
    DEACTIVATION_INITIATE: {
      code: 500,
      message: 'Failed to initiate account deactivation',
    },
    DEACTIVATION_CONFIRM: {
      code: 500,
      message: 'Failed to confirm account deactivation',
    },
    ACCOUNT_DEACTIVATION_FAILED: {
      code: 500,
      message: 'Failed to deactivate account',
    },

    /**
     * ADMIN
     */
    ADMIN_ACCESS_DENIED: {
      code: 403,
      message: 'Access denied: admin privileges required',
    },
    ADMIN_GET_BOOKINGS: {
      code: 500,
      message: 'Failed to retrieve booking list',
    },
    ADMIN_GET_BOOKING: {
      code: 500,
      message: 'Failed to retrieve booking details',
    },
    ADMIN_FORCE_CANCEL_BOOKING: {
      code: 500,
      message: 'Failed to force-cancel booking',
    },
    BOOKING_CANNOT_BE_CANCELLED: {
      code: 400,
      message:
        'Booking cannot be cancelled: it is already completed, cancelled, or deleted',
    },

    /**
     * ADMIN MENTEE MANAGEMENT
     */
    ADMIN_GET_MENTEES: {
      code: 500,
      message: 'Failed to retrieve mentee list',
    },
    ADMIN_GET_MENTEE: {
      code: 500,
      message: 'Failed to retrieve mentee profile',
    },
    ADMIN_ACTIVATE_MENTEE: {
      code: 500,
      message: 'Failed to activate mentee account',
    },
    ADMIN_DEACTIVATE_MENTEE: {
      code: 500,
      message: 'Failed to deactivate mentee account',
    },
    ADMIN_REJECT_MENTEE: {
      code: 500,
      message: 'Failed to reject mentee account',
    },
    ADMIN_RESEND_VERIFICATION: {
      code: 500,
      message: 'Failed to resend verification email',
    },
    ADMIN_GET_REJECTION_LOG: {
      code: 500,
      message: 'Failed to retrieve rejection log',
    },
    NOT_A_MENTEE: {
      code: 400,
      message: 'Target user is not a mentee',
    },
    REJECTION_LOG_NOT_FOUND: {
      code: 404,
      message: 'No rejection record found for this mentee',
    },

    /**
     * ADMIN DASHBOARD
     */
    ADMIN_GET_DASHBOARD: {
      code: 500,
      message: 'Failed to retrieve dashboard metrics',
    },
    ADMIN_GET_GROWTH_CHART: {
      code: 500,
      message: 'Failed to retrieve growth chart data',
    },

    /**
     * ADMIN ANNOUNCEMENTS
     */
    ADMIN_BROADCAST_ANNOUNCEMENT: {
      code: 500,
      message: 'Failed to broadcast announcement',
    },
    ADMIN_GET_ANNOUNCEMENTS: {
      code: 500,
      message: 'Failed to retrieve announcements',
    },

    /**
     * ADMIN REPORTS
     */
    ADMIN_GET_REPORTS_OVERVIEW: {
      code: 500,
      message: 'Failed to retrieve platform overview report',
    },
    ADMIN_GET_REPORTS_SESSIONS: {
      code: 500,
      message: 'Failed to retrieve session report',
    },
    ADMIN_GET_REPORTS_MENTORS: {
      code: 500,
      message: 'Failed to retrieve mentor report',
    },

    /**
     * ADMIN ROLES
     */
    ADMIN_GET_ROLES: {
      code: 500,
      message: 'Failed to retrieve admin roles',
    },
    ADMIN_GET_NOTIFICATION_RECIPIENTS: {
      code: 500,
      message: 'Failed to retrieve notification recipients',
    },
    ADMIN_ADD_NOTIFICATION_RECIPIENT: {
      code: 500,
      message: 'Failed to add notification recipient',
    },
    ADMIN_REMOVE_NOTIFICATION_RECIPIENT: {
      code: 500,
      message: 'Failed to remove notification recipient',
    },
    NOTIFICATION_RECIPIENT_ALREADY_EXISTS: {
      code: 409,
      message: 'This email is already on the notification list',
    },
    NOTIFICATION_RECIPIENT_NOT_FOUND: {
      code: 404,
      message: 'Notification recipient not found',
    },
    ADMIN_GET_REACTIVATION_REQUESTS: {
      code: 500,
      message: 'Failed to retrieve reactivation requests',
    },
    ADMIN_APPROVE_MENTOR_REACTIVATION: {
      code: 500,
      message: 'Failed to reactivate mentor',
    },
    ADMIN_REJECT_MENTOR_REACTIVATION: {
      code: 500,
      message: 'Failed to reject mentor reactivation request',
    },
    REACTIVATION_REQUEST_NOT_PENDING: {
      code: 409,
      message: 'This mentor has no pending reactivation request',
    },
    GET_ACTIVATION_REQUEST: {
      code: 500,
      message: 'Failed to retrieve activation request',
    },

    /**
     * ADMIN MENTOR MANAGEMENT
     */
    ADMIN_GET_MENTORS: {
      code: 500,
      message: 'Failed to retrieve mentor list',
    },
    ADMIN_GET_MENTOR: {
      code: 500,
      message: 'Failed to retrieve mentor profile',
    },
    ADMIN_APPROVE_MENTOR: {
      code: 500,
      message: 'Failed to approve mentor account',
    },
    ADMIN_REJECT_MENTOR: {
      code: 500,
      message: 'Failed to reject mentor account',
    },
    ADMIN_DEACTIVATE_MENTOR: {
      code: 500,
      message: 'Failed to deactivate mentor account',
    },
    ADMIN_GET_MENTOR_REJECTION_LOG: {
      code: 500,
      message: 'Failed to retrieve mentor rejection log',
    },
    ADMIN_GET_MENTOR_DEACTIVATION_FEEDBACK: {
      code: 500,
      message: 'Failed to retrieve mentor deactivation feedback',
    },
    NOT_A_MENTOR: {
      code: 400,
      message: 'Target user is not a mentor',
    },
    MENTOR_REJECTION_LOG_NOT_FOUND: {
      code: 404,
      message: 'No rejection record found for this mentor',
    },
    MENTOR_INVALID_STATUS_FOR_APPROVE: {
      code: 400,
      message: 'Mentor account must be in pending_review status to be approved',
    },
    MENTOR_INVALID_STATUS_FOR_REJECT: {
      code: 400,
      message: 'Mentor account must be in pending_review status to be rejected',
    },
    MENTOR_INVALID_STATUS_FOR_DEACTIVATE: {
      code: 400,
      message: 'Mentor account must be approved to be deactivated',
    },
    MENTOR_PROFILE_NOT_FOUND: {
      code: 404,
      message: 'Mentor profile not found',
    },
    MENTOR_INVALID_STATUS_FOR_FEATURE: {
      code: 409,
      message: 'Only approved mentors with a complete profile can be featured',
    },
    ADMIN_SET_MENTOR_FEATURED: {
      code: 500,
      message: 'Failed to update mentor featured status',
    },
    PUBLIC_GET_FEATURED_MENTORS: {
      code: 500,
      message: 'Failed to retrieve featured mentors',
    },
    CREATE_INQUIRY: {
      code: 500,
      message: 'Failed to submit your inquiry. Please try again later.',
    },
    ADMIN_GET_INQUIRIES: {
      code: 500,
      message: 'Failed to retrieve inquiries',
    },
    // User-facing reCAPTCHA copy deliberately does not mention the score or
    // threshold — that would tell an attacker exactly what to tune against.
    RECAPTCHA_FAILED: {
      code: 400,
      message: 'Could not verify that you are human. Please try again.',
    },
    RECAPTCHA_UNAVAILABLE: {
      code: 502,
      message: 'Verification service is unavailable. Please try again shortly.',
    },
    RECAPTCHA_NOT_CONFIGURED: {
      code: 500,
      message: 'Verification is not configured on this server.',
    },
    GET_MY_BADGES: { code: 500, message: 'Failed to retrieve achievements' },
    UPDATE_FEATURED_BADGES: { code: 500, message: 'Failed to update featured badges' },
    ADMIN_GET_BADGES: { code: 500, message: 'Failed to retrieve badges' },
    ADMIN_UPDATE_BADGE: { code: 500, message: 'Failed to update badge' },
    ADMIN_AWARD_BADGE: { code: 500, message: 'Failed to award badge' },
    ADMIN_EVALUATE_BADGES: { code: 500, message: 'Failed to re-evaluate badge progress' },
    BADGE_NOT_FOUND: { code: 404, message: 'Badge not found' },
    BADGE_NOT_UNLOCKED: { code: 400, message: 'Only badges you have unlocked can be featured' },
    BADGE_NOT_SPECIAL: { code: 400, message: 'Only active special badges can be awarded by an admin' },
    BADGE_ALREADY_AWARDED: { code: 409, message: 'This user already has this badge' },
    BADGE_REQUIREMENT_UNSUPPORTED: {
      code: 400,
      message: 'This requirement type cannot be tracked yet, so the badge cannot be enabled',
    },
  },
};

export const SWAGGER_DOCUMENTATION = {
  // ─── Auth ────────────────────────────────────────────────────────────────

  REGISTER_MENTEE: {
    summary: 'Register a new mentee account',
    description: `
Creates a new mentee user account in Supabase and the local database.

**Flow:**
1. Validates that email and phone number are not already registered.
2. Creates the Supabase auth user (sends a confirmation email automatically).
3. Creates the local \`User\` record with role \`mentee\` and status \`pending_approval\`.
4. Logs the registration event.

**After registration:**
- The user must confirm their email before they can sign in.
- Use \`POST /auth/resend-confirmation-link\` if the email is not received.

**Password rules:** minimum 8 characters, must include uppercase, lowercase, number, and symbol (e.g. \`Password@123\`).
`,
    bodyExample: {
      firstName: 'Jane',
      lastName: 'Dela Cruz',
      email: 'jane.delacruz@example.com',
      password: 'Password@123',
      confirmPassword: 'Password@123',
      phoneNumber: '+639171234567',
      country: 'Philippines',
      language: 'English',
      timezone: 'Asia/Manila',
    },
  },

  REGISTER_MENTOR: {
    summary: 'Register a new mentor account',
    description: `
Creates a new mentor user account. Accepts \`multipart/form-data\` because mentor registration includes file uploads.

**Flow:**
1. Validates email and phone uniqueness.
2. Creates the Supabase auth user (confirmation email sent automatically).
3. Creates the local \`User\` record with role \`mentor\` and status \`pending_review\`.
4. Uploads any provided supporting documents (PDF, PNG, JPEG) to Supabase Storage.
5. Logs the registration event.

**File fields:**
- \`files\` — supporting documents (PDF, PNG, JPEG; max 10 MB each; up to 5 files). Required for mentor verification.

**After registration:**
- Account enters \`pending_review\` state until an admin approves it.
- The mentor must also confirm their email.
`,
    bodyExample: {
      firstName: 'Carlos',
      lastName: 'Reyes',
      email: 'carlos.reyes@example.com',
      password: 'Password@123',
      confirmPassword: 'Password@123',
      phoneNumber: '+639281234567',
      country: 'Philippines',
      language: 'English',
      timezone: 'Asia/Manila',
      yearsOfExperience: 7,
      areasOfExpertise: '["Web Development", "System Design"]',
      linkedInUrl: 'https://linkedin.com/in/carlosreyes',
    },
  },

  LOGIN: {
    summary: 'Sign in with email and password',
    description: `
Authenticates a user with email and password via Supabase.

**Returns:** a JWT access token on success. Store this token and send it as \`Authorization: Bearer <token>\` on all protected requests.

**Rate limiting:** failed attempts are counted per email over a rolling 24-hour window. Mentees and mentors are locked out for 24 hours after 5 failures. Admin accounts escalate instead — 5 failures locks for 15 minutes, 10 for 1 hour, 15 for 24 hours — so a mistyped admin password does not cost a full day. The lockout is measured from the most recent failure, and the \`429\` message states how long is left. A successful sign-in or a completed password reset clears the counter, so resetting the password restores access immediately without waiting out the lockout.

**Possible failures:**
- \`401\` — wrong email or password.
- \`403\` — email address not yet confirmed.
- \`429\` — too many failed login attempts.
`,
    bodyExample: {
      email: 'jane.delacruz@example.com',
      password: 'Password@123',
    },
  },

  SIGNIN_GOOGLE: {
    summary: 'Sign in with Google',
    description: `
Exchanges a Google ID token for a Gurokonekt session.

**Flow:**
1. The frontend shows the Google Identity Services button and receives an ID token (\`credential\`).
2. Send that token here. If the button was given a nonce, send the same raw nonce too.
3. Supabase verifies the token and links it to the existing account with the same email.
4. Existing account: the response has the same shape as \`POST /auth/login\`: \`{ user, session }\`.
5. New Google account: the response is \`{ registrationRequired: true, registration, prefill }\`. Finish with
   \`POST /auth/register-mentee/google\` or \`POST /auth/register-mentor/google\`, passing the \`registration\` tokens.

**Who can use it:** mentees and mentors. Admin accounts get \`403\` and must use email and password.
`,
    bodyExample: {
      idToken: 'eyJhbGciOiJSUzI1NiIsImtpZCI6Ij...',
    },
  },

  PASSKEY_REGISTRATION_OPTIONS: {
    summary: 'Start adding a passkey',
    description: `
Returns WebAuthn registration options for the signed-in user. Pass them to the browser's passkey prompt
(e.g. \`startRegistration({ optionsJSON })\` from @simplewebauthn/browser), then send the result to
\`POST /auth/passkeys/registration/verify\` within 5 minutes.

Passkeys are discoverable (resident keys) and require user verification (biometrics, PIN or device lock), so
they can later be used to sign in without typing an email. Passkeys the user already has are excluded, so the
same authenticator can't be added twice. Admin accounts get \`403\`.
`,
  },

  PASSKEY_REGISTRATION_VERIFY: {
    summary: 'Finish adding a passkey',
    description: `
Verifies the browser's WebAuthn registration response against the challenge issued by
\`POST /auth/passkeys/registration/options\` and saves the passkey. Only the public key is stored; the private
key never leaves the user's device or password manager. Each challenge works once.
`,
    bodyExample: {
      response: { id: 'base64url-credential-id', rawId: 'base64url-credential-id', type: 'public-key', response: {} },
      name: 'Chrome on Windows',
    },
  },

  PASSKEYS_LIST: {
    summary: "List the signed-in user's passkeys",
    description: `
Returns the signed-in user's passkeys, newest first: name, type (synced or single device), when each was added
and last used. Key material is never returned. Only the caller's own passkeys are ever listed.
`,
  },

  PASSKEY_RENAME: {
    summary: 'Rename a passkey',
    description: `
Changes the label of one of the signed-in user's passkeys. Another user's passkey ID returns \`404\`.
`,
    bodyExample: { name: 'Work laptop' },
  },

  PASSKEY_REMOVE: {
    summary: 'Remove a passkey',
    description: `
Deletes one of the signed-in user's passkeys; it stops working for sign-in immediately.

**Requires a recent sign-in:** the session must come from a sign-in within the last 10 minutes (Supabase's
\`amr\` claim, which token refreshes don't change). Otherwise the API returns \`403\` with
\`data.reauthRequired: true\` and the user signs in again first. Another user's passkey ID returns \`404\`.
`,
  },

  SIGN_IN_METHODS_LIST: {
    summary: "The signed-in user's sign-in methods",
    description: `
Which ways the signed-in user can sign in: password, Google (with the connected Google email) and how many passkeys.
`,
  },

  GOOGLE_CONNECT: {
    summary: 'Connect Google to my account',
    description: `
Links a Google account to the signed-in user, so "Continue with Google" signs them in. Send a Google ID token from the
Google Sign-In button, plus the user's refresh token (Supabase only lets users link identities to their own session).
The response includes the user's current tokens, which replace the stored ones.

**Requires a sign-in from the last 10 minutes** (\`403\` with \`data.reauthRequired: true\` otherwise). A Google account
already connected to someone else returns \`409\`. Needs "Allow manual linking" enabled in Supabase.
`,
  },

  GOOGLE_DISCONNECT: {
    summary: 'Disconnect Google from my account',
    description: `
Unlinks Google from the signed-in user. Only allowed when the account also has a password, so the user can still sign
in. Same recent sign-in rule and refresh token as connecting; the response includes the user's current tokens.
`,
  },

  PASSKEY_AUTHENTICATION_OPTIONS: {
    summary: 'Start signing in with a passkey',
    description: `
Public. Returns WebAuthn authentication options with a one-time challenge (valid 5 minutes). No email is needed:
the browser lets the person pick one of their passkeys for this site. Pass the options to
\`startAuthentication({ optionsJSON })\` from @simplewebauthn/browser, then send the result to
\`POST /auth/passkeys/authentication/verify\`.
`,
  },

  PASSKEY_AUTHENTICATION_VERIFY: {
    summary: 'Finish signing in with a passkey',
    description: `
Public. Verifies the browser's passkey response against the challenge and the saved public key, then signs the
person in. The response has the same shape as \`POST /auth/login\`: \`{ user, session }\`.

Every failure (unknown passkey, wrong signature, expired or reused challenge) returns the same \`401\`, so nothing
is revealed about which passkeys or accounts exist. Pending or rejected mentors and blocked accounts get \`403\`
with the same messages as password login.
`,
    bodyExample: {
      response: { id: 'base64url-credential-id', rawId: 'base64url-credential-id', type: 'public-key', response: {} },
    },
  },

  REGISTER_MENTEE_GOOGLE: {
    summary: 'Register a mentee with Google',
    description: `
Creates a mentee account for a Google account that \`POST /auth/signin/google\` reported as new.

The email comes from the verified Google account and there is no password. Every other mentee field is
required as in \`POST /auth/register-mentee\`. No email confirmation is needed: the response includes a
session, the same shape as \`POST /auth/login\`. The Google profile photo, if any, becomes the avatar.
`,
  },

  REGISTER_MENTOR_GOOGLE: {
    summary: 'Register a mentor with Google',
    description: `
Creates a mentor application for a Google account that \`POST /auth/signin/google\` reported as new.

Same fields and documents as \`POST /auth/register-mentor\`, minus email and password. The account starts as
\`pending_approval\` and goes through the normal admin review; no session is returned. The Google profile photo,
if any, becomes the avatar.
`,
  },

  RESEND_CONFIRMATION: {
    summary: 'Resend email confirmation link',
    description: `
Resends the confirmation email for a pending user registration.

**Rate limiting:** maximum 3 resend attempts per day with a minimum 60-second interval between requests.

**Use case:** call this when the user did not receive the confirmation email after \`POST /auth/register-mentee\` or \`POST /auth/register-mentor\`.

**\`type\` field:** use \`signup\` for new account confirmation.
`,
    bodyExample: {
      email: 'jane.delacruz@example.com',
      type: 'signup',
    },
  },

  UPDATE_PASSWORD: {
    summary: 'Update password for an authenticated user',
    description: `
Changes the password for an already authenticated user who knows their current password.

**Use this endpoint when:** the user is logged in and wants to change their password from account settings.

**Use \`POST /auth/forgot-password\` instead when:** the user has forgotten their current password.

**Rate limiting:** maximum 3 incorrect current-password attempts per day. Returns \`429\` if exceeded.
`,
    bodyExample: {
      userId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
      currentPassword: 'OldPassword@123',
      newPassword: 'NewPassword@456',
      confirmPassword: 'NewPassword@456',
    },
  },

  VERIFY_PASSWORD_CHANGE: {
    summary: 'Confirm password change with email PIN (step 2 of 2)',
    description: `
Second step of the password change flow for authenticated users.

**Step sequence:**
1. \`POST /auth/update-password\` — verify current password, send PIN to email.
2. **\`POST /auth/update-password/verify\`** ← you are here — submit PIN + new password to apply the change.

**The PIN expires after 15 minutes.** If expired, restart from \`POST /auth/update-password\`.

**\`newPassword\` must exactly match the password submitted in step 1** — it is re-verified against the stored hash to prevent tampering.
`,
    bodyExample: {
      userId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
      pin: '482910',
      newPassword: 'NewPassword@456',
    },
  },

  FORGOT_PASSWORD: {
    summary: 'Request a password reset link via email',
    description: `
Sends a password reset email to the given address if an account exists for it.

**Flow after this call:**
1. User receives an email with a reset link.
2. Supabase redirects the user to the reset-password page with a recovery token.
3. User submits the recovery token and new password to \`POST /auth/complete-password-reset\`.
4. The token is validated and the password is updated in Supabase and the local database.

**Note:** the endpoint always returns \`200\` regardless of whether the email exists (prevents user enumeration).
`,
    bodyExample: {
      email: 'jane.delacruz@example.com',
    },
  },

  RESET_PASSWORD: {
    summary: 'Submit new password after clicking reset link (step 2 of 3)',
    description: `
Second step of the password reset flow. Validates the new password and sends a 6-digit PIN to the user's email for final confirmation.

**Step sequence:**
1. \`POST /auth/forgot-password\` — sends reset link.
2. **\`POST /auth/reset-password\`** ← you are here — submits new password, sends PIN.
3. \`POST /auth/verify-reset-pin\` — verifies PIN, applies the password change.
`,
    bodyExample: {
      email: 'jane.delacruz@example.com',
      newPassword: 'NewPassword@456',
      confirmPassword: 'NewPassword@456',
    },
  },

  VERIFY_RESET_PIN: {
    summary: 'Verify PIN and finalise password reset (step 3 of 3)',
    description: `
Final step of the password reset flow. Validates the 6-digit PIN sent by \`POST /auth/reset-password\` and applies the password change in Supabase.

**The PIN expires after a short window.** If it is expired, restart from \`POST /auth/forgot-password\`.
`,
    bodyExample: {
      email: 'jane.delacruz@example.com',
      pin: '482910',
      newPassword: 'NewPassword@456',
      confirmPassword: 'NewPassword@456',
    },
  },

  // ─── User ─────────────────────────────────────────────────────────────────

  VERIFY_DEACTIVATION_TOKEN: {
    summary: 'Verify deactivation token from email link (public)',
    description: `
Validates the one-time deactivation token that was emailed to the user when they initiated account deactivation via \`POST /user/:userId/deactivate/initiate\`.

**This endpoint is public** — no JWT required. It is called by the frontend when the user clicks the confirmation link in the email.

**On success:** returns \`200\` confirming the token is valid. The frontend should then prompt the user for deactivation feedback and call \`POST /user/:userId/deactivate/feedback\` to finalise.

**On failure:** returns \`400\` if the token is invalid or expired.
`,
    bodyExample: {
      token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
    },
  },

  GET_USER_PROFILE: {
    summary: 'Get user profile by ID',
    description: `
Returns the full profile of a user including their role-specific sub-profile (MenteeProfile or MentorProfile), avatar, and account metadata.

**This endpoint is public** — no JWT required. Use it to display any user's profile page.

**Response \`data\`** shape varies by role:
- **Mentee:** includes \`menteeProfile\` with bio, learning goals, areas of interest, availability.
- **Mentor:** includes \`mentorProfile\` with bio, expertise, skills, session rate, years of experience, availability, documents.
`,
  },

  GET_USER_DASHBOARD: {
    summary: 'Get dashboard data (role-based)',
    description: `
Returns dashboard data for the authenticated user. The shape of the response \`data\` field differs by role:

- **Mentor dashboard:** upcoming bookings, total sessions, pending requests, earnings summary.
- **Mentee dashboard:** upcoming sessions, booking history, recommended mentors.

**Access rules:**
- Mentors must have status \`approved\` and a complete profile; otherwise returns \`403\`.
- Mentees must have role \`mentee\`; otherwise returns \`403\`.
- The \`userId\` path param must match the authenticated user's JWT.
`,
  },

  GET_BOOKING_OVERVIEW: {
    summary: 'Get mentee booking summary',
    description: `
Returns a counts summary of the authenticated mentee's bookings broken down by status: total, upcoming (approved future sessions), completed, and pending.

**Access:** mentee role only. Returns \`403\` if the user is not a mentee.
`,
  },

  INITIATE_DEACTIVATION: {
    summary:
      'Initiate account deactivation — verifies password and sends confirmation email',
    description: `
Step 1 of the account deactivation flow for mentee accounts.

**Flow:**
1. Verifies the supplied password against the current account.
2. Generates a one-time deactivation token and emails it to the user.
3. Frontend polls for the user to click the email link (which calls \`POST /user/deactivate/verify\`).
4. After token verification, user submits feedback via \`POST /user/:userId/deactivate/feedback\`.

**Access:** JWT required; mentee role only. Returns \`403\` for mentor/admin accounts.
`,
    bodyExample: {
      password: 'CurrentPassword@123',
    },
  },

  DEACTIVATION_FEEDBACK: {
    summary: 'Submit deactivation feedback and finalise account deactivation',
    description: `
Final step of the account deactivation flow. Validates the deactivation token (from the email link) one more time, records the user's reason for leaving, and marks the account as \`inactive\`.

**No sign-in required:** the emailed token proves ownership, so the link works on any device.

**After this call:** the user can still sign in, but only reaches the reactivation page. Mentees reactivate instantly; mentors need admin approval. If the account stays inactive for 30 days (with no pending mentor request), it is automatically marked \`deleted\`.
`,
    bodyExample: {
      token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
      reason:
        'I found a mentor outside the platform and no longer need the service.',
    },
  },

  UPDATE_USER_PROFILE: {
    summary: 'Update User Profile (Mentor or Mentee)',
    description: `
Creates or updates the profile of a user. Must be sent as \`multipart/form-data\`.

**Behavior:**
- If user role is **Mentor**, updates/creates a \`MentorProfile\`.
- If user role is **Mentee**, updates/creates a \`MenteeProfile\`.
- Automatically sets \`isProfileComplete = true\` after a successful update.
- Logs the activity in system logs.

**File fields (optional):**
- \`avatar\` — profile picture (PNG, JPEG, JPG; max 10 MB).
- \`files\` — supporting documents for mentors (PDF, PNG, JPEG; max 10 MB each; up to 5 files).

**Mentee fields:** bio, phoneNumber, country, language, timezone, learningGoals, areasOfInterest, preferredSessionType, availability, updatedById.

**Mentor fields:** bio, phoneNumber, country, language, timezone, areasOfExpertise, yearsOfExperience, skills, sessionRate, availability, updatedById.
`,
  },

  UPDATE_USER_STATUS: {
    summary: 'Update User Account Status',
    description: `
Updates the status of a user account. Intended for admin panel use.

**Possible statuses:** \`active\`, \`inactive\`, \`pending_approval\`, \`pending_review\`, \`approved\`, \`rejected\`, \`banned\`, \`suspended\`, \`deleted\`

**\`updatedById\`** must be the UUID of the admin performing the action (used for audit logging).
`,
    bodyExample: {
      status: 'approved',
      updatedById: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    },
  },

  UPDATE_USER_ROLE: {
    summary: 'Update User Role',
    description: `
Updates the role of a user. Intended for admin panel use.

**Possible roles:** \`mentee\`, \`mentor\`, \`admin\`

**\`updatedById\`** must be the UUID of the admin performing the action (used for audit logging).

⚠️ Changing role does **not** automatically create or migrate profile records. Call the profile update endpoint after a role change if a profile needs to be initialised.
`,
    bodyExample: {
      role: 'mentor',
      updatedById: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    },
  },

  // ─── Booking ──────────────────────────────────────────────────────────────

  CREATE_REVIEW: {
    summary: 'Submit a review for a completed session (mentee only)',
    description: `
Creates the authenticated mentee's review of a completed booking.

**The mentee ID is read from the JWT** — do not send it in the body.

**Rules:**
- The booking must exist and must not be soft-deleted.
- Only the mentee on the booking may review it.
- The booking status must be \`COMPLETED\`.
- One review per booking — a second attempt returns \`409\`.

The mentor receives an in-app notification when a review is submitted.
`,
    bodyExample: {
      bookingId: 'c9d0e1f2-a3b4-5678-cdef-012345678901',
      rating: 5,
      comment: 'Very insightful session — clear, practical advice.',
    },
  },

  GET_REVIEWS: {
    summary: 'Get reviews by booking or by mentor',
    description: `
Returns reviews for **exactly one** of the following — supplying both or neither returns \`400\`:

- \`?bookingId=\` — the single review for that booking, or \`data: null\` if the mentee has not reviewed it yet. Restricted to the booking's mentee, its mentor, or an admin.
- \`?mentorId=\` — all reviews for that mentor, newest first, paginated with \`page\` and \`limit\`. Readable by any authenticated user. The response also carries \`averageRating\` (one decimal place, \`null\` when there are no reviews) and \`ratingCount\`.
`,
  },

  CREATE_BOOKING: {
    summary: 'Create a new booking request (mentee only)',
    description: `
Creates a new session booking request from the authenticated mentee to a mentor.

**The mentee ID is read from the JWT** — do not send it in the body.

**Status flow:** \`PENDING\` → \`APPROVED\` (mentor approves) or \`REJECTED\` (mentor rejects) → \`COMPLETED\` (mentor marks done).

**\`sessionDateTime\`** must be a future ISO 8601 datetime string.
`,
    bodyExample: {
      mentorId: 'b8b1f7c2-3a21-4c9b-9c3a-7e3d7a9d9a21',
      sessionDateTime: '2026-04-15T10:00:00.000Z',
      menteeNotes:
        'I would like to discuss transitioning into backend engineering.',
    },
  },

  APPROVE_BOOKING: {
    summary: 'Approve a pending booking (mentor only) — PENDING → APPROVED',
    description: `
Approves a booking that is currently in \`PENDING\` status. Only the mentor assigned to the booking can approve it.

**Requires \`sessionLink\`** — a video call or meeting URL that the mentee will use to join the session (e.g. Google Meet, Zoom).

**Status transition:** \`PENDING\` → \`APPROVED\` only. Attempting to approve a booking that is not \`PENDING\` returns \`400\`.
`,
    bodyExample: {
      sessionDateTime: '2026-04-15T10:00:00.000Z',
      sessionLink: 'https://meet.google.com/abc-defg-hij',
      mentorNotes: 'Please prepare your current resume before the session.',
    },
  },

  UPDATE_BOOKING: {
    summary: 'Update booking details (partial)',
    description: `
Partially updates a booking. All fields are optional — send only the fields you want to change.

**Access:** only the booking owner (mentee) or the assigned mentor can update it.

**Note:** to approve or reject a booking, use the dedicated \`PATCH /:id/approve\` or \`PATCH /:id/reject\` endpoints — do not use this endpoint for status transitions.
`,
    bodyExample: {
      sessionDateTime: '2026-04-20T14:00:00.000Z',
      mentorNotes: 'Please prepare your current resume before the session.',
    },
  },

  // ─── Notification ─────────────────────────────────────────────────────────

  CREATE_NOTIFICATION: {
    summary: 'Create a new notification (internal / admin use)',
    description: `
Creates a notification record and delivers it in real-time via WebSocket to the target user if they are connected.

**Real-time delivery:** the \`NotificationGateway\` (Socket.IO) emits a \`notification:created\` event to the target user's socket if online.

**\`type\` options:** \`BOOKING\`, \`SESSION\`, \`MESSAGE\`, \`ANNOUNCEMENT\`

**\`referenceId\`** is optional — pass the related resource ID (e.g. booking UUID) so the frontend can deep-link to it.
`,
    bodyExample: {
      userId: 'b8b1f7c2-3a21-4c9b-9c3a-7e3d7a9d9a21',
      title: 'Booking Approved',
      message: 'Your session with Carlos Reyes on April 15 has been approved.',
      type: 'BOOKING',
      referenceId: 'c9d0e1f2-a3b4-5678-cdef-012345678901',
    },
  },

  UPDATE_NOTIFICATION: {
    summary: 'Update a notification (status or message)',
    description: `
Updates a notification's status or message text.

**\`status\` options:** \`UNREAD\`, \`READ\`, \`DELETED\`

**Access:** only the notification's owner can update it. Returns \`403\` if the authenticated user does not own the notification.

**Tip:** to simply mark as read, use the dedicated \`PATCH /:id/read\` endpoint instead.
`,
    bodyExample: {
      status: 'READ',
    },
  },

  // ─── Search ───────────────────────────────────────────────────────────────

  GET_MENTOR_PROFILE: {
    summary: 'Get full mentor profile by mentor user ID',
    description: `
Returns the complete public profile of a single mentor including bio, areas of expertise, skills, session rate, years of experience, availability schedule, and avatar.

**Access:** JWT required. The mentor must have an \`approved\` status and a complete profile; otherwise returns \`404\`.
`,
  },

  SEARCH_MENTORS: {
    summary: 'Search and filter the mentor catalogue',
    description: `
Returns a paginated list of approved, active mentors matching the given filters.

Applies **only** the explicit filters supplied in the query string. Profile-based
personalization is not applied here — see \`GET /search/recommended\` for that.
Callers of every role receive the same result set for the same filters.

**All filters are optional and combinable.**

**Pagination:** default \`page=1\`, \`limit=10\`, maximum \`limit=50\`.

**Sorting options (\`sortBy\`):** \`newest\` | \`sessionRate\` | \`yearsExperience\` | \`name\`
`,
  },

  GET_RECOMMENDED_MENTORS: {
    summary: 'Get recommended mentors for the authenticated user',
    description: `
Returns a small, ranked set of mentors for the mentee's find-mentors page.

**Ranking:** mentors whose \`skills\` or \`areasOfExpertise\` overlap the mentee's
\`learningGoals\` or \`areasOfInterest\` come first (case-insensitive). If fewer than
\`limit\` mentors match, the remainder is topped up with the newest approved mentors.

**The result is never empty** when approved mentors exist, including for mentees with
an empty profile and for mentor/admin callers.

\`isPersonalized\` is \`true\` when at least one genuine match was found, and \`false\`
when the entire set came from the top-up. Clients use it to switch heading copy.

**Access:** JWT required.
`,
  },

  GET_SEARCH_META_SKILLS: {
    summary: 'List all distinct mentor skills',
    description: `
Returns the sorted, distinct set of \`skills\` values across approved mentors with a
complete profile. Intended to populate the skills filter dropdown.

**Access:** JWT required.
`,
  },

  GET_SEARCH_META_EXPERTISE: {
    summary: 'List all distinct mentor expertise areas',
    description: `
Returns the sorted, distinct set of \`areasOfExpertise\` values across approved mentors
with a complete profile. Intended to populate the expertise filter dropdown.

**Access:** JWT required.
`,
  },

  // ─── Mentor Downgrade ─────────────────────────────────────────────────────

  DOWNGRADE_MENTOR: {
    summary: 'Downgrade mentor account to mentee',
    description: `
Downgrades an approved mentor account to a regular mentee account.

**Behavior:**
- Requires the user's current password for identity verification before any change is made.
- Updates role → \`mentee\`, status → \`active\`.
- Clears \`isMentorApproved\` and \`isMentorProfileComplete\` flags.
- **Permanently deletes the MentorProfile record** — bio, skills, session rate, and availability are all removed.
- Sends an in-app notification and an email to the user confirming the downgrade.

**Access:** JWT required. Only the account owner or an admin can trigger this.

**Payload:**
\`\`\`json
{ "password": "CurrentPassword@123" }
\`\`\`
`,
    bodyExample: { password: 'CurrentPassword@123' },
  },

  // ─── Availability ─────────────────────────────────────────────────────────

  SET_SESSION_DURATION: {
    summary: 'Set standard session duration (minutes)',
    description: `
Sets the mentor's standard session length in minutes. This value is used to:
- Validate that availability time frames are long enough to fit at least one session.
- Compute bookable time slots shown to mentees (e.g. 60 min → 09:00–10:00, 10:00–11:00, ...).
- Enforce booking conflict range checks when a mentee schedules a session.

**Rules:**
- Minimum value is **15 minutes**.
- Changing this does NOT retroactively affect existing bookings.

**Access:** JWT required. Approved mentor or admin only.

**Payload:**
\`\`\`json
{ "sessionDurationMinutes": 60 }
\`\`\`
`,
    bodyExample: { sessionDurationMinutes: 60 },
  },

  GET_AVAILABILITY: {
    summary: 'Get mentor availability schedule and session duration',
    description: `
Returns the mentor's full weekly availability schedule together with their standard session duration.

**Response \`data\` shape:**
\`\`\`json
{
  "sessionDurationMinutes": 60,
  "availability": [
    {
      "day": "monday",
      "timeFrames": [
        { "from": "09:00", "to": "12:00" },
        { "from": "14:00", "to": "17:00" }
      ]
    }
  ]
}
\`\`\`

**Frontend usage:**
Use \`sessionDurationMinutes\` to compute individual bookable slots from each time frame.
Example: \`09:00–12:00\` with 60-min sessions → bookable slots \`09:00\`, \`10:00\`, \`11:00\`.
Filter out slots already booked before displaying to the mentee.

**Access:** JWT required. Any authenticated user can view a mentor's availability.
`,
  },

  UPDATE_AVAILABILITY: {
    summary: 'Replace the full availability schedule',
    description: `
Completely replaces the mentor's weekly availability schedule and updates the session duration in one call.

**Rules:**
- \`sessionDurationMinutes\` must be at least **15 minutes** (required).
- Each time frame's duration must be **≥ sessionDurationMinutes** (e.g. a 30-min frame is rejected if duration is 60).
- \`from\` must be earlier than \`to\` for every time frame.
- Time frames within the same day must not overlap.
- The same day must not appear more than once in the \`availability\` array.
- Days not listed are treated as unavailable.

**Day values (lowercase):** \`monday\` \`tuesday\` \`wednesday\` \`thursday\` \`friday\` \`saturday\` \`sunday\`

**Access:** JWT required. Approved mentor or admin only.

**Payload:**
\`\`\`json
{
  "sessionDurationMinutes": 60,
  "availability": [
    { "day": "monday", "timeFrames": [{ "from": "09:00", "to": "12:00" }, { "from": "14:00", "to": "17:00" }] },
    { "day": "wednesday", "timeFrames": [{ "from": "10:00", "to": "13:00" }] }
  ]
}
\`\`\`
`,
    bodyExample: {
      sessionDurationMinutes: 60,
      availability: [
        {
          day: 'monday',
          timeFrames: [
            { from: '09:00', to: '12:00' },
            { from: '14:00', to: '17:00' },
          ],
        },
        { day: 'wednesday', timeFrames: [{ from: '10:00', to: '13:00' }] },
      ],
    },
  },

  ADD_AVAILABILITY_SLOT: {
    summary: 'Append time frames to a single day',
    description: `
Adds new time frames to a specific day in the mentor's schedule. Unlike the full-replace endpoint, this **appends** to existing frames for that day instead of overwriting them.

**Rules:**
- New frames must not overlap with **existing** frames already saved for that day.
- New frames must not overlap with each other.
- Each new frame must be **≥ sessionDurationMinutes** long (uses the saved duration unless \`sessionDurationMinutes\` is provided).
- Optionally updates \`sessionDurationMinutes\` at the same time.

**Day values (lowercase):** \`monday\` \`tuesday\` \`wednesday\` \`thursday\` \`friday\` \`saturday\` \`sunday\`

**Access:** JWT required. Approved mentor or admin only.

**Payload:**
\`\`\`json
{
  "day": "monday",
  "timeFrames": [{ "from": "14:00", "to": "17:00" }],
  "sessionDurationMinutes": 60
}
\`\`\`
`,
    bodyExample: {
      day: 'monday',
      timeFrames: [{ from: '14:00', to: '17:00' }],
      sessionDurationMinutes: 60,
    },
  },

  DELETE_AVAILABILITY_SLOT: {
    summary: 'Remove a time frame or entire day from availability',
    description: `
Removes a specific time frame or an entire day from the mentor's availability schedule.

**Behavior:**
- If \`timeFrameIndex\` is provided → removes only that time frame (0-based index). If it was the last frame for that day, the day entry is also removed.
- If \`timeFrameIndex\` is omitted → removes the entire day entry.
- Returns 404 if the specified day is not in the schedule.

**Day values (lowercase):** \`monday\` \`tuesday\` \`wednesday\` \`thursday\` \`friday\` \`saturday\` \`sunday\`

**Access:** JWT required. Approved mentor or admin only.

**Payload examples:**
Remove one time frame: \`{ "day": "monday", "timeFrameIndex": 0 }\`
Remove entire day: \`{ "day": "monday" }\`
`,
    bodyExample: { day: 'monday', timeFrameIndex: 0 },
  },

  // ─── Featured mentors ─────────────────────────────────────────────────────

  GET_FEATURED_MENTORS: {
    summary: 'List featured mentors (public, no authentication)',
    description: `
Returns the mentors an admin has flagged as **featured**, for display on the public marketing site.

**This endpoint is public** — it requires no bearer token and returns only fields that are safe to expose publicly. Email, phone number, session rate, availability, documents, and internal status flags are never included.

A mentor appears here only while they are approved, active, and have a complete profile. Featuring a mentor who is later deactivated or rejected removes them from this response automatically; the flag itself is left untouched so they reappear if reinstated.

Results are ordered by most recently featured first.

**Query parameters:**
- \`limit\` (optional) — number of mentors to return. Default \`12\`, maximum \`50\`.

**Response \`data\` shape:**
\`\`\`json
[
  {
    "id": "b8b1f7c2-3a21-4c9b-9c3a-7e3d7a9d9a21",
    "firstName": "Maria",
    "lastName": "Santos",
    "title": "Senior Software Engineer",
    "bio": "Ten years building distributed systems.",
    "areasOfExpertise": ["Software Engineering"],
    "skills": ["TypeScript", "Kubernetes"],
    "avatarUrl": "https://…/avatar.png",
    "averageRating": 4.8,
    "ratingCount": 27
  }
]
\`\`\`

\`averageRating\` is the mean of all mentee ratings rounded to one decimal, or \`null\` when the mentor has no reviews yet.

An empty featured set is a **200 with an empty array**, not a 404.
`,
  },

  ADMIN_SET_MENTOR_FEATURED: {
    summary: 'Mark a mentor as featured or remove them from the featured list',
    description: `
Toggles whether a mentor appears in the public Featured Mentors section. Admin only.

**Rules:**
- Featuring requires the mentor to be **approved**, **active**, and to have a **complete profile**. Any other state returns \`409\`.
- Un-featuring is always allowed, so a mentor can be retracted regardless of their current status.
- Setting \`isFeatured: true\` stamps \`featuredAt\`, which drives the public ordering. Setting it to \`false\` clears it.

The action is written to the audit log as \`admin_feature_mentor\` or \`admin_unfeature_mentor\`. No email or notification is sent — featuring is internal merchandising, not an account-status change.

**Payload:**
\`\`\`json
{ "isFeatured": true }
\`\`\`
`,
    bodyExample: { isFeatured: true },
  },

  // ─── Inquiries ────────────────────────────────────────────────────────────

  CREATE_INQUIRY: {
    summary: 'Submit a contact inquiry (public, no authentication)',
    description: `
Accepts a submission from the "Questions About GuroKonekt" form on the marketing site.

**This endpoint is public** — no bearer token is required.

Every request must carry a Google reCAPTCHA v3 token in \`recaptchaToken\`. The token is verified server-side against Google before anything is stored, and is never persisted. Submissions that fail verification are rejected with \`400\`; if the verification service itself cannot be reached the request is rejected with \`502\` rather than being allowed through.

The payload is validated **before** the token is verified, so a malformed body never costs an outbound verification call.

**Payload:**
\`\`\`json
{
  "email": "maria@example.com",
  "fullName": "Maria Santos",
  "topic": "Becoming a mentor",
  "message": "I would like to know how to apply as a mentor.",
  "recaptchaToken": "03AGdBq26…"
}
\`\`\`

**Response \`data\` shape:**
\`\`\`json
{ "id": "b8b1f7c2-…", "createdAt": "2026-08-03T14:25:37.000Z" }
\`\`\`

Only the identifier and timestamp are returned — the submitted content is not echoed back.
`,
    bodyExample: {
      email: 'maria@example.com',
      fullName: 'Maria Santos',
      topic: 'Becoming a mentor',
      message: 'I would like to know how to apply as a mentor.',
      recaptchaToken: '03AGdBq26…',
    },
  },

  ADMIN_GET_INQUIRIES: {
    summary: 'List contact inquiries with pagination, sorting and filtering',
    description: `
Returns submissions from the public contact form, newest first by default. Admin only.

**Query parameters:**
- \`page\` (default \`1\`), \`limit\` (default \`20\`, max \`100\`)
- \`sortBy\` — \`createdAt\` | \`fullName\` | \`email\` | \`topic\` (default \`createdAt\`)
- \`sortOrder\` — \`asc\` | \`desc\` (default \`desc\`)
- \`search\` — case-insensitive match across full name, email, and subject
- \`dateFrom\` / \`dateTo\` — ISO dates bounding \`createdAt\`

**Response \`data\` shape:**
\`\`\`json
{
  "data": [
    {
      "id": "b8b1f7c2-…",
      "fullName": "Maria Santos",
      "email": "maria@example.com",
      "topic": "Becoming a mentor",
      "message": "I would like to know how to apply as a mentor.",
      "createdAt": "2026-08-03T14:25:37.000Z"
    }
  ],
  "total": 1,
  "page": 1,
  "limit": 20,
  "totalPages": 1
}
\`\`\`

An empty result is a **200 with an empty array**, not a 404.
`,
  },

  // ─── Field-level helpers ──────────────────────────────────────────────────

  PHONE_NUMBER: {
    example: '+639123456789',
    description:
      'Mobile number in E.164 international format. Must start with "+" followed by country code and subscriber number (no spaces or dashes).',
  },
  MENTEE_BIO: {
    example:
      'I am a software engineer with 5 years of experience. I am passionate about building software that makes people life easier.',
    description: 'Bio of the mentee. Must be at least 10 characters long.',
  },
  COUNTRY: {
    example: 'US',
    description:
      'Country of the mentee. Must be a valid ISO 3166-1 alpha-2 country code.',
  },
  LANGUAGE: {
    example: 'en',
    description:
      'Language of the mentee. Must be a valid ISO 639-1 language code.',
  },
  TIMEZONE: {
    example: 'Asia/Manila',
    description:
      'IANA timezone identifier (e.g., "Asia/Manila", "America/New_York"). Used for scheduling and time-based features.',
  },
  UPDATED_BY_ID: {
    description: 'UUID of the user performing the update',
    example: 'b8b1f7c2-3a21-4c9b-9c3a-7e3d7a9d9a21',
  },
};

export const REDIRECT_LINKS = {
  DEFAULT: 'localhost:4200',
  ADMIN_DASHBOARD: '/admin/dashboard',
  RESET_PASSWORD: '/reset-password',
  DEACTIVATE_ACCOUNT: '/deactivate',
  PASSWORD_CHANGE_VERIFY: '/update-password/verify',
  VERIFY_EMAIL: '/verify-email',
};

export const RESEND_EMAIL_CONFIRMATION = {
  MAX_ATTEMPTS_PER_DAY: 3,
  MIN_INTERVAL_SECONDS: 60,
};

export const SIGN_IN_WITH_PASSWORD = {
  MAX_ATTEMPTS_PER_DAY: 3,
};

export const UPDATE_PASSWORD = {
  MAX_INCORRECT_ATTEMPTS_PER_DAY: 3,
};

export const BUCKET_NAMES = {
  AVATARS: 'avatars',
  MENTOR_DOCUMENTS: 'mentor_documents',
  MENTEE_DOCUMENTS: 'mentee_documents',
};

export const DOCUMENTS_ALLOWED_TYPES = ['application/pdf'];

export const IMAGES_ALLOWED_TYPES = ['image/jpeg', 'image/jpg', 'image/png'];

export const REGEX = {
  PASSWORD: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*]).{8,}$/,
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  PHONE: /^\+\d{10,15}$/,
};
