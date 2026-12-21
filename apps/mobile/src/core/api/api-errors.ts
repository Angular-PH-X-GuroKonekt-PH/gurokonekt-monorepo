/** Normalised API failure. `status` is 0 when the server could not be reached. */
export interface ApiError {
  status: number;
  /** Message from the API body, when there is one. */
  serverMessage?: string;
  errorCode?: string;
  /** The API body's `data`, e.g. `{ reauthRequired: true }` on a 403. */
  data?: any;
}

export function isApiError(value: unknown): value is ApiError {
  return typeof value === 'object' && value !== null && 'status' in value;
}

export const SESSION_EXPIRED_CODE = 'SESSION_EXPIRED';
export const SESSION_EXPIRED_MESSAGE = 'Your session has expired. Please log in again.';

/**
 * Transport-level messages ("Cannot GET /api/...", "Http failure ...") leak
 * internal URLs and mean nothing to a user (web http-error.util.ts).
 */
const TECHNICAL_MESSAGE_PATTERNS = [/^Cannot (GET|POST|PUT|PATCH|DELETE|HEAD|OPTIONS)\b/i, /^Http failure/i];

function sanitize(message?: string): string | undefined {
  if (!message) return undefined;
  return TECHNICAL_MESSAGE_PATTERNS.some((pattern) => pattern.test(message)) ? undefined : message;
}

/** Port of the web getErrorMessage / mapStatusToMessage for authenticated calls. */
export function getErrorMessage(error: unknown): string {
  if (!isApiError(error)) {
    return sanitize((error as { message?: string })?.message) ?? 'An unexpected error occurred. Please try again.';
  }
  const { status, errorCode } = error as ApiError;
  const serverMessage = sanitize((error as ApiError).serverMessage);

  if (status === 401) return SESSION_EXPIRED_MESSAGE;
  if (errorCode === SESSION_EXPIRED_CODE) return SESSION_EXPIRED_MESSAGE;

  switch (status) {
    case 0:
      return 'We could not reach the server. Check your connection and try again.';
    case 400:
      return serverMessage || 'Please check your information and try again.';
    case 403:
      return 'Access denied. Please check your permissions.';
    case 404:
      return serverMessage || 'We could not find what you were looking for. Please try again later.';
    case 409:
      return serverMessage || 'An account with this email already exists. Please try logging in instead.';
    case 422:
      return 'Validation failed. Please check your inputs and try again.';
    case 429:
      return serverMessage || 'Too many requests. Please wait a moment before trying again.';
    case 500:
      return 'Server error. Please try again in a few moments.';
    case 503:
      return 'Service temporarily unavailable. Please try again later.';
    default:
      return serverMessage || 'An unexpected error occurred. Please try again.';
  }
}

export function isSessionExpiredError(error: unknown): boolean {
  return isApiError(error) && ((error as ApiError).errorCode === SESSION_EXPIRED_CODE || (error as ApiError).status === 401);
}
