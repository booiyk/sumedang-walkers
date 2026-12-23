// Bagian tampilan yang dipakai bersama oleh semua halaman.
import { LOKASI } from './config.js';
import {
  isYa, kecil, jeda, batasWaktu, lokal, sesi, parseDaftar, barisJudul, driveImage, formatDateID, todayJakarta, upcomingEvents, warnaTampilan, VARIABEL_WARNA,
} from './data.js';
import { HALAMAN } from './halaman.js';

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];

export function esc(str) {
  return String(str ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

// Hanya izinkan link http(s), wa.me, atau path lokal.
export function safeUrl(url) {
  const u = String(url ?? '').trim();
  if (!u) return '';
  if (/^https?:\/\//i.test(u)) return u;
  if (/^[\w./-]+$/.test(u) && !u.includes('..')) return u;
  return '';
}

// Nilai variabel CSS yang sedang berlaku, mis. nilaiCss('--orange').
export const nilaiCss = nama => getComputedStyle(document.documentElement).getPropertyValue(nama).trim();
export const HALUS = 'cubic-bezier(.16, 1, .3, 1)'; // gerakan yang melambat panjang di akhirnya

export const eventHref = ev => (HALAMAN.includes(ev.id) ? `acara-${ev.id}.html` : `acara.html?id=${encodeURIComponent(ev.id)}`);

// Menjalankan halaman: tunggu script animasi (defer) siap, pasang gulir, tirai, dan menu, lalu `isi`.
// Kalau ada yang gagal, yang tampil isi seadanya di HTML (swGagal di <head>).
export async function mulai(isi) {
  window.swJalan = true;
  try {
    if (document.readyState === 'loading') await new Promise(r => { addEventListener('DOMContentLoaded', r); });
    const anim = await import('./anim.js');
    anim.startScroll();
    anim.setupWipe();
    setupMenu(anim.menuAnim);
    await isi(anim);
  } catch (e) {
    console.error(e);
    window.swJalan = false;
    window.swGagal();
  }
}

const BAGIAN = { 'teks berjalan': '.marquee', acara: '#acara', dokumentasi: '#dokumentasi', 'tanya jawab': '#tanya-jawab', 'jalan sabtu': '#rutin', gabung: '#gabung' };

// Warna, logo, tulisan, dan bagian yang disembunyikan, dari tab Tampilan. Yang kosong memakai bawaan di HTML dan CSS.
export function terapkanTampilan(s) {
  const root = document.documentElement, warna = warnaTampilan(s);
  VARIABEL_WARNA.forEach(k => root.style.setProperty(k, warna[k] || ''));
  root.classList.toggle('warna-lain', !!warna['--peralihan']);
  // Dipakai skrip di <head> pada kunjungan berikutnya, supaya warnanya tidak berganti setelah halaman tampil.
  lokal.setItem('sw-warna', JSON.stringify(warna));

  const logo = safeUrl(driveImage(s.logo, 500));
  if (logo) $$('.nav__logo img').forEach(i => { i.addEventListener('error', () => { i.src = 'assets/img/logo.svg'; }, { once: true }); i.src = logo; });
  $$('[data-teks]').forEach(el => {
    const v = s[el.dataset.teks];
    if (v) el.innerHTML = parseDaftar(v).map(esc).join('<br>').replace('{langkah}', '<b data-steps>0</b>');
  });
  $$('[data-judul]').forEach(el => { const v = barisJudul(s[el.dataset.judul]); if (v) { el.dataset.lines = v; el.textContent = v.replaceAll('|', ' '); } });
  const pita = parseDaftar(s.teks_berjalan), isi = $('.marquee__loop');
  if (pita.length && isi) {
    const satu = pita.map(t => `<span>${esc(t)}</span><svg viewBox="0 0 40 100"><use href="#jejak"/></svg>`).join('');
    isi.innerHTML = satu.repeat(2 * Math.max(1, Math.ceil(60 / pita.join('   ').length))); // jumlahnya genap supaya putarannya mulus
  }
  for (const nama of kecil(s.sembunyikan).split(/[,|\n]/)) {
    const bagian = BAGIAN[nama.trim()];
    if (bagian) $$(`${bagian}, a[href="index.html${bagian}"]`).forEach(el => { el.hidden = true; });
  }
}

// Foto yang tidak bisa dimuat (mis. belum dibagikan di Drive) dibuang, bukan ditampilkan sebagai kotak kosong.
export const buangKalauRusak = (img, el, cb) => img.addEventListener('error', () => { el.remove(); cb?.(); }, { once: true });

// Sekali saja, begitu elemennya terlihat, atau hampir terlihat sesuai `jarak` (mis. '700px 0px').
export function saatTampak(el, jarak, cb) {
  new IntersectionObserver((x, o) => { if (x.some(e => e.isIntersecting)) { o.disconnect(); cb(); } }, { rootMargin: jarak }).observe(el);
}

// Tanya jawab yang bisa dibuka satu per satu, dipakai di beranda dan halaman acara.
export const tanyaHtml = tanya => tanya.map((x, i) => `<div class="tj__i"><h3><button type="button" aria-expanded="false" aria-controls="tj-${i}"><span>${esc(x.t)}</span><i aria-hidden="true"></i></button></h3>
    <div class="tj__j" id="tj-${i}"><div><p>${esc(x.j)}</p></div></div></div>`).join('');
export const setupTanya = el => el.addEventListener('click', e => {
  const b = e.target.closest('button');
  if (b) b.setAttribute('aria-expanded', String(b.getAttribute('aria-expanded') !== 'true'));
});

export const namaHalaman = {}; // alamat halaman acara → namanya, untuk layar peralihan
export function renderMenu(events, settings) {
  events.forEach(ev => { namaHalaman[eventHref(ev)] = ev.nama; });
  const up = upcomingEvents(events, todayJakarta());
  $('#menu-events').innerHTML = up.length
    ? up.map(ev => `<li><a href="${eventHref(ev)}"><span>${esc(ev.nama)}</span><small>${isYa(ev.contoh) ? 'Contoh' : esc(formatDateID(ev.tanggal))}</small><span>${esc(ev.jarak)}</span></a></li>`).join('')
    : '<li><a href="index.html#rutin"><span>Jalan rutin setiap Sabtu</span><small></small><span></span></a></li>';
  for (const [nama, isi] of [['ig', settings.link_instagram], ['grup', settings.link_grup_wa]]) {
    const link = safeUrl(isi);
    $$(`[data-link="${nama}"]`).forEach(a => { if (link) { a.href = link; a.hidden = false; } else a.remove(); });
  }
}

// onToggle(open, done): animasi menu; panggil done() setelah animasi tutup selesai.
function setupMenu(onToggle) {
  const btn = $('#menu-btn'), label = $('#menu-btn-label'), panel = $('#menu'), scrim = document.createElement('div');
  scrim.className = 'menu__scrim';
  panel.prepend(scrim);
  panel.inert = true;
  let isOpen = false;
  const set = open => {
    if (open === isOpen) return;
    isOpen = open;
    document.documentElement.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', String(open));
    label.textContent = open ? 'Tutup' : 'Menu';
    panel.setAttribute('aria-hidden', String(!open));
    panel.inert = !open;
    $('main').inert = open; // Tab tetap di dalam menu
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) panel.classList.add('show');
    onToggle(open, () => { if (!isOpen) panel.classList.remove('show'); });
  };
  btn.addEventListener('click', () => set(!isOpen));
  scrim.addEventListener('click', () => set(false));
  panel.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && isOpen) { set(false); btn.focus(); } });
}

// Satu jejak kaki. x,y dalam %, sudut derajat, kiri/kanan bergantian.
export const printHtml = ({ x, y, r, left }) =>
  `<svg class="print" style="left:${x}%;top:${y}%;transform:rotate(${r}deg)${left ? ' scaleX(-1)' : ''}"><use href="#jejak"/></svg>`;

// Layar peralihan paling sedikit tampil 1 detik sejak mulai turun, supaya langkahnya terlihat dan tidak sekadar berkedip.
export const jedaTirai = () => jeda(document.documentElement.classList.contains('from-wipe') ? Math.max(0, 1000 - (Date.now() - window.swMulai)) : 0);

// Loader: kaki melangkah naik melintasi layar sampai `ready` selesai (min 1,1 detik, maks 3 detik).
export function runLoader(ready) {
  if (document.documentElement.classList.contains('from-wipe')) return ready.catch(() => {}).then(jedaTirai).then(() => null);
  const loader = $('#loader'), pct = $('.loader__pct', loader), jalan = $('.loader__walk', loader), N = 9;
  jalan.classList.remove('tapak');
  jalan.innerHTML = Array.from({ length: N }, (_, i) => {
    const t = i / (N - 1), left = i % 2 === 0;
    return printHtml({ x: 34 + t * 34 + (left ? -7 : 7), y: 72 - t * 62, r: 20, left });
  }).join('');
  const prints = $$('.print', jalan);
  let p = 0, done = false, last = performance.now();
  Promise.race([Promise.all([ready.catch(() => {}), jeda(800)]), jeda(3000)]).then(() => { done = true; });
  return new Promise(resolve => {
    // Angka mengejar targetnya dengan halus, tidak tergantung kecepatan layar.
    const step = now => {
      const dt = Math.min(now - last, 60) / 1000; last = now;
      p += ((done ? 104 : 88) - p) * (1 - Math.exp(-dt * (done ? 7 : 2.2)));
      const v = Math.min(p, 100);
      pct.textContent = Math.round(v);
      prints.forEach((el, i) => el.classList.toggle('on', v >= ((i + .6) / N) * 98));
      if (v < 100) requestAnimationFrame(step); else setTimeout(() => resolve(loader), 180);
    };
    requestAnimationFrame(step);
  });
}

// Penghitung langkah: jarak gulir diubah jadi langkah, berlanjut antar halaman.
export function setupSteps() {
  const els = $$('[data-steps]');
  let px = +sesi.getItem('langkah') || 0, last = scrollY, shown = -1, timer = 0;
  const draw = () => {
    timer = 0;
    const n = Math.floor(px / 6);
    if (n === shown) return;
    shown = n;
    els.forEach(e => { e.textContent = n.toLocaleString('id-ID'); });
  };
  addEventListener('scroll', () => { px += Math.min(Math.abs(scrollY - last), 600); last = scrollY; timer ||= setTimeout(draw, 120); }, { passive: true });
  addEventListener('pagehide', () => sesi.setItem('langkah', Math.round(px)));
  draw();
}

export async function fetchTemperature() {
  try {
    const r = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${LOKASI.lat}&longitude=${LOKASI.lon}&current=temperature_2m&timezone=Asia%2FJakarta`, { signal: batasWaktu(5000) });
    const v = (await r.json())?.current?.temperature_2m;
    return typeof v === 'number' ? `${Math.round(v)}° C` : null;
  } catch { return null; }
}

// Bungkus tiap kata untuk teks yang terisi mengikuti gulir.
export function splitWords(el) {
  el.innerHTML = el.textContent.trim().split(/\s+/).map(w => `<span>${esc(w)}</span>`).join(' ');
  return $$('span', el);
}

// Menyalin teks; true kalau berhasil. Browser di dalam aplikasi (Instagram, Facebook) sering menolak cara yang baru,
// jadi setelah itu dicoba cara lama: kotak tulisan yang tidak terlihat, dipilih lalu disalin.
export async function salinTeks(teks) {
  try { await navigator.clipboard.writeText(teks); return true; } catch { /* lanjut ke cara lama */ }
  const semula = document.activeElement, kotak = document.createElement('textarea');
  kotak.value = teks; kotak.readOnly = true;
  kotak.style.cssText = 'position: fixed; top: 0; left: 0; opacity: 0; font-size: 16px'; // 16px: iPhone tidak memperbesar halaman
  document.body.append(kotak);
  kotak.select(); kotak.setSelectionRange(0, teks.length);
  let bisa = false;
  try { bisa = document.execCommand('copy'); } catch { /* diblokir */ }
  kotak.remove();
  semula?.focus({ preventScroll: true });
  return bisa;
}
