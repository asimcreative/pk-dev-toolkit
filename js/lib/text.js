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
 * Undoes what copying from WhatsApp, a PDF, Word or a web page does to a
 * number: drops invisible characters (direction marks, zero-width spaces),
 * and turns non-breaking spaces and long dashes into plain ones.
 *
 * @param {string} value
 * @returns {string}
 */
export function cleanPasted(value) {
  return value
    .replace(/\p{Cf}+/gu, '')
    .replace(/\p{Zs}/gu, ' ')
    .replace(/[\p{Pd}\u2212]/gu, '-');
}

/**
 * Names a character that looks right on screen but makes a value invalid,
 * or gives null when there is none.
 *
 * @param {string} value
 * @returns {string | null}
 */
export function explainPasted(value) {
  const hidden = /\p{Cf}|(?! )\p{Zs}/u.exec(value);

  if (hidden !== null) {
    const code = /** @type {number} */ (hidden[0].codePointAt(0)).toString(16).toUpperCase().padStart(4, '0');
    return `There is a hidden character (U+${code}) in this value, often added by copying. Type it again, or use the Bulk tool, which removes such characters.`;
  }

  const dash = /(?!-)[\p{Pd}\u2212]/u.exec(value);

  return dash === null ? null : `This contains a long dash (${dash[0]}). Use a plain hyphen (-) instead.`;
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
