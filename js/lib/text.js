/**
 * Small string helpers shared by the validators.
 *
 * They mirror the behaviour of the companion PHP package
 * (laravel-pakistan-rules) and the pakistan-validators npm package, so this
 * page accepts and rejects exactly the same input as your back end.
 */

/** Characters removed by PHP's trim(): space, \t, \n, \r, \0 and \x0B. */
const TRIM = /^[ \t\n\r\0\x0B]+|[ \t\n\r\0\x0B]+$/g;

/** ASCII whitespace as matched by PCRE's \s without the u flag. */
export const ASCII_WHITESPACE = /[ \t\n\x0B\f\r]+/g;

/**
 * Converts accepted input to a string: strings as-is, safe integers via
 * String(). Anything else (null, floats, objects...) gives null.
 *
 * @param {unknown} value
 * @returns {string | null}
 */
export function toInputString(value) {
  if (typeof value === 'string') {
    return value;
  }

  if (typeof value === 'number' && Number.isSafeInteger(value)) {
    return String(value);
  }

  return null;
}

/**
 * @param {string} value
 * @returns {string}
 */
export function trim(value) {
  return value.replace(TRIM, '');
}

/**
 * @param {string} value
 * @returns {string}
 */
export function digitsOnly(value) {
  return value.replace(/\D+/g, '');
}

/**
 * Uppercases a-z only, so the result never depends on the user's locale.
 *
 * @param {string} value
 * @returns {string}
 */
export function asciiUpper(value) {
  return value.replace(/[a-z]+/g, (match) => match.toUpperCase());
}

/**
 * "1 digit", "13 digits".
 *
 * @param {number} count
 * @param {string} word
 * @returns {string}
 */
export function plural(count, word) {
  return `${count} ${word}${count === 1 ? '' : 's'}`;
}
