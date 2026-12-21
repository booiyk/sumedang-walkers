// Animasi: GSAP + ScrollTrigger + Lenis (dimuat dari vendor/ sebagai script biasa).
import { $, $$, splitWords } from './ui.js';

const { gsap, ScrollTrigger, Lenis } = window;
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ok = () => !!gsap && !!ScrollTrigger;
// HP / layar sentuh: animasi lebih ringan (tanpa pin, tanpa smooth scroll).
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

export function hideLoader(loader) {
  if (!ok() || reduced) { loader.remove(); return Promise.resolve(); }
  return new Promise(res => {
    gsap.timeline({ onComplete: () => { loader.remove(); res(); } })
      .to(loader.children, { opacity: 0, duration: .3 })
      .to(loader, { yPercent: -100, duration: .8, ease: 'power4.inOut' });
  });
}

// Menu: panel melebar dari tombol (lingkaran), isi muncul berurutan; saat ditutup kebalikannya.
const CLOSED = 'circle(0% at calc(100% - 44px) -20px)';
const OPENED = 'circle(150% at calc(100% - 44px) -20px)';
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
      .fromTo(inner, { clipPath: CLOSED }, { clipPath: OPENED, duration: .75, ease: 'power3.inOut' }, 0)
      .fromTo(items, { y: 36, opacity: 0 }, { y: 0, opacity: 1, duration: .6, stagger: .04, ease: 'power3.out' }, .28);
  } else {
    menuTl = gsap.timeline({ onComplete: done })
      .to(items.slice().reverse(), { y: -20, opacity: 0, duration: .22, stagger: .015, ease: 'power2.in' }, 0)
      .to(inner, { clipPath: CLOSED, duration: .55, ease: 'power3.inOut' }, .12)
      .to(scrim, { opacity: 0, duration: .35, ease: 'power2.in' }, .3);
  }
}

// Teks muncul kata per kata saat masuk layar.
function revealWords(sel, opts = {}) {
  $$(sel).forEach(el => {
    splitWords(el);
    gsap.from($$('.wi', el), {
      yPercent: 110, duration: 1, ease: 'power4.out', stagger: opts.stagger ?? .06,
      scrollTrigger: { trigger: el, start: 'top 85%' },
    });
  });
}

function fadeUp(sel) {
  $$(sel).forEach(el => gsap.from(el, {
    y: 40, opacity: 0, duration: 1, ease: 'power3.out',
    scrollTrigger: { trigger: el, start: 'top 90%' },
  }));
}

export function homeIntro() {
  if (!ok() || reduced) return;
  const title = $('.hero__title');
  splitWords(title);
  gsap.timeline()
    .from($('.hero__media'), { scale: light ? 1.12 : 1.25, duration: 1.8, ease: 'power3.out' }, 0)
    .from($$('.wi', title), { yPercent: 110, duration: 1.1, stagger: .08, ease: 'power4.out' }, .1)
    .from('.hero__ghost', { xPercent: 30, opacity: 0, duration: 1.4, ease: 'power3.out' }, .3)
    .from('.hero__bottom > *', { y: 20, opacity: 0, duration: .8, stagger: .1 }, .6)
    .from('.nav', { y: -80, opacity: 0, duration: .8, ease: 'power3.out' }, .4);
}

export function homeScroll() {
  if (!ok() || reduced) return;

  const photos = $$('.hero__media .duo');
  if (light) {
    // HP: hero ikut tergulir biasa; hanya geser (transform) yang murah. Foto berganti otomatis.
    gsap.timeline({ scrollTrigger: { trigger: '.hero', start: 'top top', end: 'bottom top', scrub: true } })
      .to('.hero__media', { yPercent: 12, ease: 'none' }, 0)
      .to('.hero__title', { yPercent: -25, ease: 'none' }, 0)
      .to('.hero__ghost', { xPercent: -35, ease: 'none' }, 0);
    if (photos.length > 1) {
      let i = 0;
      setInterval(() => {
        const next = (i + 1) % photos.length;
        gsap.to(photos[i], { opacity: 0, duration: 1.4, ease: 'sine.inOut' });
        gsap.to(photos[next], { opacity: 1, duration: 1.4, ease: 'sine.inOut' });
        i = next;
      }, 4000);
    }
  } else {
    // Desktop: hero dipin, foto berganti mengikuti gulir, judul bergeser.
    const tl = gsap.timeline({
      scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=140%', scrub: true, pin: true },
    });
    tl.to('.hero__title', { yPercent: -30, ease: 'none' }, 0)
      .to('.hero__ghost', { xPercent: -45, ease: 'none' }, 0)
      .to('.hero__media', { scale: 1.15, ease: 'none' }, 0);
    photos.slice(1).forEach((p, i) => tl.to(p, { opacity: 1, ease: 'none', duration: .3 }, .25 + i * .35));
  }

  revealWords('.statement h2', { stagger: .12 });
  fadeUp('.statement p');

  revealWords('.events__head');
  $$('.stack li').forEach(li => gsap.from(li.children, {
    yPercent: 100, opacity: 0, duration: 1, ease: 'power4.out',
    scrollTrigger: { trigger: li, start: 'top 92%' },
  }));
  revealWords('.events__tagline');

  revealWords('.rutin h2', { stagger: .1 });
  fadeUp('.rutin__info');
  fadeUp('.rutin .btn-row');

  revealWords('.gallery__head h2');
  $$('.grid button').forEach((b, i) => {
    gsap.from(b, { y: 60 + (i % 2) * 40, opacity: 0, duration: 1.1, ease: 'power3.out', scrollTrigger: { trigger: b, start: 'top 95%' } });
    if (!light) gsap.fromTo($('img', b), { yPercent: -6, scale: 1.12 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: b, scrub: true } });
  });

  revealWords('.join h2', { stagger: .1 });
  fadeUp('.join p');
  fadeUp('.join .btn-row');

  ScrollTrigger.refresh();
}

export function eventIntro() {
  if (!ok() || reduced) return;
  const h = $('.ev-head h1');
  if (!h) return;
  splitWords(h);
  splitWords($('.ev-date'));
  gsap.timeline()
    .from('.nav', { y: -80, opacity: 0, duration: .8, ease: 'power3.out' }, 0)
    .from($$('.ev-head .wi'), { yPercent: 110, duration: 1.1, stagger: .07, ease: 'power4.out' }, .1)
    .from('.ev-status', { opacity: 0, y: 10, duration: .6 }, .7)
    .from('.ev-photo', { clipPath: 'inset(100% 0 0 0)', duration: 1.2, ease: 'power4.inOut' }, .3)
    .from('.infobar', { y: 120, duration: .9, ease: 'power3.out' }, .8);
  gsap.fromTo('.ev-photo img', { scale: 1.2 }, { scale: 1, ease: 'none', scrollTrigger: { trigger: '.ev-photo', scrub: true } });
  revealWords('.ev-copy h2', { stagger: .05 });
  fadeUp('.ev-copy p');
  fadeUp('.ev-details');
  revealWords('.reg h2');
  fadeUp('.form, .closed');
}
