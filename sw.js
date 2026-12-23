// Copie complète de l'appli sur le téléphone : elle s'ouvre tout de suite, même sans réseau.
// Changer VERSION à chaque mise en ligne, sinon les téléphones gardent l'ancienne.
const VERSION = 'jeux-potes-12';
const FICHIERS = ['./', 'index.html', 'style.css', 'app.js', 'intrus-regles.js', 'intrus-ecrans.js', 'paires-intrus.js', 'textes-intrus.js', 'regles-plus.js', 'themes-note.js', 'note-regles.js', 'note-ecrans.js', 'mots-rafale.js', 'rafale-regles.js', 'rafale-sons.js', 'rafale-ecrans.js', 'questions-quidenous.js', 'quidenous-regles.js', 'quidenous-ecrans.js', 'manifest.webmanifest', 'police/outfit.woff2', 'icone-180.png', 'icone-192.png', 'icone-512.png', 'icone-masque-192.png', 'icone-masque-512.png',
  ...['tranquille', 'soiree'].flatMap(a => ['scene', 'perso-1', 'perso-2', 'perso-3', 'perso-4', 'jeu-intrus', 'jeu-note', 'jeu-rafale', 'jeu-quidenous'].map(n => `images/${n}-${a}.webp`))];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(FICHIERS.map(f => new Request(f, { cache: 'no-cache' })))).then(() => self.skipWaiting()));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('jeux-potes-') && k !== VERSION).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  e.respondWith(caches.open(VERSION).then(c => c.match(e.request, { ignoreSearch: true })).then(r => r || fetch(e.request)));
});
