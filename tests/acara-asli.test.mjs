import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { linkDaftar, eventStatus, upcomingEvents, estimasi } from '../js/data.js';
import { fallbackEvents, fallbackFormulir } from '../js/fallback.js';
import { bacaFormulir, periksaJawaban } from '../js/formulir.js';
import { buatHalaman } from '../alat/halaman.mjs';

const ev = fallbackEvents.find(e => e.id === 'jalan-panjang-eiger-2027');
const akar = new URL('../', import.meta.url);

test('linkDaftar hanya menerima https', () => {
  assert.equal(linkDaftar({ link_daftar: ' https://forms.gle/abc ' }), 'https://forms.gle/abc');
  for (const x of ['', undefined, 'javascript:alert(1)', 'http://a.id', 'https://a.id/"onclick=']) assert.equal(linkDaftar({ link_daftar: x }), '');
});

test('Jalan Panjang with Eiger sesuai poster dan tampil paling awal', () => {
  assert.equal(new Date('2027-01-02T00:00:00Z').getUTCDay(), 6); // Sabtu
  assert.deepEqual([ev.tanggal, ev.jam, ev.jarak, ev.batas_waktu, ev.biaya], ['2027-01-02', '05.30', '26K', '7 jam', 'Rp50.000']);
  assert.equal(eventStatus(ev, '2026-12-22'), 'BUKA');
  assert.equal(upcomingEvents(fallbackEvents, '2026-12-22')[0].id, ev.id);
  assert.equal(linkDaftar(ev), ''); // daftar lewat form website, bukan pindah ke Google Form
  assert.equal(estimasi(ev.jarak).waktu, '5–7 jam');
  assert.ok(existsSync(new URL(ev.foto, akar)));
});

test('Jalan Panjang: batas daftar, batas jersey, dan usia minimal', () => {
  assert.equal(eventStatus(ev, '2026-12-30'), 'BUKA');
  assert.equal(eventStatus(ev, '2026-12-31'), 'DITUTUP');
  const jersey = hari => bacaFormulir(fallbackFormulir, ev.id, hari).some(q => q.jenis === 'pesanan');
  assert.deepEqual([jersey('2026-12-26'), jersey('2026-12-27')], [true, false]);
  const usia = bacaFormulir(fallbackFormulir, ev.id, '2026-12-24').find(q => q.judul === 'Usia');
  assert.equal(periksaJawaban([usia], { [usia.id]: '16' })[usia.id], 'Harus 17 sampai 99.');
  assert.deepEqual(periksaJawaban([usia], { [usia.id]: '17' }), {});
  assert.match(ev.ketentuan, /17 tahun/);
});

test('acara lain di data contoh ditandai contoh', () => {
  assert.deepEqual(fallbackEvents.filter(e => !e.contoh).map(e => e.id), [ev.id]);
});

test('pratinjau link memakai poster', () => {
  const h = buatHalaman(readFileSync(new URL('acara.html', akar), 'utf8'), { ...ev, poster: 'assets/acara/poster.jpg' }, { situs: 'https://contoh.id' });
  assert.match(h, /og:image" content="https:\/\/contoh\.id\/assets\/acara\/poster\.jpg"/);
  assert.match(h, /og:title" content="Jalan Panjang with Eiger, 2 Januari 2027"/);
  assert.ok(h.includes('ld+json') && !h.includes('noindex'));
});
