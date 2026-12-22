// Huruf selebar layar. Archivo punya sumbu lebar (62%–125%): baris pendek dilebarkan,
// baris panjang dirapatkan, sehingga semua baris rata kiri-kanan dengan tinggi serupa.
import { $$, esc } from './ui.js';

export const maxChars = () => (innerWidth < 700 ? 14 : 30);
export const linesHtml = lines => lines.map(l => `<span class="line"><span>${esc(l)}</span></span>`).join('');

function fitLine(line, width, ratio) {
  const t = line.firstElementChild;
  if (!t || !width) return;
  const measure = stretch => {
    t.style.fontStretch = stretch + '%';
    return t.offsetWidth / 100;
  };
  line.style.fontSize = '100px';
  const target = Math.max(width * ratio, 34);
  let lo = 62, hi = 125, w = measure(lo);
  if (w * target < width) {
    for (let i = 0; i < 6; i++) {
      const mid = (lo + hi) / 2;
      if (measure(mid) * target > width) hi = mid; else lo = mid;
    }
    w = measure(lo);
  }
  line.style.fontSize = (width / w) * 0.995 + 'px';
}

export function fitAll(root = document) {
  $$('[data-fit]', root).forEach(el => {
    if (el.dataset.lines) {
      el.setAttribute('aria-label', el.dataset.lines.replaceAll('|', ' '));
      // data-wide: satu baris saja di layar lebar.
      const lines = el.dataset.wide !== undefined && innerWidth >= 700 ? [el.dataset.lines.replaceAll('|', ' ')] : el.dataset.lines.split('|');
      if (el.childElementCount !== lines.length) el.innerHTML = linesHtml(lines);
    }
    const width = el.clientWidth;
    $$('.line', el).forEach(l => fitLine(l, width, +el.dataset.fit));
  });
}

// Tunggu huruf siap, pasang, lalu ulangi bila lebar layar berubah.
export async function setupFit(onWidthChange) {
  await Promise.race([
    document.fonts?.load('900 100px Archivo').catch(() => {}),
    new Promise(r => setTimeout(r, 1500)),
  ]);
  fitAll();
  document.fonts?.ready.then(() => fitAll());
  let w = innerWidth;
  addEventListener('resize', () => {
    if (innerWidth === w) return; // bilah alamat HP hanya mengubah tinggi
    w = innerWidth;
    onWidthChange?.();
    fitAll();
  });
}
