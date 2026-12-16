import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Decimal, InvalidAmountError } from '../js/lib/decimal.js';

test('parses plain decimals, signs and scientific notation', () => {
  assert.equal(Decimal.from('1500').toString(), '1500');
  assert.equal(Decimal.from('-1500.750').toString(), '-1500.75');
  assert.equal(Decimal.from('+.5').toString(), '0.5');
  assert.equal(Decimal.from('7.').toString(), '7');
  assert.equal(Decimal.from('0007.10').toString(), '7.1');
  assert.equal(Decimal.from('1.5e6').toString(), '1500000');
  assert.equal(Decimal.from('125E-2').toString(), '1.25');
  assert.equal(Decimal.from('1e-3').toString(), '0.001');
  assert.equal(Decimal.from('  42  ').toString(), '42');
});

test('accepts numbers and bigints without float noise', () => {
  assert.equal(Decimal.from(19.99).toString(), '19.99');
  assert.equal(Decimal.from(0.1 + 0.2).toString(), '0.30000000000000004');
  assert.equal(Decimal.from(1e21).toString(), '1000000000000000000000');
  assert.equal(Decimal.from(12345678901234567890n).toString(), '12345678901234567890');
});

test('rejects invalid input', () => {
  for (const value of ['', '   ', 'abc', '1,500', '1.2.3', '.', '-', 'e5', '1e1001', NaN, Infinity]) {
    assert.throws(() => Decimal.from(/** @type {any} */ (value)), InvalidAmountError, String(value));
  }
  assert.throws(() => Decimal.from(/** @type {any} */ (null)), InvalidAmountError);
});

test('negative zero is never negative', () => {
  assert.equal(Decimal.from('-0.000').negative, false);
  assert.equal(Decimal.from('-0.001').round(2).negative, false);
  assert.equal(Decimal.from('-0.001').round(2).toString(), '0');
});

test('rounds half away from zero on the decimal digits', () => {
  const round = (value, decimals) => {
    const d = Decimal.from(value).round(decimals);
    return `${d.negative ? '-' : ''}${d.integer}${decimals > 0 ? `.${d.fraction}` : ''}`;
  };

  assert.equal(round('2.675', 2), '2.68');
  assert.equal(round('1.005', 2), '1.01');
  assert.equal(round('-2.5', 0), '-3');
  assert.equal(round('2.4', 0), '2');
  assert.equal(round('9.995', 2), '10.00');
  assert.equal(round('999.9996', 3), '1000.000');
  assert.equal(round('1.5', 3), '1.500');
  assert.throws(() => Decimal.from('1').round(-1), RangeError);
});

test('shiftLeft divides by powers of ten', () => {
  assert.equal(Decimal.from('1250000').shiftLeft(5).toString(), '12.5');
  assert.equal(Decimal.from('5').shiftLeft(3).toString(), '0.005');
  assert.equal(Decimal.from('5').shiftLeft(0).toString(), '5');
});

test('isZero', () => {
  assert.equal(Decimal.from('0.000').isZero(), true);
  assert.equal(Decimal.from('0.001').isZero(), false);
});
