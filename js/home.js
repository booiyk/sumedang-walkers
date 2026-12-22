import { loadAll } from './store.js';
import { driveImage, upcomingEvents, todayJakarta, formatDateID, splitLines, nextSaturday, seasonYear } from './data.js';
import { $, $$, esc, safeUrl, eventHref, renderMenu, setupMenu, runLoader, setupSteps } from './ui.js';
import { setupFit, linesHtml, maxChars } from './fit.js';
import { createMontage } from './montage.js';

const dataP = loadAll();

function photoSrc(url, w) { return safeUrl(driveImage(url, w)); }

const heroPhotos = s => String(s.foto_pembuka || '').split(',').map(u => photoSrc(u, 1200)).filter(Boolean).slice(0, 6);

// Judul pembuka selebar layar: satu kata per baris di HP, satu baris di layar lebar.
function renderHero(settings) {
  const words = (settings.judul_pembuka || 'Sumedang Walkers').trim().split(/\s+/);
  $('#hero-title').setAttribute('aria-label', words.join(' '));
  $('#hero-title').innerHTML = linesHtml(innerWidth >= 700 ? [words.join(' ')] : words.length <= 3 ? words : splitLines(words.join(' '), 14));
  $$('.season').forEach(el => { el.textContent = `© ${seasonYear()}`; });
}

function renderEvents(events) {
  const up = upcomingEvents(events, todayJakarta());
  $('#event-stack').innerHTML = up.length
    ? up.map(ev => `<li><a href="${eventHref(ev)}" data-foto="${esc(photoSrc(ev.foto, 600))}" aria-label="${esc(ev.nama)}">
        <span class="display" data-fit="${innerWidth < 700 ? '.168' : '.085'}">${linesHtml(splitLines(ev.nama, maxChars()))}</span>
        <span class="meta"><b>${esc(formatDateID(ev.tanggal))}</b><span>${esc(ev.titik_kumpul || '')}${ev.status?.toLowerCase() === 'penuh' ? ' (penuh)' : ''}</span><b>${esc(ev.jarak || '')}</b></span></a></li>`).join('')
    : '<li class="empty-note">Belum ada acara besar terjadwal. Sampai jumpa di jalan Sabtu pagi!</li>';
}

function startCountdown(jam, flip) {
  const box = $('#count');
  if (!nextSaturday(jam)) { box.remove(); return; }
  const cell = k => $(`[data-c="${k}"]`, box);
  const pad = n => String(n).padStart(2, '0');
  const tick = () => {
    const s = Math.max(0, Math.floor((nextSaturday(jam) - Date.now()) / 1000));
    flip(cell('d'), String(Math.floor(s / 86400)));
    flip(cell('h'), pad(Math.floor(s / 3600) % 24));
    flip(cell('m'), pad(Math.floor(s / 60) % 60));
    flip(cell('s'), pad(s % 60));
  };
  tick();
  setInterval(() => { if (!document.hidden) tick(); }, 1000);
}

function renderRutin(s) {
  $('#sabtu-jam').textContent = s.sabtu_jam || '06.00';
  $('#sabtu-titik').textContent = s.sabtu_titik_kumpul || '';
  const maps = safeUrl(s.sabtu_link_maps) ||
    (s.sabtu_titik_kumpul ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.sabtu_titik_kumpul + ', Sumedang')}` : '');
  const a = $('#sabtu-maps');
  if (maps) a.href = maps; else a.remove();
}

function renderGallery(gallery, zoomFrom, zoomBack) {
  const items = gallery.map(g => ({ src: photoSrc(g.foto, 900), big: photoSrc(g.foto, 1800), cap: g.keterangan || '' })).filter(g => g.src);
  $('#gallery-grid').innerHTML = items.map((g, i) =>
    `<button type="button" data-i="${i}" aria-label="Perbesar foto: ${esc(g.cap)}"><img src="${esc(g.src)}" alt="${esc(g.cap)}" loading="lazy"></button>`).join('');
  const lb = $('#lightbox');
  $('#g-all').textContent = items.length;
  const strip = $('#gallery-grid');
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
    from = $$('button', strip)[i];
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

async function main() {
  // Tunggu script animasi (defer) siap sebelum mengimpor anim.js.
  await new Promise(r => (document.readyState === 'loading' ? addEventListener('DOMContentLoaded', r) : r()));
  const anim = await import('./anim.js');
  anim.startScroll();
  anim.setupWipe();
  setupMenu(anim.menuAnim);

  let montage, data;
  const ready = dataP.then(async d => {
    data = d;
    renderHero(d.settings);
    renderEvents(d.events);
    renderRutin(d.settings);
    renderGallery(d.gallery, anim.zoomFrom, anim.zoomBack);
    renderMenu(d.events, d.settings);
    startCountdown(d.settings.sabtu_jam || '06.00', anim.flip);
    await setupFit(() => { renderHero(d.settings); renderEvents(d.events); });
    montage = await createMontage($('#hero-scene'), heroPhotos(d.settings), anim.reduced);
  });

  const loader = await runLoader(ready);
  await ready;
  document.body.classList.remove('is-loading');
  setupSteps();
  anim.homeScroll(montage);
  anim.homeIntro(montage, loader ? .3 : .15);
  // Lompat ke bagian yang dituju (mis. index.html#acara) sebelum tirai dibuka.
  if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  anim.openCurtain(loader);
}

main();
