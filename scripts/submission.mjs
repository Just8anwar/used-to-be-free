// Runs when someone sends the form. Checks it, writes a reply, and saves the entry once you approve it.
import fs from 'node:fs';
import path from 'node:path';
import { loadEntries, validateEntry, looksLikeDuplicate } from '../lib/entries.mjs';
import { parseForm } from '../lib/submission.mjs';
import { checkLink } from '../lib/links.mjs';
const ev = JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8'));
const approve = process.argv.includes('--save');
const dir = new URL('../data/entries/', import.meta.url).pathname;
const entry = parseForm(ev.issue.body, ev.issue.created_at.slice(0, 10));
const problems = validateEntry(entry), notes = [];
const twin = loadEntries(dir).find((e) => e.id === entry.id || looksLikeDuplicate(e, entry));
if (twin) problems.push(`Looks like a duplicate of ${twin.app}: ${twin.feature} (${twin._file})`);
for (const [name, s] of [['proof', entry.source], ['price', entry.priceSource]]) {
  if (!/^https:/.test(s.url)) continue;
  const r = await checkLink(s.url);
  if (r.state === 'dead') problems.push(`The ${name} link does not work: ${r.why}`);
  if (r.state === 'unsure') notes.push(`The ${name} link would not open for a robot (${r.why}). Open it yourself.`);
}
const ok = problems.length === 0;
const safe = (s) => s.replace(/[`@<>]/g, ' ');
let msg = ok
  ? `All automatic checks passed.\n${notes.map((n) => `\n- ${safe(n)}`).join('')}\n\n**For the shop manager:** open both links, make sure they say the same as below, then add the label \`approved\`. It goes on the shelf by itself.\n\n\`\`\`json\n${JSON.stringify(entry, null, 2).replace(/`/g, "'")}\n\`\`\`\n`
  : `This cannot go on the shelf yet:\n\n${problems.map((p) => `- ${safe(p)}`).join('\n')}\n\nEdit the form text at the top of this page and the checks run again.\n`;
if (approve && ok) { fs.writeFileSync(path.join(dir, `${entry.id}.json`), `${JSON.stringify(entry, null, 2)}\n`); msg = 'On the shelf. The site updates in about two minutes. Thank you!\n'; }
fs.writeFileSync('reply.md', `<!-- shelf-check -->\n${msg}`);
fs.appendFileSync(process.env.GITHUB_OUTPUT || '/dev/null', `ok=${ok}\nid=${ok ? entry.id : ''}\n`);
console.log(msg);
