import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  chequePkr,
  cleanAmountInput,
  formatPkr,
  groupDigits,
  InvalidAmountError,
  shortPkr,
  wordsPkr,
} from '../js/lib/amount.js';

test('groupDigits uses lakh and crore grouping', () => {
  assert.equal(groupDigits('0'), '0');
  assert.equal(groupDigits('999'), '999');
  assert.equal(groupDigits('1000'), '1,000');
  assert.equal(groupDigits('100000'), '1,00,000');
  assert.equal(groupDigits('12345678'), '1,23,45,678');
  assert.equal(groupDigits('1234567890'), '1,23,45,67,890');
});

test('formatPkr', () => {
  assert.equal(formatPkr(0), '0.00');
  assert.equal(formatPkr(1500), '1,500.00');
  assert.equal(formatPkr(100000), '1,00,000.00');
  assert.equal(formatPkr('12345678.5'), '1,23,45,678.50');
  assert.equal(formatPkr(12345678.5), '1,23,45,678.50');
  assert.equal(formatPkr('98765432.1'), '9,87,65,432.10');
  assert.equal(formatPkr('123456.5', { decimals: 0 }), '1,23,457');
  assert.equal(formatPkr('2.675'), '2.68');
  assert.equal(formatPkr(0.1 + 0.2), '0.30');
  assert.equal(formatPkr(19.99), '19.99');
});

test('formatPkr symbols and negatives', () => {
  assert.equal(formatPkr(1500, { symbol: true }), 'Rs. 1,500.00');
  assert.equal(formatPkr(1500, { symbol: 'PKR' }), 'PKR 1,500.00');
  assert.equal(formatPkr(1500, { symbol: '₨' }), '₨ 1,500.00');
  assert.equal(formatPkr(-1500), '-1,500.00');
  assert.equal(formatPkr(-1500, { symbol: true }), '-Rs. 1,500.00');
  assert.equal(formatPkr(-1500, { symbol: true, parentheses: true }), '(Rs. 1,500.00)');
  assert.equal(formatPkr('-0.001'), '0.00');
});

test('formatPkr keeps precision beyond floats when given strings', () => {
  assert.equal(formatPkr('12345678901234567890.125'), '1,23,45,67,89,01,23,45,67,890.13');
});

test('shortPkr', () => {
  assert.equal(shortPkr(950), '950');
  assert.equal(shortPkr(45000), '45 Thousand');
  assert.equal(shortPkr(1250000), '12.5 Lac');
  assert.equal(shortPkr(1200000), '12 Lac');
  assert.equal(shortPkr(23000000), '2.3 Crore');
  assert.equal(shortPkr(5000000000), '5 Arab');
  assert.equal(shortPkr(-1250000), '-12.5 Lac');
  assert.equal(shortPkr(9999999), '1 Crore');
  assert.equal(shortPkr(9999), '10 Thousand');
  assert.equal(shortPkr(999.96), '1 Thousand');
  assert.equal(shortPkr('125000000000000'), '1,25,000 Arab');
});

test('shortPkr options', () => {
  assert.equal(shortPkr(1234567, { precision: 2 }), '12.35 Lac');
  assert.equal(shortPkr(1250000, { lakh: 'Lakh' }), '12.5 Lakh');
  assert.equal(shortPkr(23000000, { labels: { crore: 'Cr' } }), '2.3 Cr');
  assert.equal(shortPkr(45000, { labels: { thousand: 'K' }, separator: '' }), '45K');
  assert.equal(shortPkr(23000000, { symbol: 'PKR' }), 'PKR 2.3 Crore');
  assert.throws(() => shortPkr(1, { precision: -1 }), RangeError);
});

test('wordsPkr', () => {
  assert.equal(wordsPkr(0), 'Zero Rupees');
  assert.equal(wordsPkr(1), 'One Rupee');
  assert.equal(wordsPkr(1.25), 'One Rupee and Twenty-Five Paisa');
  assert.equal(wordsPkr(0.5), 'Fifty Paisa');
  assert.equal(wordsPkr(100500), 'One Lakh Five Hundred Rupees');
  assert.equal(
    wordsPkr(12345678),
    'One Crore Twenty-Three Lakh Forty-Five Thousand Six Hundred Seventy-Eight Rupees',
  );
  assert.equal(wordsPkr(1000000050), 'One Arab Fifty Rupees');
  assert.equal(wordsPkr(-100), 'Minus One Hundred Rupees');
  assert.equal(wordsPkr('19.995'), 'Twenty Rupees');
  assert.equal(
    wordsPkr('99999999999.99'),
    'Ninety-Nine Arab Ninety-Nine Crore Ninety-Nine Lakh Ninety-Nine Thousand Nine Hundred Ninety-Nine Rupees and Ninety-Nine Paisa',
  );
  assert.equal(wordsPkr('1000000000000'), 'One Thousand Arab Rupees');
  assert.equal(wordsPkr('123000000000'), 'One Hundred Twenty-Three Arab Rupees');
});

test('wordsPkr options', () => {
  assert.equal(wordsPkr(500000, { lakh: 'Lac' }), 'Five Lac Rupees');
  assert.equal(
    wordsPkr(23456.75, { hyphen: false }),
    'Twenty Three Thousand Four Hundred Fifty Six Rupees and Seventy Five Paisa',
  );
});

test('chequePkr', () => {
  assert.equal(chequePkr(50000), 'Rupees Fifty Thousand Only');
  assert.equal(chequePkr(1), 'Rupees One Only');
  assert.equal(
    chequePkr('123456.75'),
    'Rupees One Lakh Twenty-Three Thousand Four Hundred Fifty-Six and Seventy-Five Paisa Only',
  );
  assert.equal(chequePkr(0.75), 'Seventy-Five Paisa Only');
  assert.equal(chequePkr(0), 'Rupees Zero Only');
  assert.equal(chequePkr('-0.001'), 'Rupees Zero Only');
  assert.throws(() => chequePkr(-500), InvalidAmountError);
});

test('cleanAmountInput accepts what people paste', () => {
  assert.equal(cleanAmountInput('Rs. 1,23,456.50'), '123456.50');
  assert.equal(cleanAmountInput('rs 5,000'), '5000');
  assert.equal(cleanAmountInput('PKR 2 500'), '2500');
  assert.equal(cleanAmountInput('₨1,500'), '1500');
  assert.equal(cleanAmountInput('-Rs. 1,500'), '-1500');
  assert.equal(cleanAmountInput('1_000_000'), '1000000');
  assert.equal(formatPkr(cleanAmountInput('Rs. 1,23,45,678.5')), '1,23,45,678.50');
});
