// One 1200 by 630 share image per entry: a single deal on the shelf, readable on a phone.
import { Resvg } from '@resvg/resvg-js';
import { pack, wall, fit, textBlock, width, esc, INK, BLUE, PRICE } from './art.mjs';
import { money, perText, niceDate } from './entries.mjs';
const files = ['share-display.ttf', 'share-body.ttf'].map((f) => new URL(`../assets/fonts/${f}`, import.meta.url).pathname);
const free = (x, y, w, size) => `<text x="${x}" y="${y}" font-family="Alumni Sans" font-weight="900" font-size="${size}" textLength="${w}" lengthAdjust="spacingAndGlyphs" fill="${BLUE}">FREE</text>`;
const rail = `<rect y="522" width="1200" height="108" fill="#fff"/><rect y="522" width="1200" height="8" fill="#c3d0dd"/>`;

export function shareSvg(e, site) {
  const { bg, on } = wall(e), [whole, cents] = money(e.price.amount).split('.');
  let size = 236; while (width(whole, size) + (cents ? width(cents, size * 0.55) + 6 : 0) > 340) size -= 4;
  const per = fit(perText(e.price.per), 280, 46, { max: 44, min: 20, f: 'body', lines: 1 });
  const title = fit(e.feature, 1080, 190, { max: 124, min: 40, lines: 2, lead: 0.84 });
  const ps = title.lines.length > 1 ? 1.62 : 2.1;
  const promo = fit(e.promo, 760, 60, { max: 54, min: 22, lines: 1 });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<rect width="1200" height="630" fill="${bg}"/>
${textBlock(promo, 60, 52, on, { anchor: 'start' })}
<text x="1140" y="66" text-anchor="end" font-family="Alumni Sans" font-weight="900" font-size="46" fill="${on}">${esc(site.name)}</text>
${textBlock(title, 60, 92 + (title.lines.length * title.lead) / 2, on, { anchor: 'start' })}
${rail}
<g transform="translate(60 ${524 - 150 * ps}) scale(${ps})">${pack(e)}</g>
<text x="60" y="594" font-family="Libre Franklin" font-weight="700" font-size="42" fill="${INK}">${esc(`Free until ${niceDate(e.changed)}`)}</text>
<g transform="translate(560 304) rotate(-3 300 130)">
  <rect x="6" y="12" width="600" height="262" rx="8" fill="${INK}" opacity=".28"/><rect width="600" height="262" rx="8" fill="#fff"/>
  ${free(22, 244, 562, 330)}
  <g transform="translate(-84 -20) rotate(4 200 110)">
    <path d="M0 0h400v150l-86 86H0z" fill="${INK}" opacity=".3" transform="translate(6 10)"/>
    <path d="M0 0h400v150l-86 86H0z" fill="${PRICE}"/>
    <path d="M400 150h-86v86z" fill="#f4f7fa"/><path d="M400 150l-86 86 10-70z" fill="#c3d0dd"/>
    <text x="26" y="158" font-family="Alumni Sans" font-weight="900" font-size="${size}" fill="#fff">${whole}</text>
    ${cents ? `<text x="${26 + width(whole, size) + 6}" y="${158 - size * 0.27}" font-family="Alumni Sans" font-weight="900" font-size="${size * 0.55}" fill="#fff">${cents}</text>` : ''}
    <text x="26" y="212" font-family="Libre Franklin" font-weight="700" font-size="${per.size}" fill="#fff">${esc(per.lines[0])}</text>
  </g>
</g>
</svg>`;
}
export function siteSvg(site, count, picks) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="${BLUE}"/>
<text x="56" y="252" font-family="Alumni Sans" font-weight="900" font-size="250" textLength="560" lengthAdjust="spacingAndGlyphs" fill="#fff">USED TO BE</text>
<g transform="rotate(-2.5 900 170)"><rect x="662" y="66" width="490" height="226" rx="8" fill="${INK}" opacity=".4"/><rect x="656" y="54" width="490" height="226" rx="8" fill="#fff"/>${free(680, 262, 442, 286)}
<g transform="translate(636 36) rotate(4)"><path d="M0 0h250v104l-46 46H0z" fill="${PRICE}"/><path d="M250 104h-46v46z" fill="#f4f7fa"/><text x="20" y="112" font-family="Alumni Sans" font-weight="900" font-size="122" fill="#fff">$9.99</text></g></g>
${rail}${picks.map((e, i) => `<g transform="translate(${44 + i * 226} 314) scale(1.4)">${pack(e)}</g>`).join('')}
<text x="600" y="594" text-anchor="middle" font-family="Libre Franklin" font-weight="700" font-size="40" fill="${INK}">${count} app features that were free and now cost money</text></svg>`;
}
export const png = (svg) => new Resvg(svg, { font: { fontFiles: files, loadSystemFonts: false, defaultFontFamily: 'Libre Franklin' } }).render().asPng();
