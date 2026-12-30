// Peel: tap or press Enter to lift a sticker, again to slap it back.
document.addEventListener('click', (ev) => {
  const tag = ev.target.closest('.tag');
  if (tag) { tag.setAttribute('aria-pressed', String(tag.getAttribute('aria-pressed') !== 'true')); return; }
  const share = ev.target.closest('[data-share]');
  if (share) shareDeal(share);
});

// Light switch: remembered in this browser only.
document.querySelector('.lights')?.addEventListener('click', () => {
  const root = document.documentElement, dark = root.dataset.lights ? root.dataset.lights === 'off' : matchMedia('(prefers-color-scheme:dark)').matches;
  root.dataset.lights = dark ? 'on' : 'off';
  try { localStorage.setItem('lights', root.dataset.lights); } catch { /* private window: works until the page closes */ }
});

// Masthead: the price gets peeled off once, to show how it works.
const hero = document.querySelector('.mast .tag');
if (hero && !matchMedia('(prefers-reduced-motion:reduce)').matches) {
  hero.setAttribute('aria-pressed', 'false');
  setTimeout(() => { hero.style.transitionDuration = '1.1s'; hero.setAttribute('aria-pressed', 'true'); setTimeout(() => { hero.style.transitionDuration = ''; }, 1200); }, 900);
}

async function shareDeal(btn) {
  const url = location.href.split('#')[0], title = document.title, say = document.getElementById('said');
  try {
    if (navigator.share) { await navigator.share({ title, text: btn.dataset.share, url }); return; }
    await navigator.clipboard.writeText(url); say.textContent = 'Link copied.';
  } catch (e) { if (e.name !== 'AbortError') say.textContent = `Copy this link: ${url}`; }
}

// Search and filters. The address keeps your choices, so a filtered shelf can be shared.
const form = document.querySelector('.tools');
if (form) {
  const shelf = document.querySelector('.shelf'), deals = [...shelf.children], count = document.querySelector('.count'), empty = document.querySelector('.empty');
  const plain = (s) => s.toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g, '');
  const f = form.elements, keys = ['q', 'category', 'kind', 'sort'];
  const start = new URLSearchParams(location.search);
  for (const k of keys) if (start.get(k) && (k === 'q' || [...f[k].options].some((o) => o.value === start.get(k)))) f[k].value = start.get(k);
  const order = {
    new: (a, b) => b.dataset.changed.localeCompare(a.dataset.changed),
    old: (a, b) => a.dataset.changed.localeCompare(b.dataset.changed),
    price: (a, b) => b.dataset.monthly - a.dataset.monthly,
    name: (a, b) => a.dataset.app.localeCompare(b.dataset.app),
  };
  let last = '';
  const run = () => {
    const words = plain(f.q.value).split(/\s+/).filter(Boolean), v = Object.fromEntries(keys.map((k) => [k, f[k].value.trim()]));
    let n = 0;
    for (const d of deals) {
      const ok = words.every((w) => d.dataset.find.includes(w)) && (!v.category || d.dataset.category === v.category) && (!v.kind || d.dataset.kind === v.kind);
      d.hidden = !ok; n += ok;
    }
    if (v.sort !== last) { last = v.sort; shelf.append(...(order[v.sort] ? [...deals].sort(order[v.sort]) : deals)); }
    const all = !words.length && !v.category && !v.kind;
    count.textContent = all ? `${n} deals on the shelf` : `${n} of ${deals.length} deals`;
    empty.hidden = n > 0; shelf.hidden = n === 0;
    const q = new URLSearchParams(); for (const k of keys) if (v[k]) q.set(k, v[k]);
    history.replaceState(null, '', q.size ? `?${q}` : location.pathname);
  };
  form.addEventListener('input', run); form.addEventListener('submit', (e) => { e.preventDefault(); run(); });
  document.querySelector('[data-clear]').addEventListener('click', () => { form.reset(); for (const k of keys) f[k].value = ''; run(); f.q.focus(); });
  run();
}
