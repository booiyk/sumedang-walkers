import test from 'node:test';
import assert from 'node:assert/strict';
import {
  eventStatus, upcomingEvents, buildWaLink, kodeDaftar,
  parseLibur, sabtuBerikutnya, parseAngka, acaraSabtu, calendarUrl, parseTanya,
} from '../js/data.js';
import { alamatSkrip } from '../js/store.js';

test('acara rutin punya status sendiri dan tidak masuk daftar acara besar', () => {
  const r = { id: 'jalan-sabtu', tanggal: '2027-01-02', status: 'Rutin' };
  assert.equal(eventStatus(r, '2027-01-01'), 'RUTIN');
  assert.deepEqual(upcomingEvents([r], '2027-01-01'), []);
});

test('pesan WhatsApp memuat kode dan jawaban', () => {
  const u = new URL(buildWaLink('081200000001', { nama: 'Extreme Walk', tanggal: '2027-06-12' }, 'SW-ABC23', ['Nama: Rina', 'Usia: 27']));
  assert.equal(u.pathname, '/6281200000001');
  for (const x of ['Extreme Walk (12 JUN 2027)', 'Kode: SW-ABC23', 'Nama: Rina', 'Usia: 27']) assert.ok(u.searchParams.get('text').includes(x), x);
});

test('kodeDaftar: tanpa huruf yang mirip angka', () => {
  for (let i = 0; i < 200; i++) assert.match(kodeDaftar(), /^SW-[A-HJKMNP-Z2-9]{5}$/);
});

test('jalan Sabtu melewati tanggal libur', () => {
  const now = new Date('2027-03-15T03:00:00Z'); // Senin
  assert.equal(sabtuBerikutnya('06.00', '', now).waktu.toISOString(), '2027-03-19T23:00:00.000Z');
  const l = sabtuBerikutnya('06.00', '2027-03-20, 27/03/2027', now);
  assert.equal(l.waktu.toISOString(), '2027-04-02T23:00:00.000Z');
  assert.equal(l.tanggal, '2027-04-03');
  assert.deepEqual(l.dilewati, ['2027-03-20', '2027-03-27']);
  assert.deepEqual(parseLibur('ya'), true);
  assert.equal(sabtuBerikutnya('06.00', 'ya', now), null);
  assert.equal(sabtuBerikutnya('libur', '', now), null);
});

test('acaraSabtu: halaman jalan Sabtu dari tab Pengaturan', () => {
  const ev = acaraSabtu({ sabtu_jam: '06.00', sabtu_titik_kumpul: 'Alun-alun Sumedang', sabtu_jarak: '4K', sabtu_rute: 'A: -6.8, 107.9 | B: -6.81, 107.9' }, new Date('2027-03-15T03:00:00Z'));
  assert.equal(ev.id, 'jalan-sabtu');
  assert.equal(ev.status, 'Rutin');
  assert.equal(ev.tanggal, '2027-03-20');
  assert.equal(ev.titik_rute, 'A: -6.8, 107.9 | B: -6.81, 107.9');
  assert.match(calendarUrl(ev), /recur=RRULE%3AFREQ%3DWEEKLY%3BBYDAY%3DSA/);
  assert.equal(acaraSabtu({ sabtu_libur: 'ya' }).tanggal, '');
  const s = { sabtu_deskripsi: 'Gratis.', sabtu_libur: '2027-01-02, 2027-01-09' }, pada = t => acaraSabtu(s, new Date(t + 'T05:00:00Z'));
  assert.equal(pada('2026-12-22').deskripsi, 'Gratis. Libur: Sabtu, 2 Januari 2027 dan Sabtu, 9 Januari 2027.');
  assert.ok(decodeURIComponent(calendarUrl(pada('2026-12-22'))).replaceAll('+', ' ').includes('Libur: Sabtu, 2 Januari 2027'), 'pengingat tiap Sabtu ikut menyebut liburnya');
  assert.equal(pada('2027-01-05').deskripsi, 'Gratis. Libur: Sabtu, 9 Januari 2027.', 'yang sudah lewat tidak disebut lagi');
  assert.equal(pada('2027-01-10').deskripsi, 'Gratis.');
});

test('parseAngka dan parseTanya', () => {
  assert.deepEqual(parseAngka('11,3rb: pengikut Instagram | 52: Sabtu setahun | rusak'), [{ n: '11,3rb', t: 'pengikut Instagram' }, { n: '52', t: 'Sabtu setahun' }]);
  assert.deepEqual(parseTanya([{ pertanyaan: 'A?', jawaban: 'B' }, { pertanyaan: '', jawaban: 'x' }, { nama: 'baris tab lain' }]), [{ t: 'A?', j: 'B', acara: '' }]);
});

test('alamatSkrip hanya menerima alamat Google Apps Script', () => {
  const ok = 'https://script.google.com/macros/s/AKfy-cb_1/exec';
  assert.equal(alamatSkrip(` ${ok} `), ok);
  for (const x of ['', 'http://script.google.com/macros/s/a/exec', 'https://evil.example/macros/s/a/exec', ok + '?x=1']) assert.equal(alamatSkrip(x), '');
});
