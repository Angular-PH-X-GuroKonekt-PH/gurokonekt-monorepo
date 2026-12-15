/**
 * Verification-document rules now live in @gurokonekt/utils (shared with mobile).
 * `validateDocumentFile` accepts a browser `File` (any `{ name, size, type }`).
 */
export {
  ALLOWED_DOCUMENT_TYPES,
  ALLOWED_DOCUMENT_EXTENSIONS,
  ALLOWED_DOCUMENT_ACCEPT,
  DOCUMENT_TYPE_ERROR,
  isAllowedDocumentType,
  validateDocumentFile,
} from '@gurokonekt/utils';
export type { DocumentValidationResult } from '@gurokonekt/utils';
