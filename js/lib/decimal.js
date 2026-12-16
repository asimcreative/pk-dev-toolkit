/**
 * An exact decimal number held as digit strings, so amounts never pass
 * through floating point arithmetic. 19.99 stays 19.99 and 2.675 rounds
 * to 2.68, not 2.67.
 */

const MAX_EXPONENT = 1000;

const NUMBER = /^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/;

export class InvalidAmountError extends Error {
  /** @param {string} message */
  constructor(message) {
    super(message);
    this.name = 'InvalidAmountError';
  }
}

export class Decimal {
  /**
   * Use Decimal.from() instead.
   *
   * @param {boolean} negative
   * @param {string} integer   Digits only, no leading zeros ("0" for zero).
   * @param {string} fraction  Digits only, may be empty.
   */
  constructor(negative, integer, fraction) {
    /** @readonly */ this.negative = negative;
    /** @readonly */ this.integer = integer;
    /** @readonly */ this.fraction = fraction;
    Object.freeze(this);
  }

  /**
   * Accepts finite numbers, bigints and numeric strings: "1500", "-1500.75",
   * "+.5", "7." and scientific notation such as "1.5e6". Surrounding
   * whitespace is ignored. Thousands separators are rejected.
   *
   * @param {number | bigint | string} value
   * @returns {Decimal}
   */
  static from(value) {
    if (typeof value === 'bigint') {
      return Decimal.parse(String(value));
    }

    if (typeof value === 'number') {
      if (!Number.isFinite(value)) {
        throw new InvalidAmountError('The amount must be a finite number.');
      }

      // String() gives the shortest text that round-trips, e.g. "19.99".
      return Decimal.parse(String(value));
    }

    if (typeof value !== 'string') {
      throw new InvalidAmountError('The amount must be a number or a numeric string.');
    }

    const trimmed = value.trim();

    if (trimmed === '') {
      throw new InvalidAmountError('Enter an amount.');
    }

    return Decimal.parse(trimmed);
  }

  /**
   * @param {string} value
   * @returns {Decimal}
   */
  static parse(value) {
    const m = NUMBER.exec(value);

    if (m === null || (m[2] === '' && (m[3] ?? '') === '')) {
      throw new InvalidAmountError(`"${value}" is not a valid amount.`);
    }

    const negative = m[1] === '-';
    let integer = m[2];
    let fraction = m[3] ?? '';
    const exponent = m[4] ? Number.parseInt(m[4], 10) : 0;

    if (Math.abs(exponent) > MAX_EXPONENT) {
      throw new InvalidAmountError(`"${value}" is out of the supported range.`);
    }

    if (exponent !== 0) {
      const digits = integer + fraction;
      const point = integer.length + exponent;

      if (point <= 0) {
        integer = '0';
        fraction = '0'.repeat(-point) + digits;
      } else if (point >= digits.length) {
        integer = digits + '0'.repeat(point - digits.length);
        fraction = '';
      } else {
        integer = digits.slice(0, point);
        fraction = digits.slice(point);
      }
    }

    return Decimal.make(negative, integer, fraction.replace(/0+$/, ''));
  }

  /**
   * Normalises leading zeros and never keeps a negative zero.
   *
   * @param {boolean} negative
   * @param {string} integer
   * @param {string} fraction
   * @returns {Decimal}
   */
  static make(negative, integer, fraction) {
    const int = integer.replace(/^0+/, '') || '0';
    const zero = int === '0' && /^0*$/.test(fraction);

    return new Decimal(negative && !zero, int, fraction);
  }

  /** @returns {boolean} */
  isZero() {
    return this.integer === '0' && /^0*$/.test(this.fraction);
  }

  /**
   * Rounds half away from zero to exactly `decimals` fraction digits.
   *
   * @param {number} decimals
   * @returns {Decimal}
   */
  round(decimals) {
    if (!Number.isInteger(decimals) || decimals < 0) {
      throw new RangeError('The number of decimals must be a whole number, zero or more.');
    }

    if (this.fraction.length <= decimals) {
      return Decimal.make(this.negative, this.integer, this.fraction.padEnd(decimals, '0'));
    }

    let digits = this.integer + this.fraction.slice(0, decimals);

    if (Number(this.fraction[decimals]) >= 5) {
      digits = increment(digits);
    }

    if (decimals === 0) {
      return Decimal.make(this.negative, digits, '');
    }

    return Decimal.make(this.negative, digits.slice(0, -decimals), digits.slice(-decimals));
  }

  /**
   * Divides by 10^places by moving the decimal point left.
   *
   * @param {number} places
   * @returns {Decimal}
   */
  shiftLeft(places) {
    if (places <= 0) {
      return this;
    }

    const integer = this.integer.padStart(places + 1, '0');

    return Decimal.make(
      this.negative,
      integer.slice(0, -places),
      integer.slice(-places) + this.fraction,
    );
  }

  /** @returns {string} The fraction without trailing zeros. */
  trimmedFraction() {
    return this.fraction.replace(/0+$/, '');
  }

  /** @returns {string} */
  toString() {
    const fraction = this.trimmedFraction();

    return `${this.negative ? '-' : ''}${this.integer}${fraction ? `.${fraction}` : ''}`;
  }
}

/**
 * Adds one to a digit string: "129" => "130", "999" => "1000".
 *
 * @param {string} digits
 * @returns {string}
 */
function increment(digits) {
  const chars = digits.split('');
  let i = chars.length - 1;

  while (i >= 0) {
    if (chars[i] !== '9') {
      chars[i] = String(Number(chars[i]) + 1);
      return chars.join('');
    }

    chars[i] = '0';
    i--;
  }

  return `1${chars.join('')}`;
}
