// Preview the built site on your computer: npm run build, then npm run serve
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const dir = new URL('../dist/', import.meta.url).pathname, base = '/used-to-be-free/', port = process.env.PORT || 4173;
const types = { html: 'text/html; charset=utf-8', css: 'text/css', js: 'text/javascript', png: 'image/png', woff2: 'font/woff2', xml: 'application/xml', txt: 'text/plain' };
http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') { r.writeHead(302, { location: base }); return r.end(); }
  p = path.normalize(path.join(dir, p.replace(base, '/'))); if (!p.startsWith(dir)) { r.writeHead(403); return r.end(); }
  if (fs.existsSync(p) && fs.statSync(p).isDirectory()) p = path.join(p, 'index.html');
  const ok = fs.existsSync(p); r.writeHead(ok ? 200 : 404, { 'content-type': types[(ok ? p : '.html').split('.').pop()] || 'application/octet-stream' });
  r.end(fs.readFileSync(ok ? p : path.join(dir, '404.html')));
}).listen(port, () => console.log(`http://localhost:${port}${base}`));
