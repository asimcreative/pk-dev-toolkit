import { test } from 'node:test';
import assert from 'node:assert/strict';
import { inspectCnic } from '../js/lib/cnic.js';
import { inspectIban } from '../js/lib/iban.js';
import { inspectMobile } from '../js/lib/mobile.js';
import { cleanPasted, explainPasted } from '../js/lib/text.js';

test('cleanPasted leaves ordinary text alone', () => {
  for (const text of ['35202-1234567-1', '+92 (0)300 1234567', 'abc', '\u06F0\u06F3']) {
    assert.equal(cleanPasted(text), text);
    assert.equal(explainPasted(text), null);
  }
});

// The validators keep the rules of the PHP and npm packages, so such a value
// is still rejected, but the reason names the character nobody can see.
test('the validators name a hidden character or a long dash', () => {
  assert.match(inspectMobile('\u202A+92 300 1234567\u202C').reason, /hidden character \(U\+202A\)/);
  assert.match(inspectCnic('3520212345671\u200B').reason, /hidden character \(U\+200B\)/);
  assert.match(inspectIban('PK36\u00A0SCBL0000001123456702').reason, /hidden character \(U\+00A0\)/);
  assert.match(inspectCnic('35202\u20131234567\u20131').reason, /long dash/);
});
