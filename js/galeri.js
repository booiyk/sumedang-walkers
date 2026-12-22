// Galeri foto yang digeser ke samping dan bisa diperbesar. Dipakai di beranda dan di halaman acara.
import { driveImage } from './data.js';
import { $, $$, esc, safeUrl, buangKalauRusak } from './ui.js';

export const photoSrc = (url, w) => safeUrl(driveImage(url, w));

// Foto baru diunduh saat galerinya hampir terlihat, lalu menyusul sesuai geseran. Yang tidak dilihat tidak memakan kuota.
export function setupGaleri(gallery, zoomFrom, zoomBack) {
  const items = gallery.map(g => ({ src: photoSrc(g.foto, innerWidth < 800 ? 800 : 900), big: photoSrc(g.foto, 1800), cap: g.keterangan || '' })).filter(g => g.src);
  $('#gallery-grid').innerHTML = items.map((g, i) =>
    `<button type="button" data-i="${i}" aria-label="Perbesar foto: ${esc(g.cap)}"><img data-src="${esc(g.src)}" alt="${esc(g.cap)}" decoding="async"></button>`).join('');
  const lb = $('#lightbox');
  const strip = $('#gallery-grid');
  const hitung = () => { const n = $$('button', strip).length; $('#g-all').textContent = n; if (!n) strip.closest('.gallery').remove(); };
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
  }, { passive: true });
  strip.addEventListener('keydown', e => {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d) { e.preventDefault(); strip.scrollBy({ left: d * strip.clientWidth * .7, behavior: 'smooth' }); }
  });
  let from;
  const open = i => {
    from = $(`button[data-i="${i}"]`, strip);
    $('img', lb).src = items[i].big; $('img', lb).alt = items[i].cap; $('p', lb).textContent = items[i].cap;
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
  lb.addEventListener('click', e => { if (e.target === lb) close(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
}
