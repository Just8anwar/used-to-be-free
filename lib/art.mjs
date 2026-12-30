// Draws the generic supermarket packs. Used by both the pages and the share images.
import opentype from 'opentype.js';
const font = (f) => opentype.loadSync(new URL(`../assets/fonts/${f}`, import.meta.url).pathname);
const display = font('share-display.ttf'), body = font('share-body.ttf');
export const width = (t, size, f = 'display') => (f === 'display' ? display : body).getAdvanceWidth(t, size);
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function wrap(text, size, max, f = 'display') {
  const out = []; let line = '';
  for (const w of text.split(' ')) { const t = line ? `${line} ${w}` : w; if (line && width(t, size, f) > max) { out.push(line); line = w; } else line = t; }
  return [...out, line];
}
/** Biggest size at which the text fits the box. */
export function fit(text, maxW, maxH, { max = 60, min = 10, lead = 0.92, f = 'display', lines = 9 } = {}) {
  for (let s = max; s > min; s -= 1) { const l = wrap(text, s, maxW, f); if (l.length <= lines && l.length * s * lead <= maxH && l.every((x) => width(x, s, f) <= maxW)) return { size: s, lines: l, lead: s * lead }; }
  return { size: min, lines: wrap(text, min, maxW, f), lead: min * lead };
}
export function textBlock(fitted, cx, cy, fill, { anchor = 'middle', family = 'Alumni Sans', weight = 900 } = {}) {
  const top = cy - (fitted.lines.length * fitted.lead) / 2 + fitted.lead * 0.79;
  return fitted.lines.map((l, i) => `<text x="${cx}" y="${(top + i * fitted.lead).toFixed(1)}" text-anchor="${anchor}" font-family="${family}" font-weight="${weight}" font-size="${fitted.size}" fill="${fill}">${esc(l)}</text>`).join('');
}

const K = '#111', R = '#e2001a', Y = '#ffe000', W = '#fff';
const WAYS = [[W, R, W], [R, W, K], [K, Y, K], [W, K, Y], [R, Y, K], [W, Y, K]];
const SHAPE = { 'Notes and writing': 'box', Learning: 'box', 'Work and meetings': 'box', Security: 'can', Design: 'box', News: 'box', Storage: 'can', 'Developer tools': 'can', AI: 'jar', Streaming: 'carton', Music: 'carton', Games: 'box', Social: 'bag', Dating: 'bag', 'Money and shopping': 'bag', 'Travel and maps': 'carton', 'Health and fitness': 'jar', 'Photo and video': 'jar', 'Smart home': 'can', 'Computers and phones': 'box' };
const hash = (s) => [...s].reduce((h, c) => (h * 33 + c.charCodeAt(0)) >>> 0, 7);
const s = `stroke="${K}" stroke-width="3" stroke-linejoin="round"`;

const shapes = {
  box: (b) => ({ art: `<path d="M112 22l16-10v130l-16 8z" fill="${b === K ? '#3a3a3a' : b === W ? '#ddd' : '#a80014'}" ${s}/><path d="M22 22l16-10h90l-16 10z" fill="${b}" ${s}/><path d="M22 22h90v128H22z" fill="${b}" ${s}/>`, box: [22, 48, 90, 64], sub: 132, cx: 67 }),
  can: (b) => ({ art: `<path d="M26 32v106c0 7 22 12 49 12s49-5 49-12V32z" fill="${b}" ${s}/><ellipse cx="75" cy="32" rx="49" ry="12" fill="#e8e8e8" ${s}/><ellipse cx="75" cy="32" rx="36" ry="7" fill="none" stroke="${K}" stroke-width="2"/>`, box: [26, 56, 98, 58], sub: 133, cx: 75 }),
  carton: (b) => ({ art: `<path d="M40 6h70v14H40z" fill="${b}" ${s}/><path d="M40 20h70l14 28H26z" fill="${b === W ? '#eee' : b === K ? '#3a3a3a' : '#a80014'}" ${s}/><path d="M26 48h98v102H26z" fill="${b}" ${s}/>`, box: [26, 60, 98, 58], sub: 136, cx: 75 }),
  bag: (b) => ({ art: `<path d="M24 12l8.5 6 8.5-6 8.5 6 8.5-6 8.5 6 8.5-6 8.5 6 8.5-6 8.5 6 8.5-6 8.5 6 8.500-6c-5 24-6 44-5 66s2 40 5 60l-8.500 6-8.500-6-8.500 6-8.500-6-8.500 6-8.500-6-8.500 6-8.500-6-8.500 6-8.500-6-8.500 6-8.500-6c3-20 4-40 5-60s0-42-5-66z" fill="${b}" ${s}/>`, box: [28, 44, 94, 62], sub: 126, cx: 75 }),
  jar: (b) => ({ art: `<path d="M42 10h66v20H42z" fill="${b === R ? W : R}" ${s}/><path d="M36 30h78c10 6 14 14 14 26v84c0 6-4 10-10 10H32c-6 0-10-4-10-10V56c0-12 4-20 14-26z" fill="${b}" ${s}/>`, box: [22, 62, 106, 58], sub: 138, cx: 75 }),
};
export function pack(entry) {
  const [b, lb, lt] = WAYS[hash(entry.id) % WAYS.length];
  const g = shapes[SHAPE[entry.category] || 'box'](b), [x, y, w, h] = g.box;
  const sub = fit(entry.category, w - 10, 12, { max: 10.5, min: 6, f: 'body', lines: 1 });
  return `${g.art}<path d="M${x} ${y}h${w}v${h}H${x}z" fill="${lb}" stroke="${K}" stroke-width="2"/>${textBlock(fit(entry.app, w - 10, h - 8, { max: 50, min: 10, lead: 0.84 }), g.cx, y + h / 2, lt)}<text x="${g.cx}" y="${g.sub}" text-anchor="middle" font-family="Libre Franklin" font-weight="700" font-size="${sub.size}" fill="${b === W ? K : W}">${esc(entry.category)}</text>`;
}
