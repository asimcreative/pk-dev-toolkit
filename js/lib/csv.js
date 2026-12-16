/**
 * RFC 4180 CSV writing with protection against spreadsheet formula injection.
 */

/** Phone-like text such as "+92 300 1234567" or "-5" is data, not a formula. */
const NUMERIC_SIGNED = /^[+-][\d\s().-]*$/;

/**
 * Spreadsheet apps run cells that start with =, +, -, @, tab or carriage
 * return as formulas. Such cells get a leading apostrophe, except signed
 * values that are clearly just numbers (phone numbers keep their +).
 *
 * @param {string} value
 * @returns {string}
 */
export function neutralizeFormula(value) {
  if (/^[=@\t\r]/.test(value) || (/^[+-]/.test(value) && !NUMERIC_SIGNED.test(value))) {
    return `'${value}`;
  }

  return value;
}

/**
 * Quotes a cell when it contains a comma, quote or line break, doubling
 * any quotes inside.
 *
 * @param {unknown} value
 * @returns {string}
 */
export function csvCell(value) {
  const text = neutralizeFormula(value === null || value === undefined ? '' : String(value));

  return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

/**
 * Builds a CSV document with CRLF line endings.
 *
 * @param {readonly string[]} headers
 * @param {readonly (readonly unknown[])[]} rows
 * @returns {string}
 */
export function toCsv(headers, rows) {
  return [headers, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n') + '\r\n';
}
