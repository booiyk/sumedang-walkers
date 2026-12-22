import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import {
  eventStatus, upcomingEvents, parseKaos, perluDarurat, validateRegistration, buildWaLink, kodeDaftar,
  parseLibur, sabtuBerikutnya, parseAngka, acaraSabtu, calendarUrl, rekapUrl, parseTanya,
} from '../js/data.js';

test('acara rutin punya status sendiri dan tidak masuk daftar acara besar', () => {
  const r = { id: 'jalan-sabtu', tanggal: '2027-01-02', status: 'Rutin' };
  assert.equal(eventStatus(r, '2027-01-01'), 'RUTIN');
  assert.deepEqual(upcomingEvents([r], '2027-01-01'), []);
});

test('parseKaos: ukuran dengan lebar x panjang', () => {
  assert.deepEqual(parseKaos('S: 48 x 68 | M: 50x70\nXL: 54 × 74'), [{ u: 'S', d: '48×68' }, { u: 'M', d: '50×70' }, { u: 'XL', d: '54×74' }]);
  assert.deepEqual(parseKaos(''), ['S', 'M', 'L', 'XL', 'XXL'].map(u => ({ u, d: '' })));
});

test('perluDarurat: otomatis untuk 10K ke atas, bisa diatur dari Sheet', () => {
  assert.equal(perluDarurat({ jarak: '5K' }), false);
  assert.equal(perluDarurat({ jarak: '12K' }), true);
  assert.equal(perluDarurat({ jarak: '12K', data_darurat: 'tidak' }), false);
  assert.equal(perluDarurat({ jarak: '3K', data_darurat: 'Ya' }), true);
});

const isi = { nama: 'Rina', wa: '0812 3456 7890', gender: 'Perempuan', kaos: '', catatan: '' };
test('validateRegistration: usia dan kontak darurat hanya bila diminta', () => {
  assert.deepEqual(validateRegistration(isi, { adaKaos: false }), {});
  assert.deepEqual(Object.keys(validateRegistration(isi, { adaKaos: false, darurat: true })), ['usia', 'darurat_nama', 'darurat_wa', 'sehat']);
  const lengkap = { ...isi, usia: '27', darurat_nama: 'Budi', darurat_wa: '081298765432', sehat: 'ya' };
  assert.deepEqual(validateRegistration(lengkap, { darurat: true }), {});
  assert.ok(validateRegistration({ ...lengkap, usia: '2' }, { darurat: true }).usia);
  assert.match(validateRegistration({ ...lengkap, darurat_wa: '0812 3456 7890' }, { darurat: true }).darurat_wa, /berbeda/);
});

test('pesan WhatsApp memuat kode, usia, dan kontak darurat', () => {
  const ev = { nama: 'Extreme Walk', tanggal: '2027-06-12' };
  const u = new URL(buildWaLink('081200000001', ev, { ...isi, kode: 'SW-ABC23', usia: '27', darurat_nama: 'Budi', darurat_wa: '081298765432' }));
  assert.equal(u.pathname, '/6281200000001');
  const t = u.searchParams.get('text');
  for (const x of ['Kode: SW-ABC23', 'Usia: 27', 'Kontak darurat: Budi, 6281298765432']) assert.ok(t.includes(x), x);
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
});

test('parseAngka dan parseTanya', () => {
  assert.deepEqual(parseAngka('11,3rb: pengikut Instagram | 52: Sabtu setahun | rusak'), [{ n: '11,3rb', t: 'pengikut Instagram' }, { n: '52', t: 'Sabtu setahun' }]);
  assert.deepEqual(parseTanya([{ pertanyaan: 'A?', jawaban: 'B' }, { pertanyaan: '', jawaban: 'x' }, { nama: 'baris tab lain' }]), [{ t: 'A?', j: 'B' }]);
});

test('rekapUrl hanya menerima alamat Google Apps Script', () => {
  const ok = 'https://script.google.com/macros/s/AKfy-cb_1/exec';
  assert.equal(rekapUrl(` ${ok} `), ok);
  for (const x of ['', 'http://script.google.com/macros/s/a/exec', 'https://evil.example/macros/s/a/exec', ok + '?x=1']) assert.equal(rekapUrl(x), '');
});

test('Rekap.gs: mencatat baris, menolak isian kosong, dan menjinakkan rumus', () => {
  const baris = [];
  const tab = { getLastRow: () => baris.length, appendRow: r => baris.push(r), setFrozenRows() {}, getRange: () => ({ setNumberFormat() { return this; }, setFontWeight() { return this; }, createTextFinder: k => ({ matchEntireCell: () => ({ findNext: () => (baris.some(b => b[1] === k) ? {} : null) }) }) }), getMaxRows: () => 1000 };
  const ctx = { SpreadsheetApp: { getActive: () => ({ getSheetByName: () => tab, insertSheet: () => tab }) }, LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) }, ContentService: { createTextOutput: t => t } };
  vm.createContext(ctx);
  vm.runInContext(readFileSync(new URL('../rekap/Rekap.gs', import.meta.url), 'utf8'), ctx);
  const kirim = o => ctx.doPost({ postData: { contents: typeof o === 'string' ? o : JSON.stringify(o) } });
  const data = { kode: 'SW-ABC23', acara: 'Extreme Walk', nama: '=IMPORTXML("x")', wa: '6281234567890', catatan: 'a'.repeat(900), jawaban: 'b'.repeat(900) };
  assert.equal(kirim(data), 'ok');
  assert.equal(baris.length, 2); // judul + 1 peserta
  assert.equal(baris[1][1], 'SW-ABC23');
  assert.equal(baris[1].find(x => /IMPORTXML/.test(x)), `'=IMPORTXML("x")`);
  assert.ok(baris[1].every(x => String(x).length <= 301 || /^b+$/.test(x)));
  assert.ok(baris[1].includes(data.jawaban), 'jawaban pertanyaan acara tercatat utuh');
  kirim(data); assert.equal(baris.length, 2, 'kode yang sama tidak dicatat dua kali');
  kirim({ nama: '' }); kirim('bukan json'); assert.equal(baris.length, 2);
});
