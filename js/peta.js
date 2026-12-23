// Peta titik kumpul dan rute, digambar sendiri dari data jalan di assets/peta/ (tanpa kunci API, tanpa layanan luar).
// Data: © OpenStreetMap contributors, Overture Maps Foundation (ODbL).
import { $, $$, esc } from './ui.js';
import { terakhir } from './data.js';
import { buatGraf, cariRute, pandanganRute } from './rute.js';

// Wilayah yang datanya tersedia: [barat, selatan, timur, utara]. Urut dari yang paling rinci.
const WILAYAH = {
  kota: [107.893, -6.886, 107.950, -6.832],
  jatinangor: [107.742, -6.950, 107.812, -6.893],
  bandung: [107.570, -7.080, 108.000, -6.640], // Sumedang–Bandung, jalan utama saja
};

// Tempat yang dikenal otomatis dari nama di kolom titik_kumpul (jadi admin tidak perlu mengisi koordinat).
export const TEMPAT = [
  { cari: 'alun-alun sumedang', lat: -6.8597, lon: 107.92074 },
  { cari: 'gedung negara', lat: -6.86122, lon: 107.92016 },
  { cari: '0 km sumedang', lat: -6.8474, lon: 107.9238 },
  { cari: 'ipdn', lat: -6.93192, lon: 107.76329 },
];

const PATOKAN = [
  ['Alun-alun', -6.8597, 107.92074], ['Gedung Negara', -6.86122, 107.92016], ['Museum Prabu Geusan Ulun', -6.86115, 107.92079],
  ['RSUD Sumedang', -6.8575, 107.92129], ['SMPN 1 Sumedang', -6.85721, 107.92419], ['Masjid Agung', -6.86007, 107.91968],
  ['Pasar Sumedang', -6.8468, 107.92557], ['Gunung Kunci', -6.85611, 107.91749],
  ['IPDN', -6.93192, 107.76329], ['ITB Jatinangor', -6.93324, 107.76829], ['Unpad Jatinangor', -6.92613, 107.77468],
  ['Jatinangor Town Square', -6.93476, 107.77186], ['RS AMC', -6.94038, 107.75592], ['Kiara Payung', -6.89713, 107.76418],
];

const wilayahOf = titik => Object.keys(WILAYAH).find(k => {
  const [w, s, e, n] = WILAYAH[k];
  return titik.length && titik.every(({ lat, lon }) => lon > w && lon < e && lat > s && lat < n);
});
export const adaPeta = titik => !!wilayahOf(titik);

// ---------- HTML ----------
// Titik yang ditampilkan: start, finish, dan semua yang bernama (tanpa nama = hanya pembelok garis).
const tampil = titik => titik.map((t, i) => ({ ...t, i, awal: i === 0, akhir: i === titik.length - 1 })).filter(t => t.nama || t.awal || t.akhir);
const lencana = (t, no) => (t.awal ? 'Start' : t.akhir ? 'Finish' : no);
const judul = (t, cadangan) => t.nama.replace(/^(start|finish)\b[\s:–-]*/i, '') || cadangan;

export function petaHtml(nama, titik = []) {
  const daftar = tampil(titik).map((t, no) => ({ ...t, l: lencana(t, no), j: judul(t, nama) }));
  return `<div class="peta__peta">
  <div class="peta__kotak" role="group" aria-label="Peta ${esc(nama)}">
    <canvas></canvas><canvas></canvas>
    <svg class="peta__garis" aria-hidden="true"><g><circle class="ring" data-r="400"/><circle class="ring" data-r="800"/><path class="alas"/><path class="rute"/></g></svg>
    <b class="jarak" data-r="400" aria-hidden="true">400 m</b><b class="jarak" data-r="800" aria-hidden="true">800 m</b>
    <div class="titik titik--kumpul" aria-hidden="true"><i class="denyut"></i><svg class="pin" viewBox="0 0 48 60"><path d="M24 1C11 1 2 10.5 2 23c0 15 16 26 22 36 6-10 22-21 22-36C46 10.5 37 1 24 1z"/><g transform="translate(13.5 9) scale(.29)"><use href="#jejak"/></g><g transform="translate(35 11) scale(-.29 .29)"><use href="#jejak"/></g></svg></div>
    <i class="walker" aria-hidden="true"></i>
    ${daftar.filter(t => !t.awal).map(t => `<button type="button" class="titik pos${t.akhir ? ' pos--finish' : ''}" data-t="${t.i}" tabindex="-1" aria-hidden="true"><span>${t.akhir ? '' : t.l}</span><em>${esc(t.j)}</em></button>`).join('')}
  </div>
  <div class="peta__zoom"><button type="button" data-z="1" aria-label="Perbesar peta">+</button><button type="button" data-z="-1" aria-label="Perkecil peta">−</button></div>
  <small class="peta__sumber">© OpenStreetMap (ODbL), Overture Maps</small>
</div>
${daftar.length ? `<div class="pos-strip" role="group" aria-label="Titik rute">
  <button type="button" class="kartu on" data-t="semua" aria-pressed="true"><small>Semua rute</small><b data-km="total"></b></button>
  ${daftar.map(t => `<button type="button" class="kartu" data-t="${t.i}" aria-pressed="false"><small><i>${t.l}</i><span data-km="${t.i}"></span></small><b>${esc(t.j)}</b></button>`).join('')}
</div>` : ''}`;
}

// ---------- Gambar ----------
// Warna dan tebal garis per kelas jalan (0 = tol … 5 = gang / jalan setapak).
const GAYA = [['#a5442c', 4.6], ['#c9c2b8', 4.2], ['#8d8a88', 3.4], ['#6a686b', 2.8], ['#3b3b41', 1.9], ['#29292e', 1.1]];
const LEBIH = 1.5; // kanvas lebih besar dari kotaknya, supaya tepinya tidak kosong saat digeser
const jeda = () => new Promise(r => setTimeout(r, 0));
const halus = t => (t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);
const kmTeks = n => n.toLocaleString('id-ID', { maximumFractionDigits: 1 });

export async function buatPeta(el, { lokasi, titik = [], tenang }) {
  const nama = wilayahOf([lokasi, ...titik]);
  // Layar lebar memperlihatkan daerah di kiri dan kanan wilayah ini juga: datanya terpisah, HP tidak perlu mengunduhnya.
  const menyusul = innerWidth > 700 ? import(`../assets/peta/${nama}-luar.js`).then(m => m.default, () => null) : null;
  const { default: data } = await import(`../assets/peta/${nama}.js`), luar = await menyusul;
  const [W, S, , N] = data.bbox;
  // Semua hitungan dalam meter dari pojok barat laut wilayah.
  const kx = Math.cos((S + N) / 2 * Math.PI / 180) * 1.1132, ky = 1.1057;
  const meter = ({ lat, lon }) => [(lon - W) * 1e5 * kx, (N - lat) * 1e5 * ky];
  const urai = (d, x = 0, y = 0) => {
    const p = new Float32Array(d.length); let a = Infinity, b = Infinity, c = -Infinity, e = -Infinity;
    for (let i = 0; i < d.length; i += 2) { x += d[i]; y += d[i + 1]; const X = p[i] = x * kx, Y = p[i + 1] = y * ky; a = Math.min(a, X); c = Math.max(c, X); b = Math.min(b, Y); e = Math.max(e, Y); }
    return { p, kotak: [a, b, c, e] };
  };
  const jalan = [[], [], [], [], [], []], sungai = [], air = [], hijau = [], namaJalan = [];
  for (const b of luar ? [data, luar] : [data]) {
    const x0 = Math.round((b.bbox[0] - W) * 1e5), y0 = Math.round((N - b.bbox[3]) * 1e5); // pojok data ini dari pojok wilayah utama
    const nomorNama = b.nama.map(t => { const i = namaJalan.indexOf(t); return i < 0 ? namaJalan.push(t) - 1 : i; }); // jalan yang bersambung cukup ditulis sekali
    for (let i = 0; i < b.jalan.length; i++) {
      const [k, n, d] = b.jalan[i];
      jalan[k].push({ ...urai(d, x0, y0), n: n < 0 ? n : nomorNama[n] });
      if (i % 2500 === 2499) await jeda();
    }
    [[sungai, b.sungai], [air, b.air], [hijau, b.hijau]].forEach(([ke, dari]) => dari.forEach(d => ke.push(urai(d, x0, y0))));
  }

  const rute = titik.length > 1 ? await cariRute(await buatGraf([data]), titik) : null;
  const garis = rute?.garis.map(([x, y]) => [x * kx, y * ky]);
  const kumpul = meter(lokasi);
  const jauh = ([x, y]) => Math.hypot(x - kumpul[0], y - kumpul[1]);
  // Titik kumpul biasanya sedikit di luar jalan: sambungkan garisnya sampai ke pin.
  if (rute && jauh(garis[0]) < 300) garis.unshift(kumpul);
  if (rute && jauh(terakhir(garis)) < 300) garis.push(kumpul);
  const total = rute && terakhir(rute.km);

  const kotak = $('.peta__kotak', el), kanvas = $$('canvas', el), svg = $('.peta__garis', el), grup = $('g', svg);
  const pos = $$('.pos', el).map(b => ({ b, i: +b.dataset.t, m: rute.titik[+b.dataset.t].map((v, j) => v * (j ? ky : kx)) }));
  const kartu = $$('.kartu', el), cincin = $$('.ring', el), label = $$('.jarak', el), pin = $('.titik--kumpul', el), walker = $('.walker', el);
  // Start dan finish di tempat yang sama: cukup satu pin.
  const putar = rute && jauh(terakhir(pos).m) < 80;
  if (putar) pos.pop().b.remove();

  const tepi = (luar || data).bbox, [minX, minY] = meter({ lon: tepi[0], lat: tepi[3] }), [maksX, maksY] = meter({ lon: tepi[2], lat: tepi[1] });
  let w, h, v, pilihan = rute ? 'semua' : 0, depan = 0;
  const lihatKanvas = [null, null]; // pandangan saat tiap kanvas digambar

  // ---------- Kanvas ----------
  // Digambar sepotong-sepotong di kanvas yang belum terlihat, supaya layar tidak tertahan. Mengembalikan false kalau batal.
  async function gambar(c, v, batal) {
    const lw = w * LEBIH, lh = h * LEBIH, dpr = Math.min(devicePixelRatio, 2, 3200 / lw), g = c.getContext('2d');
    c.width = Math.round(lw * dpr); c.height = Math.round(lh * dpr);
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const X = x => lw / 2 + (x - v.x) / v.mpp, Y = y => lh / 2 + (y - v.y) / v.mpp;
    const bx = v.x - lw / 2 * v.mpp, by = v.y - lh / 2 * v.mpp, bX = v.x + lw / 2 * v.mpp, bY = v.y + lh / 2 * v.mpp;
    const tampak = daftar => daftar.filter(({ kotak: k }) => k[0] < bX && k[2] > bx && k[1] < bY && k[3] > by);
    const istirahat = async () => { await jeda(); return batal(); };
    const jejak = daftar => { g.beginPath(); daftar.forEach(({ p }) => { g.moveTo(X(p[0]), Y(p[1])); for (let i = 2; i < p.length; i += 2) g.lineTo(X(p[i]), Y(p[i + 1])); }); };
    g.fillStyle = '#121214'; g.fillRect(0, 0, lw, lh);
    g.lineJoin = g.lineCap = 'round';
    g.fillStyle = '#2b140e'; jejak(tampak(hijau)); g.fill();
    g.fillStyle = g.strokeStyle = '#1f3640'; jejak(tampak(air)); g.fill();
    g.lineWidth = Math.max(1.6, 14 / v.mpp); jejak(tampak(sungai)); g.stroke();
    if (await istirahat()) return false;
    const tebal = Math.min(2.4, Math.max(.45, Math.sqrt(3 / v.mpp)));
    const bernama = {};
    for (let k = 5; k >= 0; k--) {
      if ((k === 5 && v.mpp > 9) || (k === 4 && v.mpp > 18)) continue;
      const ada = tampak(jalan[k]);
      for (let i = 0; i < ada.length; i += 700) {
        g.strokeStyle = GAYA[k][0]; g.lineWidth = GAYA[k][1] * tebal; jejak(ada.slice(i, i + 700)); g.stroke();
        if (await istirahat()) return false;
      }
      ada.forEach(({ p, n }) => { if (n >= 0) (bernama[n] ??= []).push(Array.from({ length: p.length / 2 }, (_, i) => [X(p[2 * i]), Y(p[2 * i + 1])])); });
    }
    // Tepi data dihaluskan supaya jalannya tidak tampak terpotong.
    const [x1, y1, x2, y2] = [X(minX), Y(minY), X(maksX), Y(maksY)], f = 36;
    [[x1, 0, x1 + f, 0, x1, 0, f, lh], [x2, 0, x2 - f, 0, x2 - f, 0, f, lh], [0, y1, 0, y1 + f, 0, y1, lw, f], [0, y2, 0, y2 - f, 0, y2 - f, lw, f]].forEach(r => {
      const pudar = g.createLinearGradient(...r.splice(0, 4));
      pudar.addColorStop(0, '#121214'); pudar.addColorStop(1, 'rgba(18, 18, 20, 0)');
      g.fillStyle = pudar; g.fillRect(...r);
    });
    tulis(g, bernama, X, Y, lw, lh, v);
    return true;
  }

  function tulis(g, bernama, X, Y, lw, lh, v) {
    const kx0 = (lw - w) / 2, ky0 = (lh - h) / 2;
    // Bagian yang sudah terpakai: pin, tombol zoom, sumber data, titik pos, label jarak.
    const isi = [[X(kumpul[0]), Y(kumpul[1]) - 30, 30], [kx0 + w - 40, ky0 + 36, 34], [kx0 + w - 40, ky0 + 86, 34], ...[20, 60, 100, 140, 180].map(x => [kx0 + x, ky0 + h - 8, 12]),
      ...pos.map(p => [X(p.m[0]), Y(p.m[1]), 18])];
    // Jalur rute dikosongkan supaya tulisan tidak tertutup garisnya.
    garis?.forEach(([x, y], i) => {
      if (!i) return;
      const [a, b, c, d] = [X(garis[i - 1][0]), Y(garis[i - 1][1]), X(x), Y(y)], n = Math.ceil(Math.hypot(c - a, d - b) / 12);
      for (let j = 0; j < n; j++) { const p = a + (c - a) * j / n, q = b + (d - b) * j / n; if (p > 0 && q > 0 && p < lw && q < lh) isi.push([p, q, 5]); }
    });
    if (cincinTampak()) isi.push([X(kumpul[0]), Y(kumpul[1] + 400), 28], [X(kumpul[0]), Y(kumpul[1] - 800), 28]);
    // Tulisan jangan terpotong tepi kotak: harus utuh di dalam, atau utuh di luar.
    const dalam = ([x, y]) => x > kx0 + 6 && x < kx0 + w - 6 && y > ky0 + 8 && y < ky0 + h - 8;
    const kosong = cs => (cs.every(dalam) || !cs.some(dalam)) && cs.every(([x, y, r]) => x > r && y > r && x < lw - r && y < lh - r && isi.every(([a, b, s]) => Math.hypot(a - x, b - y) > r + s));
    const teks = (t, x, y, warna) => { g.strokeStyle = '#121214'; g.lineWidth = 4; g.strokeText(t, x, y); g.fillStyle = warna; g.fillText(t, x, y); };
    g.textBaseline = 'middle';
    // Tempat terkenal
    g.font = '600 13px Inter, sans-serif'; g.textAlign = 'left';
    if (v.mpp < 12) PATOKAN.forEach(([nama, lat, lon]) => {
      const m = meter({ lat, lon }), x = X(m[0]), y = Y(m[1]), l = g.measureText(nama).width;
      const kiri = x + l + 18 > kx0 + w && x < kx0 + w ? -1 : 1;
      const cs = Array.from({ length: Math.ceil(l / 14) + 1 }, (_, i) => [x + kiri * i * 14, y, 10]);
      if (!kosong(cs)) return;
      isi.push(...cs);
      g.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--orange').trim(); g.beginPath(); g.arc(x, y, 3.5, 0, 7); g.fill();
      teks(nama, kiri > 0 ? x + 9 : x - 9 - l, y, '#f4f1ec');
    });
    // Nama jalan mengikuti arah jalannya, di potongan lurus yang paling dekat ke tengah
    g.font = '600 12px Inter, sans-serif'; g.textAlign = 'center';
    Object.entries(bernama).forEach(([n, garis]) => {
      const nama = namaJalan[n].replace(/^Jalan /, 'Jl. ');
      if (nama.length > 32) return;
      const l = g.measureText(nama).width + 8, calon = [];
      garis.forEach(p => {
        for (let i = 0; i < p.length - 1; i++) {
          let panjang = 0;
          for (let j = i + 1; j < p.length; j++) {
            panjang += Math.hypot(p[j][0] - p[j - 1][0], p[j][1] - p[j - 1][1]);
            const dx = p[j][0] - p[i][0], dy = p[j][1] - p[i][1], lurus = Math.hypot(dx, dy);
            if (lurus < panjang * .985) break;
            if (lurus < l) continue;
            const t = (l / 2 + 2) / lurus, x = p[i][0] + dx * Math.max(t, .5), y = p[i][1] + dy * Math.max(t, .5);
            calon.push([Math.hypot(x - lw / 2, y - lh / 2), x, y, Math.atan2(dy, dx)]);
            break;
          }
        }
      });
      calon.sort((a, b) => a[0] - b[0]);
      for (const [, x, y, a0] of calon.slice(0, 40)) {
        const a = Math.abs(a0) > Math.PI / 2 ? a0 + Math.PI : a0;
        const cs = Array.from({ length: Math.ceil(l / 14) + 1 }, (_, i) => { const t = i * 14 - l / 2; return [x + Math.cos(a) * t, y + Math.sin(a) * t, 9]; });
        if (!kosong(cs)) continue;
        isi.push(...cs);
        g.save(); g.translate(x, y); g.rotate(a); teks(nama, 0, 0, '#d9d3ca'); g.restore();
        break;
      }
    });
  }

  // ---------- Pandangan ----------
  const cincinTampak = () => !rute || pilihan === 0;
  const taruh = (e, x, y) => { e.style.transform = `translate(${(w / 2 + (x - v.x) / v.mpp).toFixed(2)}px, ${(h / 2 + (y - v.y) / v.mpp).toFixed(2)}px)`; };

  // Terapkan pandangan ke semua lapis: hanya transform, kanvas tidak digambar ulang.
  const [cincinDalam, cincinLuar, alas, jalur] = [...cincin, $('.alas', el), $('.rute', el)];
  function terap() {
    kanvas.forEach((c, i) => {
      const o = lihatKanvas[i];
      if (o) c.style.transform = `translate(${(o.x - v.x) / v.mpp}px, ${(o.y - v.y) / v.mpp}px) scale(${o.mpp / v.mpp})`;
    });
    grup.setAttribute('transform', `translate(${w / 2 - v.x / v.mpp} ${h / 2 - v.y / v.mpp}) scale(${1 / v.mpp})`);
    // Tebal garis tetap sama di layar pada zoom berapa pun.
    cincinDalam.style.strokeWidth = cincinLuar.style.strokeWidth = 1.5 * v.mpp;
    cincinLuar.style.strokeDasharray = `${6 * v.mpp} ${5 * v.mpp}`;
    alas.style.strokeWidth = 10 * v.mpp; jalur.style.strokeWidth = 5 * v.mpp;
    taruh(pin, ...kumpul);
    label.forEach(b => taruh(b, kumpul[0], kumpul[1] + (b.dataset.r === '400' ? 400 : -800)));
    pos.forEach(p => taruh(p.b, ...p.m));
  }

  // Gambar pandangan di kanvas belakang; setelah selesai baru dipindah ke depan. Permintaan yang lebih baru membatalkan yang lama.
  let nomor = 0;
  async function segarkan(tujuan = v, ms = 0) {
    const ini = ++nomor, i = 1 - depan, baru = kanvas[i];
    tujuan = { ...tujuan };
    baru.style.opacity = 0; lihatKanvas[i] = null;
    if (!await gambar(baru, tujuan, () => ini !== nomor)) return false;
    lihatKanvas[i] = tujuan; depan = i;
    baru.style.zIndex = 1; kanvas[1 - i].style.zIndex = 0;
    terap();
    if (!gerak) { baru.style.opacity = 1; if (ms && !tenang) baru.animate([{ opacity: 0 }, { opacity: 1 }], { duration: ms, easing: 'ease-in-out' }); }
    return true;
  }

  const batas = { min: .9, max: 9 };
  const jepit = (x, a, b) => Math.min(b, Math.max(a, x));
  const rapikan = t => ({ x: jepit(t.x, minX, maksX), y: jepit(t.y, minY, maksY), mpp: jepit(t.mpp, batas.min, batas.max) });

  const muatRute = () => pandanganRute(garis, kumpul, w, h);

  let gerak = 0;
  // Kanvas yang skalanya jauh dari pandangan sekarang dipudarkan (kalau tidak, gambarnya pecah). Garis rute dan titik tetap tajam.
  const pudar = i => { const o = lihatKanvas[i]; return o ? jepit(1.8 - Math.abs(Math.log2(o.mpp / v.mpp)), 0, 1) : 0; };
  // Terbang ke pandangan lain. Kalau tujuannya jauh, peta mundur dulu di tengah jalan.
  function terbang(tujuan, ms = 1100, sudahAda = false) {
    const ke = rapikan(tujuan), dari = { ...v };
    cancelAnimationFrame(gerak);
    if (tenang) { gerak = 0; v = ke; terap(); segarkan(); tandaiZoom(); return; }
    const px = Math.hypot(ke.x - dari.x, ke.y - dari.y) / Math.max(ke.mpp, dari.mpp);
    const naik = Math.max(0, Math.log(px / w)), dekat = ke.mpp < dari.mpp;
    let jadi = 0; // kapan gambar tujuan selesai
    if (sudahAda) jadi = -1e4; else segarkan(ke).then(ok => { if (ok) jadi = performance.now(); });
    const t0 = performance.now(), lama = ms * (1 + Math.min(naik, 2) * .35);
    const langkah = now => {
      const t = jepit((now - t0) / lama, 0, 1), e = halus(t);
      const dasar = dari.mpp * (ke.mpp / dari.mpp) ** e;
      const f = naik ? e : dekat ? 1 - dasar / dari.mpp * (1 - e) : dasar / ke.mpp * e;
      v = { x: dari.x + (ke.x - dari.x) * f, y: dari.y + (ke.y - dari.y) * f, mpp: dasar * Math.exp(naik * 4 * e * (1 - e)) };
      terap();
      const masuk = jadi ? jepit((now - jadi) / 350, 0, 1) : 0;
      if (jadi) { kanvas[depan].style.opacity = pudar(depan) * masuk; kanvas[1 - depan].style.opacity = pudar(1 - depan); } else kanvas[depan].style.opacity = pudar(depan);
      gerak = t < 1 || masuk < 1 ? requestAnimationFrame(langkah) : 0;
    };
    gerak = requestAnimationFrame(langkah);
    tandaiZoom(ke);
  }

  const tombol = $$('.peta__zoom button', el);
  const tandaiZoom = (t = v) => { tombol[0].disabled = t.mpp <= batas.min * 1.01; tombol[1].disabled = t.mpp >= batas.max * .99; };
  tombol.forEach(b => b.addEventListener('click', () => terbang({ ...v, mpp: v.mpp * (b.dataset.z > 0 ? 1 / 1.7 : 1.7) }, 550)));

  // ---------- Pilih titik ----------
  function pilih(id) {
    pilihan = id;
    const i = id === 'semua' ? null : putar && id === titik.length - 1 ? 0 : id;
    if (i === 0) pilihan = 0;
    kartu.forEach(k => { const on = k.dataset.t === String(id); k.classList.toggle('on', on); k.setAttribute('aria-pressed', on); });
    pos.forEach(p => p.b.classList.toggle('pilih', p.i === i));
    el.classList.toggle('berjarak', cincinTampak());
    const k = kartu.find(x => x.dataset.t === String(id));
    if (k) k.parentElement.scrollTo({ left: k.offsetLeft - (k.parentElement.clientWidth - k.offsetWidth) / 2, behavior: tenang ? 'auto' : 'smooth' });
    if (i === null) terbang(muatRute());
    else { const [x, y] = i ? pos.find(p => p.i === i).m : kumpul; terbang({ x, y, mpp: i ? jepit(batas.max / 7, 2.6, 13) : dasarDekat() }); }
  }
  const dasarDekat = () => (w < 600 ? 4.7 : w < 1000 ? 3 : 1.9);
  kartu.forEach(k => k.addEventListener('click', () => pilih(k.dataset.t === 'semua' ? 'semua' : +k.dataset.t)));
  pos.forEach(p => p.b.addEventListener('click', () => pilih(p.i)));

  // ---------- Geser dan cubit ----------
  // Geser ke samping menggerakkan peta; geser ke atas/bawah tetap menggulir halaman.
  const jari = new Map();
  let mulai, sibuk = false;
  const acuan = () => { const p = [...jari.values()]; const x = p.reduce((a, q) => a + q[0], 0) / p.length, y = p.reduce((a, q) => a + q[1], 0) / p.length; return { x, y, d: p.length > 1 ? Math.hypot(p[0][0] - p[1][0], p[0][1] - p[1][1]) : 0, v: { ...v } }; };
  kotak.addEventListener('pointerdown', e => {
    if (e.button || e.target.closest('.pos')) return;
    if (gerak) { cancelAnimationFrame(gerak); gerak = 0; segarkan(); }
    jari.set(e.pointerId, [e.clientX, e.clientY]); mulai = acuan();
    kotak.setPointerCapture(e.pointerId);
  });
  kotak.addEventListener('pointermove', e => {
    if (!jari.has(e.pointerId)) return;
    jari.set(e.pointerId, [e.clientX, e.clientY]);
    const s = acuan(), r = kotak.getBoundingClientRect();
    const mpp = jepit(mulai.d ? mulai.v.mpp * mulai.d / s.d : mulai.v.mpp, batas.min, batas.max);
    // Tempat yang dipegang jari tetap di bawah jari.
    const gx = mulai.v.x + (mulai.x - r.left - w / 2) * mulai.v.mpp, gy = mulai.v.y + (mulai.y - r.top - h / 2) * mulai.v.mpp;
    v = rapikan({ x: gx - (s.x - r.left - w / 2) * mpp, y: gy - (s.y - r.top - h / 2) * mpp, mpp });
    const o = lihatKanvas[depan];
    terap();
    // Hampir keluar dari kanvas: siapkan yang baru sambil jari tetap bergerak.
    if (!sibuk && o && (Math.abs(o.x - v.x) / v.mpp > w * .15 || Math.abs(o.y - v.y) / v.mpp > h * .15)) { sibuk = true; segarkan().finally(() => { sibuk = false; }); }
  });
  const lepas = e => {
    if (!jari.delete(e.pointerId)) return;
    if (jari.size) { mulai = acuan(); return; }
    const o = lihatKanvas[depan];
    if (!o || o.x !== v.x || o.y !== v.y || o.mpp !== v.mpp) { segarkan(v, 200); tandaiZoom(); }
  };
  kotak.addEventListener('pointerup', lepas);
  kotak.addEventListener('pointercancel', lepas);

  // ---------- Walker berjalan di sepanjang rute ----------
  const jumlah = [0];
  garis?.forEach(([x, y], i) => { if (i) jumlah.push(jumlah[i - 1] + Math.hypot(x - garis[i - 1][0], y - garis[i - 1][1])); });
  function diRute(bagian) {
    const m = bagian * terakhir(jumlah);
    let a = 0, b = jumlah.length - 1;
    while (b - a > 1) { const t = (a + b) >> 1; if (jumlah[t] <= m) a = t; else b = t; }
    const f = (m - jumlah[a]) / (jumlah[b] - jumlah[a] || 1);
    return [garis[a][0] + (garis[b][0] - garis[a][0]) * f, garis[a][1] + (garis[b][1] - garis[a][1]) * f];
  }
  function jalankan() {
    let tampak = true, dari = performance.now(), raf = 0;
    const lama = 16000;
    const langkah = now => {
      const t = ((now - dari) % (lama + 1200)) / lama;
      taruh(walker, ...diRute(Math.min(t, 1)));
      walker.style.opacity = t < 1 ? Math.min(1, t * 40, (1 - t) * 40) : 0;
      if (tampak) raf = requestAnimationFrame(langkah);
    };
    new IntersectionObserver(([e]) => { tampak = e.isIntersecting; cancelAnimationFrame(raf); if (tampak) raf = requestAnimationFrame(langkah); }).observe(kotak);
  }

  // ---------- Mulai ----------
  if (rute) {
    const d = 'M' + garis.map(p => p.map(n => n.toFixed(1)).join(' ')).join('L');
    $$('path', grup).forEach(p => { p.setAttribute('d', d); p.setAttribute('pathLength', 1); });
    $$('[data-km]', el).forEach(s => { s.textContent = s.dataset.km === 'total' ? `${kmTeks(total)} km` : `KM ${kmTeks(rute.km[+s.dataset.km])}`; });
  }
  cincin.forEach(c => { c.setAttribute('cx', kumpul[0]); c.setAttribute('cy', kumpul[1]); c.setAttribute('r', c.dataset.r); });

  async function ukur() {
    const b = kotak.getBoundingClientRect();
    if (!b.width || (b.width === w && b.height === h)) return;
    w = b.width; h = b.height;
    const penuh = w < 700 ? 9 : Math.min(9, (maksX - minX) / w); // layar lebar: jangan sampai lebih lebar dari datanya
    batas.max = rute ? Math.max(penuh, muatRute().mpp) : penuh;
    if (!v || pilihan === 'semua') v = rute ? muatRute() : { x: kumpul[0], y: kumpul[1], mpp: dasarDekat() };
    terap(); tandaiZoom();
    await segarkan();
  }
  await document.fonts?.ready;
  await ukur();
  addEventListener('resize', ukur);
  el.classList.toggle('berjarak', cincinTampak());
  el.classList.add('siap');
  if (rute && !tenang) el.classList.add('menunggu'); // garis dan titik muncul saat peta terlihat

  // Peta mendekat, pin jatuh, garis rute tergambar dan tiap titik muncul saat terlewati.
  return function masuk() {
    if (tenang) return;
    const HALUS = 'cubic-bezier(.16, 1, .3, 1)';
    kanvas[depan].animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, easing: 'ease-out' });
    $('.pin', el).animate([{ transform: 'translateY(-190px)', opacity: 0 }, { opacity: 1, offset: .3 }, { transform: 'none', opacity: 1 }], { duration: 900, delay: 350, easing: 'cubic-bezier(.3, 1.35, .5, 1)', fill: 'backwards' });
    // Gambar yang sudah siap cukup dikecilkan lalu mendekat; tidak perlu digambar ulang.
    const akhir = v;
    v = { ...v, mpp: v.mpp * 1.3 }; terap(); terbang(akhir, 1500, true);
    if (!rute) {
      cincin.forEach((r, i) => r.animate([{ scale: 0, opacity: 0 }, { scale: 1, opacity: 1 }], { duration: 1300, delay: 800 + i * 160, easing: HALUS, fill: 'backwards' }));
      label.forEach((r, i) => r.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 500, delay: 1500 + i * 160, fill: 'backwards' }));
      return;
    }
    const t0 = performance.now() + 1050, lama = 2600;
    const langkah = now => {
      const e = halus(jepit((now - t0) / lama, 0, 1));
      jalur.style.strokeDashoffset = 1 - e;
      pos.forEach(p => { if (e >= rute.km[p.i] / total - .004) p.b.classList.add('on'); });
      if (e < 1) requestAnimationFrame(langkah); else { el.classList.remove('menunggu'); jalur.style.strokeDashoffset = ''; jalankan(); }
    };
    requestAnimationFrame(langkah);
  };
}
