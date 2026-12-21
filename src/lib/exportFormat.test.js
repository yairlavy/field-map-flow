// Run: node --test src/lib/*.test.js
import test from 'node:test';
import assert from 'node:assert/strict';
import { photoRelativePath, toCSV } from './exportFormat.js';

test('a house number cannot leave its folder or break the link formula', () => {
  assert.equal(photoRelativePath('12/3', 'p1', 'דנה לוי'), 'photos/house_12_3/p1_דנה_לוי.jpg');
  assert.equal(photoRelativePath('../../x', 'p1', 'a').split('/').length, 3);
  assert.ok(!photoRelativePath('1"&WEBSERVICE("http://x")&"', 'p1', 'a').includes('"'));
  assert.equal(photoRelativePath('', 'p1', 'a'), 'photos/house_unknown/p1_a.jpg');
});

test('field values cannot run as formulas, phones and numbers stay as they are', () => {
  const [, row] = toCSV(['a', 'b', 'c', 'd', 'photoLink'], [{
    a: '=HYPERLINK("http://x","click")', b: '+972-50-1234567', c: -33.9, d: '@SUM(1)', photoLink: '=HYPERLINK("photos/a.jpg", "Open photo")',
  }]).split('\n');
  assert.equal(row, `"'=HYPERLINK(""http://x"",""click"")","+972-50-1234567","-33.9","'@SUM(1)","=HYPERLINK(""photos/a.jpg"", ""Open photo"")"`);
});

test('empty values stay empty and zero stays zero', () => {
  assert.equal(toCSV(['a', 'b', 'c'], [{ a: 0, b: null }]).split('\n')[1], '"0","",""');
});
