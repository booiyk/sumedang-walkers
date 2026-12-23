// Animasi: GSAP + ScrollTrigger + Lenis (dimuat dari vendor/ sebagai script biasa).
import { $, $$, esc, splitWords, printHtml, namaHalaman } from './ui.js';

const { gsap, ScrollTrigger, Lenis } = window;
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ok = () => !!gsap && !!ScrollTrigger;
// HP / layar sentuh: gulir asli. Semua animasi hanya transform/opacity supaya ringan.
export const light = matchMedia('(max-width: 800px), (pointer: coarse)').matches;

let lenis;
export function startScroll() {
  if (!ok()) return;
  gsap.registerPlugin(ScrollTrigger);
  ScrollTrigger.config({ ignoreMobileResize: true });
  if (reduced || light || !Lenis) return;
  lenis = new Lenis({ lerp: 0.085 });
  lenis.on('scroll', ScrollTrigger.update);
  gsap.ticker.add(t => lenis.raf(t * 1000));
  gsap.ticker.lagSmoothing(0);
}
const OUT = 'expo.out';

// Gerakan yang mengikuti gulir. Di browser yang mendukung (Chrome, Safari baru) dijalankan langsung
// oleh GPU lewat ViewTimeline, jadi menempel pada jari tanpa jeda. Browser lain memakai ScrollTrigger
// yang dihaluskan. subject = elemen acuan (null = seluruh halaman).
function drive(els, frames, subject, range = ['cover 0%', 'cover 100%'], st = ['top bottom', 'bottom top'], axis = 'block') {
  (typeof els === 'string' ? $$(els) : [els].flat()).forEach((el, i) => {
    if (!el) return;
    const kf = typeof frames === 'function' ? frames(i) : frames;
    try {
      const timeline = subject ? new ViewTimeline({ subject, axis }) : new ScrollTimeline({ source: document.documentElement });
      el.animate(kf, { timeline, fill: 'both', easing: 'linear', ...(subject ? { rangeStart: range[0], rangeEnd: range[1] } : {}) });
    } catch {
      if (axis !== 'block') return;
      const a = el.animate(kf, { duration: 1000, fill: 'both' });
      a.pause();
      const to = gsap.quickTo({ t: 0 }, 't', { duration: .5, ease: 'power2.out', onUpdate() { a.currentTime = Math.min(this.targets()[0].t, 999.9); } });
      ScrollTrigger.create({ trigger: subject || document.documentElement, start: subject ? st[0] : 0, end: subject ? st[1] : 'max', onUpdate: t => to(t.progress * 1000), onRefresh: t => to(t.progress * 1000) });
    }
  });
}

export const pauseScroll = paused => { if (lenis) paused ? lenis.stop() : lenis.start(); };

// ---------- Tirai oranye antar halaman ----------
// Turun rata dari atas ke bawah. Isinya bergeser berlawanan, jadi diam di tempat dan hanya tepi tirainya yang bergerak.
const geserTirai = (dari, ke, opsi) => {
  gsap.fromTo('.wipe', { y: 0, yPercent: dari }, { yPercent: ke, ...opsi });
  gsap.fromTo('.wipe__isi', { y: 0, yPercent: -dari }, { yPercent: -ke, duration: opsi.duration, ease: opsi.ease });
};
const tutupTirai = () => { $('.wipe').classList.remove('jalan'); gsap.set('.wipe', { y: 0, yPercent: -101 }); };
export function setupWipe() {
  const root = document.documentElement;
  const wipe = $('.wipe');
  const clear = () => { root.classList.remove('from-wipe'); try { sessionStorage.removeItem('wipe'); } catch { /* diblokir */ } };
  addEventListener('pageshow', e => { if (e.persisted) { clear(); if (ok()) tutupTirai(); } });
  if (!ok() || reduced) return;
  const page = u => u.pathname.replace(/index\.html$/, '') + u.search;
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href]');
    if (!a || a.target || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey) return;
    const url = new URL(a.href);
    if (url.origin !== location.origin) return;
    if (page(url) === page(location)) { // masih halaman yang sama: meluncur, bukan melompat
      const to = url.hash.length > 1 ? document.getElementById(url.hash.slice(1)) : document.body;
      if (!to) return;
      e.preventDefault();
      if (url.hash !== location.hash) history.pushState(null, '', url.hash || url.pathname);
      if (lenis) { lenis.reset(); lenis.scrollTo(to, { duration: 1.4, easing: t => 1 - (1 - t) ** 4 }); } else to.scrollIntoView({ behavior: 'smooth' }); // reset = mulai dari posisi layar yang sebenarnya
      return;
    }
    e.preventDefault();
    if (wipe.classList.contains('jalan')) return; // sudah dalam perjalanan
    try { sessionStorage.setItem('wipe', Date.now()); } catch { /* diblokir */ }
    const berkas = url.pathname.split('/').pop();
    root.style.setProperty('--w', '0ms');
    root.style.setProperty('--ke', JSON.stringify(namaHalaman[berkas + url.search] || (!berkas || berkas === 'index.html' ? 'Sumedang Walkers' : { 'acara-jalan-sabtu.html': 'Jalan Sabtu', 'panitia.html': 'Absen peserta' }[berkas] || '')));
    wipe.classList.add('jalan');
    geserTirai(-100, 0, { duration: .6, ease: 'expo.inOut', onComplete: () => { location.href = a.href; } });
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
    gsap.to(loader, { yPercent: -100, duration: .95, ease: 'expo.inOut', onComplete: () => loader.remove() });
  } else if (root.classList.contains('from-wipe')) {
    wipe.classList.add('jalan');
    root.classList.remove('from-wipe');
    geserTirai(0, 100, { duration: .8, ease: 'expo.inOut', onComplete: tutupTirai });
  }
}

// Menu: panel terbuka rata dari atas ke bawah, isi muncul berurutan; saat ditutup naik kembali ke atas.
// Bingkai (.menu__clip) bergeser turun dan isinya bergeser berlawanan, jadi isi diam di tempat dan hanya
// tepi bawahnya yang turun. Tertutup = setinggi header.
let menuTl;
export function menuAnim(open, done) {
  const clip = $('.menu__clip'), inner = $('.menu__inner'), scrim = $('.menu__scrim');
  const links = $$('.menu__links a > span'), items = $$('.menu__inner .label, .menu__list li, .menu__foot', inner);
  const label = $('#menu-btn-label');
  if (!ok() || reduced) { scrim.style.opacity = open ? 1 : 0; done(); return; }
  menuTl?.kill();
  pauseScroll(open);
  const shut = Math.max(clip.offsetHeight - $('.nav').offsetHeight, 0);
  const fresh = open && !clip.dataset.y;
  if (fresh) { gsap.set(clip, { y: -shut }); gsap.set(inner, { y: shut }); gsap.set(links, { yPercent: -110 }); gsap.set(items, { y: -18, opacity: 0 }); }
  clip.dataset.y = 1;
  gsap.fromTo(label, { yPercent: open ? 60 : -60, opacity: 0 }, { yPercent: 0, opacity: 1, duration: .5, ease: OUT });
  if (open) {
    menuTl = gsap.timeline()
      .to(scrim, { opacity: 1, duration: .5, ease: 'power2.out' }, 0)
      .to(clip, { y: 0, duration: .85, ease: 'expo.inOut' }, 0)
      .to(inner, { y: 0, duration: .85, ease: 'expo.inOut' }, 0)
      .to(links, { yPercent: 0, duration: .85, stagger: .05, ease: OUT }, .38)
      .to(items, { y: 0, opacity: 1, duration: .7, stagger: .04, ease: OUT }, .42);
  } else {
    menuTl = gsap.timeline({ onComplete: () => { delete clip.dataset.y; done(); } })
      .to(links, { yPercent: -110, duration: .4, stagger: { each: .025, from: 'end' }, ease: 'power3.in' }, 0)
      .to(items, { opacity: 0, duration: .25, ease: 'power2.in' }, 0)
      .to(clip, { y: -shut, duration: .65, ease: 'expo.inOut' }, .12)
      .to(inner, { y: shut, duration: .65, ease: 'expo.inOut' }, .12)
      .to(scrim, { opacity: 0, duration: .4, ease: 'power2.inOut' }, .3);
  }
}

// ---------- Bagian-bagian halaman ----------

// Pecah satu baris jadi huruf, dengan jarak antarhuruf (kerning) yang sama persis dengan aslinya.
function splitChars(span) {
  const text = span.textContent, node = span.firstChild, r = document.createRange();
  const lefts = [...text].map((_, i) => { r.setStart(node, i); r.setEnd(node, i + 1); return r.getBoundingClientRect().left; });
  const size = parseFloat(getComputedStyle(span).fontSize);
  span.innerHTML = [...text].map(c => (c === ' ' ? ' ' : `<i>${esc(c)}</i>`)).join('');
  const chars = $$('i', span), idx = [...text].flatMap((c, i) => (c === ' ' ? [] : [i]));
  const now = chars.map(c => c.getBoundingClientRect().left);
  chars.forEach((c, k) => { if (k) c.style.marginLeft = (lefts[idx[k]] - lefts[idx[k - 1]] - now[k] + now[k - 1]) / size + 'em'; });
  return chars;
}

// Judul selebar layar: huruf naik satu per satu dari balik garisnya, sekali. Setelah itu teks kembali utuh.
function riseLetters(sel, delay = 0, onScroll = true) {
  $$(sel).forEach(el => {
    // Di HP, judul yang muncul selagi digulir naik per baris (jauh lebih ringan daripada per huruf).
    if (light && onScroll) {
      gsap.from($$('.line > span', el), { yPercent: 110, duration: 1.1, stagger: .1, ease: OUT, clearProps: 'transform', scrollTrigger: { trigger: el, start: 'top 90%' } });
      return;
    }
    const spans = $$('.line > span', el), texts = spans.map(s => s.textContent);
    const chars = spans.flatMap(splitChars);
    if (!chars.length) return;
    gsap.from(chars, {
      yPercent: 125, rotate: 9, transformOrigin: '0% 100%', duration: 1.15, delay, ease: OUT,
      stagger: { amount: Math.min(.5, chars.length * .035) },
      scrollTrigger: onScroll ? { trigger: el, start: 'top 90%' } : undefined,
      onComplete: () => spans.forEach((s, i) => { if (s.isConnected) s.textContent = texts[i]; }),
    });
  });
}

// Isi biasa: naik lembut berurutan saat masuk layar.
function riseIn(sel, vars = {}) {
  const els = $$(sel);
  if (els.length) gsap.from(els, { y: 34, opacity: 0, duration: 1.1, stagger: .08, ease: OUT, clearProps: 'transform,opacity', scrollTrigger: { trigger: els[0], start: 'top 94%' }, ...vars });
}

// cb(true/false) saat sebuah titik terlewati, juga bila halaman langsung melompat ke ujung.
function whenPast(trigger, start, cb) {
  let past = false;
  const check = st => { const now = st.progress > 0; if (now !== past) cb(past = now); };
  ScrollTrigger.create({ trigger, start, end: 'max', onUpdate: check, onRefresh: check });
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

  // Pembuka: foto saling membuka; berhenti begitu tertutup bagian berikutnya.
  const scene = $('#hero-scene'), statement = $$('main > :not(.hero)').find(e => !e.hidden);
  let covered = false;
  whenPast(statement, 'top top', on => { covered = on; $('.hero').style.visibility = on ? 'hidden' : ''; });
  let lastScroll = 0; // foto tidak diganti selagi digulir, supaya gulirnya ringan
  addEventListener('scroll', () => { lastScroll = performance.now(); }, { passive: true });
  const cut = () => {
    const idle = performance.now() - lastScroll > 250;
    const diam = covered || document.hidden;
    setTimeout(cut, diam || (idle && montage.next()) ? 2700 : 400);
  };
  setTimeout(cut, 1500);
  // Saat tertutup bidang oranye, pembuka ikut bergeser (di layar besar: membesar dan menggelap).
  const leave = ['entry 0%', 'exit 0%'], leaveST = ['top bottom', 'top top'];
  if (light) drive(scene, [{ transform: 'none' }, { transform: 'translateY(-14%)' }], statement, leave, leaveST);
  else drive(scene, [{ transform: 'scale(1)' }, { transform: 'scale(1.16)' }], statement, leave, leaveST);
  if (!light) drive('.hero__shade', [{ opacity: 0 }, { opacity: .7 }], statement, leave, leaveST);
  drive('.hero__title, .hero__bottom', i => [{ transform: 'none' }, { transform: `translateY(${i ? -120 : 90}px)` }], statement, leave, leaveST);

  riseLetters('.statement h2');
  riseIn('.angka li', { y: 60, stagger: .1 });
  riseIn('.pengurus > *');

  // Pita: berjalan sendiri, dan ikut terdorong saat digulir.
  drive('.marquee__shift', [{ transform: 'translateX(0)' }, { transform: 'translateX(-46vw)' }], $('.marquee'));

  // Acara terdekat: judul naik, fotonya terbuka dari kiri, sekali saja.
  riseLetters('.utama h3');
  const foto = $('.utama__foto');
  if (foto) {
    const o = { scrollTrigger: { trigger: foto, start: 'top 90%' } };
    gsap.fromTo(foto, { clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 1.2, clearProps: 'clipPath', ease: 'expo.inOut', ...o });
    gsap.from($('img', foto), { scale: 1.3, duration: 1.8, clearProps: 'transform', ease: OUT, ...o });
  }
  riseIn('.utama__kapan > *, .utama .fakta li, .utama .btn-row > *');

  // Daftar acara: datang renggang, lalu merapat saat digulir. Baris di tengah layar menyala putih.
  const rows = $$('.stack li'), stack = $('.stack');
  drive(rows, i => [{ transform: `translateY(${i * 22 + 20}px)` }, { transform: 'none' }], stack, ['cover 0%', 'cover 40%'], ['top bottom', 'top 35%']);
  rows.forEach(li => {
    const o = { scrollTrigger: { trigger: li, start: 'top 96%' }, ease: OUT };
    gsap.from($$('.display, .meta', li), { opacity: 0, x: -24, duration: .9, stagger: .1, clearProps: 'transform,opacity', ...o });
  });
  if (light) rows.forEach(li => {
    const a = $('a', li);
    if (a) ScrollTrigger.create({ trigger: li, start: 'top 52%', end: 'bottom 52%', toggleClass: { targets: a, className: 'now' } });
  });
  else setupPeek();

  galeriAnim();

  riseLetters('.tj h2');
  riseIn('.tj__i', { stagger: .06 });

  riseLetters('.sabtu h2');
  riseIn('.count > div', { y: 70, stagger: .1 });
  riseIn('.sabtu__libur, .sabtu__info, .fakta li, .sabtu .btn-row > *');
  riseLetters('.join h2');
  riseIn('.join > p, .join .btn-row > *');
  ScrollTrigger.refresh();
}

export function homeIntro(montage, delay) {
  if (!ok() || reduced) return;
  montage.intro(delay * 1000);
  riseLetters('.hero__title', delay + .1, false);
  gsap.from('.hero__bottom > *', { y: 24, opacity: 0, duration: 1.1, stagger: .1, delay: delay + .6, ease: OUT });
}

// Desktop: foto acara mengikuti kursor. overwrite: kursor yang lewat sekilas tidak boleh meninggalkan fotonya di layar.
function setupPeek() {
  const peek = $('#peek'), img = $('img', peek);
  const x = gsap.quickTo(peek, 'x', { duration: .5, ease: 'power3' });
  const y = gsap.quickTo(peek, 'y', { duration: .5, ease: 'power3' });
  const stack = $('.stack');
  const at = e => [Math.min(e.clientX + 30, innerWidth - 220), Math.min(Math.max(e.clientY - 130, 90), innerHeight - 270)];
  stack.addEventListener('pointerenter', e => { const [px, py] = at(e); x(px, px); y(py, py); });
  stack.addEventListener('pointermove', e => { const [px, py] = at(e); x(px); y(py); });
  stack.addEventListener('pointerover', e => {
    const src = e.target.closest('a')?.dataset.foto;
    if (src && img.getAttribute('src') !== src) img.src = src;
    gsap.to(peek, { opacity: src ? 1 : 0, scale: src ? 1 : .8, duration: .5, ease: OUT, overwrite: 'auto' });
  });
  stack.addEventListener('pointerleave', () => gsap.to(peek, { opacity: 0, scale: .8, duration: .4, ease: OUT, overwrite: 'auto' }));
}

// Angka hitung mundur bergulir: angka lama turun, angka baru masuk dari atas.
export function flip(el, value) {
  if (el.dataset.v === value) return;
  const old = el.dataset.v;
  el.dataset.v = value;
  el.innerHTML = `<span>${value}</span>`;
  if (old === undefined || reduced || !el.animate) return;
  const out = document.createElement('span');
  out.textContent = old;
  el.append(out);
  const o = { duration: 620, easing: 'cubic-bezier(.76, 0, .18, 1)' };
  el.firstChild.animate([{ transform: 'translateY(-115%)' }, { transform: 'none' }], o);
  out.animate([{ transform: 'none' }, { transform: 'translateY(115%)' }], { ...o, fill: 'forwards' }).onfinish = () => out.remove();
}

// Foto galeri membesar dari posisi aslinya, dan kembali ke sana saat ditutup.
const offsetTo = (thumb, img) => {
  const a = thumb.getBoundingClientRect(), b = img.getBoundingClientRect();
  return b.width ? `translate(${a.left + a.width / 2 - b.left - b.width / 2}px, ${a.top + a.height / 2 - b.top - b.height / 2}px) scale(${a.width / b.width})` : 'none';
};
export function zoomFrom(thumb, img) {
  if (reduced) return;
  img.closest('.lightbox').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, easing: 'ease-out' });
  img.animate([{ transform: offsetTo(thumb, img) }, { transform: 'none' }], { duration: 750, easing: 'cubic-bezier(.16, 1, .3, 1)' });
}
export async function zoomBack(thumb, img, box) {
  if (reduced || !thumb) return;
  const o = { duration: 420, easing: 'cubic-bezier(.6, 0, .2, 1)' };
  img.animate([{ transform: 'none' }, { transform: offsetTo(thumb, img) }], o);
  await box.animate([{ opacity: 1 }, { opacity: 1, offset: .45 }, { opacity: 0 }], o).finished.catch(() => {});
}

// Foto dokumentasi masuk dari kanan mengikuti gulir; isi fotonya bergeser halus saat digeser.
function galeriAnim() {
  const strip = $('.strip');
  if (strip) {
    if (light) drive(strip, [{ transform: 'translateX(110px)' }, { transform: 'none' }], $('.gallery'), ['cover 0%', 'cover 45%'], ['top bottom', 'top 45%']);
    else drive('.strip button', i => [{ transform: `translateX(${Math.min(i, 3) * 70 + 60}px)` }, { transform: 'none' }], strip, ['cover 0%', 'cover 42%'], ['top bottom', 'top 45%']);
    ScrollTrigger.create({ trigger: strip, start: 'top 130%', once: true, onEnter: () => $$('button', strip).forEach(b =>
      drive($('img', b), [{ transform: 'translateX(-7%)' }, { transform: 'translateX(7%)' }], b, undefined, undefined, 'inline')) });
  }
  riseIn('.gallery__head > *');
}

export function eventIntro() {
  if (!ok() || reduced) { $$('.susunan li').forEach(li => li.classList.add('on')); return; }
  riseLetters('.ev-head h1', .2, false);
  riseLetters('.ev-date', .55, false);
  const photo = $('.ev-photo');
  if (photo) {
    gsap.from('.ev-zoom', { scale: 1.3, duration: 1.9, delay: .1, ease: OUT });
    drive('.ev-photo img', [{ transform: 'translateY(-5%)' }, { transform: 'translateY(5%)' }], photo);
  }
  riseIn('.ev-status', { delay: .5 });
  // Tombol yang sudah ada di layar pertama ikut animasi pembuka, tidak menunggu digulir.
  riseIn('.btn-row--acara > *', $('.btn-row--acara').getBoundingClientRect().top < innerHeight ? { delay: .65, scrollTrigger: null } : {});
  $$('.ev-copy h2').forEach(el => {
    const words = splitWords(el);
    gsap.from(words, { opacity: 0, y: 26, duration: 1, stagger: .06, ease: OUT, scrollTrigger: { trigger: el, start: 'top 92%' } });
  });
  riseIn('.ev-copy p');
  // Rincian: garis tergambar dari kiri, isinya naik.
  $$('.ev-details div').forEach(row => {
    row.style.setProperty('--on', 0);
    gsap.from(row.children, { y: 26, opacity: 0, duration: 1, stagger: .08, ease: OUT, scrollTrigger: { trigger: row, start: 'top 95%', onEnter: () => row.style.setProperty('--on', 1) } });
  });
  galeriAnim();
  riseIn('.peta__head > *');
  // Susunan acara: tiap kegiatan satu langkah, jejaknya menyala saat terlewati.
  riseIn('.susunan h2');
  $$('.susunan li').forEach(li => {
    gsap.from($$('b, span', li), { y: 24, opacity: 0, duration: 1, stagger: .06, ease: OUT, clearProps: 'transform,opacity', scrollTrigger: { trigger: li, start: 'top 94%' } });
    ScrollTrigger.create({ trigger: li, start: 'top 82%', once: true, onEnter: () => li.classList.add('on') });
  });
  $$('.bekal > div').forEach(d => gsap.from(d.querySelectorAll('h2, li'), { y: 24, opacity: 0, duration: 1, stagger: .05, ease: OUT, clearProps: 'transform,opacity', scrollTrigger: { trigger: d, start: 'top 92%' } }));
  riseIn('.tanya > *');
  riseLetters('.reg h2');
  riseIn('.ringkas > *, .langkah h3, .langkah li, .form > :not([hidden]), .reg .closed, .reg .btn-row > *', { stagger: .05 });
}
