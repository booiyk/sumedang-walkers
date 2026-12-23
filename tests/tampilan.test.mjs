import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { warnaAman, barisJudul } from '../js/data.js';
import { rapikan } from '../js/store.js';

test('warna dari Spreadsheet: hanya yang sah dan tulisannya masih terbaca', () => {
  assert.equal(warnaAman(' #FE4119 ', '#160503', 4.5), '#fe4119');
  assert.equal(warnaAman('#fc0', '#160503', 4.5), '#ffcc00');
  for (const x of ['', 'merah', '#12', '#300000', 'red;}', undefined]) assert.equal(warnaAman(x, '#160503', 4.5), '');
});

test('judul boleh dipisah baris baru atau garis tegak', () => {
  assert.equal(barisJudul('Ayo\n jalan '), 'Ayo|jalan');
  assert.equal(barisJudul(''), '');
});

test('rapikan membaca jawaban skrip dan tahan terhadap bagian yang hilang', () => {
  const d = rapikan({ acara: [{ id: 'a', nama: 'A', tanggal: '21/08/2027' }, { id: '', nama: 'x' }], dokumentasi: [{ foto: 'b', urutan: '2' }, { foto: 'a', urutan: '1' }, { foto: '' }], pengaturan: { judul_pembuka: '', tentang: 'T' } });
  assert.deepEqual(d.events.map(e => e.tanggal), ['2027-08-21']);
  assert.deepEqual(d.gallery.map(g => g.foto), ['a', 'b']);
  assert.equal(d.settings.judul_pembuka, 'Sumedang Walkers');
  assert.equal(d.settings.tentang, 'T');
  assert.deepEqual([d.tanya, d.formulir], [[], []]);
});

test('kolom contoh dibaca dengan cara yang sama di semua tempat, jadi "tidak" berarti bukan contoh', () => {
  for (const folder of ['../js/', '../alat/']) for (const f of readdirSync(new URL(folder, import.meta.url)).filter(f => /js$/.test(f))) {
    assert.doesNotMatch(readFileSync(new URL(folder + f, import.meta.url), 'utf8'), /(?<!isYa\()\b\w+\.contoh\b/, f);
  }
});
