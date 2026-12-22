import test from 'node:test';
import assert from 'node:assert/strict';
import { parsePertanyaan, parseJersey, totalBayar, validateRegistration, buildWaLink } from '../js/data.js';
import { fallbackEvents } from '../js/fallback.js';

const ev = fallbackEvents.find(e => e.id === 'jalan-panjang-eiger-2027');
const tanya = parsePertanyaan(ev.pertanyaan);
const dasar = { nama: 'Rina', wa: '081234567890', usia: '27', darurat_nama: 'Budi', darurat_wa: '081298765432', darurat_hub: 'Kakak' };
const jawab = { q0: 'Sumedang', q1: 'Jl. Contoh 1', q2: '', q3: 'Pernah', q4: 'Ya', q5: 'Ya', q6: 'Setuju' };

test('parsePertanyaan: tanda * wajib, pilihan setelah =', () => {
  assert.deepEqual(parsePertanyaan('Kota/Kabupaten* | Riwayat (jika ada)\nIkut: sadar?* = Ya / Tidak'), [
    { id: 'q0', label: 'Kota/Kabupaten', wajib: true, pilihan: [] },
    { id: 'q1', label: 'Riwayat (jika ada)', wajib: false, pilihan: [] },
    { id: 'q2', label: 'Ikut: sadar?', wajib: true, pilihan: ['Ya', 'Tidak'] }]);
  assert.deepEqual(parsePertanyaan(''), []);
});

test('pertanyaan Jalan Panjang sama dengan formulir panitia', () => {
  assert.deepEqual(tanya.map(q => q.wajib), [true, true, false, true, true, true, true]);
  assert.deepEqual(tanya.map(q => q.pilihan.join('/')), ['', '', '', 'Pernah/Belum Pernah', 'Ya/Belum', 'Ya/Tidak', 'Setuju/Tidak']);
  assert.deepEqual(parseJersey(ev), { harga: 120000, ukuran: ['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL'] });
  assert.equal(parseJersey({}), null);
});

test('totalBayar menambah harga jersey hanya kalau dipesan', () => {
  assert.equal(totalBayar(ev, ''), 'Rp50.000');
  assert.equal(totalBayar(ev, 'L'), 'Rp170.000');
  assert.equal(totalBayar({ biaya: 'Gratis' }, ''), '');
});

test('validasi: pertanyaan acara menggantikan jenis kelamin dan centang sehat', () => {
  assert.deepEqual(validateRegistration({ ...dasar, ...jawab }, { darurat: true, tanya }), {});
  assert.deepEqual(Object.keys(validateRegistration({ ...dasar, darurat_hub: ' ' }, { darurat: true, tanya })), ['darurat_hub', 'q0', 'q1', 'q3', 'q4', 'q5', 'q6']);
});

test('pesan WhatsApp memuat jawaban, jersey, dan total', () => {
  const t = new URL(buildWaLink('0811', ev, { ...dasar, ...jawab, jersey: 'L' })).searchParams.get('text');
  for (const x of ['Kota/Kabupaten: Sumedang', 'Kontak darurat: Budi, 6281298765432, Kakak', '? Pernah', 'Jersey: L', 'Total transfer: Rp170.000']) assert.ok(t.includes(x), x);
  assert.ok(!/undefined|Jenis kelamin|Riwayat/.test(t));
  assert.ok(new URL(buildWaLink('0811', ev, { ...dasar, ...jawab, jersey: '' })).searchParams.get('text').includes('Jersey: tidak pesan'));
});
