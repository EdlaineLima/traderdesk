// Gestor Trader Inteligente: guarda o app no aparelho para abrir sem internet.
// Mostra a versão guardada na hora e busca a nova em segundo plano.
// Ao publicar uma versão nova, troque o número abaixo.
const CACHE = 'traderdesk-v8';
const ARQUIVOS = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './apple-touch-icon.png'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(CACHE).then((c) => c.addAll(ARQUIVOS)).then(() => self.skipWaiting()));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== self.location.origin) return;
  e.respondWith(
    caches.open(CACHE).then(async (c) => {
      const guardado = await c.match(req, { ignoreSearch: true });
      const rede = fetch(req)
        .then((r) => {
          if (r && r.ok) c.put(req, r.clone());
          return r;
        })
        .catch(() => undefined);
      if (guardado) {
        e.waitUntil(rede);
        return guardado;
      }
      const r = await rede;
      if (r) return r;
      if (req.mode === 'navigate') {
        const casa = await c.match('./index.html');
        if (casa) return casa;
      }
      return new Response('Sem internet', { status: 503 });
    }),
  );
});
