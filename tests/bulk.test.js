import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MAX_ENTRIES, bulkToCsv, cleanList, detectType, splitEntries } from '../js/lib/bulk.js';

test('splitEntries handles lines, commas, semicolons, tabs and pipes', () => {
  assert.deepEqual(splitEntries('0300 1234567\r\n\n 35202-1234567-1 ,0321-7654321;a\tb|c '), [
    '0300 1234567',
    '35202-1234567-1',
    '0321-7654321',
    'a',
    'b',
    'c',
  ]);
  assert.deepEqual(splitEntries('  \n , ; '), []);
});

test('splitEntries also splits on the Arabic comma and semicolon and on Unicode line separators', () => {
  assert.deepEqual(splitEntries('0300 1234567، 0321 7654321؛0333 1112223\u20280345 1234567\u2029'), [
    '0300 1234567',
    '0321 7654321',
    '0333 1112223',
    '0345 1234567',
  ]);
  assert.equal(cleanList('0300 1234567، 0321 7654321').stats.valid, 2);
});

test('detectType tells CNICs and mobiles apart', () => {
  assert.equal(detectType('35202-1234567-1'), 'cnic');
  assert.equal(detectType('3520212345671'), 'cnic');
  assert.equal(detectType('35202-123456-1'), 'cnic');
  assert.equal(detectType('0300-1234567'), 'mobile');
  assert.equal(detectType('+92 300 1234567'), 'mobile');
  assert.equal(detectType('00923001234567'), 'mobile');
  assert.equal(detectType('923001234567'), 'mobile');
  assert.equal(detectType('3001234567'), 'mobile');
  assert.equal(detectType('+44 7700 900123'), 'mobile');
  assert.equal(detectType('12345'), 'unknown');
  assert.equal(detectType('hello'), 'unknown');
});

test('cleanList removes what copying adds to a number', () => {
  const { rows, stats } = cleanList(
    [
      '\u202A+92 300 1234567\u202C', // direction marks, as copied from a chat or contact card
      '0321\u00A07654321', // non-breaking space
      '35202\u20131234567\u20131', // en dashes
      '\u200B4210112345678', // zero-width space
    ].join('\n'),
  );

  assert.deepEqual(rows.map((row) => row.value), ['+923001234567', '+923217654321', '35202-1234567-1', '42101-1234567-8']);
  assert.equal(stats.invalid, 0);
  assert.equal(rows[0].input, '\u202A+92 300 1234567\u202C');
});

test('cleanList validates, formats and counts', () => {
  const { rows, stats } = cleanList(
    ['0300-1234567', '35202-1234567-4', '+92 300 1234567', '021-35123456', 'banana', '3520212345671'].join('\n'),
  );

  assert.deepEqual(stats, { total: 6, valid: 4, invalid: 2, duplicates: 1, mobile: 2, cnic: 2, skipped: 0 });

  assert.deepEqual(rows[0], {
    line: 1,
    input: '0300-1234567',
    type: 'mobile',
    valid: true,
    value: '+923001234567',
    gender: '',
    note: '',
    duplicate: false,
  });
  assert.equal(rows[1].value, '35202-1234567-4');
  assert.equal(rows[1].gender, 'female');
  assert.equal(rows[2].duplicate, true);
  assert.equal(rows[2].note, 'Duplicate of entry 1.');
  assert.equal(rows[3].valid, false);
  assert.match(rows[3].note, /landline/);
  assert.equal(rows[4].type, 'unknown');
  assert.equal(rows[5].gender, 'male');
});

test('cleanList honours a forced mode and mobile format', () => {
  const forced = cleanList('35202-1234567-1', { mode: 'mobile' });
  assert.equal(forced.rows[0].type, 'mobile');
  assert.equal(forced.rows[0].valid, false);

  const local = cleanList('+923001234567\n00923331234567', { mode: 'mobile', mobileFormat: 'local' });
  assert.deepEqual(
    local.rows.map((row) => row.value),
    ['0300-1234567', '0333-1234567'],
  );
});

test('bulkToCsv filters invalid rows and duplicates on request', () => {
  const { rows } = cleanList('0300-1234567\n03001234567\nnope\n=HYPERLINK("x")');

  assert.equal(
    bulkToCsv(rows),
    [
      'line,input,type,status,value,gender,note',
      '1,0300-1234567,mobile,valid,+923001234567,,',
      '3,nope,unknown,invalid,,,Not recognised as a CNIC or a mobile number.',
      '4,"\'=HYPERLINK(""x"")",unknown,invalid,,,Not recognised as a CNIC or a mobile number.',
      '',
    ].join('\r\n'),
  );

  assert.equal(
    bulkToCsv(rows, { includeInvalid: false, removeDuplicates: false }),
    [
      'line,input,type,status,value,gender,note',
      '1,0300-1234567,mobile,valid,+923001234567,,',
      '2,03001234567,mobile,duplicate,+923001234567,,Duplicate of entry 1.',
      '',
    ].join('\r\n'),
  );
});

test('cleanList reports entries past the limit instead of dropping them silently', () => {
  const text = Array.from({ length: MAX_ENTRIES + 3 }, () => '0300-1234567').join('\n');
  const { rows, stats } = cleanList(text);

  assert.equal(rows.length, MAX_ENTRIES);
  assert.equal(stats.total, MAX_ENTRIES);
  assert.equal(stats.skipped, 3);
});
