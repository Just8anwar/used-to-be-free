import test from 'node:test';
import assert from 'node:assert/strict';
import { validateEntry, looksLikeDuplicate, receipt, monthly, niceDate, money, companies, slug, loadEntries, findDuplicates } from '../lib/entries.mjs';
import { parseForm } from '../lib/submission.mjs';
import { safeUrl, judge } from '../lib/links.mjs';

const link = { title: 'Blog', url: 'https://example.com/a', checked: '2026-01-02' };
const good = { id: 'app-thing', app: 'App', company: 'Co', category: 'Social', feature: 'Thing', status: 'paid', changed: '2024-05', price: { amount: 5, per: 'month' }, plan: 'Plus', stillFree: 'Nothing.', comment: 'Ha.', promo: 'WOW!', source: link, priceSource: link };

test('a complete entry passes', () => assert.deepEqual(validateEntry(good, '2026-02-01'), []));
test('missing fields, bad dates and bad links are caught', () => {
  const p = validateEntry({ ...good, app: '', changed: '2030-01', price: { amount: NaN, per: '' }, source: { ...link, url: 'javascript:alert(1)' } }, '2026-02-01').join('\n');
  for (const w of ['app name', 'future', 'price as a number', 'per (month', 'source link']) assert.match(p, new RegExp(w.replace('(', '\\(')));
});
test('duplicates: same app and same idea, not just same app', () => {
  assert.ok(looksLikeDuplicate(good, { ...good, id: 'x', app: 'APP', feature: 'the Thing' }));
  assert.ok(!looksLikeDuplicate(good, { ...good, id: 'x', feature: 'Something else entirely' }));
});
test('a receipt charges each plan once and turns years into months', () => {
  const r = receipt([good, { ...good, id: 'b' }, { ...good, id: 'c', plan: 'Year', price: { amount: 24, per: 'year' } }, { ...good, id: 'd', plan: 'API', price: { amount: 0.24, per: '1,000 calls' } }, { ...good, id: 'e', plan: 'Basic', coveredBy: 'Plus', price: { amount: 3, per: 'month' } }]);
  assert.equal(r.total, 7); assert.equal(r.lines.filter((l) => l.amount === null).length, 1);
});
test('small helpers', () => {
  assert.equal(monthly({ amount: 3, per: 'user a month' }), 3); assert.equal(monthly({ amount: 3, per: 'once' }), null);
  assert.equal(niceDate('2024-05-03'), '3 May 2024'); assert.equal(niceDate('2024'), '2024');
  assert.equal(money(5), '$5'); assert.equal(money(5.5), '$5.50'); assert.equal(slug("Tom's X+ Café"), 'toms-x-plus-cafe');
});
test('ranking: more points first', () => {
  const c = companies([good, { ...good, id: 'z', company: 'Big', status: 'paid' }, { ...good, id: 'y', company: 'Big', status: 'limited', plan: 'B' }]);
  assert.equal(c[0].name, 'Big'); assert.equal(c[0].points, 4);
});
test('the GitHub form becomes a valid entry', () => {
  const body = ['App', 'Foo', 'Company', 'Foo Inc', 'Aisle', 'Music', 'Feature', 'Skips <b>', 'What happened', 'Still free, but limited', 'Date it changed', '2024-05-01', 'Price now, in US dollars', '$9.99', 'Price is per', 'month', 'Name of the paid plan', 'Foo Plus', 'What is still free', '6 an hour.', 'Link that proves the change', 'https://www.example.com/x', 'Link that shows the price', 'https://example.com/p', 'Funny comment', 'Ha.', 'Fake promotion', 'SKIP IT!'].map((s, i) => (i % 2 ? s : `### ${s}`)).join('\n\n');
  const e = parseForm(body, '2026-01-01');
  assert.deepEqual(validateEntry(e, '2026-02-01'), []);
  assert.equal(e.id, 'foo-skips-b'); assert.equal(e.price.amount, 9.99); assert.equal(e.source.title, 'example.com'); assert.equal(e.status, 'limited');
});
test('an empty form lists what is missing instead of crashing', () => assert.ok(validateEntry(parseForm('### App\n\n_No response_', '2026-01-01')).length > 8));
test('links: only normal https sites, and robot blocks are not called dead', () => {
  for (const u of ['http://a.com', 'https://127.0.0.1/', 'https://x.internal/', 'https://a.com:8080/', 'https://u:p@a.com/']) assert.ok(!safeUrl(u), u);
  assert.ok(safeUrl('https://help.a.co.uk/x?y=1'));
  assert.equal(judge(403), 'unsure'); assert.equal(judge(404), 'dead'); assert.equal(judge(200), 'ok');
});
test('everything on the real shelf is valid and unique', () => {
  const all = loadEntries(new URL('../data/entries/', import.meta.url).pathname);
  assert.deepEqual(all.flatMap((e) => validateEntry(e).map((p) => `${e._file}: ${p}`)), []);
  assert.deepEqual(findDuplicates(all).map((d) => d.map((e) => e.id)), []);
});
