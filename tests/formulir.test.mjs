import test from 'node:test';
import assert from 'node:assert/strict';
import { bacaFormulir, periksaJawaban, hitungTotal, susunJawaban, rincian, cekBerkas, bagiLangkah, isiSisa, nomorSalin, rincianBiaya } from '../js/formulir.js';
import { fallbackEvents, fallbackFormulir } from '../js/fallback.js';

const baris = [
  { acara: '', pertanyaan: 'Nama', jenis: 'Nama', wajib: 'ya' },
  { acara: 'lari', pertanyaan: 'Nama lengkap', jenis: 'Nama', wajib: 'ya' },
  { acara: 'lari', pertanyaan: 'No WhatsApp', jenis: 'Nomor WhatsApp', wajib: 'ya' },
  { acara: 'lari', pertanyaan: 'Kontak darurat: nomor WA', jenis: 'Nomor telepon', wajib: 'ya' },
  { acara: 'Lari', pertanyaan: 'Usia', jenis: 'Angka', wajib: '' },
  { acara: 'lari', pertanyaan: 'Kategori', jenis: 'Pilihan', wajib: 'ya', pilihan: '5K\n10K' },
  { acara: 'lari', pertanyaan: 'Minat', jenis: 'Centang', wajib: 'ya', pilihan: 'Lari | Jalan' },
  { acara: 'lari', pertanyaan: 'Jersey', jenis: 'Pesanan', pilihan: 'S|L|2XL', harga: 'Rp120.000' },
  { acara: 'lari', pertanyaan: 'Aturan', jenis: 'Penjelasan', pilihan: 'Satu | Dua' },
  { acara: 'lari', pertanyaan: 'Bukti', jenis: 'Unggah berkas', wajib: 'ya' },
  { acara: 'lari', pertanyaan: '', jenis: 'Teks singkat' },
];
const soal = bacaFormulir(baris, 'lari');
const id = j => soal.find(q => q.judul === j).id;
const foto = { type: 'image/jpeg', size: 1000 };
const benar = { [id('Nama lengkap')]: 'Rina', [id('No WhatsApp')]: '0812 3456 7890', [id('Kontak darurat: nomor WA')]: '081298765432', [id('Usia')]: '27',
  [id('Kategori')]: '5K', [id('Minat')]: ['Lari', 'Jalan'], [id('Jersey')]: [['L', 2], ['2XL', 1]], [id('Bukti')]: foto };

test('bacaFormulir: baris acara sendiri, urut, dan formulir umum sebagai cadangan', () => {
  assert.deepEqual(soal.map(q => q.jenis), ['nama', 'wa', 'telp', 'angka', 'pilihan', 'centang', 'pesanan', 'penjelasan', 'berkas']);
  assert.deepEqual(soal[4].pilihan, ['5K', '10K']);
  assert.equal(soal[6].harga, 120000);
  assert.deepEqual(bacaFormulir(baris, 'lain').map(q => q.judul), ['Nama']);
  assert.deepEqual(bacaFormulir([], 'x'), []);
});

test('bacaFormulir: jenis asing jadi teks, pilihan kosong jadi teks, judul kembar dibedakan', () => {
  const s = bacaFormulir([{ pertanyaan: 'A', jenis: 'ngawur' }, { pertanyaan: 'A', jenis: 'Pilihan', pilihan: '' }], 'x');
  assert.deepEqual(s.map(q => [q.judul, q.jenis]), [['A', 'teks'], ['A (2)', 'teks']]);
});

test('periksaJawaban: wajib, nomor, angka, dan berkas', () => {
  assert.deepEqual(periksaJawaban(soal, benar), {});
  assert.deepEqual(Object.keys(periksaJawaban(soal, {})), ['Nama lengkap', 'No WhatsApp', 'Kontak darurat: nomor WA', 'Kategori', 'Minat', 'Bukti'].map(id));
  assert.match(periksaJawaban(soal, { ...benar, [id('Kontak darurat: nomor WA')]: '081234567890' })[id('Kontak darurat: nomor WA')], /berbeda/);
  assert.ok(periksaJawaban(soal, { ...benar, [id('Usia')]: 'dua' })[id('Usia')]);
  assert.match(cekBerkas({ type: 'text/html', size: 9 }), /foto atau PDF/);
  assert.match(cekBerkas({ type: 'application/pdf', size: 6e6 }), /5 MB/);
  assert.equal(cekBerkas({ type: 'image/png', size: 9e6 }), '');
});

test('total: biaya acara ditambah semua pesanan', () => {
  assert.equal(hitungTotal('Rp50.000', soal, benar), 'Rp410.000');
  assert.equal(hitungTotal('Rp50.000', soal, {}), 'Rp50.000');
  assert.equal(hitungTotal('Gratis', soal, {}), '');
  assert.equal(rincian([['L', 2], ['2XL', 1]]), 'L ×2, 2XL ×1');
});

test('susunJawaban: hanya yang terisi, tanpa berkas dan penjelasan', () => {
  assert.deepEqual(susunJawaban(soal, { ...benar, [id('Usia')]: ' ' }), [['Nama lengkap', 'Rina'], ['No WhatsApp', '6281234567890'],
    ['Kontak darurat: nomor WA', '6281298765432'], ['Kategori', '5K'], ['Minat', ['Lari', 'Jalan']], ['Jersey', [['L', 2], ['2XL', 1]]]]);
});

test('formulir Jalan Panjang memuat semua pertanyaan panitia', () => {
  const ev = fallbackEvents.find(e => !e.contoh), s = bacaFormulir(fallbackFormulir, ev.id, '2026-12-22');
  for (const x of ['Nama lengkap sesuai KTP', 'No WhatsApp', 'Usia', 'Kota/Kabupaten', 'Alamat tinggal lengkap', 'Kontak darurat', 'penyakit kronis', '20 KM', 'self-supported', 'diminta berhenti', 'secara sadar', 'Jersey', 'bukti transfer']) assert.ok(s.some(q => q.judul.toLowerCase().includes(x.toLowerCase())), x);
  assert.equal(s.find(q => q.jenis === 'penjelasan').pilihan.length, 5);
  assert.deepEqual(s.find(q => q.jenis === 'pesanan').pilihan, ['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL']);
  for (const e of fallbackEvents) assert.ok(bacaFormulir(fallbackFormulir, e.id).some(q => q.jenis === 'wa'), e.id);
});

test('syarat: jawaban yang diterima untuk pilihan, rentang untuk angka', () => {
  const s = bacaFormulir([{ pertanyaan: 'Setuju?', jenis: 'Pilihan', wajib: 'ya', pilihan: 'Ya | Tidak', syarat: 'ya' }, { pertanyaan: 'Usia', jenis: 'Angka', syarat: '17 - 60' }, { pertanyaan: 'Tinggi', jenis: 'Angka', syarat: '100-' }], 'x');
  assert.deepEqual(periksaJawaban(s, { q0: 'Ya', q1: '17', q2: '300' }), {});
  const e = periksaJawaban(s, { q0: 'Tidak', q1: '61', q2: '99' });
  assert.match(e.q0, /harus "Ya"/);
  assert.match(e.q1, /17 sampai 60/);
  assert.match(e.q2, /paling sedikit 100/i);
});

test('pertanyaan dengan batas tanggal hilang setelah lewat', () => {
  const r = [{ pertanyaan: 'Nama', jenis: 'Nama' }, { pertanyaan: 'Jersey', jenis: 'Pesanan', pilihan: 'S', sampai: '25/12/2026' }];
  assert.equal(bacaFormulir(r, 'x', '2026-12-25')[1].sampai, '2026-12-25');
  assert.deepEqual(bacaFormulir(r, 'x', '2026-12-26').map(q => q.judul), ['Nama']);
});

test('jenis Langkah membagi formulir, pertanyaannya tetap utuh', () => {
  const s = bacaFormulir([{ pertanyaan: 'Data diri', jenis: 'Langkah' }, { pertanyaan: 'Nama', jenis: 'Nama', wajib: 'ya' }, { pertanyaan: 'Bayar', jenis: 'Langkah' }, { pertanyaan: 'Bukti', jenis: 'Unggah berkas' }], 'x');
  assert.deepEqual(bagiLangkah(s).map(l => [l.judul, l.soal.map(q => q.judul)]), [['Data diri', ['Nama']], ['Bayar', ['Bukti']]]);
  assert.deepEqual(Object.keys(periksaJawaban(s, {})), [s[1].id], 'baris Langkah tidak perlu diisi');
});

test('bagiLangkah: tanpa Langkah jadi satu, yang kosong dilewati, pertanyaan sebelum Langkah pertama tetap ada', () => {
  const buat = r => bagiLangkah(bacaFormulir(r, 'x')).map(l => l.soal.length);
  assert.deepEqual(buat([{ pertanyaan: 'Nama', jenis: 'Nama' }]), [1]);
  assert.deepEqual(buat([{ pertanyaan: 'Nama', jenis: 'Nama' }, { pertanyaan: 'A', jenis: 'Langkah' }, { pertanyaan: 'B', jenis: 'Langkah' }, { pertanyaan: 'Kota', jenis: 'Teks singkat' }]), [1, 1]);
});

test('formulir Eiger: tiga langkah', () => {
  assert.deepEqual(bagiLangkah(bacaFormulir(fallbackFormulir, 'jalan-panjang-eiger-2027')).map(l => l.judul), ['Data diri', 'Kesiapan', 'Pembayaran']);
});

test('isiSisa: isian yang sendirian di barisnya dilebarkan', () => {
  assert.deepEqual(isiSisa([false, false, false, true, false]), [false, false, true, true, true]);
  assert.deepEqual(isiSisa([false, false]), [false, false]);
});

test('nomorSalin: menemukan nomor rekening, bukan nominal atau angka pendek', () => {
  assert.equal(nomorSalin('Transfer ke BJB 0101234567890 a/n Panitia'), '0101234567890');
  assert.equal(nomorSalin('BCA 123 456-7890 (Rina)'), '1234567890');
  for (const x of ['Unggah bukti sebelum jam 12', 'Transfer Rp1.250.000.000 ya', 'Batas 28/12/2026', '']) assert.equal(nomorSalin(x), '');
});

test('rincian biaya di samping formulir: biaya acara, tiap ukuran yang dipesan, dan yang gratis', () => {
  const jersey = { id: 'j', jenis: 'pesanan', judul: 'Size jersey official event (khusus yang pesan)', harga: 120000, pilihan: ['L', 'XL'] };
  assert.deepEqual(rincianBiaya('Rp50.000', [jersey], {}), [['Biaya', 'Rp50.000']]);
  assert.deepEqual(rincianBiaya('Rp50.000', [jersey], { j: [['L', 2], ['XL', 1]] }), [['Biaya', 'Rp50.000'], ['Jersey L ×2', 'Rp240.000'], ['Jersey XL ×1', 'Rp120.000']]);
  assert.deepEqual(rincianBiaya('Gratis', [], {}), [['Biaya', 'Gratis']]);
  assert.deepEqual(rincianBiaya('', [], {}), []);
});
