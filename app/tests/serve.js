// Serves the repo on this computer only (127.0.0.1), at the same address it has online: /runout-check/ is the live app and
// /runout-check/app/ is this one. For Claude's checks only; no part of the app.
//   const { serve } = require('./serve'); const s = await serve(); ... s.url ... s.stop()
const http = require('http'), fs = require('fs'), path = require('path'), ROOT = path.join(__dirname, '../..'), PRE = '/runout-check';
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.wasm': 'application/wasm', '.gz': 'application/gzip' };
// change: a function (path inside the repo, its bytes) that can hand back other bytes, to try a newer version. age: how long the browser
// may keep a file, 10 minutes like online, and 0 is not at all
exports.serve = (change = (p, b) => b, age = 600) => new Promise(ok => {
  const asked = [], server = http.createServer((q, r) => {
    let p = decodeURIComponent(new URL(q.url, 'http://x').pathname); asked.push(p);
    if (!p.startsWith(PRE + '/')) { r.writeHead(404); return r.end(); }
    let file = path.join(ROOT, p.slice(PRE.length));
    if (file !== ROOT && !file.startsWith(ROOT + path.sep) || file.startsWith(path.join(ROOT, '.git'))) { r.writeHead(403); return r.end(); }
    try {
      if (fs.statSync(file).isDirectory()) { if (!p.endsWith('/')) { r.writeHead(301, { location: p + '/' }); return r.end(); } file = path.join(file, 'index.html'); }
      const body = change(path.relative(ROOT, file), fs.readFileSync(file));
      r.writeHead(200, { 'content-type': TYPES[path.extname(file)] || 'application/octet-stream', 'cache-control': age ? 'max-age=' + age : 'no-store' }); r.end(body);
    } catch (e) { r.writeHead(404); r.end(); }
  });
  server.listen(0, '127.0.0.1', () => ok({ url: `http://127.0.0.1:${server.address().port}${PRE}/`, asked, stop: () => new Promise(done => { server.closeAllConnections(); server.close(done); }) }));
});
