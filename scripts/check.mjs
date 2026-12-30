// Checks every entry for missing fields and duplicates. Exits with an error if anything is wrong.
import { loadEntries, validateEntry, findDuplicates } from '../lib/entries.mjs';
const entries = loadEntries(new URL('../data/entries/', import.meta.url).pathname);
let bad = 0;
for (const e of entries) for (const p of validateEntry(e)) { bad++; console.log(`${e._file}: ${p}`); }
for (const [a, b] of findDuplicates(entries)) { bad++; console.log(`${a._file} looks like a duplicate of ${b._file}`); }
console.log(bad ? `\n${bad} problem(s) in ${entries.length} entries.` : `${entries.length} entries, all good.`);
process.exit(bad ? 1 : 0);
