import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fallbackEvents, fallbackSettings } from '../js/fallback.js';
import { acaraSabtu } from '../js/data.js';
import { parseTitik, buatGraf, cariRute, pandanganRute } from '../js/rute.js';

// Batas wilayah di js/peta.js harus sama dengan datanya, dan rute contoh harus cocok dengan jarak acaranya.
const wilayah = Object.fromEntries([...readFileSync(new URL('../js/peta.js', import.meta.url), 'utf8').matchAll(/^  (kota|jatinangor|bandung): \[(.+?)\]/gm)].map(m => [m[1], m[2].split(',').map(Number)]));

test('batas wilayah peta sama dengan datanya', async () => {
  assert.equal(Object.keys(wilayah).length, 3);
  for (const [n, b] of Object.entries(wilayah)) assert.deepEqual((await import(`../assets/peta/${n}.js`)).default.bbox, b, n);
});

test('jarak rute contoh mendekati jarak acara (selisih paling banyak 5%)', async () => {
  for (const ev of fallbackEvents.filter(e => e.titik_rute)) {
    const t = parseTitik(ev.titik_rute);
    const n = Object.keys(wilayah).find(k => t.every(p => p.lon > wilayah[k][0] && p.lon < wilayah[k][2] && p.lat > wilayah[k][1] && p.lat < wilayah[k][3]));
    const r = await cariRute(await buatGraf([(await import(`../assets/peta/${n}.js`)).default]), t);
    const target = parseFloat(ev.jarak);
    assert.ok(Math.abs(r.km.at(-1) - target) / target <= .05, `${ev.id}: ${r.km.at(-1).toFixed(2)} km, acaranya ${ev.jarak}`);
  }
});

// Di layar lebar petanya memanjang ke samping. Data tambahannya (…-luar.js) harus cukup, supaya tidak ada bagian yang kosong.
test('peta seluruh rute memenuhi layar komputer dari tepi ke tepi', async () => {
  const layar = [[844, 390], [820, 1180], [1024, 768], [1280, 600], [1366, 650], [1366, 768], [1440, 900], [1536, 730], [1920, 945], [2560, 1300], [3440, 1300]];
  for (const ev of [...fallbackEvents, acaraSabtu(fallbackSettings)].filter(e => e.titik_rute)) {
    const t = parseTitik(ev.titik_rute);
    const n = Object.keys(wilayah).find(k => t.every(p => p.lon > wilayah[k][0] && p.lon < wilayah[k][2] && p.lat > wilayah[k][1] && p.lat < wilayah[k][3]));
    const data = (await import(`../assets/peta/${n}.js`)).default, luar = (await import(`../assets/peta/${n}-luar.js`)).default;
    const [W, S, E, N] = data.bbox, kx = Math.cos((S + N) / 2 * Math.PI / 180) * 1.1132, ky = 1.1057;
    const batas = [(luar.bbox[0] - W) * 1e5 * kx, (N - luar.bbox[3]) * 1e5 * ky, (luar.bbox[2] - W) * 1e5 * kx, (N - luar.bbox[1]) * 1e5 * ky];
    assert.ok(luar.bbox[0] <= W && luar.bbox[1] <= S && luar.bbox[2] >= E && luar.bbox[3] >= N, `${n}-luar melingkupi ${n}`);
    const r = await cariRute(await buatGraf([data]), t), garis = r.garis.map(([x, y]) => [x * kx, y * ky]);
    for (const [w, H] of layar) {
      const h = Math.max(340, Math.min(.96 * w, .62 * H)), v = pandanganRute(garis, garis[0], w, h);
      const [kiri, atas, kanan, bawah] = [v.x - w / 2 * v.mpp, v.y - h / 2 * v.mpp, v.x + w / 2 * v.mpp, v.y + h / 2 * v.mpp];
      assert.ok(kiri >= batas[0] && kanan <= batas[2] && atas >= batas[1] && bawah <= batas[3], `${ev.id} di layar ${w}×${H}: ${[kiri - batas[0], atas - batas[1], batas[2] - kanan, batas[3] - bawah].map(Math.round)} m`);
    }
  }
});
