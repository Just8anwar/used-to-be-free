// Opens links and says if they work, are gone, or refuse robots.
export function safeUrl(u) {
  try { const x = new URL(u); return x.protocol === 'https:' && !x.port && !x.username && /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(x.hostname) && !/\.(local|internal|localhost)$/i.test(x.hostname); } catch { return false; }
}
export const judge = (status) => (status >= 200 && status < 400 ? 'ok' : status === 404 || status === 410 ? 'dead' : 'unsure');
export async function checkLink(url, tries = 2) {
  if (!safeUrl(url)) return { url, state: 'dead', why: 'not a normal https link' };
  let last;
  for (let i = 0; i < tries; i++) {
    try {
      const r = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(20000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; UsedToBeFreeLinkCheck/1.0)', accept: 'text/html,*/*' } });
      r.body?.cancel(); last = { url, state: judge(r.status), why: `answered ${r.status}` };
      if (last.state !== 'unsure') return last;
    } catch (e) { const code = e.cause?.code || e.name; last = { url, state: code === 'ENOTFOUND' ? 'dead' : 'unsure', why: code === 'ENOTFOUND' ? 'the site does not exist' : `no answer (${code})` }; }
    await new Promise((r) => setTimeout(r, 1500));
  }
  return last;
}
export async function checkAll(urls, at = 8) {
  const todo = [...new Set(urls)], out = new Map();
  await Promise.all(Array.from({ length: at }, async () => { for (let u; (u = todo.shift());) out.set(u, await checkLink(u)); }));
  return out;
}
