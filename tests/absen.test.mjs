import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { saring, hitungHadir, denganAntrean, simpanDaftar, ambilDaftar, tandaSambungan } from '../js/absen.js';

const p = [
  { kode: 'SW-ABC23', nama: 'Rina Wati', wa: '7890', status: 'Lunas', hadir: false, barang: '' },
  { kode: 'SW-DEF45', nama: 'Budi', wa: '1234', status: 'Belum dicek', hadir: true, barang: 'L ×1' },
  { kode: 'SW-GHJ67', nama: 'Asep', wa: '5555', status: 'Ditolak', hadir: false, barang: '' },
];
const nama = x => x.map(y => y.nama);

test('saring: nama, kode dengan atau tanpa SW, dan 4 angka terakhir nomor', () => {
  assert.deepEqual(nama(saring(p, '')), ['Asep', 'Budi', 'Rina Wati'], 'urut abjad');
  for (const q of ['wati', 'RINA w', 'sw-abc23', 'abc23', 'abc 23', '7890']) assert.deepEqual(nama(saring(p, q)), ['Rina Wati'], q);
  assert.deepEqual(saring(p, 'zzz'), []);
});

test('saring: belum hadir dan belum lunas', () => {
  assert.deepEqual(nama(saring(p, '', 'belum')), ['Asep', 'Rina Wati']);
  assert.deepEqual(nama(saring(p, '', 'bayar')), ['Asep', 'Budi']);
  assert.deepEqual(nama(saring([{ ...p[0], status: '' }], '', 'bayar')), [], 'acara gratis tidak punya status bayar');
});

test('hitungHadir: yang ditolak tidak masuk jumlah peserta', () => assert.deepEqual(hitungHadir(p), { hadir: 1, finish: 0, semua: 2 }));

test('tahap finish: yang tampil hanya yang berangkat, kecuali sedang dicari', () => {
  const jalan = [{ ...p[0], hadir: true, finish: '11.42' }, p[1], p[2]];
  assert.deepEqual(nama(saring(jalan, '', '', 'finish')), ['Budi', 'Rina Wati']);
  assert.deepEqual(nama(saring(jalan, '', 'belum', 'finish')), ['Budi'], 'masih di jalan');
  assert.deepEqual(nama(saring(jalan, 'asep', '', 'finish')), ['Asep'], 'terlewat diabsen saat berangkat');
  assert.deepEqual(hitungHadir(jalan), { hadir: 2, finish: 1, semua: 2 });
});

test('denganAntrean: tanda yang belum terkirim tetap terlihat', () => {
  const x = denganAntrean(p, { 'hadir SW-ABC23': 'ya', 'hadir SW-DEF45': '' });
  assert.deepEqual(x.map(y => [y.hadir, !!y.tunggu]), [[true, true], [false, true], [false, false]]);
  assert.equal(p[0].hadir, false);
  const [y] = denganAntrean(p, { 'finish SW-ABC23': '11.42' });
  assert.deepEqual([y.hadir, y.finish, y.tunggu], [true, '11.42', true], 'yang finish pasti berangkat');
  assert.equal(denganAntrean([{ ...p[1], finish: '11.00' }], { 'finish SW-DEF45': '' })[0].finish, '');
});

test('daftar terakhir bisa dipakai tanpa sinyal, tapi dibuang setelah sehari', () => {
  const isi = {}, toko = { getItem: k => isi[k] ?? null, setItem: (k, v) => { isi[k] = v; }, removeItem: k => { delete isi[k]; } };
  simpanDaftar(toko, { peserta: p, acara: [], pilih: 'x' }, 1000);
  assert.deepEqual(ambilDaftar(toko, 1000 + 23 * 3600e3), { t: 1000, d: { peserta: p, acara: [], pilih: 'x' } });
  assert.equal(ambilDaftar(toko, 1000 + 25 * 3600e3), null);
  assert.deepEqual(isi, {}, 'datanya benar-benar dihapus');
  const penuh = { getItem: () => '{rusak', setItem() { throw new Error('penuh'); }, removeItem() {} };
  simpanDaftar(penuh, {}); assert.equal(ambilDaftar(penuh), null);
});

test('tanda sambungan: belum, diperiksa, tersambung, dan tidak bisa dibaca', () => {
  const t = x => { const { tanda, teks, ket } = tandaSambungan(x); return [tanda, `${teks} ${ket}`.trim()]; }, skrip = 'https://script.google.com/macros/s/x/exec';
  assert.deepEqual(t({ skrip: '' }), ['belum', 'Belum tersambung ke Spreadsheet. Ini masih contoh.']);
  assert.deepEqual(t({ skrip }), ['cek', 'Memeriksa sambungan ke Spreadsheet… Tunggu sebentar.']);
  assert.deepEqual(t({ skrip, menjawab: true, jam: '14.05' }), ['sambung', 'Tersambung ke Spreadsheet. Data terakhir jam 14.05.']);
  assert.deepEqual(t({ skrip, menjawab: true }), ['sambung', 'Tersambung ke Spreadsheet.'], 'PIN salah: Spreadsheet menjawab, tapi datanya belum ada');
  assert.deepEqual(t({ skrip, menjawab: false, jam: '14.05' }), ['putus', 'Spreadsheet tidak bisa dibaca. Data terakhir jam 14.05.']);
  assert.deepEqual(t({ skrip, menjawab: false }), ['putus', 'Spreadsheet tidak bisa dibaca. Periksa koneksi internet.']);
});

test('halaman absen tetap terbuka tanpa sinyal: semua berkasnya ikut disimpan', () => {
  const akar = new URL('../', import.meta.url), baca = f => readFileSync(new URL(f, akar), 'utf8'), sw = baca('sw-panitia.js');
  const simpan = JSON.parse(sw.match(/BERKAS = (\[[^\]]*\])/)[1].replaceAll("'", '"').replace(/,\s*\]/, ']')), perlu = new Set(['panitia.html']);
  for (const [, f] of baca('panitia.html').matchAll(/(?:src|href)="([\w./-]+\.(?:js|css|svg|webmanifest))"/g)) perlu.add(f);
  for (const f of perlu) if (f.endsWith('.js')) for (const [, g] of baca(f).matchAll(/from '\.\/([\w-]+\.js)'/g)) perlu.add('js/' + g);
  for (const f of perlu) assert.ok(simpan.includes(f), f);
  for (const f of simpan) assert.ok(existsSync(new URL(f, akar)), f);
});

test('halaman absen bisa dipasang di layar utama HP', () => {
  const alamat = new URL('../assets/panitia.webmanifest', import.meta.url), m = JSON.parse(readFileSync(alamat, 'utf8'));
  const ada = f => existsSync(new URL(f, alamat));
  assert.ok(ada(m.start_url) && m.start_url.endsWith('panitia.html'));
  assert.equal(m.display, 'standalone');
  for (const u of ['192x192', '512x512']) assert.ok(m.icons.some(i => i.sizes === u && ada(i.src)), u);
  assert.ok(m.icons.some(i => /maskable/.test(i.purpose)));
});
