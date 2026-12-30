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

export const INK = '#0a1445', BLUE = '#1746d1', PRICE = '#dd2f0d', FLOOR = '#e4edf5';
// Printed packs: b body, d shaded side, l label, t text on the label, on text on the body.
const INKS = [
  { b: BLUE, d: '#0f2f96', l: '#fff', t: BLUE, on: '#fff', wall: ['#ffb3c9', INK] },
  { b: '#ff9fbc', d: '#df7698', l: INK, t: '#fff', on: INK, wall: ['#8f1747', '#fff'] },
  { b: '#0b7547', d: '#075032', l: '#c9f2da', t: '#075032', on: '#fff', wall: ['#9fe3be', INK] },
  { b: '#ffa552', d: '#d97f2e', l: '#fff', t: INK, on: INK, wall: ['#0b7547', '#fff'] },
  { b: INK, d: '#040924', l: '#ff9fbc', t: INK, on: '#fff', wall: ['#ffb066', INK] },
  { b: '#fff', d: '#bccbda', l: BLUE, t: '#fff', on: INK, wall: ['#8ecbff', INK] },
  { b: '#8ecbff', d: '#5f9fd6', l: INK, t: '#fff', on: INK, wall: ['#101d5c', '#fff'] },
  { b: '#9fe3be', d: '#6cbd91', l: '#0b7547', t: '#fff', on: INK, wall: ['#0b7547', '#fff'] },
  { b: '#8f1747', d: '#630c30', l: '#ffd3df', t: '#8f1747', on: '#fff', wall: ['#ffb3c9', INK] },
];
const SHAPE = { 'Notes and writing': 'box', Learning: 'box', 'Work and meetings': 'box', Security: 'can', Design: 'box', News: 'box', Storage: 'can', 'Developer tools': 'can', AI: 'jar', Streaming: 'carton', Music: 'carton', Games: 'box', Social: 'bag', Dating: 'bag', 'Money and shopping': 'bag', 'Travel and maps': 'carton', 'Health and fitness': 'jar', 'Photo and video': 'jar', 'Smart home': 'can', 'Computers and phones': 'box' };
const hash = (s) => [...s].reduce((h, c) => (h * 33 + c.charCodeAt(0)) >>> 0, 7);
const ink = (e) => INKS[hash(e.id) % INKS.length];
/** The wall behind a deal: a color that sets its pack off, and the text color that is readable on it. */
export const wall = (e) => { const [bg, on] = ink(e).wall; return { bg, on }; };

const shapes = {
  box: (c) => ({ art: `<path d="M112 22l16-10v130l-16 8z" fill="${c.d}"/><path d="M22 22l16-10h90l-16 10z" fill="${c.d}" opacity=".62"/><path d="M22 22h90v128H22z" fill="${c.b}"/>`, box: [22, 46, 90, 66], sub: 133, cx: 67 }),
  can: (c) => ({ art: `<path d="M26 26v112c0 7 22 12 49 12s49-5 49-12V26z" fill="${c.b}"/><path d="M106 26v122c11-2 18-6 18-10V26z" fill="${c.d}" opacity=".7"/><ellipse cx="75" cy="26" rx="49" ry="12" fill="#aebccb"/><ellipse cx="75" cy="25" rx="43" ry="9" fill="#dfe7ef"/><path d="M60 24c0-4 30-4 30 0s-12 4-15 4-15 0-15-4z" fill="#aebccb"/>`, box: [26, 52, 98, 62], sub: 134, cx: 75, wrap: 1 }),
  carton: (c) => ({ art: `<path d="M110 44l18-8v106l-18 8z" fill="${c.d}"/><path d="M34 6h70v12H34z" fill="${c.d}"/><path d="M34 18h70l6 26H22z" fill="${c.b}"/><path d="M34 18h70l6 26H22z" fill="${c.d}" opacity=".45"/><path d="M104 18l24 18-18 8z" fill="${c.d}" opacity=".75"/><path d="M22 44h88v106H22z" fill="${c.b}"/>`, box: [22, 58, 88, 60], sub: 136, cx: 66 }),
  bag: (c) => ({ art: `<path d="M26 14h98c-5 24-6 42-5 64s2 46 5 72H26c3-26 4-50 5-72s0-40-5-64z" fill="${c.b}"/><path d="M103 24c5 34 4 86 0 126h21c-3-26-4-50-5-72s0-34 3-54z" fill="${c.d}" opacity=".6"/><path d="M24 6h102l-2 14H26z" fill="${c.d}"/><path d="M26 10h98M26 15h98" stroke="${c.b}" stroke-width="1.5" opacity=".7"/>`, box: [31, 44, 88, 66], sub: 130, cx: 75, round: 1 }),
  jar: (c) => ({ art: `<path d="M40 8h70v22H40z" fill="${c.l === '#fff' ? INK : c.l}"/><path d="M36 30h78c10 6 14 14 14 26v84c0 6-4 10-10 10H32c-6 0-10-4-10-10V56c0-12 4-20 14-26z" fill="${c.b}"/><path d="M106 30h8c10 6 14 14 14 26v84c0 6-4 10-10 10h-12z" fill="${c.d}" opacity=".6"/>`, box: [22, 60, 106, 62], sub: 139, cx: 75, wrap: 1 }),
};
export function pack(entry) {
  const c = ink(entry), g = shapes[SHAPE[entry.category] || 'box'](c), [x, y, w, h] = g.box, cy = y + h / 2, h2 = hash(entry.app + entry.feature);
  const style = g.round ? 2 + (h2 % 2) : h2 % 4;
  let label = '', room = w - 12, fill = c.t;
  if (style < 2) {
    label = `<path d="M${x} ${y}h${w}v${h}H${x}z" fill="${c.l}"/>`;
    if (style === 1) label += `<path d="M${x} ${y - 7}h${w}v3H${x}zM${x} ${y + h + 4}h${w}v3H${x}z" fill="${c.l}"/>`;
  } else if (style === 2) { label = `<ellipse cx="${g.cx}" cy="${cy}" rx="${w / 2 - 3}" ry="${h / 2}" fill="${c.l}"/>`; room = w - 24; }
  else { fill = c.on; label = [0, 6, 12].map((o) => `<path d="M${x} ${y - 12 + o}h${w}v3H${x}zM${x} ${y + h - 3 + (o < 12 ? o : 0)}h${w}v3H${x}z" fill="${c.l === INK && c.b !== INK ? INK : c.l}"/>`).join(''); }
  const name = fit(entry.app, room, h - (style === 3 ? 14 : style === 2 ? 20 : 10), { max: 50, min: 9, lead: 0.84 });
  const sub = fit(entry.category, w - 10, 12, { max: 10.5, min: 6, f: 'body', lines: 1 });
  const sheen = g.wrap ? `<path d="M${x + 9} ${y - 14}h7v${h + 28}h-7z" fill="#fff" opacity=".22"/>` : '';
  return `${g.art}${label}${sheen}${textBlock(name, g.cx, cy + (style === 3 ? 2 : 0), fill)}<text x="${g.cx}" y="${g.sub}" text-anchor="middle" font-family="Libre Franklin" font-weight="700" font-size="${sub.size}" fill="${c.on}">${esc(entry.category)}</text>`;
}
