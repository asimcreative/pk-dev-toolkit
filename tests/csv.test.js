import { test } from 'node:test';
import assert from 'node:assert/strict';
import { csvCell, neutralizeFormula, toCsv } from '../js/lib/csv.js';

test('quotes cells with commas, quotes and line breaks', () => {
  assert.equal(csvCell('plain'), 'plain');
  assert.equal(csvCell('a,b'), '"a,b"');
  assert.equal(csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(csvCell('two\nlines'), '"two\nlines"');
  assert.equal(csvCell(42), '42');
  assert.equal(csvCell(null), '');
  assert.equal(csvCell(undefined), '');
});

test('neutralises spreadsheet formulas but keeps phone numbers intact', () => {
  assert.equal(neutralizeFormula('=SUM(A1:A2)'), "'=SUM(A1:A2)");
  assert.equal(neutralizeFormula('@cmd'), "'@cmd");
  assert.equal(neutralizeFormula('+cmd|calc'), "'+cmd|calc");
  assert.equal(neutralizeFormula('-2+3+cmd'), "'-2+3+cmd");
  assert.equal(neutralizeFormula('\t=1'), "'\t=1");
  assert.equal(neutralizeFormula('+923001234567'), '+923001234567');
  assert.equal(neutralizeFormula('+92 300 1234567'), '+92 300 1234567');
  assert.equal(neutralizeFormula('0300-1234567'), '0300-1234567');
  assert.equal(csvCell('=1,2'), '"\'=1,2"');
});

test('toCsv joins rows with CRLF and ends with a newline', () => {
  assert.equal(toCsv(['a', 'b'], [[1, 'x,y'], [2, '']]), 'a,b\r\n1,"x,y"\r\n2,\r\n');
});
