// Galeri foto yang digeser ke samping dan bisa diperbesar. Dipakai di beranda dan di halaman acara.
import { driveImage } from './data.js';
import { $, $$, esc, safeUrl, buangKalauRusak } from './ui.js';

export const photoSrc = (url, w) => safeUrl(driveImage(url, w));

// Foto baru diunduh saat galerinya hampir terlihat, lalu menyusul sesuai geseran. Yang tidak dilihat tidak memakan kuota.
const panah = (d, nama) => `<button class="panah" type="button" data-geser="${d}" aria-label="${nama}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg></button>`;

export function setupGaleri(gallery, zoomFrom, zoomBack) {
  const items = gallery.map(g => ({ src: photoSrc(g.foto, innerWidth < 800 ? 800 : 900), big: photoSrc(g.foto, 1800), cap: g.keterangan || '' })).filter(g => g.src);
  $('#gallery-grid').innerHTML = items.map((g, i) =>
    `<button type="button" data-i="${i}" aria-label="Perbesar foto: ${esc(g.cap)}"><img data-src="${esc(g.src)}" alt="${esc(g.cap)}" decoding="async"></button>`).join('');
  const lb = $('#lightbox');
  const strip = $('#gallery-grid');
  // Tombol panah untuk layar lebar, karena tetikus biasa tidak bisa menggeser ke samping.
  const dua = panah(-1, 'Foto sebelumnya') + panah(1, 'Foto berikutnya');
  $('.gallery__head').insertAdjacentHTML('beforeend', `<div class="geser">${dua}</div>`);
  lb.insertAdjacentHTML('beforeend', dua);
  const geser = $('.geser'), kunci = (el, awal, akhir) => { const [a, b] = $$('[data-geser]', el); a.disabled = awal; b.disabled = akhir; };
  const ujung = () => {
    const sisa = strip.scrollWidth - strip.clientWidth;
    geser.hidden = sisa < 4;
    kunci(geser, strip.scrollLeft < 4, strip.scrollLeft > sisa - 4);
  };
  const lompat = d => strip.scrollBy({ left: d * strip.clientWidth * .7, behavior: 'smooth' });
  geser.addEventListener('click', e => { const b = e.target.closest('button'); if (b) lompat(+b.dataset.geser); });
  addEventListener('resize', ujung);
  const hitung = () => { const n = $$('button', strip).length; $('#g-all').textContent = n; ujung(); if (!n) strip.closest('.gallery').remove(); };
  hitung();
  $$('button', strip).forEach(b => buangKalauRusak($('img', b), b, hitung));
  const muat = () => $$('img[data-src]', strip).forEach(m => {
    if (m.closest('button').offsetLeft > strip.scrollLeft + strip.clientWidth * 2) return;
    m.src = m.dataset.src; delete m.dataset.src;
  });
  new IntersectionObserver((x, o) => {
    if (!x.some(y => y.isIntersecting)) return;
    o.disconnect(); muat();
    strip.addEventListener('scroll', muat, { passive: true });
    addEventListener('resize', muat);
  }, { rootMargin: '700px 0px' }).observe(strip);
  strip.addEventListener('scroll', () => {
    const btns = $$('button', strip), end = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 4;
    const i = end ? btns.length - 1 : btns.findIndex(b => b.offsetLeft + b.offsetWidth / 2 > strip.scrollLeft);
    $('#g-now').textContent = Math.max(i, 0) + 1;
    ujung();
  }, { passive: true });
  strip.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d) { e.preventDefault(); lompat(d); }
  });
  let from;
  const isi = b => {
    const g = items[b.dataset.i], semua = $$('button', strip), n = semua.indexOf(b);
    from = b;
    $('img', lb).src = g.big; $('img', lb).alt = g.cap; $('p', lb).textContent = g.cap;
    kunci(lb, !n, n === semua.length - 1);
  };
  // Pindah foto tanpa menutupnya. Fotonya di galeri ikut digeser, supaya saat ditutup kembali ke tempat yang benar.
  const ganti = d => {
    const semua = $$('button', strip), b = semua[semua.indexOf(from) + d];
    if (!b) return;
    isi(b);
    strip.scrollTo({ left: b.offsetLeft - (strip.clientWidth - b.offsetWidth) / 2, behavior: 'instant' });
    if (document.activeElement.disabled || document.activeElement === document.body) $('#lightbox-close').focus();
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) $('img', lb).animate([{ opacity: 0, transform: `translateX(${d * 36}px)` }, { opacity: 1, transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.16, 1, .3, 1)' });
    const lagi = semua[semua.indexOf(b) + d];
    if (lagi) new Image().src = items[lagi.dataset.i].big;
  };
  const open = i => {
    isi($(`button[data-i="${i}"]`, strip));
    lb.classList.add('open'); $('#lightbox-close').focus();
    const im = $('img', lb); if (im.complete) zoomFrom(from, im); else im.onload = () => { im.onload = null; zoomFrom(from, im); };
  };
  let closing = false;
  const close = async () => {
    if (closing || !lb.classList.contains('open')) return;
    closing = true;
    await zoomBack(from, $('img', lb), lb);
    closing = false;
    lb.classList.remove('open'); from?.focus({ preventScroll: true });
  };
  $('#gallery-grid').addEventListener('click', e => { const b = e.target.closest('button'); if (b) open(+b.dataset.i); });
  $('#lightbox-close').addEventListener('click', close);
  lb.addEventListener('click', e => { if (e.target === lb) close(); const b = e.target.closest('[data-geser]'); if (b) ganti(+b.dataset.geser); });
  document.addEventListener('keydown', e => {
    if (!lb.classList.contains('open')) return;
    if (e.key === 'Escape') close();
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d) ganti(d);
    if (e.key !== 'Tab') return; // Tab berputar di dalam foto besar
    const bisa = $$('button', lb).filter(b => !b.disabled && b.offsetWidth), i = bisa.indexOf(document.activeElement);
    e.preventDefault();
    bisa[(i + (e.shiftKey ? -1 : 1) + bisa.length) % bisa.length].focus();
  });
}
