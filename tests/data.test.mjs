import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import {
  sudahMulai, parseDate, formatDateID, eventStatus, upcomingEvents, driveImage, normalizePhone, splitLines, nextSaturday, tahunIni, parseKoordinat, lokasiAcara,
  parseDaftar, parseSusunan, estimasi, hariLagi, formatTanggalPanjang, calendarUrl, buildAskLink, jumlahKolom, namaBarang, acaraUtama, jamJakarta, parseTanya,
  fotoAcara,
} from '../js/data.js';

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
  assert.equal(driveImage('assets/demo/gang.webp', 800), 'assets/demo/kecil/gang.webp', 'foto demo juga punya ukuran kecil');
  assert.equal(driveImage('assets/demo/gang.webp', 900), 'assets/demo/gang.webp');
  assert.equal(driveImage('assets/demo/gang.webp', 1800), 'assets/demo/gang.webp');
  assert.equal(driveImage('assets/demo/gang.webp', 2560), 'assets/demo/besar/gang.webp', 'dan ukuran besar untuk layar komputer');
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

test('tahunIni: menurut waktu Indonesia', () => {
  assert.equal(tahunIni(new Date('2026-12-22T05:00:00Z')), 2026);
  assert.equal(tahunIni(new Date('2026-12-31T18:00:00Z')), 2027);
});

test('parseKoordinat: angka biasa dan link Google Maps panjang', () => {
  const alun = { lat: -6.8597, lon: 107.92074 };
  assert.deepEqual(parseKoordinat('-6.8597, 107.92074'), alun);
  assert.deepEqual(parseKoordinat('https://www.google.com/maps/@-6.8597,107.92074,17z'), alun);
  // !3d!4d = letak tempatnya, lebih tepat daripada @ (tengah layar)
  assert.deepEqual(parseKoordinat('https://www.google.com/maps/place/X/@-6.1,107.1,17z/data=!3m1!3d-6.8597!4d107.92074'), alun);
  assert.deepEqual(parseKoordinat('https://maps.google.com/?q=-6.8597,107.92074'), alun);
  assert.equal(parseKoordinat('https://maps.app.goo.gl/abc123'), null);
  assert.equal(parseKoordinat('Alun-alun'), null);
  assert.equal(parseKoordinat('-96.8, 107.9'), null);
  assert.equal(parseKoordinat(undefined), null);
});

test('lokasiAcara: koordinat, lalu link, lalu nama tempat yang dikenal', () => {
  const tempat = [{ cari: 'gedung negara', lat: 1, lon: 2 }];
  assert.deepEqual(lokasiAcara({ koordinat: '-6.5,107.5', titik_kumpul: 'Gedung Negara' }, tempat), { lat: -6.5, lon: 107.5 });
  assert.deepEqual(lokasiAcara({ link_maps: 'https://maps.google.com/?q=-6.6,107.6', titik_kumpul: 'Gedung Negara' }, tempat), { lat: -6.6, lon: 107.6 });
  assert.deepEqual(lokasiAcara({ titik_kumpul: 'GEDUNG NEGARA Sumedang' }, tempat), { lat: 1, lon: 2 });
  assert.equal(lokasiAcara({ titik_kumpul: '0 KM Sumedang' }, tempat), null);
  assert.equal(lokasiAcara({}, tempat), null);
});

test('parseDaftar dan parseSusunan: pisah baris baru atau garis tegak', () => {
  assert.deepEqual(parseDaftar('Air minum | Topi\nJas hujan\n\n'), ['Air minum', 'Topi', 'Jas hujan']);
  assert.deepEqual(parseDaftar(undefined), []);
  assert.deepEqual(parseSusunan('05.30 Registrasi ulang | 6:00 - Start\nHiburan'), [
    { jam: '05.30', isi: 'Registrasi ulang' }, { jam: '06.00', isi: 'Start' }, { jam: '', isi: 'Hiburan' },
  ]);
});

test('estimasi langkah dan waktu dari jarak', () => {
  assert.deepEqual(estimasi('7K'), { langkah: 9300, waktu: '1 jam 25 menit' });
  assert.deepEqual(estimasi('7,5 km'), { langkah: 10000, waktu: '1 jam 30 menit' });
  assert.deepEqual(estimasi('45K'), { langkah: 60000, waktu: '9–12 jam' });
  assert.deepEqual(estimasi('3K'), { langkah: 4000, waktu: '35 menit' });
  assert.equal(estimasi('jauh'), null);
  assert.equal(estimasi(''), null);
});

test('hariLagi dan formatTanggalPanjang', () => {
  assert.equal(hariLagi('2027-04-24', '2026-12-22'), 123);
  assert.equal(hariLagi('2026-12-22', '2026-12-22'), 0);
  assert.equal(hariLagi('2026-12-21', '2026-12-22'), null);
  assert.equal(hariLagi('segera', '2026-12-22'), null);
  assert.equal(formatTanggalPanjang('2027-04-24'), 'Sabtu, 24 April 2027');
  assert.equal(formatTanggalPanjang('segera'), 'segera');
});

const isiKalender = ev => decodeURIComponent(calendarUrl(ev).replace('data:text/calendar;charset=utf-8,', ''));

test('calendarUrl: berkas kalender dengan waktu WIB dan perkiraan selesai, tanpa link keluar', () => {
  const s = isiKalender({ id: 'hut', nama: 'Hari Jadi, Walk', tanggal: '2027-04-24', jam: '06.00', jarak: '7K', titik_kumpul: 'Gedung Negara', deskripsi: 'Satu;\ndua' });
  assert.ok(s.startsWith('BEGIN:VCALENDAR\r\n') && s.endsWith('END:VCALENDAR\r\n'));
  for (const x of ['SUMMARY:Hari Jadi\\, Walk', 'DTSTART;TZID=Asia/Jakarta:20270424T060000', 'DTEND;TZID=Asia/Jakarta:20270424T090000', 'LOCATION:Gedung Negara', 'DESCRIPTION:Satu\\;\\ndua', 'TZOFFSETTO:+0700']) assert.ok(s.includes(`\r\n${x}\r\n`), x);
  assert.match(s, /\r\nUID:hut@sumedang-walkers\r\n/);
  assert.match(s, /\r\nDTSTAMP:\d{8}T\d{6}Z\r\n/);
  assert.ok(!/https?:/.test(s));
  // lewat tengah malam, dan jarak panjang
  const m = isiKalender({ nama: 'A', tanggal: '2027-12-31', jam: '22.00', jarak: '45K' });
  assert.match(m, /DTSTART;TZID=Asia\/Jakarta:20271231T220000\r\nDTEND;TZID=Asia\/Jakarta:20280101T070000/);
  // tanpa jam: seharian
  assert.match(isiKalender({ nama: 'A', tanggal: '2027-12-31' }), /DTSTART;VALUE=DATE:20271231\r\nDTEND;VALUE=DATE:20280101/);
  assert.equal(calendarUrl({ nama: 'A', tanggal: 'segera' }), '');
});

test('buildAskLink', () => {
  const url = buildAskLink('0812-1111-2222', { nama: 'Extreme Walk', tanggal: '2027-06-12' });
  assert.ok(url.startsWith('https://wa.me/6281211112222?text='));
  assert.match(decodeURIComponent(url), /mau tanya tentang Extreme Walk \(12 JUN 2027\)/);
  assert.equal(buildAskLink('', { nama: 'X' }), '');
});

test('eventStatus: pendaftaran tertutup setelah tutup_daftar, tapi acaranya tetap tampil', () => {
  const e = { nama: 'A', tanggal: '2027-01-02', status: 'Buka', tutup_daftar: '28/12/2026' };
  assert.equal(eventStatus(e, '2026-12-28'), 'BUKA');
  assert.equal(eventStatus(e, '2026-12-29'), 'DITUTUP');
  assert.equal(eventStatus(e, '2027-01-03'), 'SELESAI');
  assert.equal(upcomingEvents([e], '2026-12-29').length, 1);
});

test('jumlahKolom: tidak ada kotak yang sendirian di baris terakhir', () => {
  assert.equal(jumlahKolom(9, [4, 5, 3]), 3);
  assert.equal(jumlahKolom(10, [4, 5, 3]), 5);
  assert.equal(jumlahKolom(8, [4, 5, 3]), 4);
  assert.equal(jumlahKolom(7, [4, 5, 3]), 4);
});

test('namaBarang: label pendek untuk pesanan', () => {
  assert.equal(namaBarang('Size jersey official event (khusus yang pesan)'), 'Jersey');
  assert.equal(namaBarang('Topi rimba (opsional)'), 'Topi rimba');
});

test('acaraUtama: acara asli terdekat didahulukan dari contoh', () => {
  const a = { id: 'a', contoh: 'ya' }, b = { id: 'b' };
  assert.equal(acaraUtama([a, b]), b);
  assert.equal(acaraUtama([a]), a);
  assert.equal(acaraUtama([]), undefined);
});

test('pendaftaran tertutup sendiri saat acaranya mulai', () => {
  const e = { tanggal: '2027-01-02', jam: '05.30', status: 'Buka' };
  assert.equal(eventStatus(e, '2027-01-02', '05:29'), 'BUKA');
  assert.equal(eventStatus(e, '2027-01-02', '05:30'), 'DITUTUP');
  assert.equal(eventStatus({ ...e, status: 'Penuh' }, '2027-01-02', '14:00'), 'DITUTUP');
  assert.equal(eventStatus(e, '2027-01-01', '23:00'), 'BUKA');
  assert.equal(eventStatus({ ...e, jam: '' }, '2027-01-02', '23:00'), 'BUKA', 'tanpa jam: terbuka sampai hari itu habis');
  assert.equal(jamJakarta(new Date('2027-01-01T17:05:00Z')), '00:05');
});

test('sudahMulai: hanya sejak jam acaranya, atau hari berikutnya', () => {
  const e = { tanggal: '2027-01-02', jam: '05.30', status: 'Buka' };
  assert.equal(sudahMulai(e, '2027-01-02', '05:29'), false);
  assert.equal(sudahMulai(e, '2027-01-02', '05:30'), true);
  assert.equal(sudahMulai(e, '2027-01-03', '00:01'), true);
  assert.equal(sudahMulai({ ...e, tutup_daftar: '2026-12-30' }, '2026-12-31', '10:00'), false, 'pendaftaran tutup, acaranya belum mulai');
  assert.equal(sudahMulai({ ...e, jam: '' }, '2027-01-02', '23:00'), false);
  assert.equal(sudahMulai({ ...e, tanggal: '' }, '2027-01-02', '23:00'), false);
});

test('tanya jawab: khusus acara terpisah dari beranda, yang belum dijawab tidak tampil', () => {
  const semua = parseTanya([{ pertanyaan: 'A', jawaban: '1' }, { pertanyaan: 'B', jawaban: '2', acara: 'lari' }, { pertanyaan: 'C', jawaban: ' ', acara: 'lari' }, { pertanyaan: 'D', acara: 'lari' }]);
  assert.deepEqual(semua, [{ t: 'A', j: '1', acara: '' }, { t: 'B', j: '2', acara: 'lari' }]);
});

test('fotoAcara: HP mengunduh foto Drive yang lebih kecil, foto lain apa adanya', () => {
  const foto = 'https://drive.google.com/file/d/abc_DEF-123456789012345/view';
  assert.match(fotoAcara({ foto }, true), /sz=w1200$/);
  assert.match(fotoAcara({ foto }, false), /sz=w2560$/, 'layar komputer besar dan layar tajam butuh lebih dari 1800');
  assert.equal(fotoAcara({ foto: 'assets/a.webp' }, true), 'assets/a.webp');
  assert.equal(fotoAcara({}, true), '');
});

test('setiap foto demo punya ukuran kecil dan besar', () => {
  const ada = f => readdirSync(new URL(`../assets/demo/${f}`, import.meta.url)).filter(x => x.endsWith('.webp')).sort();
  assert.deepEqual(ada('kecil'), ada(''));
  assert.deepEqual(ada('besar'), ada(''));
});
