import { digitsOnly, explainPasted, plural, toInputString, trim } from './text.js';

/**
 * 13 digits as XXXXX-XXXXXXX-X. Dashes are optional, but when used they must
 * sit in both standard positions (the back-reference enforces that).
 */
export const CNIC_PATTERN = /^[1-9]\d{4}(-?)\d{7}\1\d$/;

/**
 * Checks a CNIC (Computerised National Identity Card) number.
 * Surrounding whitespace is ignored.
 *
 * @param {unknown} value
 * @returns {boolean}
 */
export function isValidCnic(value) {
  const input = toInputString(value);

  return input !== null && CNIC_PATTERN.test(trim(input));
}

/**
 * The 13 digits without dashes, or null when the CNIC is not valid.
 *
 * @param {unknown} value
 * @returns {string | null}
 */
export function normalizeCnic(value) {
  return isValidCnic(value) ? digitsOnly(/** @type {string} */ (toInputString(value))) : null;
}

/**
 * The CNIC as XXXXX-XXXXXXX-X, or null when it is not valid.
 *
 * @param {unknown} value
 * @returns {string | null}
 */
export function formatCnic(value) {
  const digits = normalizeCnic(value);

  return digits === null ? null : `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`;
}

/**
 * NADRA encodes gender in the last digit: odd for male, even for female.
 *
 * @param {unknown} value
 * @returns {'male' | 'female' | null}
 */
export function cnicGender(value) {
  const digits = normalizeCnic(value);

  if (digits === null) {
    return null;
  }

  return Number(digits.slice(-1)) % 2 === 1 ? 'male' : 'female';
}

/**
 * @typedef {object} CnicResult
 * @property {boolean} valid
 * @property {boolean} empty      True when nothing was entered.
 * @property {string | null} digits
 * @property {string | null} formatted
 * @property {'male' | 'female' | null} gender
 * @property {string | null} genderDigit
 * @property {string | null} reason  Why the value was rejected, in plain English.
 */

/**
 * Validates a CNIC and explains the result, for showing to a person.
 *
 * @param {unknown} value
 * @returns {CnicResult}
 */
export function inspectCnic(value) {
  const input = trim(toInputString(value) ?? '');
  const result = {
    valid: false,
    empty: input === '',
    digits: null,
    formatted: null,
    gender: null,
    genderDigit: null,
    reason: null,
  };

  if (result.empty) {
    result.reason = 'Enter a CNIC number.';
    return result;
  }

  if (CNIC_PATTERN.test(input)) {
    const digits = digitsOnly(input);

    return {
      ...result,
      valid: true,
      digits,
      formatted: `${digits.slice(0, 5)}-${digits.slice(5, 12)}-${digits.slice(12)}`,
      gender: Number(digits.slice(-1)) % 2 === 1 ? 'male' : 'female',
      genderDigit: digits.slice(-1),
    };
  }

  result.reason = explainPasted(input) ?? explainInvalid(input);
  return result;
}

/**
 * @param {string} input  A trimmed, non-empty string that failed the pattern.
 * @returns {string}
 */
function explainInvalid(input) {
  if (/[^\d-]/.test(input)) {
    return 'Only digits and dashes are allowed.';
  }

  const digits = digitsOnly(input);

  if (digits.length !== 13) {
    return `A CNIC has 13 digits; this has ${plural(digits.length, 'digit')}.`;
  }

  if (digits.startsWith('0')) {
    return 'A CNIC cannot start with 0.';
  }

  return 'Put dashes in both places (XXXXX-XXXXXXX-X) or leave them out.';
}
