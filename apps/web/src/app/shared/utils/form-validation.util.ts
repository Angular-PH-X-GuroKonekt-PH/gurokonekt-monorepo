import { FormGroup, ValidationErrors } from '@angular/forms';
import { mapValidationErrorToMessage } from '@gurokonekt/utils';

/**
 * Helper class for form validation and error handling
 */
export function hasError(form: FormGroup, fieldName: string): boolean {
  const control = form.get(fieldName);
  return !!(control?.invalid && control?.touched);
}

  /**
   * Get formatted error message for a form field
   */
export function getFormErrorMessage(form: FormGroup, fieldName: string): string {
  const control = form.get(fieldName);
  if (!control?.touched || !control?.errors) {
    return '';
  }

  return mapErrorToMessage(fieldName, control.errors);
}

/**
 * Map validation errors to user-friendly messages. The mapping lives in
 * @gurokonekt/utils so the mobile app shows the same text.
 * @param fieldName The name of the form field
 * @param errors ValidationErrors object from Angular forms
 * @returns User-friendly error message string
 */
export function mapErrorToMessage(fieldName: string, errors: ValidationErrors): string {
  return mapValidationErrorToMessage(fieldName, errors);
}

  /**
   * Mark all form fields as touched to trigger validation display
   */
export function markAllFieldsTouched(form: FormGroup): void {
  form.markAllAsTouched();
}

  /**
   * Reset form validation state
   */
export function resetValidationState(form: FormGroup): void {
  form.markAsUntouched();
  form.markAsPristine();
}