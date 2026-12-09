import test from 'node:test';
import assert from 'node:assert/strict';
import { csvCell } from '../../web-dashboard/src/utils/csv.ts';

test('text that a spreadsheet would run as a formula is neutralised', () => {
  for (const text of ['=HYPERLINK("http://x")', '+1+1', '-2+3', '@SUM(A1)', '|calc', '\tx', ' =cmd', '  @x']) {
    assert.ok(csvCell(text).replace(/^"/, '').startsWith("'"), text);
  }
});

test('numbers and ordinary text stay as they are', () => {
  assert.equal(csvCell('-3'), '-3');
  assert.equal(csvCell('2.5'), '2.5');
  assert.equal(csvCell(7), '7');
  assert.equal(csvCell('hyvä päivä'), 'hyvä päivä');
  assert.equal(csvCell(null), '');
});

test('quotes, commas and line breaks are quoted', () => {
  assert.equal(csvCell('a,b'), '"a,b"');
  assert.equal(csvCell('say "hi"'), '"say ""hi"""');
  assert.equal(csvCell('two\nlines'), '"two\nlines"');
});
