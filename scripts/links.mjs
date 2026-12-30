// Weekly check: dead links and prices nobody has looked at for six months.
import fs from 'node:fs';
import { loadEntries, niceDate } from '../lib/entries.mjs';
import { checkAll } from '../lib/links.mjs';
const entries = loadEntries(new URL('../data/entries/', import.meta.url).pathname);
const res = await checkAll(entries.flatMap((e) => [e.source.url, e.priceSource.url]));
const rows = (state) => entries.flatMap((e) => [...new Set([e.source.url, e.priceSource.url])].filter((u) => res.get(u).state === state).map((u) => `- \`${e._file}\`: ${u} (${res.get(u).why})`));
const dead = rows('dead'), unsure = rows('unsure');
const old = new Date(Date.now() - 180 * 864e5).toISOString().slice(0, 10);
const stale = entries.filter((e) => e.priceSource.checked < old).map((e) => `- \`${e._file}\`: price last checked ${niceDate(e.priceSource.checked)}, look at ${e.priceSource.url}`);
const part = (title, list, help) => (list.length ? `## ${title}\n\n${help}\n\n${list.join('\n')}\n\n` : '');
const report = part('Dead links', dead, 'These pages are gone. Find another source, or delete the entry.') + part('Old prices', stale, 'Open the link, fix the price if it changed, and set the new checked date.') + (dead.length || stale.length ? part('Could not check', unsure, 'These sites block robots. Usually fine. Open one now and then.') : '');
fs.writeFileSync('shelf-report.md', report);
console.log(`${res.size} links: ${dead.length} dead, ${unsure.length} refused robots. ${stale.length} old prices.`);
if (dead.length) console.log(dead.join('\n'));
if (unsure.length) console.log(unsure.join('\n'));
if (process.env.GITHUB_OUTPUT) fs.appendFileSync(process.env.GITHUB_OUTPUT, `problems=${dead.length + stale.length}\n`);
