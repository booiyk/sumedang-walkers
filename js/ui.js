// Bagian tampilan yang dipakai bersama oleh semua halaman.
import { LOKASI } from './config.js';
import { formatDateID, upcomingEvents, todayJakarta } from './data.js';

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

export const eventHref = ev => `acara.html?id=${encodeURIComponent(ev.id)}`;

export function renderMenu(events, settings) {
  const list = $('#menu-events');
  const today = todayJakarta();
  const up = upcomingEvents(events, today);
  list.innerHTML = up.length
    ? up.map(ev => `<li><a href="${eventHref(ev)}"><span>${esc(ev.nama)}</span><small>${esc(formatDateID(ev.tanggal))}</small><span>${esc(ev.jarak)}</span></a></li>`).join('')
    : '<li><a href="index.html#rutin"><span>Jalan rutin setiap Sabtu</span><small></small><span></span></a></li>';
  const ig = safeUrl(settings.link_instagram);
  const wa = safeUrl(settings.link_grup_wa);
  $$('[data-link="ig"]').forEach(a => { if (ig) a.href = ig; else a.remove(); });
  $$('[data-link="grup"]').forEach(a => { if (wa) a.href = wa; else a.remove(); });
}

// onToggle(open, done): animasi menu; panggil done() setelah animasi tutup selesai.
export function setupMenu(onToggle) {
  const btn = $('#menu-btn');
  const label = $('#menu-btn-label');
  const panel = $('#menu');
  const scrim = document.createElement('div');
  scrim.className = 'menu__scrim';
  panel.prepend(scrim);
  let isOpen = false;
  const set = open => {
    if (open === isOpen) return;
    isOpen = open;
    document.documentElement.classList.toggle('menu-open', open);
    btn.setAttribute('aria-expanded', String(open));
    label.textContent = open ? 'Tutup' : 'Menu';
    panel.setAttribute('aria-hidden', String(!open));
    document.body.style.overflow = open ? 'hidden' : '';
    if (open) panel.classList.add('show');
    const done = () => { if (!isOpen) panel.classList.remove('show'); };
    if (onToggle) onToggle(open, done); else done();
  };
  btn.addEventListener('click', () => set(!isOpen));
  scrim.addEventListener('click', () => set(false));
  panel.addEventListener('click', e => { if (e.target.closest('a')) set(false); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') set(false); });
}

// Loader: jalan sampai `ready` selesai (min 900ms, maks 2.5 detik).
export function runLoader(ready) {
  const loader = $('#loader');
  const fill = $('.loader__fill', loader);
  const pct = $('.loader__pct', loader);
  let p = 0, done = false;
  const tick = setInterval(() => {
    const target = done ? 100 : 88;
    p += (target - p) * 0.12;
    if (done && p > 99.5) p = 100;
    fill.style.width = p + '%';
    pct.textContent = Math.round(p) + '%';
  }, 30);
  const min = new Promise(r => setTimeout(r, 900));
  const max = new Promise(r => setTimeout(r, 2500));
  return Promise.race([Promise.all([ready, min]), max]).then(() => new Promise(resolve => {
    done = true;
    const wait = setInterval(() => {
      if (p >= 100) { clearInterval(wait); clearInterval(tick); resolve(loader); }
    }, 30);
  }));
}

export function preloadImage(src) {
  return new Promise(res => {
    if (!src) return res();
    const img = new Image();
    img.onload = img.onerror = () => res();
    img.src = src;
  });
}

export async function fetchTemperature() {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 5000);
  try {
    const url = `https://api.open-meteo.com/v1/forecast?latitude=${LOKASI.lat}&longitude=${LOKASI.lon}&current=temperature_2m&timezone=Asia%2FJakarta`;
    const r = await fetch(url, { signal: ctrl.signal });
    const j = await r.json();
    const v = j?.current?.temperature_2m;
    return typeof v === 'number' ? `${Math.round(v)}° C` : null;
  } catch { return null; } finally { clearTimeout(t); }
}

// Bungkus tiap kata dalam span untuk animasi kata per kata.
export function splitWords(el) {
  if (el.dataset.split) return;
  el.dataset.split = '1';
  const walk = node => {
    [...node.childNodes].forEach(n => {
      if (n.nodeType === 3) {
        const frag = document.createDocumentFragment();
        n.textContent.split(/(\s+)/).forEach(part => {
          if (!part) return;
          if (/^\s+$/.test(part)) frag.append(part);
          else {
            const w = document.createElement('span'); w.className = 'w';
            const wi = document.createElement('span'); wi.className = 'wi'; wi.textContent = part;
            w.append(wi); frag.append(w);
          }
        });
        n.replaceWith(frag);
      } else if (n.nodeType === 1 && n.tagName !== 'SUP' && n.tagName !== 'BR') walk(n);
    });
  };
  walk(el);
  // Jaga superscript (mis. "5K") tetap menempel pada kata terakhir.
  el.querySelectorAll('sup').forEach(sup => {
    const prev = sup.previousSibling;
    if (prev && prev.nodeType === 1 && prev.classList.contains('w')) { prev.append(sup); }
  });
}
