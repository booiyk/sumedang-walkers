// Peta titik kumpul, digambar sendiri dari data jalan di assets/peta/ (tanpa kunci API, tanpa layanan luar).
// Data: © OpenStreetMap contributors, Overture Maps Foundation (ODbL).
import { $, $$, esc } from './ui.js';

// Wilayah yang datanya tersedia: [barat, selatan, timur, utara]
const WILAYAH = { kota: [107.893, -6.886, 107.950, -6.832], jatinangor: [107.742, -6.950, 107.812, -6.893] };

// Tempat yang dikenal otomatis dari nama di kolom titik_kumpul (jadi admin tidak perlu mengisi koordinat).
export const TEMPAT = [
  { cari: 'alun-alun sumedang', lat: -6.8597, lon: 107.92074 },
  { cari: 'gedung negara', lat: -6.86122, lon: 107.92016 },
  { cari: 'ipdn', lat: -6.93192, lon: 107.76329 },
];

const PATOKAN = [
  ['Alun-alun', -6.8597, 107.92074], ['Gedung Negara', -6.86122, 107.92016], ['Museum Prabu Geusan Ulun', -6.86115, 107.92079],
  ['RSUD Sumedang', -6.8575, 107.92129], ['SMPN 1 Sumedang', -6.85721, 107.92419], ['Masjid Agung', -6.86007, 107.91968],
  ['IPDN', -6.93192, 107.76329], ['ITB Jatinangor', -6.93324, 107.76829], ['Unpad Jatinangor', -6.92613, 107.77468],
  ['Jatinangor Town Square', -6.93476, 107.77186], ['RS AMC', -6.94038, 107.75592],
];

const wilayahOf = ({ lat, lon }) => Object.keys(WILAYAH).find(k => { const [w, s, e, n] = WILAYAH[k]; return lon > w && lon < e && lat > s && lat < n; });
export const adaPeta = lokasi => !!lokasi && !!wilayahOf(lokasi);

export const petaHtml = nama => `<div class="peta__kotak" role="img" aria-label="Peta lokasi ${esc(nama)}">
    <canvas></canvas>
    <div class="peta__titik" aria-hidden="true"><i class="ring" data-r="400"><b>400 m</b></i><i class="ring" data-r="800"><b>800 m</b></i><i class="denyut"></i><svg class="pin" viewBox="0 0 48 60"><path d="M24 1C11 1 2 10.5 2 23c0 15 16 26 22 36 6-10 22-21 22-36C46 10.5 37 1 24 1z"/><g transform="translate(13.5 9) scale(.29)"><use href="#jejak"/></g><g transform="translate(35 11) scale(-.29 .29)"><use href="#jejak"/></g></svg></div>
  </div>
  <div class="peta__zoom"><button type="button" data-z="1" aria-label="Perbesar peta">+</button><button type="button" data-z="-1" aria-label="Perkecil peta">−</button></div>
  <a class="peta__sumber" href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap, Overture Maps</a>`;

// Warna dan tebal garis per kelas jalan (0 = tol … 5 = gang / jalan setapak).
const GAYA = [['#a5442c', 4.6], ['#c9c2b8', 4.2], ['#8d8a88', 3.4], ['#6a686b', 2.8], ['#3b3b41', 1.9], ['#29292e', 1.1]];
const TINGKAT = [7.4, 4.7, 3, 1.9, 1.15]; // meter per piksel
const HALUS = 'cubic-bezier(.16, 1, .3, 1)';

export async function buatPeta(el, lokasi, tenang) {
  const data = await fetch(`assets/peta/${wilayahOf(lokasi)}.json`).then(r => { if (!r.ok) throw new Error('peta ' + r.status); return r.json(); });
  const [W, , , N] = data.bbox;
  const canvas = $('canvas', el), kotak = $('.peta__kotak', el), g = canvas.getContext('2d');
  const kx = Math.cos(lokasi.lat * Math.PI / 180) * 1.1132, ky = 1.1057; // satuan data (1e-5 derajat) ke meter
  const cx = (lokasi.lon - W) * 1e5, cy = (N - lokasi.lat) * 1e5;
  let w, h, mpp, z = 0;

  const titik = (x, y) => [w / 2 + (x - cx) * kx / mpp, h / 2 + (y - cy) * ky / mpp];
  const urai = d => { const p = []; let x = 0, y = 0; for (let i = 0; i < d.length; i += 2) { x += d[i]; y += d[i + 1]; p.push(titik(x, y)); } return p; };
  const jejakGaris = d => { const p = urai(d); p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); return p; };

  function gambar() {
    const dpr = Math.min(devicePixelRatio, 2);
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = '#121214'; g.fillRect(0, 0, w, h);
    g.lineJoin = g.lineCap = 'round';
    g.fillStyle = '#2b140e'; g.beginPath(); data.hijau.forEach(jejakGaris); g.fill();
    g.fillStyle = g.strokeStyle = '#1f3640'; g.beginPath(); data.air.forEach(jejakGaris); g.fill();
    g.lineWidth = Math.max(2, 14 / mpp); g.beginPath(); data.sungai.forEach(jejakGaris); g.stroke();
    const tebal = Math.min(2.4, Math.max(.7, Math.sqrt(3 / mpp)));
    const bernama = {};
    for (let k = 5; k >= 0; k--) {
      g.strokeStyle = GAYA[k][0]; g.lineWidth = GAYA[k][1] * tebal; g.beginPath();
      data.jalan.forEach(([kelas, nama, d]) => { if (kelas !== k) return; const p = jejakGaris(d); if (nama >= 0) (bernama[nama] ??= []).push(p); });
      g.stroke();
    }
    tulis(bernama);
  }

  function tulis(bernama) {
    const isi = [[w / 2, h / 2 - 30, 30], [w - 40, 36, 34], [w - 40, 86, 34], [w / 2, h / 2 + 400 / mpp, 30], [w / 2, h / 2 - 800 / mpp, 30]]; // sudah terpakai: pin, tombol zoom, label jarak
    const kosong = cs => cs.every(([x, y, r]) => x > r && y > r && x < w - r && y < h - r - 20 && isi.every(([a, b, s]) => Math.hypot(a - x, b - y) > r + s));
    const teks = (t, x, y, warna) => { g.strokeStyle = '#121214'; g.lineWidth = 4; g.strokeText(t, x, y); g.fillStyle = warna; g.fillText(t, x, y); };
    g.textBaseline = 'middle';
    // Tempat terkenal
    g.font = '600 13px Inter, sans-serif'; g.textAlign = 'left';
    PATOKAN.forEach(([nama, lat, lon]) => {
      const [x, y] = titik((lon - W) * 1e5, (N - lat) * 1e5), l = g.measureText(nama).width;
      const kiri = x + l + 18 > w ? -1 : 1;
      const cs = Array.from({ length: Math.ceil(l / 14) + 1 }, (_, i) => [x + kiri * i * 14, y, 10]);
      if (!kosong(cs)) return;
      isi.push(...cs);
      g.fillStyle = '#fe4119'; g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill();
      teks(nama, kiri > 0 ? x + 9 : x - 9 - l, y, '#f4f1ec');
    });
    // Nama jalan mengikuti arah jalannya, di potongan lurus yang paling dekat ke titik kumpul
    g.font = '600 12px Inter, sans-serif'; g.textAlign = 'center';
    Object.entries(bernama).forEach(([n, garis]) => {
      const nama = data.nama[n].replace(/^Jalan /, 'Jl. ');
      if (nama.length > 32) return;
      const l = g.measureText(nama).width + 8;
      const calon = [];
      garis.forEach(p => {
        for (let i = 0; i < p.length - 1; i++) {
          let panjang = 0;
          for (let j = i + 1; j < p.length; j++) {
            panjang += Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1]);
            const dx = p[j][0] - p[i][0], dy = p[j][1] - p[i][1], lurus = Math.hypot(dx, dy);
            if (lurus < panjang * .985) break;
            if (lurus < l) continue;
            const x = (p[i][0] + p[j][0]) / 2, y = (p[i][1] + p[j][1]) / 2;
            calon.push([Math.hypot(x - w / 2, y - h / 2), x, y, Math.atan2(dy, dx)]);
            break;
          }
        }
      });
      calon.sort((a, b) => a[0] - b[0]);
      for (const [, x, y, a0] of calon) {
        const a = Math.abs(a0) > Math.PI / 2 ? a0 + Math.PI : a0;
        const cs = Array.from({ length: Math.ceil(l / 14) + 1 }, (_, i) => { const t = (i * 14 - l / 2); return [x + Math.cos(a) * t, y + Math.sin(a) * t, 9]; });
        if (!kosong(cs)) continue;
        isi.push(...cs);
        g.save(); g.translate(x, y); g.rotate(a); teks(nama, 0, 0, '#d9d3ca'); g.restore();
        break;
      }
    });
  }

  const cincin = $$('.ring', el);
  const ukurCincin = () => cincin.forEach(r => { r.style.width = r.style.height = 2 * r.dataset.r / mpp + 'px'; });
  function ukur() {
    const b = kotak.getBoundingClientRect();
    if (!b.width || (b.width === w && b.height === h)) return;
    const awal = w === undefined;
    w = b.width; h = b.height;
    if (awal) z = w < 600 ? 1 : w < 1000 ? 2 : 3;
    mpp = TINGKAT[z]; gambar(); ukurCincin();
  }

  const tombol = $$('.peta__zoom button', el);
  let sibuk = false;
  async function zoom(d) {
    const ke = z + d;
    if (sibuk || !TINGKAT[ke]) return;
    sibuk = true;
    const f = mpp / TINGKAT[ke], o = { duration: tenang ? 0 : 480, easing: 'cubic-bezier(.5, 0, .2, 1)' };
    cincin.forEach(r => r.animate([{ scale: 1 }, { scale: f }], { ...o, fill: 'forwards' }));
    z = ke; mpp = TINGKAT[z];
    // Perbesar: tarik gambar lama lalu gambar ulang. Perkecil: gambar ulang dulu, lalu susutkan ke tempatnya.
    if (f > 1) { await canvas.animate([{ transform: 'none' }, { transform: `scale(${f})` }], o).finished; gambar(); }
    else { gambar(); await canvas.animate([{ transform: `scale(${1 / f})` }, { transform: 'none' }], o).finished; }
    cincin.forEach(r => r.getAnimations().forEach(a => a.cancel())); ukurCincin();
    tombol.forEach(b => { b.disabled = !TINGKAT[z + +b.dataset.z]; });
    sibuk = false;
  }
  tombol.forEach(b => b.addEventListener('click', () => zoom(+b.dataset.z)));

  await document.fonts?.ready;
  ukur();
  addEventListener('resize', ukur);
  el.classList.add('siap');

  // Peta mendekat, pin jatuh, lalu lingkaran jarak melebar dari titik kumpul.
  return function masuk() {
    if (tenang) return;
    canvas.animate([{ transform: 'scale(1.45)', opacity: 0 }, { opacity: 1, offset: .35 }, { transform: 'none', opacity: 1 }], { duration: 1700, easing: HALUS });
    $('.pin', el).animate([{ transform: 'translateY(-190px)', opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'none', opacity: 1 }], { duration: 900, delay: 350, easing: 'cubic-bezier(.3, 1.35, .5, 1)', fill: 'backwards' });
    cincin.forEach((r, i) => r.animate([{ scale: 0, opacity: 0 }, { scale: 1, opacity: 1 }], { duration: 1300, delay: 800 + i * 160, easing: HALUS, fill: 'backwards' }));
  };
}
