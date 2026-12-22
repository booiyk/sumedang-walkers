import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  parseCSV, rowsToObjects, parseSettings, parseDate, formatDateID,
  eventStatus, upcomingEvents, driveImage, normalizePhone,
  validateRegistration, buildWaLink, splitLines, nextSaturday, seasonYear,
} from '../js/data.js';

test('parseCSV handles quotes, commas and newlines in cells', () => {
  const csv = 'a,b,c\n"x, y","he said ""hi""","line1\nline2"\n1,2,3\n';
  assert.deepEqual(parseCSV(csv), [
    ['a', 'b', 'c'],
    ['x, y', 'he said "hi"', 'line1\nline2'],
    ['1', '2', '3'],
  ]);
});

test('parseCSV handles CRLF and skips fully empty rows', () => {
  assert.deepEqual(parseCSV('a,b\r\n1,2\r\n,\r\n'), [['a', 'b'], ['1', '2']]);
});

test('rowsToObjects lowercases/trims headers and values', () => {
  const objs = rowsToObjects([[' Nama ', 'Jarak'], [' Night Walk ', '5K']]);
  assert.deepEqual(objs, [{ nama: 'Night Walk', jarak: '5K' }]);
});

test('parseSettings builds key/value map', () => {
  const s = parseSettings([{ kunci: 'wa_admin_utama', nilai: '0812' }, { kunci: '', nilai: 'x' }]);
  assert.deepEqual(s, { wa_admin_utama: '0812' });
});

test('parseDate accepts ISO and Indonesian D/M/Y', () => {
  assert.equal(parseDate('2027-08-21'), '2027-08-21');
  assert.equal(parseDate('21/08/2027'), '2027-08-21');
  assert.equal(parseDate('3/1/2027'), '2027-01-03');
  assert.equal(parseDate('2027-8-1'), '2027-08-01');
  assert.equal(parseDate('besok'), null);
  assert.equal(parseDate(''), null);
});

test('formatDateID gives short Indonesian uppercase date', () => {
  assert.equal(formatDateID('2027-08-21'), '21 AGU 2027');
  assert.equal(formatDateID('2027-01-03'), '3 JAN 2027');
});

test('eventStatus', () => {
  const today = '2027-05-01';
  assert.equal(eventStatus({ tanggal: '2027-06-01', status: 'Buka' }, today), 'BUKA');
  assert.equal(eventStatus({ tanggal: '2027-06-01', status: 'penuh' }, today), 'PENUH');
  assert.equal(eventStatus({ tanggal: '2027-04-01', status: 'Buka' }, today), 'SELESAI');
  assert.equal(eventStatus({ tanggal: '2027-06-01', status: 'Tutup' }, today), 'TUTUP');
  assert.equal(eventStatus({ tanggal: '2027-05-01', status: '' }, today), 'BUKA');
});

test('upcomingEvents drops past/closed/undated and sorts by date', () => {
  const today = '2027-05-01';
  const evs = [
    { id: 'c', tanggal: '2027-09-01', status: 'Buka' },
    { id: 'a', tanggal: '2027-04-01', status: 'Buka' },
    { id: 'b', tanggal: '2027-06-01', status: 'Penuh' },
    { id: 'd', tanggal: '2027-07-01', status: 'Tutup' },
    { id: 'e', tanggal: 'nanti', status: 'Buka' },
  ];
  assert.deepEqual(upcomingEvents(evs, today).map(e => e.id), ['b', 'c']);
});

test('driveImage converts Drive links and leaves others', () => {
  const id = '1AbC_d-EF';
  const out = `https://drive.google.com/thumbnail?id=${id}&sz=w1600`;
  assert.equal(driveImage(`https://drive.google.com/file/d/${id}/view?usp=sharing`), out);
  assert.equal(driveImage(`https://drive.google.com/open?id=${id}`), out);
  assert.equal(driveImage(`https://drive.google.com/uc?export=view&id=${id}`), out);
  assert.equal(driveImage(`https://drive.google.com/file/d/${id}/view`, 800), `https://drive.google.com/thumbnail?id=${id}&sz=w800`);
  assert.equal(driveImage('assets/img/a.jpg'), 'assets/img/a.jpg');
  assert.equal(driveImage(''), '');
  assert.equal(driveImage(undefined), '');
});

test('normalizePhone', () => {
  assert.equal(normalizePhone('0812-3456 7890'), '6281234567890');
  assert.equal(normalizePhone('+62 812 3456 7890'), '6281234567890');
  assert.equal(normalizePhone('6281234567890'), '6281234567890');
  assert.equal(normalizePhone('81234567890'), '6281234567890');
  assert.equal(normalizePhone('0812abc'), null);
  assert.equal(normalizePhone('08123'), null);
  assert.equal(normalizePhone(''), null);
});

test('validateRegistration', () => {
  const ok = { nama: 'Rina', wa: '081234567890', gender: 'Perempuan', kaos: '' };
  assert.deepEqual(validateRegistration(ok, { adaKaos: false }), {});
  const errs = validateRegistration({ nama: ' ', wa: '123', gender: '', kaos: '' }, { adaKaos: true });
  assert.deepEqual(Object.keys(errs).sort(), ['gender', 'kaos', 'nama', 'wa']);
});

test('buildWaLink encodes a readable message to normalized admin', () => {
  const ev = { nama: 'Night Walk Fest', tanggal: '2027-08-21' };
  const url = buildWaLink('0812-1111-2222', ev, {
    nama: 'Rina', wa: '0813 3333 4444', gender: 'Perempuan', kaos: 'M', catatan: '',
  });
  assert.ok(url.startsWith('https://wa.me/6281211112222?text='));
  const text = decodeURIComponent(url.split('text=')[1]);
  assert.match(text, /Acara: Night Walk Fest \(21 AGU 2027\)/);
  assert.match(text, /Nama: Rina/);
  assert.match(text, /No WA: 6281333334444/);
  assert.match(text, /Ukuran kaos: M/);
  assert.doesNotMatch(text, /Catatan/);
});

test('splitLines membagi nama jadi baris seimbang', () => {
  assert.deepEqual(splitLines('Extreme Walk', 14), ['Extreme Walk']);
  assert.deepEqual(splitLines('Sumedang Night Walk Fest', 14), ['Sumedang Night', 'Walk Fest']);
  assert.deepEqual(splitLines('Sumedang Night Walk Fest', 30), ['Sumedang Night Walk Fest']);
  assert.deepEqual(splitLines('Superpanjangsekalinamanya', 14), ['Superpanjangsekalinamanya']);
  assert.deepEqual(splitLines('', 14), ['']);
});

test('nextSaturday memakai waktu WIB', () => {
  // Selasa 22 Des 2026 12.00 WIB -> Sabtu 26 Des 06.00 WIB
  assert.equal(nextSaturday('06.00', new Date('2026-12-22T05:00:00Z')).toISOString(), '2026-12-25T23:00:00.000Z');
  // Sabtu 05.59 WIB -> hari ini; Sabtu 06.00 WIB -> minggu depan
  assert.equal(nextSaturday('06.00', new Date('2026-12-25T22:59:00Z')).toISOString(), '2026-12-25T23:00:00.000Z');
  assert.equal(nextSaturday('06.00', new Date('2026-12-25T23:00:00Z')).toISOString(), '2027-01-01T23:00:00.000Z');
  // Format jam lain / tidak valid
  assert.equal(nextSaturday('5:30 WIB', new Date('2026-12-22T05:00:00Z')).toISOString(), '2026-12-25T22:30:00.000Z');
  assert.equal(nextSaturday('pagi', new Date('2026-12-22T05:00:00Z')), null);
});

test('seasonYear: Desember sudah dihitung musim tahun depan', () => {
  assert.equal(seasonYear(new Date('2026-12-22T05:00:00Z')), 2027);
  assert.equal(seasonYear(new Date('2027-03-01T05:00:00Z')), 2027);
});
