// Turns a filled-in GitHub form into an entry.
import { slug, STATUSES } from './entries.mjs';
const LABELS = { App: 'app', Company: 'company', Aisle: 'category', Feature: 'feature', 'What happened': 'status', 'Date it changed': 'changed', 'Price now, in US dollars': 'amount', 'Price is per': 'per', 'Name of the paid plan': 'plan', 'What is still free': 'stillFree', 'Link that proves the change': 'source', 'Link that shows the price': 'priceSource', 'Funny comment': 'comment', 'Fake promotion': 'promo' };
const clean = (s) => s.replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e]+/g, ' ').replace(/\s+/g, ' ').trim();
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };

export function parseForm(body, today) {
  const f = {};
  for (const part of `\n${String(body).replace(/\r/g, '')}`.split(/\n### /).slice(1)) {
    const nl = part.indexOf('\n'), key = LABELS[part.slice(0, nl < 0 ? undefined : nl).trim()];
    const value = nl < 0 ? '' : clean(part.slice(nl));
    if (key && !(key in f)) f[key] = value === '_No response_' ? '' : value;
  }
  const status = Object.keys(STATUSES).find((k) => STATUSES[k].label === f.status) || '';
  const link = (u = '') => ({ title: host(u), url: u, checked: today });
  return { id: slug(`${f.app || ''} ${f.feature || ''}`).slice(0, 70).replace(/-$/, ''), app: f.app || '', company: f.company || '', category: f.category || '', feature: f.feature || '', status, changed: f.changed || '', price: { amount: Number.parseFloat((f.amount || '').replace(/[$,\s]/g, '')), per: f.per || '' }, plan: f.plan || '', stillFree: f.stillFree || '', comment: f.comment || '', promo: f.promo || '', source: link(f.source), priceSource: link(f.priceSource) };
}
