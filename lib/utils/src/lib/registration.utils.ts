/**
 * Framework-agnostic registration rules shared by the web and mobile apps:
 * validation patterns and messages, phone normalisation, expertise
 * suggestions and verification-document checks.
 *
 * Moved from apps/web/src/app/shared so both clients validate the same way.
 */

// ---------------------------------------------------------------------------
// Validation patterns & messages
// ---------------------------------------------------------------------------

export const VALIDATION_PATTERNS = {
  /**
   * Password pattern - requires at least 8 characters with:
   * - At least one lowercase letter
   * - At least one uppercase letter
   * - At least one number
   * - At least one special character (!@#$%^&*)
   * Matches API requirement
   */
  PASSWORD: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*]).{8,}$/,

  /**
   * Email pattern - basic email validation
   */
  EMAIL: /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/,

  /**
   * Phone number pattern - accepts international and local formats
   * Accepts: +639123456789 or 09123456789 or 9123456789
   * Will be formatted to E.164 before API submission
   */
  PHONE: /^[+]?\d{9,15}$/,
  NAME: /^[a-zA-Z\s\-']+$/,

  /**
   * LinkedIn URL pattern
   */
  LINKEDIN_URL: /^https:\/\/(www\.)?linkedin\.com\/in\/[a-zA-Z0-9-]+\/?$/,

  /**
   * Strong password pattern (more restrictive)
   * Requires: 8-20 chars, uppercase, lowercase, number, special char
   */
  STRONG_PASSWORD:
    /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,20}$/,

  /**
   * Username pattern - alphanumeric with underscores and hyphens
   */
  USERNAME: /^[a-zA-Z0-9_-]{3,20}$/,

  /**
   * URL pattern - basic URL validation
   */
  URL: /^https?:\/\/(www\.)?[-a-zA-Z0-9@:%._+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_+.~#?&//=]*)$/,
} as const;

/**
 * Validation error messages corresponding to patterns
 */
export const VALIDATION_MESSAGES = {
  PASSWORD:
    'Password must be at least 8 characters with uppercase, number & special character',
  EMAIL: 'Please enter a valid email address',
  PHONE: 'Please enter a valid phone number',
  NAME: 'Name can only contain letters, spaces, hyphens, and apostrophes',
  LINKEDIN_URL: 'Please enter a valid LinkedIn profile URL',
  STRONG_PASSWORD:
    'Password must be 8-20 characters with uppercase, lowercase, number & special character',
  USERNAME:
    'Username must be 3-20 characters with letters, numbers, underscores, or hyphens',
  URL: 'Please enter a valid URL',
} as const;

/** Registration-specific limits (subset of the web VALIDATION_CONSTRAINTS). */
export const REGISTRATION_LIMITS = {
  NAME_MIN_LENGTH: 2,
  PASSWORD_MIN_LENGTH: 8,
  MIN_EXPERIENCE: 1,
  MAX_EXPERIENCE: 60,
  MIN_EXPERTISE_AREAS: 1,
  MAX_EXPERTISE_AREAS: 10,
  MAX_FILE_SIZE_MB: 10,
} as const;

/** Validation errors keyed by error name, e.g. Angular's `ValidationErrors`. */
export type ValidationErrorMap = Record<string, any>;

const FIELD_DISPLAY_NAMES: Record<string, string> = {
  firstName: 'First name',
  lastName: 'Last name',
  email: 'Email address',
  password: 'Password',
  confirmPassword: 'Confirm password',
  phoneNumber: 'Phone number',
  country: 'Country',
  timezone: 'Timezone',
  language: 'Language',
  yearsOfExperience: 'Years of experience',
  linkedInUrl: 'LinkedIn URL',
  bio: 'Bio',
  areasOfExpertise: 'Areas of expertise',
  verificationFiles: 'Verification files',
  acceptTerms: 'Terms and conditions',
};

function getFieldDisplayName(fieldName: string): string {
  return FIELD_DISPLAY_NAMES[fieldName] || fieldName;
}

function getPatternErrorMessage(fieldName: string): string {
  switch (fieldName) {
    case 'password':
      return VALIDATION_MESSAGES.PASSWORD;
    case 'phoneNumber':
      return VALIDATION_MESSAGES.PHONE;
    case 'linkedInUrl':
      return VALIDATION_MESSAGES.LINKEDIN_URL;
    case 'email':
      return VALIDATION_MESSAGES.EMAIL;
    default:
      return 'Please enter a valid format';
  }
}

/**
 * Map validation errors to the user-facing message for a field.
 * Uses the first error key, as the web forms do.
 */
export function mapValidationErrorToMessage(
  fieldName: string,
  errors: ValidationErrorMap
): string {
  const fieldDisplayName = getFieldDisplayName(fieldName);
  const errorKey = Object.keys(errors)[0];

  switch (errorKey) {
    case 'required':
      return `${fieldDisplayName} is required`;

    case 'email':
      return VALIDATION_MESSAGES.EMAIL;

    case 'minlength': {
      const minLength = errors['minlength']['requiredLength'] as number;
      return `${fieldDisplayName} must be at least ${minLength} characters`;
    }

    case 'maxlength': {
      const maxLength = errors['maxlength']['requiredLength'] as number;
      return `${fieldDisplayName} cannot exceed ${maxLength} characters`;
    }

    case 'pattern':
      return getPatternErrorMessage(fieldName);

    case 'min': {
      const min = errors['min']['min'] as number;
      return `${fieldDisplayName} must be at least ${min}`;
    }

    case 'max': {
      const max = errors['max']['max'] as number;
      return `${fieldDisplayName} cannot exceed ${max}`;
    }

    case 'requiredTrue':
      return 'You must accept the terms and conditions';

    case 'passwordMismatch':
      return 'Passwords do not match';

    case 'minItemsRequired': {
      const { requiredItems } = errors['minItemsRequired'];
      return `Please select at least ${requiredItems} ${requiredItems === 1 ? 'item' : 'items'}`;
    }

    case 'maxItemsAllowed': {
      const { allowedItems } = errors['maxItemsAllowed'];
      return `Maximum ${allowedItems} ${allowedItems === 1 ? 'item' : 'items'} allowed`;
    }

    case 'maxFileSize': {
      const { maxSize, fileName } = errors['maxFileSize'];
      const maxSizeMB = Math.round(maxSize / (1024 * 1024));
      return `File "${fileName}" exceeds maximum size of ${maxSizeMB}MB`;
    }

    case 'allowedFileTypes': {
      const { allowedTypes, invalidFileName } = errors['allowedFileTypes'];
      return `File "${invalidFileName}" has invalid type. Allowed: ${allowedTypes.join(', ')}`;
    }

    case 'urlWithProtocol':
      return 'URL must start with http:// or https://';

    case 'linkedInUrl':
      return VALIDATION_MESSAGES.LINKEDIN_URL;

    case 'ageRange': {
      const { minAge, maxAge } = errors['ageRange'];
      return `Age must be between ${minAge} and ${maxAge}`;
    }

    case 'strongPassword': {
      const passwordErrors = errors['strongPassword'];
      const messages = [];
      if (passwordErrors.noUpperCase) messages.push('one uppercase letter');
      if (passwordErrors.noLowerCase) messages.push('one lowercase letter');
      if (passwordErrors.noNumber) messages.push('one number');
      if (passwordErrors.noSpecialChar) messages.push('one special character');
      return `Password must contain ${messages.join(', ')}`;
    }

    default:
      return `${fieldDisplayName} is invalid`;
  }
}

// ---------------------------------------------------------------------------
// Phone numbers
// ---------------------------------------------------------------------------

/**
 * Country code mapping with dial codes and phone length validation
 */
export const PHONE_COUNTRY_CODES = {
  PH: { dialCode: '+63', name: 'Philippines', minLength: 10, maxLength: 10 },
  US: { dialCode: '+1', name: 'United States', minLength: 10, maxLength: 10 },
  CA: { dialCode: '+1', name: 'Canada', minLength: 10, maxLength: 10 },
  GB: { dialCode: '+44', name: 'United Kingdom', minLength: 10, maxLength: 11 },
  IN: { dialCode: '+91', name: 'India', minLength: 10, maxLength: 10 },
  AU: { dialCode: '+61', name: 'Australia', minLength: 9, maxLength: 9 },
  SG: { dialCode: '+65', name: 'Singapore', minLength: 8, maxLength: 8 },
  MY: { dialCode: '+60', name: 'Malaysia', minLength: 9, maxLength: 10 },
  TH: { dialCode: '+66', name: 'Thailand', minLength: 9, maxLength: 10 },
  JP: { dialCode: '+81', name: 'Japan', minLength: 10, maxLength: 11 },
  CN: { dialCode: '+86', name: 'China', minLength: 11, maxLength: 11 },
  DE: { dialCode: '+49', name: 'Germany', minLength: 10, maxLength: 13 },
  FR: { dialCode: '+33', name: 'France', minLength: 9, maxLength: 9 },
};

/** Get list of countries for dropdowns */
export function getCountriesList(): Array<{ code: string; name: string; dialCode: string }> {
  return Object.entries(PHONE_COUNTRY_CODES).map(([code, info]) => ({
    code,
    name: info.name,
    dialCode: info.dialCode,
  }));
}

/** Detect country from phone number dial code */
export function detectCountryFromPhone(phoneNumber: string): string {
  if (!phoneNumber) return 'PH'; // Default

  const cleanedPhone = phoneNumber.replace(/\D/g, '');

  // Try to match dial codes (search longest first to avoid conflicts)
  const sortedEntries = Object.entries(PHONE_COUNTRY_CODES).sort(
    (a, b) => b[1].dialCode.length - a[1].dialCode.length
  );

  for (const [code, info] of sortedEntries) {
    const dialCodeDigits = info.dialCode.replace('+', '');
    if (cleanedPhone.startsWith(dialCodeDigits)) {
      return code;
    }
  }

  return 'PH'; // Default
}

/**
 * Validate phone number length for specific country
 * @param phoneNumber - Phone number digits only
 * @param countryCode - Country code (e.g., 'PH', 'US')
 * @returns true if length is valid for the country
 */
export function isValidPhoneLengthForCountry(phoneNumber: string, countryCode = 'PH'): boolean {
  const country = PHONE_COUNTRY_CODES[countryCode as keyof typeof PHONE_COUNTRY_CODES];
  if (!country) return false;

  const cleaned = phoneNumber.replace(/\D/g, '');
  const dialCodeDigits = country.dialCode.replace('+', '');

  // Remove country code from the number to check actual phone length
  let numberWithoutCountryCode = cleaned;
  if (numberWithoutCountryCode.startsWith(dialCodeDigits)) {
    numberWithoutCountryCode = numberWithoutCountryCode.substring(dialCodeDigits.length);
  }

  const length = numberWithoutCountryCode.length;
  return length >= country.minLength && length <= country.maxLength;
}

/**
 * Convert phone number to E.164 format
 * @param phoneNumber - Phone number (with or without +)
 * @param countryCode - Country code (e.g., 'PH', 'US')
 * @returns Phone number in E.164 format (e.g., '+639123456789')
 */
export function formatPhoneToE164(phoneNumber: string, countryCode = 'PH'): string {
  if (!phoneNumber) {
    return '';
  }

  // Remove all non-digit characters except leading +
  let cleaned = phoneNumber.replace(/\D/g, '');

  // If already has + prefix or starts with country code, assume it's E.164-ready
  if (phoneNumber.startsWith('+')) {
    return phoneNumber;
  }

  // If the number doesn't start with country code digits, prepend it
  const countryInfo = PHONE_COUNTRY_CODES[countryCode as keyof typeof PHONE_COUNTRY_CODES];
  const countryDialCode = countryInfo?.dialCode.replace('+', '') || '63'; // Default to PH

  // Remove leading 0 if present (common in many countries)
  if (cleaned.startsWith('0')) {
    cleaned = cleaned.substring(1);
  }

  // If already has country code at the start, don't duplicate
  if (!cleaned.startsWith(countryDialCode)) {
    cleaned = countryDialCode + cleaned;
  }

  return '+' + cleaned;
}

/**
 * Validate if phone number is in E.164 format
 * @param phoneNumber - Phone number to validate
 * @returns true if valid E.164 format
 */
export function isValidE164(phoneNumber: string): boolean {
  const e164Regex = /^\+\d{10,15}$/;
  return e164Regex.test(phoneNumber);
}

// ---------------------------------------------------------------------------
// Mentor expertise
// ---------------------------------------------------------------------------

export const EXPERTISE_OPTIONS = [
  'Software Engineering',
  'Frontend Development',
  'Backend Development',
  'Full-Stack Development',
  'DevOps & Infrastructure',
  'Cloud Architecture',
  'Data Science & Analytics',
  'Machine Learning & AI',
  'Product Management',
  'UI/UX Design',
  'Cybersecurity',
  'Mobile Development',
  'Database Design',
  'System Architecture',
  'Quality Assurance',
  'Project Management',
] as const;

// ---------------------------------------------------------------------------
// Verification documents
// ---------------------------------------------------------------------------

export const ALLOWED_DOCUMENT_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
] as const;

export const ALLOWED_DOCUMENT_EXTENSIONS = ['pdf', 'png', 'jpg', 'jpeg'] as const;

export const ALLOWED_DOCUMENT_ACCEPT =
  '.pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg';

export const DOCUMENT_TYPE_ERROR = 'Only PDF, PNG, and JPEG documents are allowed';

/** Anything with a name, size and (optional) MIME type, e.g. a browser `File`. */
export interface DocumentLike {
  name: string;
  size: number;
  type?: string;
}

export type DocumentValidationResult =
  | { valid: true }
  | { valid: false; error: string };

export function isAllowedDocumentType(file: DocumentLike): boolean {
  if (file.type) {
    return (ALLOWED_DOCUMENT_TYPES as readonly string[]).includes(file.type);
  }

  const extension = file.name.split('.').pop()?.toLowerCase() ?? '';
  return (ALLOWED_DOCUMENT_EXTENSIONS as readonly string[]).includes(extension);
}

export function validateDocumentFile(
  file: DocumentLike,
  maxSizeBytes: number
): DocumentValidationResult {
  if (!isAllowedDocumentType(file)) {
    return { valid: false, error: DOCUMENT_TYPE_ERROR };
  }

  if (file.size > maxSizeBytes) {
    const maxMb = Math.round(maxSizeBytes / (1024 * 1024));
    return {
      valid: false,
      error: `Each document must be less than ${maxMb}MB`,
    };
  }

  return { valid: true };
}

// ---------------------------------------------------------------------------
// Preferred languages offered at registration
// ---------------------------------------------------------------------------

/** Languages offered in the registration form (web and mobile). */
export const REGISTRATION_LANGUAGES: { value: string; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'es', label: 'Spanish' },
  { value: 'fr', label: 'French' },
  { value: 'de', label: 'German' },
  { value: 'zh', label: 'Chinese' },
  { value: 'ja', label: 'Japanese' },
  { value: 'ko', label: 'Korean' },
  { value: 'pt', label: 'Portuguese' },
  { value: 'it', label: 'Italian' },
  { value: 'nl', label: 'Dutch' },
  { value: 'sv', label: 'Swedish' },
  { value: 'no', label: 'Norwegian' },
  { value: 'da', label: 'Danish' },
  { value: 'fi', label: 'Finnish' },
];
