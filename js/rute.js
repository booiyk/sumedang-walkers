// Mencari rute lewat jalan yang sebenarnya, dari titik-titik yang ditulis admin di Sheet. Tanpa DOM, bisa diuji di Node.
import { terakhir } from './data.js';

// "Pos 1 – Jl. Kutamaya: -6.85, 107.92", satu per baris atau dipisah "|".
// Tanpa nama = titik bantu: garisnya dibelokkan lewat situ, tapi titiknya tidak ditampilkan.
export const parseTitik = str => String(str ?? '').split(/[|\n]/).flatMap(baris => {
  const m = baris.trim().match(/^(.*?)[\s:;,(–-]*(-?\d{1,3}\.\d+)\s*,\s*(-?\d{1,3}\.\d+)\)?$/);
  if (!m) return [];
  // Tanda minus koordinat jangan ikut terbuang bersama pemisah nama.
  const lat = +(baris.match(/(-?\d{1,3}\.\d+)\s*,\s*-?\d{1,3}\.\d+\)?\s*$/)[1]);
  return [{ nama: m[1].trim(), lat, lon: +m[3] }];
});

const BEBAN = [0, 1, 1, 1, 1, 1.5]; // gang dan jalan setapak hanya dipilih kalau memang lebih pendek
const jeda = () => new Promise(r => setTimeout(r, 0)); // beri kesempatan layar bergerak

// Data peta (boleh beberapa wilayah) -> jaringan jalan. Semua koordinat dalam satuan 1e-5 derajat dari pojok wilayah pertama.
export async function buatGraf(wilayah) {
  const [W0, , , N0] = wilayah[0].bbox;
  const kx = Math.cos((wilayah[0].bbox[1] + N0) / 2 * Math.PI / 180) * 1.1132, ky = 1.1057; // ke meter
  const X = [], Y = [], sisi = [], kunci = new Map();
  const simpul = (x, y) => {
    const k = x * 1e6 + y;
    let i = kunci.get(k);
    if (i === undefined) { i = X.length; kunci.set(k, i); X.push(x); Y.push(y); sisi.push([]); }
    return i;
  };
  const jarak = (a, b) => Math.hypot((X[a] - X[b]) * kx, (Y[a] - Y[b]) * ky);
  let n = 0;
  for (const d of wilayah) {
    const dx = Math.round((d.bbox[0] - W0) * 1e5), dy = Math.round((N0 - d.bbox[3]) * 1e5);
    for (const [kelas, , g] of d.jalan) {
      if (!kelas) continue; // tol
      let x = dx, y = dy, dulu = -1;
      for (let i = 0; i < g.length; i += 2) {
        x += g[i]; y += g[i + 1];
        const v = simpul(x, y);
        if (dulu >= 0 && dulu !== v) { const j = jarak(dulu, v); sisi[dulu].push(v, j * BEBAN[kelas]); sisi[v].push(dulu, j * BEBAN[kelas]); }
        dulu = v;
      }
      if (++n % 500 === 0) await jeda();
    }
  }
  // Hanya jaringan terbesar yang dipakai, supaya titik tidak menempel ke gang yang buntu di data.
  const grup = new Int32Array(X.length).fill(-1);
  let utama = -1, besar = 0;
  for (let s = 0, g = 0; s < X.length; s++) {
    if (grup[s] >= 0) continue;
    const antre = [s]; grup[s] = g; let isi = 0;
    while (antre.length) { const a = antre.pop(); isi++; for (let i = 0; i < sisi[a].length; i += 2) if (grup[sisi[a][i]] < 0) { grup[sisi[a][i]] = g; antre.push(sisi[a][i]); } }
    if (isi > besar) { besar = isi; utama = g; }
    g++;
  }
  return { X, Y, sisi, jarak, kx, ky, W0, N0, dalam: i => grup[i] === utama, asal: X.length };
}

// Tempelkan titik ke jalan terdekat; simpul baru disisipkan di tengah ruasnya.
function tempel(g, { lat, lon }) {
  const x = (lon - g.W0) * 1e5, y = (g.N0 - lat) * 1e5;
  let dekat = Infinity, pilih;
  for (let a = 0; a < g.asal; a++) {
    if (!g.dalam(a)) continue;
    const s = g.sisi[a];
    for (let i = 0; i < s.length; i += 2) {
      const b = s[i];
      if (b < a || b >= g.asal) continue;
      const ux = (g.X[b] - g.X[a]) * g.kx, uy = (g.Y[b] - g.Y[a]) * g.ky, vx = (x - g.X[a]) * g.kx, vy = (y - g.Y[a]) * g.ky;
      const t = Math.min(1, Math.max(0, (vx * ux + vy * uy) / (ux * ux + uy * uy)));
      const d = (vx - ux * t) ** 2 + (vy - uy * t) ** 2;
      if (d < dekat) { dekat = d; pilih = [a, b, t, s[i + 1]]; }
    }
  }
  const [a, b, t, beban] = pilih;
  const v = g.X.length;
  g.X.push(g.X[a] + (g.X[b] - g.X[a]) * t); g.Y.push(g.Y[a] + (g.Y[b] - g.Y[a]) * t);
  g.sisi.push([a, beban * t, b, beban * (1 - t)]);
  g.sisi[a].push(v, beban * t); g.sisi[b].push(v, beban * (1 - t));
  return { v, a, b };
}

// A* dengan antrean prioritas (binary heap).
function jalan(g, dari, ke) {
  const biaya = new Map([[dari, 0]]), asal = new Map(), tutup = new Set();
  const heap = [[g.jarak(dari, ke), dari]];
  const naik = i => { while (i) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const turun = () => { let i = 0; for (;;) { let k = i; for (const c of [2 * i + 1, 2 * i + 2]) if (c < heap.length && heap[c][0] < heap[k][0]) k = c; if (k === i) break; [heap[k], heap[i]] = [heap[i], heap[k]]; i = k; } };
  while (heap.length) {
    const a = heap[0][1], akhir = heap.pop();
    if (heap.length) { heap[0] = akhir; turun(); }
    if (a === ke) { const p = [a]; while (asal.has(p[0])) p.unshift(asal.get(p[0])); return p; }
    if (tutup.has(a)) continue;
    tutup.add(a);
    const s = g.sisi[a];
    for (let i = 0; i < s.length; i += 2) {
      const c = biaya.get(a) + s[i + 1];
      if (c < (biaya.get(s[i]) ?? Infinity)) { biaya.set(s[i], c); asal.set(s[i], a); heap.push([c + g.jarak(s[i], ke), s[i]]); naik(heap.length - 1); }
    }
  }
  return [dari, ke]; // tidak tersambung di data: garis lurus
}

export async function cariRute(g, titik) {
  const t = [];
  for (const p of titik) {
    const { v, a, b } = tempel(g, p);
    // Beberapa titik di ruas yang sama: sambungkan langsung supaya tidak memutar.
    t.forEach(o => { if (o.a === a && o.b === b) { const d = g.jarak(o.v, v); g.sisi[v].push(o.v, d); g.sisi[o.v].push(v, d); } });
    t.push({ v, a, b });
    await jeda();
  }
  const garis = [[g.X[t[0].v], g.Y[t[0].v]]], km = [0], indeks = [0];
  let m = 0;
  for (let i = 1; i < t.length; i++) {
    const p = jalan(g, t[i - 1].v, t[i].v);
    for (let j = 1; j < p.length; j++) { m += g.jarak(p[j - 1], p[j]); garis.push([g.X[p[j]], g.Y[p[j]]]); }
    km.push(m / 1000); indeks.push(garis.length - 1);
    await jeda();
  }
  return { garis, km, indeks, titik: t.map(o => [g.X[o.v], g.Y[o.v]]) };
}

// Pandangan yang memuat seluruh rute di kotak w × h piksel: titik tengah dan skala (meter per piksel). Garis dan titiknya dalam meter.
export function pandanganRute(garis, kumpul, w, h) {
  let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
  garis.forEach(([x, y]) => { a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); });
  const [atas, bawah, kiri] = [76, 38, 30]; // atas: setinggi pin start (55px) ditambah sela
  const skala = kanan => Math.max((c - a) / (w - kiri - kanan), (d - b) / (h - atas - bawah));
  // Di HP, titik kumpul di ujung kanan atas bisa tertutup tombol zoom: beri ruang di kanan.
  const pojok = kumpul[0] > c - 50 * skala(34) && kumpul[1] < b + 110 * skala(34);
  const kanan = w >= 700 ? 110 : pojok ? 84 : 34;
  const mpp = skala(kanan);
  // Rute yang melebar punya sisa ruang di atas dan bawah: turunkan sedikit, supaya pin tidak di balik tombol zoom.
  const turun = Math.min(40, (h - atas - bawah - (d - b) / mpp) / 2);
  return { x: (a + c) / 2 + (kanan - kiri) / 2 * mpp, y: (b + d) / 2 - ((atas - bawah) / 2 + turun) * mpp, mpp };
}

// Rute yang sama di Google Maps (paling banyak 9 titik antara).
export function petunjukRute(titik) {
  const s = p => `${+p.lat.toFixed(5)},${+p.lon.toFixed(5)}`;
  const tengah = titik.slice(1, -1), n = Math.min(9, tengah.length);
  const pilih = Array.from({ length: n }, (_, i) => tengah[n > 1 ? Math.round(i * (tengah.length - 1) / (n - 1)) : 0]);
  const q = new URLSearchParams({ api: 1, travelmode: 'walking', origin: s(titik[0]), destination: s(terakhir(titik)) });
  if (n) q.set('waypoints', pilih.map(s).join('|'));
  return `https://www.google.com/maps/dir/?${q}`;
}
