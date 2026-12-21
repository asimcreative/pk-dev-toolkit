import { digitsOnly, explainPasted, plural, toInputString, trim } from './text.js';

/** Separators people type: ASCII whitespace, dashes, brackets and dots. */
const SEPARATORS = /[ \t\n\x0B\f\r\-().]+/g;

/** After separators are removed: +92, 0092, 92 or 0, then 3 and nine digits. */
export const MOBILE_PATTERN = /^(?:\+92|0092|92|0)(3\d{9})$/;

/** @typedef {'e164' | 'local' | 'international'} MobileFormat */

/** @type {readonly MobileFormat[]} */
export const MOBILE_FORMATS = Object.freeze(['e164', 'local', 'international']);

/**
 * Removes the separators people type between digits.
 *
 * @param {string} value
 * @returns {string}
 */
export function stripSeparators(value) {
  return trim(value).replace(SEPARATORS, '');
}

/**
 * A Pakistani mobile number in E.164 form (+923001234567), or null.
 * Accepts 03001234567, 0300-1234567, +92 300 1234567, 923001234567,
 * 00923001234567 and (0300) 123.4567.
 *
 * @param {unknown} value
 * @returns {string | null}
 */
export function normalizeMobile(value) {
  const input = toInputString(value);

  if (input === null) {
    return null;
  }

  const match = MOBILE_PATTERN.exec(stripSeparators(input));

  return match === null ? null : `+92${match[1]}`;
}

/**
 * @param {unknown} value
 * @returns {boolean}
 */
export function isValidMobile(value) {
  return normalizeMobile(value) !== null;
}

/**
 * Formats a valid number as e164 (+923001234567), local (0300-1234567) or
 * international (+92 300 1234567). Unknown styles fall back to e164.
 *
 * @param {unknown} value
 * @param {MobileFormat} [style]
 * @returns {string | null}
 */
export function formatMobile(value, style = 'e164') {
  const e164 = normalizeMobile(value);

  if (e164 === null) {
    return null;
  }

  return formatE164(e164, style);
}

/**
 * @param {string} e164  An already normalised number such as +923001234567.
 * @param {MobileFormat} style
 * @returns {string}
 */
function formatE164(e164, style) {
  const national = e164.slice(3);

  switch (style) {
    case 'local':
      return `0${national.slice(0, 3)}-${national.slice(3)}`;
    case 'international':
      return `+92 ${national.slice(0, 3)} ${national.slice(3)}`;
    default:
      return e164;
  }
}

/**
 * @typedef {object} MobileResult
 * @property {boolean} valid
 * @property {boolean} empty
 * @property {string | null} e164           +923001234567
 * @property {string | null} local          0300-1234567
 * @property {string | null} international  +92 300 1234567
 * @property {string | null} digits         923001234567, as used in wa.me links
 * @property {string | null} reason
 */

/**
 * Validates a mobile number and explains the result, for showing to a person.
 *
 * @param {unknown} value
 * @returns {MobileResult}
 */
export function inspectMobile(value) {
  const raw = trim(toInputString(value) ?? '');
  const result = {
    valid: false,
    empty: raw === '',
    e164: null,
    local: null,
    international: null,
    digits: null,
    reason: null,
  };

  if (result.empty) {
    result.reason = 'Enter a mobile number.';
    return result;
  }

  const e164 = normalizeMobile(raw);

  if (e164 !== null) {
    return {
      ...result,
      valid: true,
      e164,
      local: formatE164(e164, 'local'),
      international: formatE164(e164, 'international'),
      digits: e164.slice(1),
    };
  }

  result.reason = explainPasted(raw) ?? explainInvalid(stripSeparators(raw));
  return result;
}

/**
 * @param {string} compact  Input with separators removed.
 * @returns {string}
 */
function explainInvalid(compact) {
  if (!/^\+?\d+$/.test(compact)) {
    return 'Use digits only. Spaces, dashes, brackets, dots and a leading + are fine.';
  }

  const prefix = /^(\+92|0092|92|0)/.exec(compact);

  if (prefix === null) {
    return 'Start with 03, +92, 92 or 0092.';
  }

  const national = compact.slice(prefix[1].length);

  if (!national.startsWith('3')) {
    return 'Pakistani mobile numbers start with 3 after the prefix (03xx or +92 3xx). This looks like a landline or another number type.';
  }

  return `Expected 10 digits after ${prefix[1] === '0' ? 'the leading 0' : prefix[1]}; found ${plural(digitsOnly(national).length, 'digit')}.`;
}
