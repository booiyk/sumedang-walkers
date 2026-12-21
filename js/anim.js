// Animasi: GSAP + ScrollTrigger + Lenis (dimuat dari vendor/ sebagai script biasa).
import { $, $$, splitWords } from './ui.js';

const { gsap, ScrollTrigger, Lenis } = window;
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const ok = () => !!gsap && !!ScrollTrigger;

let lenis;
export function startScroll() {
  if (!ok()) return;
  gsap.registerPlugin(ScrollTrigger);
  if (reduced || !Lenis) return;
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

export function menuAnim(open) {
  const inner = $('.menu__inner');
  if (!ok() || reduced) { inner.style.clipPath = open ? 'inset(0 0 0% 0 round 24px)' : ''; return; }
  gsap.killTweensOf(inner);
  pauseScroll(open);
  if (open) {
    gsap.to(inner, { clipPath: 'inset(0 0 0% 0 round 24px)', duration: .6, ease: 'power3.out' });
    gsap.from($$('.menu__list li, .menu__links a', inner), { y: 24, opacity: 0, stagger: .035, duration: .5, ease: 'power3.out', delay: .1 });
  } else {
    gsap.to(inner, { clipPath: 'inset(0 0 100% 0 round 24px)', duration: .45, ease: 'power3.in' });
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
    .from($('.hero__media'), { scale: 1.25, duration: 1.8, ease: 'power3.out' }, 0)
    .from($$('.wi', title), { yPercent: 110, duration: 1.1, stagger: .08, ease: 'power4.out' }, .1)
    .from('.hero__ghost', { xPercent: 30, opacity: 0, duration: 1.4, ease: 'power3.out' }, .3)
    .from('.hero__bottom > *', { y: 20, opacity: 0, duration: .8, stagger: .1 }, .6)
    .from('.nav', { y: -80, opacity: 0, duration: .8, ease: 'power3.out' }, .4);
}

export function homeScroll() {
  if (!ok() || reduced) return;

  // Hero: dipin, foto berganti, judul bergeser.
  const photos = $$('.hero__media .duo');
  const tl = gsap.timeline({
    scrollTrigger: { trigger: '.hero', start: 'top top', end: '+=140%', scrub: true, pin: true },
  });
  tl.to('.hero__title', { yPercent: -30, ease: 'none' }, 0)
    .to('.hero__ghost', { xPercent: -45, ease: 'none' }, 0)
    .to('.hero__media', { scale: 1.15, ease: 'none' }, 0);
  photos.slice(1).forEach((p, i) => tl.to(p, { opacity: 1, ease: 'none', duration: .3 }, .25 + i * .35));

  revealWords('.statement h2', { stagger: .12 });
  fadeUp('.statement p');

  // Orb menyala: membesar & berputar pelan.
  gsap.timeline({ scrollTrigger: { trigger: '.orb-sec', start: 'top top', end: '+=120%', scrub: true, pin: true } })
    .fromTo('.orb', { scale: .45, rotate: -25 }, { scale: 1.08, rotate: 0, ease: 'none' })
    .fromTo('.orb__rings', { rotate: 0 }, { rotate: 40, ease: 'none', transformOrigin: '50% 50%' }, 0)
    .from('.orb__caption > *', { y: 40, opacity: 0, stagger: .1, ease: 'none', duration: .3 }, .5);
  gsap.to('.orb', { boxShadow: '0 0 160px 50px rgba(254,65,25,.6), 0 0 320px 110px rgba(232,35,122,.32)', repeat: -1, yoyo: true, duration: 2.2, ease: 'sine.inOut' });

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
    gsap.fromTo($('img', b), { yPercent: -6, scale: 1.12 }, { yPercent: 6, ease: 'none', scrollTrigger: { trigger: b, scrub: true } });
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
