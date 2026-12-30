// Bake the painted textures (facade atlas, road surface) into assets/baked/,
// so players load images instead of painting them on their CPU at start.
// Run after changing any painter (map.js paintBay/paintShop, the design stream's
// boards, shutters, landmark facades, or materials.js asphalt):
//   npm i puppeteer-core @sparticuz/chromium   (once, anywhere)
//   node tools/bake.mjs <repo dir>
// It serves the repo, opens the game with ?bake=1 (which paints instead of
// loading), and writes the images plus baked.json (asphalt average, version).
import chromium from '@sparticuz/chromium';
import puppeteer from 'puppeteer-core';
import http from 'http'; import fs from 'fs'; import path from 'path';
const dir = path.resolve(process.argv[2] || '.'), out = path.join(dir, 'assets/baked');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
const vendor = process.env.THREE_VENDOR; // optional local copy of three, if the CDN can't be reached
const srv = http.createServer((q, r) => {
  let p = decodeURIComponent(q.url.split('?')[0]);
  let f = p.startsWith('/vendor/') && vendor ? path.join(vendor, p.slice(8)) : path.join(dir, p === '/' ? '/index.html' : p);
  if (!fs.existsSync(f)) { r.writeHead(404); r.end(); return; }
  r.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' });
  if (f.endsWith('.html') && vendor) r.end(fs.readFileSync(f, 'utf8').replaceAll('https://cdn.jsdelivr.net/npm/three@0.187.0/build/', '/vendor/').replaceAll('https://cdn.jsdelivr.net/npm/three@0.187.0/examples/jsm/', '/vendor/jsm/'));
  else fs.createReadStream(f).pipe(r);
}).listen(0);
const browser = await puppeteer.launch({ executablePath: await chromium.executablePath(), args: [...chromium.args, '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'], headless: true, defaultViewport: { width: 640, height: 360 } });
const page = await browser.newPage();
await page.goto(`http://127.0.0.1:${srv.address().port}/?bake=1&local=1&q=low`, { waitUntil: 'load', timeout: 120000 });
await page.waitForFunction(() => window.__bake, { timeout: 120000 });
const res = await page.evaluate(() => window.__bake());
fs.mkdirSync(out, { recursive: true });
for (const [name, url] of Object.entries(res)) if (typeof url === 'string') fs.writeFileSync(path.join(out, name), Buffer.from(url.split(',')[1], 'base64'));
fs.writeFileSync(path.join(out, 'baked.json'), JSON.stringify({ v: Date.now().toString(36), asphAvg: res.asphAvg }, null, 1));
console.log('baked', Object.keys(res).filter((k) => k !== 'asphAvg').join(', '));
await browser.close(); srv.close();
