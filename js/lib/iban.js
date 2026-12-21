import { ASCII_WHITESPACE, asciiUpper, explainPasted, plural } from './text.js';

/** PK, 2 check digits, a 4-letter bank code and a 16-digit account number. */
export const IBAN_PATTERN = /^PK\d{2}[A-Z]{4}\d{16}$/;

/**
 * Banks people see most often, keyed by the 4-letter code inside the IBAN.
 * This is a convenience lookup, not an official or complete list: an IBAN
 * with a code that is missing here can still be perfectly valid.
 *
 * @type {Readonly<Record<string, string>>}
 */
export const BANK_CODES = Object.freeze({
  ABPA: 'Allied Bank Limited',
  ALFH: 'Bank Alfalah',
  ASCM: 'Askari Bank',
  BAHL: 'Bank AL Habib',
  BKIP: 'BankIslami Pakistan',
  BPUN: 'The Bank of Punjab',
  CITI: 'Citibank N.A.',
  DUIB: 'Dubai Islamic Bank Pakistan',
  FAYS: 'Faysal Bank',
  HABB: 'Habib Bank Limited (HBL)',
  HMBK: 'Habib Metropolitan Bank',
  JSBL: 'JS Bank',
  KHYB: 'The Bank of Khyber',
  MEZN: 'Meezan Bank',
  MUCB: 'MCB Bank',
  NBPA: 'National Bank of Pakistan',
  SCBL: 'Standard Chartered Bank (Pakistan)',
  SIND: 'Sindh Bank',
  SONE: 'Soneri Bank',
  SUMB: 'Summit Bank',
  UNIL: 'United Bank Limited (UBL)',
});

/**
 * Removes whitespace and uppercases. Non-strings give null.
 *
 * @param {unknown} value
 * @returns {string | null}
 */
export function compactIban(value) {
  if (typeof value !== 'string') {
    return null;
  }

  return asciiUpper(value.replace(ASCII_WHITESPACE, ''));
}

/**
 * ISO 13616 mod-97 remainder: move the first four characters to the end,
 * turn letters into numbers (A = 10 ... Z = 35) and take the result mod 97.
 * Worked in 7-digit chunks so it never leaves the safe integer range.
 * A valid IBAN gives 1.
 *
 * @param {string} iban  Uppercase letters and digits only.
 * @returns {number}
 */
export function mod97(iban) {
  const rearranged = iban.slice(4) + iban.slice(0, 4);

  let numeric = '';
  for (const char of rearranged) {
    numeric += char >= 'A' && char <= 'Z' ? String(char.charCodeAt(0) - 55) : char;
  }

  let remainder = 0;
  for (let i = 0; i < numeric.length; i += 7) {
    remainder = Number(String(remainder) + numeric.slice(i, i + 7)) % 97;
  }

  return remainder;
}

/**
 * Checks a Pakistani IBAN. Spaces and lowercase are accepted.
 *
 * @param {unknown} value
 * @returns {boolean}
 */
export function isValidIban(value) {
  const iban = compactIban(value);

  return iban !== null && IBAN_PATTERN.test(iban) && mod97(iban) === 1;
}

/**
 * The IBAN uppercased without spaces, or null when it is not valid.
 *
 * @param {unknown} value
 * @returns {string | null}
 */
export function normalizeIban(value) {
  return isValidIban(value) ? compactIban(value) : null;
}

/**
 * The IBAN in groups of four, or null when it is not valid.
 *
 * @param {unknown} value
 * @returns {string | null}
 */
export function formatIban(value) {
  const iban = normalizeIban(value);

  return iban === null ? null : groupInFours(iban);
}

/**
 * The 4-letter bank code, or null when the IBAN is not valid.
 *
 * @param {unknown} value
 * @returns {string | null}
 */
export function ibanBankCode(value) {
  const iban = normalizeIban(value);

  return iban === null ? null : iban.slice(4, 8);
}

/**
 * @param {string} code
 * @returns {string | null}
 */
export function bankName(code) {
  return Object.hasOwn(BANK_CODES, code) ? BANK_CODES[code] : null;
}

/**
 * @param {string} value
 * @returns {string}
 */
function groupInFours(value) {
  return (value.match(/.{1,4}/g) ?? []).join(' ');
}

/**
 * @typedef {object} IbanResult
 * @property {boolean} valid
 * @property {boolean} empty
 * @property {string | null} compact        PK36SCBL0000001123456702
 * @property {string | null} formatted      PK36 SCBL 0000 0011 2345 6702
 * @property {string | null} checkDigits    36
 * @property {string | null} bankCode       SCBL
 * @property {string | null} bankName       Name from BANK_CODES, when known
 * @property {string | null} accountNumber  16 digits
 * @property {string | null} reason
 */

/**
 * Validates an IBAN and explains the result, for showing to a person.
 *
 * @param {unknown} value
 * @returns {IbanResult}
 */
export function inspectIban(value) {
  const compact = compactIban(value) ?? '';
  const result = {
    valid: false,
    empty: compact === '',
    compact: null,
    formatted: null,
    checkDigits: null,
    bankCode: null,
    bankName: null,
    accountNumber: null,
    reason: null,
  };

  if (result.empty) {
    result.reason = 'Enter an IBAN.';
    return result;
  }

  if (!IBAN_PATTERN.test(compact)) {
    result.reason = explainPasted(compact) ?? explainShape(compact);
    return result;
  }

  if (mod97(compact) !== 1) {
    result.reason = 'The check digits do not match the rest of the IBAN, so a character is probably mistyped.';
    return result;
  }

  const bankCode = compact.slice(4, 8);

  return {
    ...result,
    valid: true,
    compact,
    formatted: groupInFours(compact),
    checkDigits: compact.slice(2, 4),
    bankCode,
    bankName: bankName(bankCode),
    accountNumber: compact.slice(8),
  };
}

/**
 * @param {string} compact  Uppercased input without whitespace.
 * @returns {string}
 */
function explainShape(compact) {
  if (/[^A-Z0-9]/.test(compact)) {
    return 'Use letters and digits only (spaces are fine).';
  }

  if (!compact.startsWith('PK')) {
    return 'A Pakistani IBAN starts with PK.';
  }

  if (compact.length !== 24) {
    return `A Pakistani IBAN has 24 characters; this has ${plural(compact.length, 'character')}.`;
  }

  if (!/^\d{2}$/.test(compact.slice(2, 4))) {
    return 'Characters 3 and 4 must be the two check digits.';
  }

  if (!/^[A-Z]{4}$/.test(compact.slice(4, 8))) {
    return 'Characters 5 to 8 must be the 4-letter bank code.';
  }

  return 'The last 16 characters must be the account number digits.';
}
