import { test } from 'node:test';
import assert from 'node:assert/strict';
import { cnicGender, formatCnic, inspectCnic, isValidCnic, normalizeCnic } from '../js/lib/cnic.js';

test('accepts CNICs with both dashes or none', () => {
  assert.equal(isValidCnic('35202-1234567-1'), true);
  assert.equal(isValidCnic('3520212345671'), true);
  assert.equal(isValidCnic('  35202-1234567-1\n'), true);
  assert.equal(isValidCnic(3520212345671), true);
});

test('rejects malformed CNICs', () => {
  for (const value of [
    '',
    '35202-12345671',
    '352021234567-1',
    '05202-1234567-1',
    '35202-1234567-',
    '35202 1234567 1',
    '352021234567',
    '35202123456712',
    'abcde-fghijkl-m',
    null,
    undefined,
    3.5,
    {},
  ]) {
    assert.equal(isValidCnic(value), false, `expected ${String(value)} to be invalid`);
  }
});

test('non-breaking spaces are not trimmed, matching PHP trim()', () => {
  assert.equal(isValidCnic(' 35202-1234567-1'), false);
});

test('normalises and formats', () => {
  assert.equal(normalizeCnic('35202-1234567-1'), '3520212345671');
  assert.equal(formatCnic('3520212345671'), '35202-1234567-1');
  assert.equal(formatCnic('35202-12345671'), null);
  assert.equal(normalizeCnic('nope'), null);
});

test('reads gender from the last digit', () => {
  assert.equal(cnicGender('35202-1234567-1'), 'male');
  assert.equal(cnicGender('35202-1234567-4'), 'female');
  assert.equal(cnicGender('3520212345670'), 'female');
  assert.equal(cnicGender('bad'), null);
});

test('inspectCnic returns the full picture for valid input', () => {
  assert.deepEqual(inspectCnic(' 3520212345679 '), {
    valid: true,
    empty: false,
    digits: '3520212345679',
    formatted: '35202-1234567-9',
    gender: 'male',
    genderDigit: '9',
    reason: null,
  });
});

test('inspectCnic explains why input was rejected', () => {
  assert.equal(inspectCnic('').empty, true);
  assert.equal(inspectCnic('   ').reason, 'Enter a CNIC number.');
  assert.equal(inspectCnic('35202/1234567/1').reason, 'Only digits and dashes are allowed.');
  assert.equal(inspectCnic('35202-123456-1').reason, 'A CNIC has 13 digits; this has 12 digits.');
  assert.equal(inspectCnic('0520212345671').reason, 'A CNIC cannot start with 0.');
  assert.equal(
    inspectCnic('35202-12345671').reason,
    'Put dashes in both places (XXXXX-XXXXXXX-X) or leave them out.',
  );
});
