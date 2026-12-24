/* Permet à Bagou de s'ouvrir sans réseau. VERSION est mise à jour par construire.py. */
const VERSION = 'aa4bb16ad5';
const COQUE = `bagou-${VERSION}`;
const POLICES = 'bagou-polices';
const NOTIFS = 'bagou-notifs';
const FICHIERS = ['./', 'index.html', 'style.css', 'app.js', 'intro.js', 'config.js', 'mots.js', 'manifest.webmanifest', 'icone-180.png', 'icone-192.png', 'icone-512.png'];
const FEUILLE = 'https://fonts.googleapis.com/css2?family=Anton&family=Instrument+Sans:wght@500;600;700&display=swap';

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const c = await caches.open(COQUE);
    await c.addAll(FICHIERS.map((f) => new Request(f, { cache: 'reload' })));
    /* Les polices sont un plus : sans elles, l'appli s'installe quand même. */
    try {
      const p = await caches.open(POLICES), r = await fetch(FEUILLE);
      if (r.ok) {
        await p.put(FEUILLE, r.clone());
        const urls = [...(await r.text()).matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)].map((m) => m[1]);
        await Promise.allSettled(urls.map((u) => p.add(u)));
      }
    } catch { /* hors ligne */ }
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const k of await caches.keys()) if (k.startsWith('bagou-') && k !== COQUE && k !== POLICES && k !== NOTIFS) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET') return;
  const police = u.hostname === 'fonts.googleapis.com' || u.hostname === 'fonts.gstatic.com';
  if (!police && u.origin !== location.origin) return;
  e.respondWith((async () => {
    const c = await caches.open(police ? POLICES : COQUE);
    const connu = await c.match(e.request, { ignoreSearch: !police, ignoreVary: true });
    if (connu) return connu;
    const r = await fetch(e.request);
    if (police && r.ok) c.put(e.request, r.clone());
    return r;
  })());
});

/* Notifications : le service réveille le téléphone, le mot est choisi ici dans la file préparée par app.js.
   Il faut toujours afficher quelque chose, sinon l'iPhone retire l'autorisation. */
async function motSuivant() {
  try {
    const c = await caches.open(NOTIFS), r = await c.match('file');
    const f = await r.json(), m = f.mots[f.i % f.mots.length];
    f.i = (f.i + 1) % f.mots.length;
    await c.put('file', new Response(JSON.stringify(f), { headers: { 'Content-Type': 'application/json' } }));
    /* Noté pour l'historique de l'appli */
    try {
      const v = await c.match('recus'), recus = v ? await v.json() : [];
      await c.put('recus', new Response(JSON.stringify([...recus, [m[0], Date.now()]].slice(-60)), { headers: { 'Content-Type': 'application/json' } }));
    } catch { /* tant pis pour l'historique, la notification passe avant */ }
    return { mot: m[0], titre: m[0][0].toUpperCase() + m[0].slice(1), texte: `${m[1]}\n« ${m[2]} »` };
  } catch {
    return { mot: '', titre: 'Un mot t\'attend', texte: 'Ouvre Bagou pour le découvrir.' };
  }
}
self.addEventListener('push', (e) => {
  e.waitUntil((async () => {
    const n = await motSuivant();
    await self.registration.showNotification(n.titre, { body: n.texte, icon: 'icone-192.png', lang: 'fr', tag: 'bagou-mot', data: { mot: n.mot } });
  })());
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  const mot = (e.notification.data && e.notification.data.mot) || '';
  e.waitUntil((async () => {
    const [ouverte] = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (ouverte) { await ouverte.focus(); if (mot) ouverte.postMessage({ mot }); return; }
    await self.clients.openWindow(mot ? `./?mot=${encodeURIComponent(mot)}` : './');
  })());
});
