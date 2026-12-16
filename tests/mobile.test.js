import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  formatMobile,
  inspectMobile,
  isValidMobile,
  MOBILE_FORMATS,
  normalizeMobile,
} from '../js/lib/mobile.js';

test('normalises every common way of writing a mobile number', () => {
  for (const value of [
    '03001234567',
    '0300-1234567',
    '0300 1234567',
    '+92 300 1234567',
    '+92-300-1234567',
    '923001234567',
    '00923001234567',
    '(0300) 123.4567',
    ' 0300\t1234567 ',
  ]) {
    assert.equal(normalizeMobile(value), '+923001234567', value);
  }
});

test('rejects numbers that are not Pakistani mobiles', () => {
  for (const value of [
    '',
    '021-35123456',
    '0300123456',
    '030012345678',
    '+923001234567x',
    '+44 7700 900123',
    '3001234567',
    '04001234567',
    '0300_1234567',
    null,
    12.5,
  ]) {
    assert.equal(isValidMobile(value), false, String(value));
  }
});

test('formats in all three styles', () => {
  assert.deepEqual(MOBILE_FORMATS, ['e164', 'local', 'international']);
  assert.equal(formatMobile('03001234567'), '+923001234567');
  assert.equal(formatMobile('03001234567', 'local'), '0300-1234567');
  assert.equal(formatMobile('03001234567', 'international'), '+92 300 1234567');
  assert.equal(formatMobile('03001234567', /** @type {any} */ ('other')), '+923001234567');
  assert.equal(formatMobile('nope', 'local'), null);
});

test('inspectMobile returns every format plus wa.me digits', () => {
  assert.deepEqual(inspectMobile('0333-7654321'), {
    valid: true,
    empty: false,
    e164: '+923337654321',
    local: '0333-7654321',
    international: '+92 333 7654321',
    digits: '923337654321',
    reason: null,
  });
});

test('inspectMobile explains rejected input', () => {
  assert.equal(inspectMobile('').reason, 'Enter a mobile number.');
  assert.match(inspectMobile('0300-12345ab').reason, /^Use digits only/);
  assert.equal(inspectMobile('1234567890').reason, 'Start with 03, +92, 92 or 0092.');
  assert.match(inspectMobile('021-35123456').reason, /landline/);
  assert.equal(
    inspectMobile('0300-123456').reason,
    'Expected 10 digits after the leading 0; found 9 digits.',
  );
  assert.equal(
    inspectMobile('+92 300 12345678').reason,
    'Expected 10 digits after +92; found 11 digits.',
  );
});
