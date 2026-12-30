// Everything that knows what an entry looks like: loading, checking, dates, prices, sums.
import fs from 'node:fs';
import path from 'node:path';

export const CATEGORIES = ['Social', 'Streaming', 'Music', 'Games', 'Storage', 'Photo and video', 'Notes and writing', 'Work and meetings', 'Design', 'Developer tools', 'Learning', 'Health and fitness', 'Smart home', 'Travel and maps', 'Money and shopping', 'Dating', 'News', 'Security', 'AI', 'Computers and phones'];
export const STATUSES = {
  paid: { label: 'Fully paywalled', points: 3 },
  extra: { label: 'Was included, now costs extra', points: 2 },
  limited: { label: 'Still free, but limited', points: 1 },
};
const DATE = /^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$/;
const FULL = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;
const LIMITS = { app: 30, company: 40, feature: 60, comment: 140, stillFree: 160, promo: 34 };

export const slug = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/&/g, ' and ').replace(/\+/g, ' plus ').replace(/['’.]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function loadEntries(dir) {
  return fs.readdirSync(dir).filter((f) => f.endsWith('.json')).sort().map((f) => {
    const raw = fs.readFileSync(path.join(dir, f), 'utf8');
    try { return { ...JSON.parse(raw), _file: f }; } catch (e) { throw new Error(`${f} is not valid JSON: ${e.message}`); }
  });
}

const isHttps = (u) => { try { return new URL(u).protocol === 'https:'; } catch { return false; } };

/** Problems with one entry, in plain words. An empty list means it is fine. */
export function validateEntry(e, today = new Date().toISOString().slice(0, 10)) {
  const p = [];
  const need = (k, name) => { if (typeof e[k] !== 'string' || !e[k].trim()) p.push(`Missing: ${name}`); };
  need('app', 'app name'); need('company', 'company'); need('feature', 'feature'); need('stillFree', 'what is still free');
  need('comment', 'funny comment'); need('promo', 'promo line'); need('plan', 'name of the paid plan');
  for (const [k, max] of Object.entries(LIMITS)) if (typeof e[k] === 'string' && e[k].length > max) p.push(`Too long: ${k} is ${e[k].length} characters, the limit is ${max}`);
  if (!e.id || e.id !== slug(e.id)) p.push('The id must be lowercase words joined with dashes');
  if (e._file && e._file !== `${e.id}.json`) p.push(`The file name should be ${e.id}.json`);
  if (!CATEGORIES.includes(e.category)) p.push(`Category must be one of: ${CATEGORIES.join(', ')}`);
  if (!STATUSES[e.status]) p.push('Status must be paid, limited or extra');
  if (!DATE.test(e.changed || '')) p.push('The change date must look like 2024, 2024-05 or 2024-05-31');
  else if (e.changed > today) p.push('The change date is in the future');
  if (e.freeSince !== undefined && !DATE.test(e.freeSince)) p.push('freeSince must look like 2024, 2024-05 or 2024-05-31');
  else if (e.freeSince && e.freeSince > e.changed) p.push('freeSince is after the change date');
  if (!e.price || typeof e.price.amount !== 'number' || !(e.price.amount > 0)) p.push('Missing: price as a number above 0');
  if (!e.price || typeof e.price.per !== 'string' || !e.price.per.trim()) p.push('Missing: what the price is per (month, year, once)');
  for (const [k, name] of [['source', 'source'], ['priceSource', 'price source']]) {
    const s = e[k];
    if (!s || !isHttps(s.url)) p.push(`Missing: ${name} link starting with https://`);
    if (!s || !s.title) p.push(`Missing: ${name} name`);
    if (!s || !FULL.test(s.checked || '')) p.push(`Missing: date the ${name} was checked, like 2026-12-30`);
    else if (s.checked > today) p.push(`The ${name} was checked in the future`);
  }
  return p;
}

const words = (s) => new Set(slug(s).split('-').filter((w) => w.length > 2 && !['the', 'and', 'your', 'for', 'free', 'with', 'more', 'than', 'app'].includes(w)));
/** Same app and mostly the same words in the feature. */
export function looksLikeDuplicate(a, b) {
  if (slug(a.app) !== slug(b.app)) return false;
  const x = words(a.feature), y = words(b.feature);
  if (!x.size || !y.size) return slug(a.feature) === slug(b.feature);
  const shared = [...x].filter((w) => y.has(w)).length;
  return shared / Math.min(x.size, y.size) >= 0.6;
}
export function findDuplicates(entries) {
  const out = [];
  const ids = new Map();
  entries.forEach((a, i) => {
    if (ids.has(a.id)) out.push([a, ids.get(a.id)]); else ids.set(a.id, a);
    for (let j = i + 1; j < entries.length; j++) if (a.id !== entries[j].id && looksLikeDuplicate(a, entries[j])) out.push([a, entries[j]]);
  });
  return out;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export function niceDate(d) {
  const [y, m, day] = d.split('-');
  return [day && Number(day), m && MONTHS[m - 1], y].filter(Boolean).join(' ');
}
export const money = (n) => `$${Number.isInteger(n) ? n.toLocaleString('en-US') : n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
export const perText = (per) => (per === 'once' ? 'one time' : /^(month|year|week)$/.test(per) ? `a ${per}` : `per ${per}`);
export const priceText = (p) => `${money(p.amount)} ${perText(p.per)}`;
/** What it costs per month, or null when the price is not a subscription. */
export function monthly(p) {
  if (/month$/.test(p.per)) return p.amount;
  if (/year$/.test(p.per)) return p.amount / 12;
  if (/week$/.test(p.per)) return (p.amount * 52) / 12;
  return null;
}

/** One till receipt. A plan that unlocks several features is only charged once. */
export function receipt(entries) {
  const list = [...entries].sort((a, b) => a.changed.localeCompare(b.changed));
  const plans = new Set(list.map((e) => e.plan));
  const seen = new Set();
  let total = 0;
  const lines = list.map((e) => {
    const m = monthly(e.price);
    if (e.coveredBy && plans.has(e.coveredBy)) return { entry: e, amount: 0, note: `included in ${e.coveredBy}` };
    if (seen.has(e.plan)) return { entry: e, amount: 0, note: `same plan, ${e.plan}` };
    seen.add(e.plan);
    if (m === null) return { entry: e, amount: null, note: priceText(e.price) };
    total += m;
    return { entry: e, amount: m, note: /year$/.test(e.price.per) ? `${money(e.price.amount)} a year` : e.plan };
  });
  return { lines, total: Math.round(total * 100) / 100 };
}

export function companies(entries) {
  const by = new Map();
  for (const e of entries) { const k = slug(e.company); if (!by.has(k)) by.set(k, { slug: k, name: e.company, entries: [] }); by.get(k).entries.push(e); }
  return [...by.values()].map((c) => ({ ...c, points: c.entries.reduce((n, e) => n + STATUSES[e.status].points, 0), ...receipt(c.entries) }))
    .sort((a, b) => b.points - a.points || b.total - a.total || a.name.localeCompare(b.name));
}
