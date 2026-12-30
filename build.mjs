// Turns data/entries/*.json into the finished website in dist/.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { loadEntries, validateEntry, findDuplicates, companies, slug, niceDate, money, perText, priceText, monthly, STATUSES, CATEGORIES } from './lib/entries.mjs';
import { pack, wall, esc, width } from './lib/art.mjs';
import { shareSvg, siteSvg, png } from './lib/share.mjs';

const root = new URL('.', import.meta.url).pathname, out = path.join(root, 'dist');
const site = JSON.parse(fs.readFileSync(path.join(root, 'site.config.json'), 'utf8'));
const entries = loadEntries(path.join(root, 'data/entries'));
const problems = [...entries.flatMap((e) => validateEntry(e).map((p) => `${e._file}: ${p}`)), ...findDuplicates(entries).map(([a, b]) => `${a._file} looks like a duplicate of ${b._file}`)];
if (problems.length) { console.error(`Not building, fix these first:\n${problems.join('\n')}`); process.exit(1); }

const repo = `https://github.com/${site.repo}`;
const submitUrl = `${repo}/issues/new?template=submit.yml`;
const now = new Date(), month = now.toLocaleString('en-GB', { month: 'long', year: 'numeric', timeZone: 'UTC' });
const newest = [...entries].sort((a, b) => b.changed.localeCompare(a.changed));
// Shelf order: newest changes first, with a wide deal at regular spots.
const wides = newest.filter((e) => e.featured), rest = newest.filter((e) => !e.featured);
const shelf = []; let w = 0;
rest.forEach((e, i) => { if (i % 6 === 0 && w < wides.length) shelf.push(wides[w++]); shelf.push(e); });
shelf.push(...wides.slice(w));
const stores = companies(entries);

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(path.join(out, 'share'), { recursive: true });
fs.mkdirSync(path.join(out, 'fonts'), { recursive: true });
for (const f of fs.readdirSync(path.join(root, 'assets/fonts'))) if (f.endsWith('.woff2')) fs.copyFileSync(path.join(root, 'assets/fonts', f), path.join(out, 'fonts', f));
const css = fs.readFileSync(path.join(root, 'assets/style.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\n+/g, '\n');
const js = fs.readFileSync(path.join(root, 'assets/app.js'), 'utf8');
const v = crypto.createHash('sha1').update(css + js).digest('hex').slice(0, 8);
fs.writeFileSync(path.join(out, 'style.css'), css); fs.writeFileSync(path.join(out, 'app.js'), js);

const bill = (c) => (c.total ? money(c.total) : 'n/a');
const things = (n) => `${n} ${n === 1 ? 'feature' : 'features'}`;
const icon = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><path fill="#1746d1" d="M0 0h32v32H0z"/><path fill="#fff" d="M6 10h22v17H6z"/><path fill="#dd2f0d" d="M3 5h20v13l-5 5H3z"/><path fill="#c3d0dd" d="M23 18h-5v5z"/></svg>')}`;

function page(file, { title, desc, image = 'share/site.png', body, here = '' }) {
  const depth = file.split('/').length - 1, up = '../'.repeat(depth) || './';
  const url = site.url + file.replace(/index\.html$/, '');
  const nav = [['companies/', 'Receipts'], ['employee-of-the-month/', 'Employee of the Month'], ['small-print/', 'Small print']];
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website"><meta property="og:site_name" content="${esc(site.name)}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${url}"><meta property="og:image" content="${site.url}${image}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="${esc(title)}">
<meta name="twitter:card" content="summary_large_image"><meta name="theme-color" content="#1746d1">
<link rel="icon" href="${icon}">
<link rel="preload" href="${up}fonts/alumni-sans-900.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${up}style.css?v=${v}">
<script>document.documentElement.dataset.js="";try{const l=localStorage.getItem("lights");if(l)document.documentElement.dataset.lights=l}catch{}</script>
<script type="module" src="${up}app.js?v=${v}"></script>
</head>
<body>
<a class="skip" href="#main">Skip to the deals</a>
<header class="top"><nav class="wrap" aria-label="Main"><a class="home" href="${up}"${here === 'home' ? ' aria-current="page"' : ''}>${esc(site.name)}</a><button class="lights" type="button"><span class="off">Lights off</span><span class="on">Lights on</span></button>${nav.map(([h, t]) => `<a href="${up}${h}"${here === h ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav></header>
<main id="main">
${body(up)}
</main>
<footer><div class="wrap"><p>Prices are in US dollars before tax, on the day we checked them. This is a fan project and none of the companies here asked for it.</p>
<a href="${esc(submitUrl)}">Send in a rip-off</a><a href="${repo}/issues/new?template=fix.yml">Report a mistake</a><a href="${repo}">Source code and data</a></div></footer>
</body>
</html>
`;
  fs.mkdirSync(path.join(out, path.dirname(file)), { recursive: true });
  fs.writeFileSync(path.join(out, file), html);
}

const priceBits = (p) => { const [a, b] = money(p.amount).split('.'); return { a, b, len: a.length + (b ? b.length * 0.55 : 0) }; };
function tag(e) {
  const { a, b, len } = priceBits(e.price);
  const num = Math.min(80, Math.round(300 / Math.max(len, 3)));
  return `<button class="tag" type="button" aria-pressed="false" aria-label="${esc(`${e.feature} now costs ${priceText(e.price)}. Peel off the sticker to see the old price: free.`)}"><span class="free" aria-hidden="true">FREE</span><span class="sticker" aria-hidden="true"><span class="front"><span class="amount" style="--num:${num}cqh">${a}${b ? `<sup>${b}</sup>` : ''}</span><span class="per" style="--pe:${(width(perText(e.price.per), 1, 'body') + 0.4).toFixed(1)}">${esc(perText(e.price.per))}</span></span><span class="flap"></span></span></button>`;
}
const rail = (e) => `<p class="rail" style="--em:${(width(e.promo, 1, 'body') + 0.2).toFixed(1)}"><span>${esc(e.promo)}</span></p>`;
const svg = (e) => `<svg viewBox="0 0 150 151" aria-hidden="true" focusable="false">${pack(e)}</svg>`;
const plain = (s) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
const deal = (e, up, wide = e.featured, h = 'h2') => `<li class="deal${wide ? ' wide' : ''}" data-app="${esc(e.app)}" data-changed="${e.changed}" data-monthly="${(monthly(e.price) ?? 0).toFixed(2)}" data-category="${slug(e.category)}" data-kind="${e.status}" data-find="${esc(plain([e.app, e.company, e.feature, e.category, e.comment, e.plan].join(' ')))}">
<div class="pack">${svg(e)}${wide ? `<p class="talker">${esc(e.comment)}</p>` : ''}</div>
${rail(e)}
${tag(e)}
<${h}><a href="${up}deal/${e.id}/"><b>${esc(e.app)}</b> ${esc(e.feature)}</a></${h}>
<p class="when"><span class="kind">${STATUSES[e.status].label}</span>Free until ${niceDate(e.changed)}</p>
</li>`;
const row = (list, up) => `<ul class="shelf">${list.map((e) => deal(e, up, false, 'h3')).join('\n')}</ul>`;
// Neighbors on the shelf: same aisle first, then the featured deals.
const neighbors = (skip, category, n) => [...newest.filter((e) => e.category === category), ...wides, ...newest].filter((e, i, a) => a.indexOf(e) === i && !skip.includes(e)).slice(0, n);
const options = (list) => list.map(([a, b]) => `<option value="${a}">${esc(b)}</option>`).join('');
const usedCats = CATEGORIES.filter((c) => entries.some((e) => e.category === c)).sort();

// Front page
page('index.html', {
  title: 'Used To Be Free: app features that now cost money', here: 'home',
  desc: `${entries.length} app features that were free and now cost money. Peel off the price sticker to see the old price.`,
  body: (up) => `<div class="mast"><div class="wrap"><h1><span>USED TO BE </span><button class="tag" type="button" aria-pressed="true" aria-label="FREE"><span class="free" aria-hidden="true">FREE</span><span class="sticker" aria-hidden="true"><span class="front"><span class="amount">$9<sup>99</sup></span><span class="per">a month, forever</span></span><span class="flap"></span></span></button></h1>
<p>${entries.length} app features that were free and now cost money. Tap a price sticker to see the old price.</p>
<form class="tools" role="search">
<label class="find">Search the shelves<input type="search" name="q" placeholder="App, company or feature" autocomplete="off" enterkeyhint="search"></label>
<label>Aisle<select name="category"><option value="">All</option>${options(usedCats.map((c) => [slug(c), c]))}</select></label>
<label>Type<select name="kind"><option value="">All</option>${options(Object.entries(STATUSES).map(([k, s]) => [k, s.label]))}</select></label>
<label>Sort by<select name="sort"><option value="">Our pick</option>${options([['new', 'Newest change'], ['old', 'Oldest change'], ['price', 'Highest price'], ['name', 'App name']])}</select></label>
</form></div></div>
<div class="wrap">
<p class="count" aria-live="polite">${entries.length} deals on the shelf</p>
<ul class="shelf">${shelf.map((e) => deal(e, up)).join('\n')}</ul>
<div class="empty" hidden><h2>Out of stock</h2><p>Nothing on the shelf matches that. If you know it used to be free, send it in.</p><div class="row"><button class="btn" type="button" data-clear>Clear search and filters</button><a class="btn plain" href="${esc(submitUrl)}">Send in a rip-off</a></div></div>
</div>`,
});

// One page and one share image per deal
for (const e of entries) {
  const shop = stores.find((s) => s.slug === slug(e.company));
  const src = (s) => `<a href="${esc(s.url)}" rel="noopener">${esc(s.title)}</a>, checked ${niceDate(s.checked)}`;
  fs.writeFileSync(path.join(out, 'share', `${e.id}.png`), png(shareSvg(e, site)));
  page(`deal/${e.id}/index.html`, {
    title: `${e.app}: ${e.feature} used to be free`,
    desc: `Free until ${niceDate(e.changed)}. Now ${priceText(e.price)}. ${e.comment}`,
    image: `share/${e.id}.png`,
    body: (up) => `<article class="one">
<div class="scene" style="--bg:${wall(e).bg};--on:${wall(e).on}"><div class="wrap">
<div class="words"><h1><a href="${up}company/${shop.slug}/">${esc(e.app)}</a>${esc(e.feature)}</h1><p class="joke">${esc(e.comment)}</p></div>
<div class="show"><div class="pack">${svg(e)}</div>${rail(e)}${tag(e)}</div></div></div>
<div class="wrap"><div class="info"><dl class="facts">
<div><dt>What changed</dt><dd>${STATUSES[e.status].label}</dd></div>
<div><dt>Was free</dt><dd>${e.freeSince ? `From ${niceDate(e.freeSince)} until` : 'Until'} ${niceDate(e.changed)}</dd></div>
<div><dt>Costs now</dt><dd>${esc(priceText(e.price))}${e.price.note ? `, ${esc(e.price.note)}` : ''}</dd></div>
<div><dt>Sold as</dt><dd>${esc(e.plan)}</dd></div>
<div><dt>Still free</dt><dd>${esc(e.stillFree)}</dd></div>
<div><dt>Price seen on</dt><dd>${src(e.priceSource)}</dd></div>
<div><dt>Proof</dt><dd>${src(e.source)}</dd></div>
</dl>
<div><img class="poster" src="${up}share/${e.id}.png" width="1200" height="630" loading="lazy" alt="${esc(`Flyer: ${e.feature}, free until ${niceDate(e.changed)}, now ${priceText(e.price)}`)}">
<div class="row"><button class="btn" type="button" data-share="${esc(`${e.app}: ${e.feature} used to be free. Now ${priceText(e.price)}.`)}">Share this deal</button><a class="btn plain" href="${up}share/${e.id}.png" download="${e.id}.png">Download the picture</a></div>
<p id="said" role="status"></p></div></div>
<section class="next"><h2>More from this aisle</h2>${row(neighbors([e], e.category, 8), up)}</section></div>
</article>`,
  });
}

// Company receipts
const bars = (s) => { const h = crypto.createHash('sha1').update(s).digest(); let x = 0, d = ''; for (let i = 0; x < 196; i++) { const b = 1 + (h[i % 20] % 4), g = 1 + (h[(i * 7 + 3) % 20] % 3); d += `M${x} 0h${Math.min(b, 200 - x)}v50h-${Math.min(b, 200 - x)}z`; x += b + g; } return `<svg class="bars" viewBox="0 0 200 50" preserveAspectRatio="none" aria-hidden="true"><path d="${d}"/></svg>`; };
for (const c of stores) {
  const loose = c.lines.some((l) => l.amount === null);
  page(`company/${c.slug}/index.html`, {
    title: `${c.name}: the receipt`, desc: `${things(c.entries.length)} ${c.name} used to give away.${c.total ? ` Total now: ${money(c.total)} a month.` : ''}`,
    body: (up) => `<div class="wrap page counter"><div class="paper"><article class="till">
<h1>${esc(c.name)}</h1><p class="mid">Thank you for having no choice</p><hr>
<ol>${c.lines.map((l) => `<li><a href="${up}deal/${l.entry.id}/">${esc(l.entry.feature)}</a><span>${l.amount === null ? 'n/a' : l.amount.toFixed(2)}</span><small>${esc(l.entry.app)}, free until ${niceDate(l.entry.changed)}</small><small>${esc(l.note)}</small></li>`).join('')}</ol><hr>
<dl class="sum"><dt>Items that were free</dt><dd>${c.entries.length}</dd><dt>Price back then</dt><dd>0.00</dd><dt class="big">Total</dt><dd class="big">${money(c.total)}</dd><dt>Due</dt><dd>every month</dd><dt>Per year</dt><dd>${money(Math.round(c.total * 1200) / 100)}</dd><dt>You saved</dt><dd>0.00</dd></dl><hr>
<p>One of everything, at the cheapest plan that unlocks it. A plan that covers several items is charged once. Yearly prices are divided by 12.${loose ? ' Items marked n/a are not sold by the month.' : ''}</p>
${bars(c.slug)}<p class="mid">No refunds or exchanges<br>Printed ${niceDate(now.toISOString().slice(0, 10))}</p></article></div>
<div class="goods"><h2 class="loud">What you bought</h2>${row(c.lines.map((l) => l.entry), up)}
<h2 class="loud">Also on the shelf</h2>${row(neighbors(c.entries, c.entries[0].category, 5), up)}
<div class="row"><a class="btn" href="${up}companies/">All receipts</a><a class="btn plain" href="${up}employee-of-the-month/">See who is winning</a></div></div></div>`,
  });
}
page('companies/index.html', {
  title: 'Receipts by company', desc: 'Every company on the shelf, with a till receipt for everything it started charging for.', here: 'companies/',
  body: (up) => `<div class="wrap page"><h1>Pick a receipt</h1><ul class="stubs">${[...stores].sort((a, b) => a.name.localeCompare(b.name)).map((c) => `<li><a class="paper" href="${up}company/${c.slug}/"><span class="till"><b>${esc(c.name)}</b>${c.lines.map((l) => `<span class="ln"><span>${esc(l.entry.feature)}</span><span>${l.amount === null ? 'n/a' : l.amount.toFixed(2)}</span></span>`).join('')}<span class="ln tot"><span>${c.total ? 'A month' : 'Not sold by the month'}</span><span>${c.total ? money(c.total) : ''}</span></span></span></a></li>`).join('')}</ul></div>`,
});

// Employee of the Month
const top = stores[0];
const cashier = `<svg viewBox="0 0 320 300" role="img" aria-label="Framed photo of a cashier with no face">
<path d="M0 0h320v300H0z" fill="#9fe3be"/><g><path d="M40 300c0-66 40-96 120-96s120 30 120 96z" fill="#1746d1"/><path d="M128 186h64v38l-32 24-32-24z" fill="#d9a58a"/><path d="M104 112c0-40 24-62 56-62s56 22 56 62-24 90-56 90-56-50-56-90z" fill="#f1c4a8"/><path d="M96 98c0-44 26-66 64-66s64 22 64 66z" fill="#1746d1"/><path d="M88 98h144c10 0 14 14 2 14H86c-12 0-8-14 2-14z" fill="#0a1445"/><path d="M176 240h84v36h-84z" fill="#fff"/></g><path d="M186 252h64M186 264h44" stroke="#0a1445" stroke-width="4"/></svg>`;
page('employee-of-the-month/index.html', {
  title: 'Employee of the Month: the greediest companies', here: 'employee-of-the-month/',
  desc: `${month}: ${top.name}, for outstanding service to paywalls. See the full ranking.`,
  body: (up) => `<div class="wrap page"><h1>Employee of the Month</h1>
<div class="staff"><section class="winner"><div class="frame"><div>${cashier}</div><p>${esc(month)}</p></div>
<div><h2>${esc(top.name)}</h2><p class="why">For outstanding service to paywalls: ${things(top.entries.length)} taken off the free shelf, ${money(top.total)} a month to get them back.</p><div class="row"><a class="btn" href="${up}company/${top.slug}/">See the receipt</a></div></div></section>
<div><table class="rank"><caption class="sr">Companies ranked by how much they stopped giving away</caption><thead><tr><th scope="col"><span class="sr">Place</span></th><th scope="col">Company</th><th scope="col">Points</th><th scope="col" class="opt">Features</th><th scope="col">Monthly bill</th></tr></thead><tbody>
${stores.map((c, i) => `<tr><td class="no">${i + 1}</td><th scope="row"><a href="${up}company/${c.slug}/">${esc(c.name)}</a></th><td>${c.points}</td><td class="opt">${c.entries.length}</td><td>${bill(c)}</td></tr>`).join('\n')}</tbody></table>
<div class="prose"><h2>How the points work</h2><p>A feature that is fully paywalled scores 3 points. Something that was included and now costs extra scores 2, and something still free with limits scores 1. Ties go to the bigger monthly bill. We only count what is on our shelf, so a company that is missing may simply not have been caught yet.</p></div></div></div></div>`,
});

// Small print
page('small-print/index.html', {
  title: 'The small print', desc: 'What gets on the shelf, how prices are checked, and how to fix a mistake.', here: 'small-print/',
  body: () => `<div class="wrap page"><h1>The small print</h1>
<p class="lead">Every deal here is a feature people used without paying extra. We make up the jokes. Every price and every change links to where we found it.</p>
<div class="blocks">
<section><h2>What gets on the shelf</h2><ul><li>It was free, or included in something you had already paid for.</li><li>It now costs money, or the free version got a hard limit.</li><li>We found a source that says so. Without one it stays off the shelf.</li></ul></section>
<section><h2>Kinds of rip-off</h2><ul><li><b>Fully paywalled:</b> you cannot use it without paying.</li><li><b>Was included, now costs extra:</b> you already paid for the product, and this part is now billed on top.</li><li><b>Still free, but limited:</b> it works up to a limit, and we say what the limit is.</li></ul></section>
<section><h2>Prices</h2><p>They are US prices in dollars before tax, for the cheapest plan that gives the feature back. Every deal shows the day its price was checked. If the page we read was a saved copy, we show the date of that copy.</p></section>
<section><h2>Mistakes and new deals</h2><p>If something is wrong, <a href="${repo}/issues/new?template=fix.yml">report it</a> and it gets fixed or comes off the shelf. You can also <a href="${esc(submitUrl)}">send in a rip-off</a> of your own.</p></section>
</div></div>`,
});
page('404.html', { title: 'Out of stock', desc: 'That page is not on the shelf.', body: () => `<div class="wrap page"><h1>Out of stock</h1><p>That page is not on the shelf. It may have moved behind a paywall.</p><div class="row"><a class="btn" href="${site.url}">Back to the deals</a></div></div>` });
// GitHub Pages serves 404.html at any depth, so its links must be absolute.
const nf = path.join(out, '404.html'); fs.writeFileSync(nf, fs.readFileSync(nf, 'utf8').replace(/(href|src)="\.\//g, `$1="${site.url}`));

fs.writeFileSync(path.join(out, 'share/site.png'), png(siteSvg(site, entries.length, [...new Map(wides.map((e) => [wall(e).bg, e])).values()].slice(0, 5))));
fs.writeFileSync(path.join(out, '.nojekyll'), '');
fs.writeFileSync(path.join(out, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${site.url}sitemap.xml\n`);
const urls = ['', 'companies/', 'employee-of-the-month/', 'small-print/', ...entries.map((e) => `deal/${e.id}/`), ...stores.map((c) => `company/${c.slug}/`)];
fs.writeFileSync(path.join(out, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map((u) => `<url><loc>${site.url}${u}</loc></url>`).join('')}</urlset>\n`);
console.log(`Built ${entries.length} deals and ${stores.length} receipts into dist/`);
