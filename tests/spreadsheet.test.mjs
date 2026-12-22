import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { bacaFormulir, susunJawaban } from '../js/formulir.js';
import { fallbackEvents, fallbackFormulir } from '../js/fallback.js';

const ev = fallbackEvents.find(e => !e.contoh);
const soal = bacaFormulir(fallbackFormulir, ev.id);
const cari = x => soal.find(q => q.judul.toLowerCase().includes(x)).id;
const isi = { [cari('nama lengkap sesuai')]: 'Rina', [cari('no whatsapp')]: '081234567890', [cari('usia')]: '27', [cari('kota')]: 'Sumedang', [cari('alamat')]: 'Jl. Contoh 1',
  [cari('darurat: nama')]: 'Budi', [cari('darurat: nomor')]: '081298765432', [cari('darurat: hub')]: 'Kakak', [cari('20 km')]: 'Belum Pernah', [cari('self-supp')]: 'Ya', [cari('berhenti')]: 'Ya', [cari('sadar')]: 'Setuju',
  [cari('jersey')]: [['L', 2], ['2XL', 1]] };
const BUKTI = soal.find(q => q.jenis === 'berkas').judul;
const kiriman = (x = {}) => ({ kode: 'SW-ABC23', acara: ev.id, jawaban: susunJawaban(soal, isi), berkas: [[BUKTI, { tipe: 'image/jpeg', isi: Buffer.from('foto').toString('base64') }]], ...x });

// Judul persis seperti di Google Form panitia, termasuk salah ketiknya.
const SOAL = [['TEXT', 'Nama Lengkap Sesuai KTP'], ['TEXT', 'No WhatsApp'], ['TEXT', 'Usia'], ['TEXT', 'Kota/Kabupaten'], ['PARAGRAPH_TEXT', 'Alamat Tinggal Lengkap'],
  ['TEXT', 'Kontak Daruat (nama lengkap - nomor WA - hubungan)'], ['TEXT', 'Tuliskan Riwayat Penyakit Kronis Selama 1 Tahun Terakhir (jika ada)'],
  ['MULTIPLE_CHOICE', 'Apakah Anda pernah mengikuti aktivitas jalan kaki/lari jarak jauh sebelumnya (dengan jarak minimal 20 KM)  ?', ['Pernah', 'Belum Pernah']],
  ['MULTIPLE_CHOICE', 'Apakah Anda memahami bahwa ini adalah event self-supported?', ['Ya', 'Belum']],
  ['MULTIPLE_CHOICE', 'Jika diminta berhenti oleh panitia karena kondisi tidak memungkinkan, apakah Anda bersedia?', ['Ya', 'Tidak']],
  ['MULTIPLE_CHOICE', 'Saya menyatakan bahwa: saya mengikuti kegiatan ini secara sadar,  memahami risiko yang ada, dan siap bertanggung jawab atas diri saya sendiri', ['Setuju', 'Tidak']],
  ['IMAGE', 'PO READY'], ['CHECKBOX', 'SIZE JERY (khusus yang pesan)', ['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL']], ['FILE_UPLOAD', 'Upload Bukti Transfer HTM']];

const tabel = (kolom, baris) => [kolom, ...baris.map(b => kolom.map(k => b[k] ?? ''))];
function dunia({ gagalKirim = false, acara = {}, googleForm = 'https://docs.google.com/forms/d/F1/edit' } = {}) {
  const w = { berkas: [], jawaban: [], prop: {}, cache: {}, soal: SOAL.map(s => [...s]) };
  const tab = {
    Acara: tabel(['id', 'nama', 'tanggal', 'biaya', 'status', 'google_form'], [{ ...ev, google_form: googleForm, ...acara }]),
    Formulir: tabel(['acara', 'pertanyaan', 'jenis', 'wajib', 'pilihan', 'harga', 'keterangan', 'foto'], fallbackFormulir),
    Pengaturan: [['kunci', 'nilai', 'penjelasan'], ['wa_admin_utama', '0811', 'x']], Tampilan: [['kunci', 'nilai'], ['warna_utama', '#00ff00']],
    Tanya: [['pertanyaan', 'jawaban'], ['A?', 'B']], Dokumentasi: [['foto', 'urutan']], Keuangan: [['rahasia'], ['123']],
  };
  w.tab = tab;
  const lembar = n => tab[n] && {
    getName: () => n, getLastRow: () => tab[n].length, getLastColumn: () => tab[n][0]?.length || 0, setFrozenRows() {},
    getDataRange: () => ({ getDisplayValues: () => tab[n].map(r => r.map(String)) }),
    getRange: (b, k, nb = 1, nk = 1) => { const r = {
      getDisplayValues: () => Array.from({ length: nb }, (_, i) => Array.from({ length: nk }, (_, j) => String(tab[n][b - 1 + i]?.[k - 1 + j] ?? ''))),
      setNumberFormat: () => r, setFontWeight: () => r,
      setValues: v => { v.forEach((x, i) => x.forEach((y, j) => { (tab[n][b - 1 + i] ??= [])[k - 1 + j] = y; })); return r; }, setValue: v => r.setValues([[v]]) }; return r; },
  };
  const item = s => {
    const as = { createResponse: v => { if (s[2]) for (const x of [v].flat()) assert.ok(s[2].includes(x), `${x} bukan pilihan ${s[1]}`); return { judul: s[1], v }; }, getChoices: () => s[2].map(x => ({ getValue: () => x })) };
    return { getTitle: () => s[1], getType: () => s[0], asTextItem: () => as, asParagraphTextItem: () => as, asMultipleChoiceItem: () => as, asCheckboxItem: () => as, asListItem: () => as };
  };
  const form = {
    getItems: () => w.soal.map(item),
    addParagraphTextItem: () => { const s = ['PARAGRAPH_TEXT', '']; w.soal.push(s); const r = { setTitle: t => { s[1] = t; return r; }, setHelpText: () => r, setRequired: () => r }; return r; },
    createResponse: () => { const x = []; const r = { withItemResponse: y => { x.push(y); return r; }, submit: () => { if (gagalKirim) throw new Error('pertanyaan wajib'); w.jawaban.push(x); } }; return r; },
  };
  const folder = { createFile: b => { w.berkas.push(b); return { getUrl: () => 'https://drive.google.com/file/d/X/view' }; }, getId: () => 'D1' };
  const buku = { getSheetByName: n => lembar(n) || null, insertSheet: n => { tab[n] = []; return lembar(n); }, getName: () => 'Sheet', toast() {} };
  const ctx = vm.createContext({
    console: { log() {}, error() {} },
    SpreadsheetApp: { getActive: () => buku },
    FormApp: { openByUrl: u => { assert.match(u, /forms/); return form; }, ItemType: Object.fromEntries(SOAL.map(s => [s[0], s[0]])) },
    DriveApp: { createFolder: () => folder, getFolderById: () => folder },
    CacheService: { getScriptCache: () => ({ get: k => w.cache[k] ?? null, put: (k, v) => { w.cache[k] = v; }, remove: k => { delete w.cache[k]; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => w.prop[k] ?? null, setProperty: (k, v) => { w.prop[k] = v; } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    Utilities: { base64Decode: s => Buffer.from(s, 'base64'), newBlob: (b, tipe, nama) => ({ b, tipe, nama }), formatDate: () => w.hari || '2026-12-22' },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => ({ setMimeType: () => t }) },
  });
  vm.runInContext(readFileSync(new URL('../spreadsheet/Kode.gs', import.meta.url), 'utf8'), ctx);
  w.siapkan = () => ctx.siapkan();
  w.isi = () => JSON.parse(ctx.doGet({}));
  w.kirim = o => JSON.parse(ctx.doPost({ postData: { contents: typeof o === 'string' ? o : JSON.stringify(o) } }));
  w.peserta = () => { const [k, ...b] = tab.Peserta || [[]]; return b.map(r => Object.fromEntries(k.map((x, i) => [x, r[i] ?? '']))); };
  return w;
}

test('isi website keluar, data peserta dan kolom rahasia tidak', () => {
  const w = dunia(); w.siapkan(); w.kirim(kiriman());
  const d = w.isi(), teks = JSON.stringify(d);
  assert.equal(d.ok, true);
  assert.equal(d.acara[0].nama, ev.nama);
  assert.equal(d.pengaturan.wa_admin_utama, '0811');
  assert.equal(d.pengaturan.warna_utama, '#00ff00');
  assert.ok(d.formulir.length > 10 && d.tanya.length === 1);
  for (const x of ['Rina', '6281234567890', 'SW-ABC23', 'google_form', 'forms/d/F1', 'rahasia', 'drive.google.com/file']) assert.ok(!teks.includes(x), x);
});

test('pendaftaran masuk ke tab Peserta: satu kolom per pertanyaan, total dihitung sendiri', () => {
  const w = dunia({ googleForm: '' }); w.siapkan();
  assert.deepEqual(w.kirim(kiriman()), { ok: true, kode: 'SW-ABC23', total: 'Rp410.000' });
  const p = w.peserta()[0];
  assert.deepEqual([p.kode, p.acara, p.nama, p.wa, p.total, p.google_form], ['SW-ABC23', ev.nama, 'Rina', '6281234567890', 'Rp410.000', '']);
  assert.equal(p.status_bayar, 'Belum dicek');
  assert.equal(p[soal.find(q => q.jenis === 'pesanan').judul], 'L ×2, 2XL ×1');
  assert.equal(p[BUKTI], 'https://drive.google.com/file/d/X/view');
  assert.equal(w.berkas[0].nama, 'SW-ABC23 Rina.jpg');
  assert.equal(w.jawaban.length, 0);
});

test('pertanyaan baru di tab Formulir otomatis mendapat kolom baru', () => {
  const w = dunia({ googleForm: '' }); w.kirim(kiriman());
  w.tab.Formulir.push([ev.id, 'Golongan', 'Pilihan', 'ya', 'A\nB', '', '', '']);
  assert.match(w.kirim(kiriman({ kode: 'SW-ABC24' })).pesan, /Golongan/);
  const ok = kiriman({ kode: 'SW-ABC24' }); ok.jawaban.push(['Golongan', 'B']);
  assert.equal(w.kirim(ok).ok, true);
  assert.deepEqual(w.peserta().map(p => p.Golongan), ['', 'B']);
});

test('kiriman ulang tidak dobel; kiriman salah ditolak dengan alasannya', () => {
  const w = dunia(); w.kirim(kiriman());
  assert.equal(w.kirim(kiriman()).ok, true);
  assert.deepEqual([w.peserta().length, w.berkas.length, w.jawaban.length], [1, 1, 1]);
  const k = x => kiriman({ kode: 'SW-ABC29', ...x });
  const ubah = (judul, v) => k({ jawaban: kiriman().jawaban.map(([j, x]) => (j.toLowerCase().includes(judul.toLowerCase()) ? [j, v] : [j, x])) });
  for (const x of ['bukan json', 'null', k({ kode: 'x' }), k({ acara: 'tidak-ada' }), k({ jawaban: [] }), k({ jawaban: null }), k({ berkas: [] }), k({ berkas: [[BUKTI, { tipe: 'text/html', isi: 'eA==' }]] }),
    ubah('No WhatsApp', 'abc'), ubah('Jersey', [['S', -3]]), ubah('Jersey', [['XXS', 1]]), ubah('secara sadar', 'Mungkin')]) assert.equal(w.kirim(x).ok, false, JSON.stringify(x).slice(0, 90));
  assert.equal(w.peserta().length, 1);
});

test('acara penuh, tutup, atau sudah lewat tidak menerima pendaftaran', () => {
  for (const acara of [{ status: 'Penuh' }, { status: 'Tutup' }, { tanggal: '21/12/2026' }]) {
    const r = dunia({ acara }).kirim(kiriman());
    assert.deepEqual([r.ok, r.tampil], [false, true]);
  }
});

test('diteruskan ke Google Form panitia dengan pertanyaan yang tepat', () => {
  const w = dunia(); w.siapkan(); w.siapkan();
  assert.equal(w.soal.length, SOAL.length + 1, 'pertanyaan tambahan dibuat sekali saja');
  w.kirim(kiriman());
  const j = Object.fromEntries(w.jawaban[0].map(x => [x.judul, x.v]));
  assert.equal(j['Nama Lengkap Sesuai KTP'], 'Rina');
  assert.equal(j['No WhatsApp'], '6281234567890');
  assert.equal(j['Alamat Tinggal Lengkap'], 'Jl. Contoh 1');
  assert.equal(j[SOAL[5][1]], 'Budi - 6281298765432 - Kakak');
  assert.deepEqual([7, 8, 9, 10].map(i => j[SOAL[i][1]]), ['Belum Pernah', 'Ya', 'Ya', 'Setuju']);
  assert.equal([...j[SOAL[12][1]]].join(), 'L,2XL');
  for (const x of ['SW-ABC23', 'L ×2, 2XL ×1', 'Rp410.000', 'https://drive.google.com/']) assert.ok(w.jawaban[0].at(-1).v.includes(x), x);
  assert.equal(w.peserta()[0].google_form, 'Masuk');
});

test('Google Form menolak: peserta tetap tersimpan, rumus dijinakkan', () => {
  const w = dunia({ gagalKirim: true });
  const k = kiriman(); k.jawaban[0][1] = '=RUMUS()';
  assert.equal(w.kirim(k).ok, true);
  assert.equal(w.peserta()[0].nama, "'=RUMUS()");
  assert.match(w.peserta()[0].google_form, /GAGAL.*pertanyaan wajib/);
});
