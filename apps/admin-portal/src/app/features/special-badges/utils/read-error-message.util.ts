import { HttpErrorResponse } from '@angular/common/http';

export function readErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof HttpErrorResponse) {
    const body = error.error;
    if (isMessage(body)) {
      return body.message;
    }
    return fallback;
  }

  if (isMessage(error)) {
    return error.message;
  }

  return fallback;
}

function isMessage(value: unknown): value is { message: string } {
  return (
    !!value &&
    typeof value === 'object' &&
    'message' in value &&
    typeof value.message === 'string' &&
    value.message.length > 0
  );
}
