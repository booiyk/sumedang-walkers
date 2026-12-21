import { loadAll } from './store.js';
import { driveImage, upcomingEvents, todayJakarta, formatDateID } from './data.js';
import { $, $$, esc, safeUrl, eventHref, renderMenu, setupMenu, runLoader, preloadImage } from './ui.js';

const dataP = loadAll();

function photoSrc(url, w) { return safeUrl(driveImage(url, w)); }

function renderHero(settings) {
  const list = String(settings.foto_pembuka || '').split(',').map(s => photoSrc(s, 1800)).filter(Boolean).slice(0, 3);
  $('#hero-media').innerHTML = list.map((src, i) =>
    `<div class="duo"><img src="${esc(src)}" alt="" ${i ? 'loading="lazy"' : 'fetchpriority="high"'}></div>`).join('');
  const judul = (settings.judul_pembuka || '').trim();
  if (judul) $('#hero-title').innerHTML = `${esc(judul)}<sup>©${new Date().getFullYear() + (new Date().getMonth() === 11 ? 1 : 0)}</sup>`;
  return list[0];
}

function renderEvents(events) {
  const up = upcomingEvents(events, todayJakarta());
  $('#event-stack').innerHTML = up.length
    ? up.map(ev => `<li><a href="${eventHref(ev)}">${esc(ev.nama)}${ev.jarak ? `<sup>${esc(ev.jarak)}</sup>` : ''}</a>
        <span class="meta"><b>${esc(formatDateID(ev.tanggal))}</b> · ${esc(ev.titik_kumpul || '')}${ev.status?.toLowerCase() === 'penuh' ? ' · Penuh' : ''}</span></li>`).join('')
    : '<li class="empty-note">Belum ada acara besar terjadwal. Sampai jumpa di jalan Sabtu pagi!</li>';
}

function renderRutin(s) {
  $('#sabtu-jam').textContent = s.sabtu_jam || '06.00';
  $('#sabtu-titik').textContent = s.sabtu_titik_kumpul || '';
  const maps = safeUrl(s.sabtu_link_maps) ||
    (s.sabtu_titik_kumpul ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(s.sabtu_titik_kumpul + ', Sumedang')}` : '');
  const a = $('#sabtu-maps');
  if (maps) a.href = maps; else a.remove();
}

function renderGallery(gallery) {
  const items = gallery.map(g => ({ src: photoSrc(g.foto, 900), big: photoSrc(g.foto, 1800), cap: g.keterangan || '' })).filter(g => g.src);
  $('#gallery-grid').innerHTML = items.map((g, i) =>
    `<button type="button" data-i="${i}" aria-label="Perbesar foto: ${esc(g.cap)}"><img src="${esc(g.src)}" alt="${esc(g.cap)}" loading="lazy"></button>`).join('');
  const lb = $('#lightbox');
  const open = i => {
    $('img', lb).src = items[i].big; $('img', lb).alt = items[i].cap; $('p', lb).textContent = items[i].cap;
    lb.classList.add('open'); $('#lightbox-close').focus();
  };
  const close = () => lb.classList.remove('open');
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
  setupMenu(anim.menuAnim);

  const ready = dataP.then(async data => {
    const first = renderHero(data.settings);
    renderEvents(data.events);
    renderRutin(data.settings);
    renderGallery(data.gallery);
    renderMenu(data.events, data.settings);
    $('#year').textContent = new Date().getFullYear();
    await preloadImage(first);
  });

  const loader = await runLoader(ready);
  await ready.catch(() => {});
  document.body.classList.remove('is-loading');
  anim.homeScroll();
  anim.homeIntro();
  await anim.hideLoader(loader);
  // Lompat ke anchor (mis. index.html#acara) setelah layout siap.
  if (location.hash) { const t = document.querySelector(location.hash); t?.scrollIntoView(); }
}

main();
