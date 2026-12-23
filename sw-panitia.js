// Hanya untuk panitia.html: menyimpan berkas halaman absen supaya tetap terbuka saat tidak ada sinyal.
// Data peserta tidak lewat sini. Berkas terbaru selalu didahulukan; simpanan dipakai kalau jaringan mati atau lebih dari 4 detik.
const SIMPANAN = 'panitia-3'; // naikkan angkanya kalau berkas di bawah berubah bersama-sama
const BERKAS = [
  'panitia.html', 'css/style.css', 'css/panitia.css', 'js/panitia.js', 'js/absen.js', 'js/config.js', 'js/store.js', 'js/kirim.js', 'js/ui.js', 'js/data.js', 'js/halaman.js', 'js/salinan.js', 'js/fallback.js',
  'assets/panitia.webmanifest', 'assets/img/logo.svg', 'assets/img/favicon.svg', 'assets/fonts/archivo-var.woff2', 'assets/fonts/inter-latin-400-normal.woff2', 'assets/fonts/inter-latin-600-normal.woff2',
];

self.addEventListener('install', e => {
  self.skipWaiting();
  e.waitUntil(caches.open(SIMPANAN).then(c => c.addAll(BERKAS.map(f => new Request(f, { cache: 'reload' })))));
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(x => x.startsWith('panitia-') && x !== SIMPANAN).map(x => caches.delete(x)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET' || new URL(e.request.url).origin !== location.origin) return;
  const jaringan = fetch(e.request).then(async r => { if (r.ok) await (await caches.open(SIMPANAN)).put(e.request, r.clone()); return r; });
  const simpanan = () => caches.match(e.request, { ignoreSearch: true });
  e.waitUntil(jaringan.catch(() => {}));
  e.respondWith(Promise.race([jaringan, new Promise(r => setTimeout(r, 4000)).then(simpanan).then(r => r || jaringan)]).catch(async () => (await simpanan()) || Response.error()));
});
