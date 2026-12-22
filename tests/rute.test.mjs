import test from 'node:test';
import assert from 'node:assert/strict';
import { parseTitik, buatGraf, cariRute, petunjukRute } from '../js/rute.js';

test('parseTitik: nama lalu koordinat; tanpa nama = titik bantu', () => {
  assert.deepEqual(parseTitik('Start Alun-alun: -6.8597, 107.92074 | Pos 1 – Jl. Kutamaya; -6.85,107.92\n-6.84, 107.93\nFinish (-6.8597, 107.92074)'), [
    { nama: 'Start Alun-alun', lat: -6.8597, lon: 107.92074 },
    { nama: 'Pos 1 – Jl. Kutamaya', lat: -6.85, lon: 107.92 },
    { nama: '', lat: -6.84, lon: 107.93 },
    { nama: 'Finish', lat: -6.8597, lon: 107.92074 },
  ]);
  assert.deepEqual(parseTitik('Pos tanpa koordinat | Pos 2: 6.8'), []);
  assert.deepEqual(parseTitik(undefined), []);
});

// Kotak kecil: jalan berbentuk L (0,0)-(1000,0)-(1000,1000), jalan tol lurus dari (0,0) ke (1000,1000),
// dan satu gang terpisah yang tidak tersambung ke mana pun.
const data = { bbox: [100, -1, 101, 0], nama: [], jalan: [
  [4, -1, [0, 0, 500, 0, 500, 0]], [4, -1, [1000, 0, 0, 1000]], [0, -1, [0, 0, 1000, 1000]], [5, -1, [480, 40, 40, 0]],
] };
const at = (x, y) => ({ nama: `${x},${y}`, lat: -y / 1e5, lon: 100 + x / 1e5 });

test('cariRute mengikuti jalan, tidak lewat tol, dan menghitung jarak tiap titik', async () => {
  const r = await cariRute(await buatGraf([data]), [at(0, 0), at(1000, 1000)]);
  const p = r.garis.map(q => q.map(Math.round));
  assert.deepEqual(p[0], [0, 0]);
  assert.deepEqual(p.at(-1), [1000, 1000]);
  assert.ok(p.some(([x, y]) => x === 1000 && y === 0), 'harus berbelok di sudut L');
  assert.equal(r.km.length, 2);
  assert.equal(r.km[0], 0);
  assert.ok(Math.abs(r.km[1] - 2.22) < 0.02, `jarak ${r.km[1]}`);
});

test('cariRute menempelkan titik ke tengah ruas jalan terdekat yang tersambung', async () => {
  // (500,45) paling dekat ke gang terpisah, tapi harus menempel ke jalan utama di (500,0)
  const r = await cariRute(await buatGraf([data]), [at(250, 20), at(500, 45), at(750, -10)]);
  assert.deepEqual(r.titik.map(q => q.map(Math.round)), [[250, 0], [500, 0], [750, 0]]);
  assert.ok(Math.abs(r.km[2] - 0.556) < 0.01, `jarak ${r.km[2]}`);
});

test('data kota asli tersambung: Alun-alun ke tugu 0 KM', async () => {
  const { default: kota } = await import('../assets/peta/kota.js');
  const r = await cariRute(await buatGraf([kota]), [{ lat: -6.8597, lon: 107.92074 }, { lat: -6.8474, lon: 107.9238 }]);
  assert.ok(r.km[1] > 1.4 && r.km[1] < 2.2, `jarak ${r.km[1]}`); // garis lurusnya 1,4 km
  assert.ok(r.garis.length > 10);
});

test('petunjukRute: link Google Maps jalan kaki dengan titik antara', () => {
  const u = new URL(petunjukRute([at(0, 0), at(500, 0), at(1000, 0), at(1000, 1000)]));
  assert.equal(u.searchParams.get('travelmode'), 'walking');
  assert.equal(u.searchParams.get('origin'), '0,100');
  assert.equal(u.searchParams.get('destination'), '-0.01,100.01');
  assert.equal(u.searchParams.get('waypoints').split('|').length, 2);
  // Google Maps membatasi 9 titik antara
  assert.equal(new URL(petunjukRute(Array.from({ length: 20 }, (_, i) => at(i, 0)))).searchParams.get('waypoints').split('|').length, 9);
});
