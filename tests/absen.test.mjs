import test from 'node:test';
import assert from 'node:assert/strict';
import { saring, hitungHadir, denganAntrean } from '../js/absen.js';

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

test('hitungHadir: yang ditolak tidak masuk jumlah peserta', () => assert.deepEqual(hitungHadir(p), { hadir: 1, semua: 2 }));

test('denganAntrean: tanda yang belum terkirim tetap terlihat', () => {
  const x = denganAntrean(p, { 'SW-ABC23': true, 'SW-DEF45': false });
  assert.deepEqual(x.map(y => [y.hadir, !!y.tunggu]), [[true, true], [false, true], [false, false]]);
  assert.equal(p[0].hadir, false);
});
