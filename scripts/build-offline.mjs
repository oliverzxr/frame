import { readdir, readFile, writeFile } from 'node:fs/promises'
import { createHash } from 'node:crypto'

const files = await readdir('dist/assets')
const essentials = files.filter(file => /\.(css|woff2|js)$/.test(file) && !file.startsWith('scene-')).sort()
const previews = ['front.webp', 'back.webp', 'full-front.webp', 'full-back.webp', 'front-peito.webp', 'front-ombros.webp', 'front-bracos.webp'].map(file => `/media/anatomia/${file}`)
const routes = ['/index.html', '/manifest.webmanifest', '/brand/mark.svg', '/brand/icon-192.png', '/brand/icon-512.png', ...essentials.map(file => `/assets/${file}`), ...previews]
const hash = createHash('sha256')
for (const file of routes) hash.update(await readFile(`dist${file}`))
const version = hash.digest('hex').slice(0, 12)

const worker = `
const prefix = 'frame-shell-';
const name = prefix + ${JSON.stringify(version)};
const paths = ${JSON.stringify(routes)};
const essentials = new Set(paths);
self.addEventListener('install', event => {
  event.waitUntil(caches.open(name).then(cache => cache.addAll(paths)));
});
self.addEventListener('activate', event => {
  event.waitUntil(caches.keys().then(async keys => {
    await Promise.all(keys.filter(key => key.startsWith(prefix) && key !== name).map(key => caches.delete(key)));
    await self.clients.claim();
  }));
});
self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.method !== 'GET') return;
  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  const path = request.mode === 'navigate' ? '/index.html' : url.pathname;
  if (!essentials.has(path)) return;
  event.respondWith(caches.open(name).then(async cache => (await cache.match(path)) || fetch(request)));
});
`
await writeFile('dist/sw.js', worker)
console.log(`Shell offline ${version}: ${routes.length} arquivos essenciais.`)
