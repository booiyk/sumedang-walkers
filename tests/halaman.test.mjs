import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { buatHalaman, idAman, petaSitus, kepalaBeranda } from '../alat/halaman.mjs';
import { buatGambar, isiGambar } from '../alat/gambar.mjs';

const pola = readFileSync(new URL('../acara.html', import.meta.url), 'utf8');
const ev = { id: 'extreme-walk-2027', nama: 'Extreme "Walk" <12K>', tanggal: '2027-06-12', jam: '06.00', jarak: '12K', titik_kumpul: 'Jatinangor', biaya: 'Rp100.000', ajakan: 'Naik $1 bareng.', deskripsi: 'Rute menanjak.', foto: 'https://drive.google.com/file/d/abc_DEF-123456789012345/view' };

test('halaman acara memuat nama, tanggal, dan alamat lengkap', () => {
  const h = buatHalaman(pola, ev, { situs: 'https://contoh.id' });
  assert.match(h, /<html lang="id" data-acara="extreme-walk-2027">/);
  assert.match(h, /<title>Extreme &quot;Walk&quot; &lt;12K&gt; — Sumedang Walkers<\/title>/);
  assert.match(h, /property="og:title" content="Extreme &quot;Walk&quot; &lt;12K&gt;, 12 Juni 2027"/);
  assert.match(h, /property="og:url" content="https:\/\/contoh\.id\/acara-extreme-walk-2027\.html"/);
  assert.match(h, /property="og:image" content="https:\/\//);
  assert.ok(h.includes('Naik $1 bareng.'));
  assert.equal(h.match(/<title>/g).length, 1);
  assert.equal(h.match(/og:title/g).length, 1);
  const ld = JSON.parse(h.match(/<script type="application\/ld\+json">(.+?)<\/script>/s)[1]);
  assert.equal(ld['@type'], 'Event');
  assert.equal(ld.startDate, '2027-06-12T06:00:00+07:00');
  assert.equal(ld.offers.price, '100000');
});

test('data contoh tidak ditawarkan ke mesin pencari', () => {
  const h = buatHalaman(pola, ev, { contoh: true });
  assert.match(h, /name="robots" content="noindex"/);
  assert.ok(!h.includes('ld+json'));
});

test('isi Sheet tidak bisa menutup tag script', () => {
  const h = buatHalaman(pola, { ...ev, deskripsi: '</script><script>alert(1)</script>' }, { situs: 'https://contoh.id' });
  assert.ok(!h.includes('<script>alert'));
});

test('idAman dan peta situs', () => {
  assert.ok(idAman('night-walk-2027'));
  for (const x of ['', '../x', 'a b', 'a/b']) assert.ok(!idAman(x));
  assert.match(petaSitus('https://contoh.id', ['a']), /<loc>https:\/\/contoh\.id\/acara-a\.html<\/loc>/);
});

test('foto acara mulai diunduh lebih awal, ukurannya sesuai layar', () => {
  const h = buatHalaman(pola, ev);
  assert.match(h, /<link rel="preload" as="image" href="https:\/\/drive\.google\.com\/thumbnail\?id=[\w-]+&amp;sz=w1200" media="\(max-width: 699px\)" fetchpriority="high">/);
  assert.match(h, /sz=w1800" media="\(min-width: 700px\)"/);
  assert.equal(buatHalaman(pola, { ...ev, foto: 'assets/a.webp' }).match(/as="image"/g).length, 1);
  assert.doesNotMatch(buatHalaman(pola, { ...ev, foto: '' }), /as="image"/);
});

test('gambar pratinjau link: buatan sendiri didahulukan, lengkap dengan ukurannya', () => {
  const h = buatHalaman(pola, ev, { situs: 'https://contoh.id/sw', bagikan: 'assets/bagikan/x.jpg' });
  assert.match(h, /property="og:image" content="https:\/\/contoh\.id\/sw\/assets\/bagikan\/x\.jpg"/);
  assert.match(h, /property="og:image:width" content="1200"/);
  assert.doesNotMatch(buatHalaman(pola, ev, { situs: 'https://contoh.id/sw' }), /og:image:width/);
});

test('isi gambar pratinjau: teks dari Sheet tidak bisa menyisipkan kode, tahun tidak dipatok', () => {
  const h = isiGambar({ nama: '<img src=x onerror=alert(1)>', besar: '2 Januari 2027', kecil: '26K' });
  assert.ok(!h.includes('<img src=x'));
  assert.ok(!/© ?20/.test(h));
});

test('tanpa Chrome, gambar pratinjau dilewati dan pemasangan tetap jalan', async () => {
  assert.deepEqual(await buatGambar([{ id: 'a', nama: 'A' }], '/tmp/tidak-dipakai', ''), []);
  assert.deepEqual(await buatGambar([{ id: 'a', nama: 'A' }], '/tmp/tidak-dipakai', '/tidak/ada/chrome'), []);
});

test('beranda memuat alamat resminya satu kali, walaupun dibuat ulang', () => {
  const asli = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const h = kepalaBeranda(kepalaBeranda(asli, 'https://lama.id'), 'https://a.id/sw');
  assert.equal(h.match(/rel="canonical"/g).length, 1);
  assert.ok(h.includes('<link rel="canonical" href="https://a.id/sw/">'));
  assert.ok(h.includes('<meta property="og:url" content="https://a.id/sw/">'));
  assert.ok(!h.includes('lama.id'));
});
