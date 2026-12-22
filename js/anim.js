// Animasi: GSAP + ScrollTrigger + Lenis (dimuat dari vendor/ sebagai script biasa).
import { $, $$, splitWords, printHtml } from './ui.js';

const { gsap, ScrollTrigger, Lenis } = window;
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ok = () => !!gsap && !!ScrollTrigger;
// HP / layar sentuh: tanpa smooth scroll. Semua animasi hanya transform/opacity supaya ringan.
export const light = matchMedia('(max-width: 800px), (pointer: coarse)').matches;

let lenis;
export function startScroll() {
  if (!ok()) return;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  if (reduced || light || !Lenis) return;
  lenis = new Lenis({ lerp: 0.11 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
export const pauseScroll = paused => { if (lenis) paused ? lenis.stop() : lenis.start(); };

// ---------- Tirai oranye antar halaman ----------
export function setupWipe() {
  const root = document.documentElement;
  const wipe = $('.wipe');
  const clear = () => { root.classList.remove('from-wipe'); try { sessionStorage.removeItem('wipe'); } catch { /* diblokir */ } };
  addEventListener('pageshow', e => { if (e.persisted) { clear(); if (ok()) gsap.set(wipe, { scaleY: 0 }); } });
  if (!ok() || reduced) return;
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || a.target || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const url = new URL(a.href);
    if (url.origin !== location.origin || url.pathname === location.pathname && url.search === location.search) return;
    e.preventDefault();
    try { sessionStorage.setItem('wipe', '1'); } catch { /* diblokir */ }
    gsap.fromTo(wipe, { scaleY: 0, transformOrigin: 'top' }, { scaleY: 1, duration: .5, ease: 'power3.inOut', onComplete: () => { location.href = a.href; } });
  });
}

// Buka tirai (loader atau wipe) ke bawah layar.
export function openCurtain(loader) {
  const root = document.documentElement;
  const wipe = $('.wipe');
  try { sessionStorage.removeItem('wipe'); } catch { /* diblokir */ }
  if (!loader) $('#loader')?.remove(); // tidak dipakai saat datang lewat tirai
  if (!ok() || reduced) { loader?.remove(); root.classList.remove('from-wipe'); return; }
  if (loader) {
    gsap.to(loader, { yPercent: -100, duration: .75, ease: 'power4.inOut', onComplete: () => loader.remove() });
  } else if (root.classList.contains('from-wipe')) {
    gsap.set(wipe, { scaleY: 1, transformOrigin: 'bottom' });
    root.classList.remove('from-wipe');
    gsap.to(wipe, { scaleY: 0, duration: .6, ease: 'power3.inOut' });
  }
}

// Menu: panel terbuka rata dari atas ke bawah, isi muncul berurutan; saat ditutup naik kembali ke atas.
// Tertutup = setinggi header, jadi panel tampak seperti header yang memanjang ke bawah.
const closedClip = inner => `inset(0px 0px ${Math.max(inner.offsetHeight - $('.nav').offsetHeight, 0)}px 0px round 22px)`;
const OPENED = 'inset(0px 0px 0px 0px round 22px)';
let menuTl;
export function menuAnim(open, done) {
  const inner = $('.menu__inner');
  const scrim = $('.menu__scrim');
  const items = $$('.menu__inner .label, .menu__list li, .menu__links a, .menu__foot', inner);
  const label = $('#menu-btn-label');
  if (!ok() || reduced) {
    inner.style.clipPath = open ? 'none' : '';
    scrim.style.opacity = open ? 1 : 0;
    done();
    return;
  }
  menuTl?.kill();
  pauseScroll(open);
  gsap.fromTo(label, { yPercent: open ? 60 : -60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .35, ease: 'power3.out' });
  if (open) {
    menuTl = gsap.timeline()
      .to(scrim, { opacity: 1, duration: .4, ease: 'power2.out' }, 0)
      .fromTo(inner, { clipPath: closedClip(inner) }, { clipPath: OPENED, duration: .7, ease: 'power3.inOut' }, 0)
      .fromTo(items, { y: -14, opacity: 0 }, { y: 0, opacity: 1, duration: .45, stagger: .035, ease: 'power2.out' }, .22);
  } else {
    menuTl = gsap.timeline({ onComplete: done })
      .to(items.slice().reverse(), { y: -10, opacity: 0, duration: .2, stagger: .015, ease: 'power2.in' }, 0)
      .to(inner, { clipPath: closedClip(inner), duration: .5, ease: 'power3.inOut' }, .12)
      .to(scrim, { opacity: 0, duration: .35, ease: 'power2.in' }, .3);
  }
}

// ---------- Bagian-bagian halaman ----------

// Judul selebar layar naik dari balik garisnya, sekali.
function riseLines(sel, delay = 0, onScroll = true) {
  $$(sel).forEach(el => gsap.from($$('.line > span', el), {
    yPercent: 105, duration: .9, stagger: .09, delay, ease: 'power4.out',
    scrollTrigger: onScroll ? { trigger: el, start: 'top 88%' } : undefined,
  }));
}

// Jejak langkah: tercetak satu per satu mengikuti gulir, kiri lalu kanan.
const PATHS = {
  1: { n: 8, from: [8, 96], to: [92, 8], gap: 9 },
  2: { n: 7, from: [92, 92], to: [58, 6], gap: 10 },
};
function trail(el) {
  const { n, from, to, gap } = PATHS[el.dataset.trail];
  const w = el.offsetWidth, h = el.offsetHeight;
  const dx = (to[0] - from[0]) / 100 * w, dy = (to[1] - from[1]) / 100 * h;
  const len = Math.hypot(dx, dy) || 1, ang = Math.atan2(dx, -dy) * 180 / Math.PI;
  const off = gap / 100 * Math.min(w, 700) / 1.6;
  el.innerHTML = Array.from({ length: n }, (_, i) => {
    const t = i / (n - 1), left = i % 2 === 0, side = left ? -1 : 1;
    return printHtml({
      x: from[0] + (to[0] - from[0]) * t + (-dy / len) * off * side / w * 100,
      y: from[1] + (to[1] - from[1]) * t + (dx / len) * off * side / h * 100,
      r: ang + side * 5, left,
    });
  }).join('');
  const prints = $$('.print', el);
  if (!ok() || reduced) { prints.forEach(p => p.classList.add('on')); return; }
  ScrollTrigger.create({
    trigger: el, start: 'top 80%', end: 'bottom 75%',
    onUpdate: st => prints.forEach((p, i) => p.classList.toggle('on', st.progress >= (i + .5) / n)),
    onLeave: () => prints.forEach(p => p.classList.add('on')),
  });
}

function fillWords(el) {
  const words = splitWords(el);
  if (!ok() || reduced) { words.forEach(w => w.classList.add('on')); return; }
  ScrollTrigger.create({
    trigger: el, start: 'top 82%', end: 'bottom 62%',
    onUpdate: st => words.forEach((w, i) => w.classList.toggle('on', st.progress >= i / words.length)),
    onLeave: () => words.forEach(w => w.classList.add('on')),
  });
}

export function homeScroll(montage) {
  $$('.trail').forEach(trail);
  $$('.fill').forEach(fillWords);
  if (!ok() || reduced) return;

  // Pembuka: potongan foto berganti tegas; berhenti begitu tertutup bagian berikutnya.
  const canvas = $('#hero-canvas');
  let covered = false;
  ScrollTrigger.create({ trigger: '.statement', start: 'top top', end: 'max', onToggle: st => { covered = st.isActive || st.progress === 1; canvas.style.visibility = covered ? 'hidden' : ''; } });
  let lastScroll = 0; // foto tidak diganti selagi digulir, supaya gulirnya ringan
  addEventListener('scroll', () => { lastScroll = performance.now(); }, { passive: true });
  let cuts = 0;
  const cut = () => {
    if (!covered && !document.hidden && performance.now() - lastScroll > 250) {
      montage.next();
      gsap.fromTo(canvas, { scale: 1.07 }, { scale: 1, duration: 1.3, ease: 'power2.out', overwrite: true });
    }
    cuts++;
    setTimeout(cut, cuts < 6 ? 460 : 1500); // cepat di awal, lalu tenang (di bawah 3 kedip per detik)
  };
  montage.rest.then(() => setTimeout(cut, 500));

  riseLines('.statement h2');

  // Daftar acara: datang renggang, lalu merapat saat digulir. Baris di tengah layar menyala putih.
  const rows = $$('.stack li');
  gsap.fromTo(rows, { y: i => i * 46 + 30 }, {
    y: 0, ease: 'none', stagger: 0,
    scrollTrigger: { trigger: '.stack', start: 'top 100%', end: 'top 38%', scrub: true },
  });
  if (light) rows.forEach(li => {
    const a = $('a', li);
    if (a) ScrollTrigger.create({ trigger: li, start: 'top 52%', end: 'bottom 52%', toggleClass: { targets: a, className: 'now' } });
  });
  else setupPeek();

  // Foto dokumentasi masuk dari kanan mengikuti gulir.
  gsap.fromTo('.strip button', { x: i => Math.min(i, 3) * 70 + 60 }, {
    x: 0, ease: 'none', scrollTrigger: { trigger: '.strip', start: 'top 100%', end: 'top 45%', scrub: true },
  });

  riseLines('.sabtu h2');
  riseLines('.join h2');
  ScrollTrigger.refresh();
}

export function homeIntro(delay) {
  if (!ok() || reduced) return;
  riseLines('.hero__title', delay, false);
  gsap.from('.hero__bottom > *', { opacity: 0, duration: .5, delay: delay + .5 });
}

// Desktop: foto acara mengikuti kursor.
function setupPeek() {
  const peek = $('#peek'), img = $('img', peek);
  const x = gsap.quickTo(peek, 'x', { duration: .5, ease: 'power3' });
  const y = gsap.quickTo(peek, 'y', { duration: .5, ease: 'power3' });
  const stack = $('.stack');
  stack.addEventListener('pointermove', e => { x(Math.min(e.clientX + 30, innerWidth - 270)); y(Math.min(Math.max(e.clientY - 160, 10), innerHeight - 330)); });
  stack.addEventListener('pointerover', e => {
    const src = e.target.closest('a')?.dataset.foto;
    if (src && img.getAttribute('src') !== src) img.src = src;
    gsap.to(peek, { opacity: src ? 1 : 0, duration: .2 });
  });
  stack.addEventListener('pointerleave', () => gsap.to(peek, { opacity: 0, duration: .2 }));
}

// Angka hitung mundur berganti dengan geser vertikal.
export function flip(el, value) {
  if (el.dataset.v === value) return;
  const first = el.dataset.v === undefined;
  el.dataset.v = value;
  el.innerHTML = `<span>${value}</span>`;
  if (!first && ok() && !reduced) gsap.from(el.firstChild, { yPercent: -100, duration: .35, ease: 'power3.out' });
}

// Foto galeri membesar dari posisi aslinya.
export function zoomFrom(thumb, img) {
  if (!ok() || reduced) return;
  const a = thumb.getBoundingClientRect(), b = img.getBoundingClientRect();
  if (!b.width) return;
  gsap.from(img, { x: a.left + a.width / 2 - b.left - b.width / 2, y: a.top + a.height / 2 - b.top - b.height / 2, scale: a.width / b.width, duration: .5, ease: 'power3.out', clearProps: 'transform' });
}

export function eventIntro() {
  if (!ok() || reduced) return;
  riseLines('.ev-head h1', .15, false);
  riseLines('.ev-date', .4, false);
  gsap.from('.infobar', { yPercent: 200, duration: .7, delay: .6, ease: 'power3.out' });
  if ($('.ev-photo')) gsap.fromTo('.ev-photo img', { yPercent: -5 }, { yPercent: 5, ease: 'none', scrollTrigger: { trigger: '.ev-photo', start: 'top bottom', end: 'bottom top', scrub: true } });
  riseLines('.reg h2');
}
