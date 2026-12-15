/**
 * Phone helpers now live in @gurokonekt/utils (shared with mobile).
 * Re-exported here to keep existing imports working.
 */
export {
  getCountriesList,
  detectCountryFromPhone,
  isValidPhoneLengthForCountry,
  formatPhoneToE164,
  isValidE164,
} from '@gurokonekt/utils';
