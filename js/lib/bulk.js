import { inspectCnic } from './cnic.js';
import { toCsv } from './csv.js';
import { formatMobile, inspectMobile, stripSeparators } from './mobile.js';
import { cleanPasted, digitsOnly } from './text.js';

/** @typedef {'auto' | 'mobile' | 'cnic'} BulkMode */
/** @typedef {import('./mobile.js').MobileFormat} MobileFormat */

/**
 * @typedef {object} BulkRow
 * @property {number} line            1-based entry number
 * @property {string} input           What was pasted, trimmed
 * @property {'mobile' | 'cnic' | 'unknown'} type
 * @property {boolean} valid
 * @property {string} value           Cleaned value, empty when invalid
 * @property {string} gender          CNIC only: male / female
 * @property {string} note            Reason for rejection or duplicate notice
 * @property {boolean} duplicate
 */

/**
 * @typedef {object} BulkResult
 * @property {BulkRow[]} rows  Every entry, in input order
 * @property {{ total: number, valid: number, invalid: number, duplicates: number, mobile: number, cnic: number, skipped: number }} stats
 *   `skipped` counts entries past MAX_ENTRIES that were not checked.
 */

export const CSV_HEADERS = Object.freeze(['line', 'input', 'type', 'status', 'value', 'gender', 'note']);

/** Upper bound so a huge paste cannot freeze the tab. */
export const MAX_ENTRIES = 50000;

/**
 * Splits pasted text into entries: one per line, and lines are also split
 * on commas, semicolons, tabs and pipes (including the Arabic comma ، and
 * semicolon ؛ used when typing Urdu, and Unicode line and paragraph
 * separators), so a column copied from a spreadsheet or a comma-separated
 * list both work. Spaces are kept because people write numbers like
 * "0300 1234567".
 *
 * @param {string} text
 * @returns {string[]}
 */
export function splitEntries(text) {
  return String(text)
    .split(/[\r\n,;\t|\u060C\u061B\u2028\u2029]+/)
    .map((entry) => entry.trim())
    .filter((entry) => entry !== '');
}

/**
 * Guesses whether an entry was meant as a CNIC or a mobile number.
 *
 * @param {string} entry
 * @returns {'mobile' | 'cnic' | 'unknown'}
 */
export function detectType(entry) {
  const trimmed = entry.trim();
  const compact = stripSeparators(trimmed);
  const digits = digitsOnly(compact);

  if (/^\d{5}-/.test(trimmed)) return 'cnic';
  if (/^(?:\+|00)/.test(compact)) return 'mobile';
  if (digits.length === 13) return 'cnic';
  if (/^(?:92|0)?3/.test(digits) && digits.length >= 10 && digits.length <= 12) return 'mobile';
  if (digits.length >= 12) return 'cnic';
  if (digits.length >= 10) return 'mobile';

  return 'unknown';
}

/**
 * Validates and cleans a pasted list.
 *
 * @param {string} text
 * @param {{ mode?: BulkMode, mobileFormat?: MobileFormat }} [options]
 * @returns {BulkResult}
 */
export function cleanList(text, { mode = 'auto', mobileFormat = 'e164' } = {}) {
  const all = splitEntries(text);
  const entries = all.slice(0, MAX_ENTRIES);
  /** @type {Map<string, number>} */
  const seen = new Map();
  const stats = { total: entries.length, valid: 0, invalid: 0, duplicates: 0, mobile: 0, cnic: 0, skipped: all.length - entries.length };

  const rows = entries.map((input, index) => {
    const line = index + 1;
    const value = cleanPasted(input).trim();
    const type = mode === 'auto' ? detectType(value) : mode;
    /** @type {BulkRow} */
    const row = { line, input, type, valid: false, value: '', gender: '', note: '', duplicate: false };

    if (type === 'cnic') {
      const result = inspectCnic(value);
      row.valid = result.valid;
      row.value = result.formatted ?? '';
      row.gender = result.gender ?? '';
      row.note = result.reason ?? '';
    } else if (type === 'mobile') {
      const result = inspectMobile(value);
      row.valid = result.valid;
      row.value = result.valid ? /** @type {string} */ (formatMobile(value, mobileFormat)) : '';
      row.note = result.reason ?? '';
    } else {
      row.note = 'Not recognised as a CNIC or a mobile number.';
    }

    if (row.valid) {
      const key = `${type}:${row.value}`;
      const first = seen.get(key);

      if (first === undefined) {
        seen.set(key, line);
      } else {
        row.duplicate = true;
        row.note = `Duplicate of entry ${first}.`;
        stats.duplicates++;
      }

      stats.valid++;
      stats[type]++;
    } else {
      stats.invalid++;
    }

    return row;
  });

  return { rows, stats };
}

/**
 * CSV for a cleaned list.
 *
 * @param {readonly BulkRow[]} rows
 * @param {{ includeInvalid?: boolean, removeDuplicates?: boolean }} [options]
 * @returns {string}
 */
export function bulkToCsv(rows, { includeInvalid = true, removeDuplicates = true } = {}) {
  const selected = rows.filter((row) => (includeInvalid || row.valid) && !(removeDuplicates && row.duplicate));

  return toCsv(
    CSV_HEADERS,
    selected.map((row) => [
      row.line,
      row.input,
      row.type,
      row.valid ? (row.duplicate ? 'duplicate' : 'valid') : 'invalid',
      row.value,
      row.gender,
      row.note,
    ]),
  );
}
