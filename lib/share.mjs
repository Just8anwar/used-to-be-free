// One 1200 by 630 share image per entry: a single flyer deal, readable on a phone.
import { Resvg } from '@resvg/resvg-js';
import { pack, fit, textBlock, width, esc } from './art.mjs';
import { money, perText, niceDate } from './entries.mjs';
const K = '#111', R = '#e2001a', Y = '#ffe000', W = '#fff';
const files = ['share-display.ttf', 'share-body.ttf'].map((f) => new URL(`../assets/fonts/${f}`, import.meta.url).pathname);
const until = (e) => `Free until ${niceDate(e.changed)}`;

export function shareSvg(e, site) {
  const [whole, cents] = money(e.price.amount).split('.');
  // price sticker: 500 by 210, big whole number with small cents
  let size = 236; while (width(whole, size) + (cents ? width(cents, size * 0.55) + 6 : 0) > 340) size -= 4;
  const px = 26;
  const per = fit(perText(e.price.per), 280, 46, { max: 44, min: 20, f: 'body', lines: 1 });
  const title = fit(e.feature, 1080, 200, { max: 128, min: 40, lines: 2, lead: 0.84 });
  const ps = title.lines.length > 1 ? 1.5 : 1.84;
  const promo = fit(e.promo, 760, 60, { max: 60, min: 22, lines: 1 });
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
<rect width="1200" height="630" fill="${Y}"/>
<rect width="1200" height="74" fill="${R}"/>
${textBlock(promo, 60, 38, W, { anchor: 'start' })}
<text x="1140" y="52" text-anchor="end" font-family="Alumni Sans" font-weight="900" font-size="46" fill="${Y}">${esc(site.name)}</text>
<g>${textBlock(title, 60, 86 + (title.lines.length * title.lead) / 2 + 10, K, { anchor: 'start' })}</g>
<rect x="0" y="528" width="1200" height="102" fill="${W}"/><path d="M0 528h1200" stroke="${K}" stroke-width="8"/>
<g transform="translate(70 ${528 - 150 * ps}) scale(${ps})">${pack(e)}</g>
<text x="60" y="596" font-family="Libre Franklin" font-weight="700" font-size="42" fill="${K}">${esc(until(e))}</text>
<g transform="translate(560 306) rotate(-3 300 130)">
  <path d="M0 0h600v262H0z" fill="${W}" stroke="${K}" stroke-width="8"/>
  <text x="588" y="244" text-anchor="end" font-family="Alumni Sans" font-weight="900" font-size="330" textLength="566" lengthAdjust="spacingAndGlyphs" fill="${R}">FREE</text>
  <g transform="translate(-84 -20) rotate(4 200 110)">
    <path d="M0 0h400l-10 10v156l-74 74H0z" fill="#111" opacity=".18" transform="translate(8 8)"/>
    <path d="M0 0h400v150l-86 86H0z" fill="${R}" stroke="${W}" stroke-width="6"/>
    <path d="M400 150h-86v86z" fill="#fff" stroke="${K}" stroke-width="3" stroke-linejoin="round"/>
    <text x="${px}" y="158" font-family="Alumni Sans" font-weight="900" font-size="${size}" fill="${W}">${whole}</text>
    ${cents ? `<text x="${px + width(whole, size) + 6}" y="${158 - size * 0.27}" font-family="Alumni Sans" font-weight="900" font-size="${size * 0.55}" fill="${W}">${cents}</text>` : ''}
    <text x="26" y="212" font-family="Libre Franklin" font-weight="700" font-size="${per.size}" fill="${W}">${esc(per.lines[0])}</text>
  </g>
</g>
</svg>`;
}
export function siteSvg(site, count) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630"><rect width="1200" height="630" fill="${Y}"/>
<text x="60" y="206" font-family="Alumni Sans" font-weight="900" font-size="232" textLength="720" lengthAdjust="spacingAndGlyphs" fill="${K}">USED TO BE</text>
<g transform="rotate(-2 600 380)"><path d="M60 236h1080v290H60z" fill="${W}" stroke="${K}" stroke-width="10"/><text x="560" y="500" text-anchor="middle" font-family="Alumni Sans" font-weight="900" font-size="360" textLength="900" lengthAdjust="spacingAndGlyphs" fill="${R}">FREE</text>
<g transform="translate(800 130) rotate(8)"><path d="M0 0h360v120l-46 46H0z" fill="${R}"/><path d="M360 120h-46v46z" fill="#ffd9d9"/><text x="172" y="112" text-anchor="middle" font-family="Alumni Sans" font-weight="900" font-size="118" fill="${W}">$9.99</text></g></g>
<rect y="558" width="1200" height="72" fill="${R}"/><text x="600" y="608" text-anchor="middle" font-family="Libre Franklin" font-weight="700" font-size="38" fill="${W}">${count} app features that cost nothing, until they did</text></svg>`;
}
export const png = (svg) => new Resvg(svg, { font: { fontFiles: files, loadSystemFonts: false, defaultFontFamily: 'Libre Franklin' } }).render().asPng();
