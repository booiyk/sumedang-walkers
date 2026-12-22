import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fallbackEvents } from '../js/fallback.js';
import { parseTitik, buatGraf, cariRute } from '../js/rute.js';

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
