// Galeri foto yang digeser ke samping dan bisa diperbesar. Dipakai di beranda dan di halaman acara.
import { driveImage } from './data.js';
import { $, $$, esc, safeUrl, buangKalauRusak, saatTampak, HALUS } from './ui.js';

export const photoSrc = (url, w) => safeUrl(driveImage(url, w));

// Setelah foto besar digeser jari sejauh dx piksel selama ms: 1 = foto berikutnya, -1 = sebelumnya, 0 = kembali ke tempatnya.
export const arahGeser = (dx, ms, lebar) => {
  const jauh = Math.abs(dx);
  return jauh > Math.min(lebar * .22, 120) || (jauh > 24 && jauh / ms > .3) ? -Math.sign(dx) : 0;
};

const panah = (d, nama) => `<button class="panah" type="button" data-geser="${d}" aria-label="${nama}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg></button>`;
const PANAH = panah(-1, 'Foto sebelumnya') + panah(1, 'Foto berikutnya');
const kunciPanah = (el, awal, akhir) => { const [a, b] = $$('[data-geser]', el); a.disabled = awal; b.disabled = akhir; };
const ARAH = { ArrowRight: 1, ArrowLeft: -1 }; // tombol panah di papan ketik

export function setupGaleri(gallery, zoomFrom, zoomBack) {
  const strip = $('#gallery-grid'), lb = $('#lightbox'), im = $('img', lb), tutup = $('#lightbox-close');
  const items = gallery.map(g => ({ src: photoSrc(g.foto, innerWidth < 800 ? 800 : 900), big: photoSrc(g.foto, 1800), cap: g.keterangan || '' })).filter(g => g.src);
  strip.innerHTML = items.map((g, i) =>
    `<button type="button" data-i="${i}" aria-label="Perbesar foto: ${esc(g.cap)}"><img data-src="${esc(g.src)}" alt="${esc(g.cap)}" decoding="async"></button>`).join('');
  const semua = () => $$('button', strip); // foto yang rusak sudah dibuang dari sini

  // ---------- Deretan foto ----------
  // Tombol panah untuk layar lebar, karena tetikus biasa tidak bisa menggeser ke samping.
  $('.gallery__head').insertAdjacentHTML('beforeend', `<div class="geser">${PANAH}</div>`);
  const geser = $('.geser'), lompat = d => strip.scrollBy({ left: d * strip.clientWidth * .7, behavior: 'smooth' });
  const ujung = () => {
    const sisa = strip.scrollWidth - strip.clientWidth;
    geser.hidden = sisa < 4;
    kunciPanah(geser, strip.scrollLeft < 4, strip.scrollLeft > sisa - 4);
  };
  geser.addEventListener('click', e => { const b = e.target.closest('button'); if (b) lompat(+b.dataset.geser); });
  addEventListener('resize', ujung);
  const hitung = () => { const n = semua().length; $('#g-all').textContent = n; ujung(); if (!n) strip.closest('.gallery').remove(); };
  hitung();
  semua().forEach(b => buangKalauRusak($('img', b), b, hitung));
  // Foto baru diunduh saat galerinya hampir terlihat, lalu menyusul sesuai geseran. Yang tidak dilihat tidak memakan kuota.
  const muat = () => $$('img[data-src]', strip).forEach(m => {
    if (m.closest('button').offsetLeft > strip.scrollLeft + strip.clientWidth * 2) return;
    m.src = m.dataset.src; delete m.dataset.src;
  });
  saatTampak(strip, '700px 0px', () => {
    muat();
    strip.addEventListener('scroll', muat, { passive: true });
    addEventListener('resize', muat);
  });
  strip.addEventListener('scroll', () => {
    const btns = semua(), end = strip.scrollLeft + strip.clientWidth >= strip.scrollWidth - 4;
    const i = end ? btns.length - 1 : btns.findIndex(b => b.offsetLeft + b.offsetWidth / 2 > strip.scrollLeft);
    $('#g-now').textContent = Math.max(i, 0) + 1;
    ujung();
  }, { passive: true });
  strip.addEventListener('keydown', e => { if (ARAH[e.key]) { e.preventDefault(); lompat(ARAH[e.key]); } });

  // ---------- Foto besar ----------
  lb.insertAdjacentHTML('beforeend', PANAH);
  lb.insertAdjacentHTML('afterbegin', '<span class="lightbox__urutan" aria-live="polite"></span>');
  const tenang = matchMedia('(prefers-reduced-motion: reduce)'), terbuka = () => lb.classList.contains('open');
  let from, giliran = 0; // from = foto di deretan yang sedang dibuka
  const tetangga = d => { const s = semua(); return s[s.indexOf(from) + d]; };
  const muatDulu = d => { const b = tetangga(d); if (b) new Image().src = items[b.dataset.i].big; };
  const pilih = b => {
    const s = semua(), n = s.indexOf(b);
    from = b;
    $('p', lb).textContent = items[b.dataset.i].cap;
    $('.lightbox__urutan', lb).textContent = s.length > 1 ? `${n + 1} dari ${s.length}` : '';
    kunciPanah(lb, !n, n === s.length - 1);
  };
  const pasang = () => { const g = items[from.dataset.i]; im.src = g.big; im.alt = g.cap; };
  // Pindah foto tanpa menutupnya; `x` = letak foto saat jarinya lepas. Fotonya di galeri ikut digeser,
  // supaya saat ditutup kembali ke tempat yang benar.
  const ganti = async (d, x = 0) => {
    const b = tetangga(d), ke = ++giliran;
    if (!b) return;
    pilih(b);
    strip.scrollTo({ left: b.offsetLeft - (strip.clientWidth - b.offsetWidth) / 2, behavior: 'instant' });
    if (document.activeElement.disabled || document.activeElement === document.body) tutup.focus();
    if (tenang.matches) { pasang(); muatDulu(d); return; }
    im.style.opacity = 0; // tidak terlihat sampai foto barunya siap
    if (x) await im.animate([{ opacity: 1, transform: `translateX(${x}px)` }, { opacity: 0, transform: `translateX(${x - d * 110}px)` }], { duration: 160, easing: 'ease-in' }).finished.catch(() => {});
    if (ke !== giliran) return; // sudah pindah lagi: yang terakhir yang dipakai
    pasang();
    await im.decode().catch(() => {});
    if (ke !== giliran) return;
    im.style.opacity = '';
    im.animate([{ opacity: 0, transform: `translateX(${d * (x ? 110 : 36)}px)` }, { opacity: 1, transform: 'none' }], { duration: 420, easing: HALUS });
    muatDulu(d);
  };
  const open = b => {
    pilih(b);
    pasang();
    im.style.opacity = im.style.transform = '';
    lb.classList.add('open');
    tutup.focus();
    if (im.complete) zoomFrom(from, im); else im.onload = () => { im.onload = null; zoomFrom(from, im); };
  };
  let closing = false;
  const close = async () => {
    if (closing || !terbuka()) return;
    closing = true;
    giliran++;
    im.style.opacity = '';
    await zoomBack(from, im, lb);
    closing = false;
    lb.classList.remove('open');
    from.focus({ preventScroll: true });
  };
  strip.addEventListener('click', e => { const b = e.target.closest('button'); if (b) open(b); });
  tutup.addEventListener('click', close);
  lb.addEventListener('click', e => { if (e.target === lb) close(); const b = e.target.closest('[data-geser]'); if (b) ganti(+b.dataset.geser); });
  document.addEventListener('keydown', e => {
    if (!terbuka()) return;
    if (e.key === 'Escape') close();
    if (ARAH[e.key]) ganti(ARAH[e.key]);
    if (e.key !== 'Tab') return; // Tab berputar di dalam foto besar
    const bisa = $$('button', lb).filter(b => !b.disabled && b.offsetWidth), i = bisa.indexOf(document.activeElement);
    e.preventDefault();
    bisa[(i + (e.shiftKey ? -1 : 1) + bisa.length) % bisa.length].focus();
  });

  // HP dan tablet: foto besar mengikuti jari. Selagi diperbesar dengan dua jari, satu jari untuk melihat-lihat foto itu.
  let jari = null;
  const lepas = (e, batal) => {
    if (!jari || e.pointerId !== jari.id) return;
    const { dx, x, t } = jari, d = batal === true ? 0 : arahGeser(dx, e.timeStamp - t, innerWidth);
    jari = null;
    im.style.transform = '';
    if (d && tetangga(d)) ganti(d, x);
    else if (x) im.animate([{ transform: `translateX(${x}px)` }, { transform: 'none' }], { duration: 380, easing: HALUS });
  };
  lb.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return;
    if (!e.isPrimary) { if (jari) lepas({ pointerId: jari.id }, true); return; }
    jari = window.visualViewport?.scale > 1.05 ? null : { id: e.pointerId, x0: e.clientX, y0: e.clientY, t: e.timeStamp, dx: 0, x: 0 };
  });
  lb.addEventListener('pointermove', e => {
    if (!jari || e.pointerId !== jari.id) return;
    const dx = e.clientX - jari.x0, dy = e.clientY - jari.y0;
    if (!jari.x) {
      if (Math.hypot(dx, dy) < 8) return;
      if (Math.abs(dy) > Math.abs(dx)) { jari = null; return; } // geseran tegak
      muatDulu(-Math.sign(dx));
    }
    jari.dx = dx;
    jari.x = tetangga(-Math.sign(dx)) ? dx : dx * .25; // di ujung, fotonya tertahan
    im.style.transform = `translateX(${jari.x}px)`;
  });
  lb.addEventListener('pointerup', lepas);
  lb.addEventListener('pointercancel', e => lepas(e, true));
  window.visualViewport?.addEventListener('resize', () => lb.classList.toggle('diperbesar', visualViewport.scale > 1.05));
}
