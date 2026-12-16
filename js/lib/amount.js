import { Decimal, InvalidAmountError } from './decimal.js';

/**
 * Pakistani Rupee formatting: South Asian digit grouping, short form
 * (Thousand / Lac / Crore / Arab) and amounts in words for cheques.
 *
 * Every function works on exact decimal strings, never on floats. The rules
 * follow the pkr-amount PHP package, so the same amount reads the same on
 * the page and in your Laravel invoices.
 */

export { InvalidAmountError };

/** Prefix used when `symbol: true`. */
export const SYMBOL = 'Rs.';

const ONES = [
  '', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten',
  'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen',
];

const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

/** Unit name and its power of ten, largest first. */
const UNITS = /** @type {const} */ ([
  ['arab', 9],
  ['crore', 7],
  ['lakh', 5],
  ['thousand', 3],
]);

/** @typedef {number | bigint | string} AmountInput */

/**
 * Turns what people type into something Decimal accepts: drops a leading
 * Rs / Rs. / PKR / ₨ and removes commas, spaces and underscores, so
 * "Rs. 1,23,456.50" becomes "123456.50". Commas are always read as
 * thousands separators here.
 *
 * @param {string} text
 * @returns {string}
 */
export function cleanAmountInput(text) {
  return String(text)
    .trim()
    .replace(/^([+-]?)\s*(?:rs\.?|pkr|₨)\s*/i, '$1')
    .replace(/[,\s_]+/g, '');
}

/**
 * South Asian grouping of a digit string: "12345678" => "1,23,45,678".
 *
 * @param {string} digits
 * @returns {string}
 */
export function groupDigits(digits) {
  if (digits.length <= 3) {
    return digits;
  }

  const head = digits.slice(0, -3).replace(/\B(?=(\d{2})+(?!\d))/g, ',');

  return `${head},${digits.slice(-3)}`;
}

/**
 * @param {string} number
 * @param {boolean} negative
 * @param {string | boolean} symbol
 * @param {boolean} parentheses
 * @returns {string}
 */
function decorate(number, negative, symbol, parentheses) {
  let prefix = '';

  if (symbol === true) {
    prefix = `${SYMBOL} `;
  } else if (typeof symbol === 'string' && symbol !== '') {
    prefix = `${symbol} `;
  }

  const text = prefix + number;

  if (!negative) {
    return text;
  }

  return parentheses ? `(${text})` : `-${text}`;
}

/**
 * Formats with South Asian grouping.
 *
 *     formatPkr('12345678.5')                // "1,23,45,678.50"
 *     formatPkr(1500, { symbol: true })      // "Rs. 1,500.00"
 *     formatPkr(-1500, { decimals: 0 })      // "-1,500"
 *
 * @param {AmountInput} amount
 * @param {{ decimals?: number, symbol?: string | boolean, parentheses?: boolean }} [options]
 * @returns {string}
 */
export function formatPkr(amount, { decimals = 2, symbol = false, parentheses = false } = {}) {
  const value = Decimal.from(amount).round(decimals);
  const number = groupDigits(value.integer) + (decimals > 0 ? `.${value.fraction}` : '');

  return decorate(number, value.negative, symbol, parentheses);
}

/**
 * Short, human-readable form.
 *
 *     shortPkr(950)          // "950"
 *     shortPkr(45000)        // "45 Thousand"
 *     shortPkr(1250000)      // "12.5 Lac"
 *     shortPkr(23000000)     // "2.3 Crore"
 *     shortPkr(9999999)      // "1 Crore" (not "100 Lac")
 *
 * @param {AmountInput} amount
 * @param {{
 *   precision?: number,
 *   lakh?: string,
 *   labels?: Partial<Record<'thousand' | 'lakh' | 'crore' | 'arab', string>>,
 *   separator?: string,
 *   symbol?: string | boolean,
 * }} [options]
 * @returns {string}
 */
export function shortPkr(
  amount,
  { precision = 1, lakh = 'Lac', labels = {}, separator = ' ', symbol = false } = {},
) {
  if (!Number.isInteger(precision) || precision < 0) {
    throw new RangeError('The precision must be a whole number, zero or more.');
  }

  const names = { thousand: 'Thousand', lakh, crore: 'Crore', arab: 'Arab', ...labels };
  const powers = Object.fromEntries(UNITS);
  const order = [null, 'thousand', 'lakh', 'crore', 'arab'];

  const value = Decimal.from(amount);

  /** @type {string | null} */
  let unit = null;
  for (const [name, power] of UNITS) {
    if (value.integer.length > power) {
      unit = name;
      break;
    }
  }

  let scaled;
  for (;;) {
    scaled = value.shiftLeft(unit === null ? 0 : powers[unit]).round(precision);
    const next = order[order.indexOf(unit) + 1] ?? null;

    // 99.96 Lac rounds to 100 Lac, which reads better as 1 Crore.
    const limit = unit === null ? 4 : 3;
    if (next !== null && scaled.integer.length >= limit) {
      unit = next;
      continue;
    }

    break;
  }

  const fraction = scaled.trimmedFraction();
  let number = groupDigits(scaled.integer) + (fraction ? `.${fraction}` : '');

  if (unit !== null) {
    number += separator + names[/** @type {keyof typeof names} */ (unit)];
  }

  return decorate(number, scaled.negative, symbol, false);
}

/**
 * Amount in words, Pakistani numbering (Thousand, Lakh, Crore, Arab).
 * Paisa are rounded half away from zero to two digits first.
 *
 *     wordsPkr('123456.75')
 *     // "One Lakh Twenty-Three Thousand Four Hundred Fifty-Six Rupees and Seventy-Five Paisa"
 *
 * @param {AmountInput} amount
 * @param {{ lakh?: string, hyphen?: boolean }} [options]
 * @returns {string}
 */
export function wordsPkr(amount, { lakh = 'Lakh', hyphen = true } = {}) {
  const value = Decimal.from(amount).round(2);
  const paisa = Number(value.fraction);

  if (value.isZero()) {
    return 'Zero Rupees';
  }

  const parts = [];

  if (value.integer !== '0') {
    parts.push(`${integerWords(value.integer, lakh, hyphen)} ${value.integer === '1' ? 'Rupee' : 'Rupees'}`);
  }

  if (paisa > 0) {
    parts.push(`${belowHundred(paisa, hyphen)} Paisa`);
  }

  return (value.negative ? 'Minus ' : '') + parts.join(' and ');
}

/**
 * Amount in words as written on a cheque.
 *
 *     chequePkr(50000)        // "Rupees Fifty Thousand Only"
 *     chequePkr('123456.75')
 *     // "Rupees One Lakh Twenty-Three Thousand Four Hundred Fifty-Six and Seventy-Five Paisa Only"
 *
 * @param {AmountInput} amount
 * @param {{ lakh?: string, hyphen?: boolean }} [options]
 * @returns {string}
 * @throws {InvalidAmountError} for negative amounts.
 */
export function chequePkr(amount, { lakh = 'Lakh', hyphen = true } = {}) {
  const value = Decimal.from(amount).round(2);
  const paisa = Number(value.fraction);

  if (value.negative) {
    throw new InvalidAmountError('A cheque amount cannot be negative.');
  }

  if (value.isZero()) {
    return 'Rupees Zero Only';
  }

  if (value.integer === '0') {
    return `${belowHundred(paisa, hyphen)} Paisa Only`;
  }

  let text = `Rupees ${integerWords(value.integer, lakh, hyphen)}`;

  if (paisa > 0) {
    text += ` and ${belowHundred(paisa, hyphen)} Paisa`;
  }

  return `${text} Only`;
}

/**
 * Words for a whole number given as a digit string. Groups from the right:
 * hundreds (3 digits), then thousand, lakh and crore (2 digits each);
 * whatever is left is the count of Arab, itself spelled out when it is 100
 * or more ("One Hundred Twenty-Three Arab").
 *
 * @param {string} digits
 * @param {string} lakh
 * @param {boolean} hyphen
 * @returns {string}
 */
function integerWords(digits, lakh, hyphen) {
  const trimmed = digits.replace(/^0+/, '');

  if (trimmed === '') {
    return 'Zero';
  }

  const padded = trimmed.padStart(10, '0');
  const arab = padded.slice(0, -9).replace(/^0+/, '');
  const crore = Number(padded.slice(-9, -7));
  const lakhs = Number(padded.slice(-7, -5));
  const thousand = Number(padded.slice(-5, -3));
  const hundreds = Number(padded.slice(-3));

  const parts = [];

  if (arab !== '') {
    const count = arab.length <= 2 ? belowHundred(Number(arab), hyphen) : integerWords(arab, lakh, hyphen);
    parts.push(`${count} Arab`);
  }

  if (crore > 0) parts.push(`${belowHundred(crore, hyphen)} Crore`);
  if (lakhs > 0) parts.push(`${belowHundred(lakhs, hyphen)} ${lakh}`);
  if (thousand > 0) parts.push(`${belowHundred(thousand, hyphen)} Thousand`);
  if (hundreds > 0) parts.push(belowThousand(hundreds, hyphen));

  return parts.join(' ');
}

/**
 * @param {number} number  0 to 999
 * @param {boolean} hyphen
 * @returns {string}
 */
function belowThousand(number, hyphen) {
  const hundreds = Math.floor(number / 100);
  const rest = number % 100;
  const parts = [];

  if (hundreds > 0) parts.push(`${ONES[hundreds]} Hundred`);
  if (rest > 0) parts.push(belowHundred(rest, hyphen));

  return parts.join(' ');
}

/**
 * @param {number} number  0 to 99
 * @param {boolean} hyphen
 * @returns {string}
 */
function belowHundred(number, hyphen) {
  if (number < 20) {
    return ONES[number];
  }

  const tens = TENS[Math.floor(number / 10)];
  const ones = number % 10;

  return ones === 0 ? tens : `${tens}${hyphen ? '-' : ' '}${ONES[ones]}`;
}
