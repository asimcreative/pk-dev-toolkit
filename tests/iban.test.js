import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  bankName,
  formatIban,
  ibanBankCode,
  inspectIban,
  isValidIban,
  mod97,
  normalizeIban,
} from '../js/lib/iban.js';

const VALID = 'PK36SCBL0000001123456702';

test('accepts the reference IBAN in any spacing or case', () => {
  assert.equal(isValidIban(VALID), true);
  assert.equal(isValidIban('PK36 SCBL 0000 0011 2345 6702'), true);
  assert.equal(isValidIban('pk36scbl0000001123456702'), true);
  assert.equal(isValidIban(' pk36 scbl 0000\t0011 2345 6702\n'), true);
});

test('mod-97 of a valid IBAN is 1', () => {
  assert.equal(mod97(VALID), 1);
  assert.notEqual(mod97('PK37SCBL0000001123456702'), 1);
});

test('rejects bad check digits, wrong shape and non-strings', () => {
  for (const value of [
    'PK37SCBL0000001123456702',
    'PK36SCBL0000001123456703',
    'PK36SCBL000000112345670',
    'PK36SCBL00000011234567021',
    'GB36SCBL0000001123456702',
    'PK36SC1L0000001123456702',
    'PK36-SCBL-0000-0011-2345-6702',
    '',
    null,
    123,
  ]) {
    assert.equal(isValidIban(value), false, String(value));
  }
});

test('normalises, groups and extracts the bank code', () => {
  assert.equal(normalizeIban('pk36 scbl 0000 0011 2345 6702'), VALID);
  assert.equal(formatIban(VALID), 'PK36 SCBL 0000 0011 2345 6702');
  assert.equal(ibanBankCode(VALID), 'SCBL');
  assert.equal(formatIban('PK37SCBL0000001123456702'), null);
  assert.equal(ibanBankCode('nope'), null);
});

test('looks up common bank names and ignores prototype keys', () => {
  assert.equal(bankName('SCBL'), 'Standard Chartered Bank (Pakistan)');
  assert.equal(bankName('MEZN'), 'Meezan Bank');
  assert.equal(bankName('ZZZZ'), null);
  assert.equal(bankName('toString'), null);
});

test('inspectIban breaks a valid IBAN into its parts', () => {
  assert.deepEqual(inspectIban('pk36 scbl 0000 0011 2345 6702'), {
    valid: true,
    empty: false,
    compact: VALID,
    formatted: 'PK36 SCBL 0000 0011 2345 6702',
    checkDigits: '36',
    bankCode: 'SCBL',
    bankName: 'Standard Chartered Bank (Pakistan)',
    accountNumber: '0000001123456702',
    reason: null,
  });
});

test('inspectIban explains rejected input', () => {
  assert.equal(inspectIban('').reason, 'Enter an IBAN.');
  assert.equal(inspectIban('PK36-SCBL').reason, 'Use letters and digits only (spaces are fine).');
  assert.equal(inspectIban('GB29NWBK60161331926819').reason, 'A Pakistani IBAN starts with PK.');
  assert.equal(
    inspectIban('PK36SCBL00000011234567').reason,
    'A Pakistani IBAN has 24 characters; this has 22 characters.',
  );
  assert.equal(inspectIban('PKX6SCBL0000001123456702').reason, 'Characters 3 and 4 must be the two check digits.');
  assert.equal(inspectIban('PK36SCB10000001123456702').reason, 'Characters 5 to 8 must be the 4-letter bank code.');
  assert.equal(
    inspectIban('PK36SCBL00000011234567AB').reason,
    'The last 16 characters must be the account number digits.',
  );
  assert.match(inspectIban('PK37SCBL0000001123456702').reason, /check digits do not match/);
});
