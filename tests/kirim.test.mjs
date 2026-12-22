import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { totalBayar, rincianJersey, jawabanFormulir, cekBukti, parsePertanyaan } from '../js/data.js';
import { fallbackEvents } from '../js/fallback.js';

const ev = fallbackEvents.find(e => e.id === 'jalan-panjang-eiger-2027');
const data = { kode: 'SW-ABC23', nama: 'Rina', wa: '081234567890', usia: '27', darurat_nama: 'Budi', darurat_wa: '081298765432', darurat_hub: 'Kakak',
  q0: 'Sumedang', q1: 'Jl. Contoh 1', q2: '', q3: 'Belum Pernah', q4: 'Ya', q5: 'Ya', q6: 'Setuju', jersey: 'L ×2, 2XL ×1' };

test('jersey boleh lebih dari satu, total ikut dihitung', () => {
  assert.equal(rincianJersey([['S', 0], ['L', 2], ['2XL', 1]]), 'L ×2, 2XL ×1');
  assert.equal(rincianJersey([['S', 0]]), '');
  assert.equal(totalBayar(ev, 'L ×2, 2XL ×1'), 'Rp410.000');
});

test('cekBukti: wajib, hanya foto atau PDF, paling besar 5 MB', () => {
  assert.match(cekBukti(null), /Unggah/);
  assert.equal(cekBukti({ type: 'image/jpeg', size: 9e6 }), '', 'foto besar dikecilkan dulu');
  assert.equal(cekBukti({ type: 'application/pdf', size: 1e6 }), '');
  assert.match(cekBukti({ type: 'application/pdf', size: 6e6 }), /5 MB/);
  assert.match(cekBukti({ type: 'text/html', size: 10 }), /foto atau PDF/);
});

test('jawabanFormulir memuat semua jawaban yang terisi', () => {
  const j = jawabanFormulir(ev, data);
  assert.deepEqual(j[0], ['Nama lengkap sesuai KTP', 'Rina']);
  assert.ok(j.some(([t, v]) => /Kontak darurat/.test(t) && v === 'Budi - 6281298765432 - Kakak'));
  assert.ok(j.some(([t, v]) => /Size jersey/.test(t) && Array.isArray(v) && v.join() === 'L,2XL'));
  assert.ok(!j.some(([t]) => /Riwayat/.test(t)));
});

// ---- Skrip penerima, dengan tiruan layanan Google. Judulnya persis seperti di Google Form panitia, termasuk salah ketiknya.
const SOAL = [['TEXT', 'Nama Lengkap Sesuai KTP', 1], ['TEXT', 'No WhatsApp', 1], ['TEXT', 'Usia', 1], ['TEXT', 'Kota/Kabupaten', 1], ['PARAGRAPH_TEXT', 'Alamat Tinggal Lengkap', 1],
  ['TEXT', 'Kontak Daruat (nama lengkap - nomor WA - hubungan)', 1], ['TEXT', 'Tuliskan Riwayat Penyakit Kronis Selama 1 Tahun Terakhir (jika ada)', 0],
  ['MULTIPLE_CHOICE', 'Apakah Anda pernah mengikuti aktivitas jalan kaki/lari jarak jauh sebelumnya (dengan jarak minimal 20 KM)  ?', 1, ['Pernah', 'Belum Pernah']],
  ['MULTIPLE_CHOICE', 'Apakah Anda memahami bahwa ini adalah event self-supported?', 1, ['Ya', 'Belum']],
  ['MULTIPLE_CHOICE', 'Jika diminta berhenti oleh panitia karena kondisi tidak memungkinkan, apakah Anda bersedia?', 1, ['Ya', 'Tidak']],
  ['MULTIPLE_CHOICE', 'Saya menyatakan bahwa: saya mengikuti kegiatan ini secara sadar,  memahami risiko yang ada, dan siap bertanggung jawab atas diri saya sendiri', 1, ['Setuju', 'Tidak']],
  ['IMAGE', 'PO READY', 0], ['CHECKBOX', 'SIZE JERY (khusus yang pesan)', 0, ['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL']], ['FILE_UPLOAD', 'Upload Bukti Transfer HTM', 0]];

function dunia({ gagalKirim = false } = {}) {
  const w = { berkas: [], baris: [], jawaban: [], prop: {}, soal: SOAL.map(s => [...s]) };
  const item = s => {
    const as = { createResponse: v => { if (s[3]) for (const x of [v].flat()) assert.ok(s[3].includes(x), `${x} bukan pilihan ${s[1]}`); return { judul: s[1], v }; }, getChoices: () => s[3].map(x => ({ getValue: () => x })) };
    return { getTitle: () => s[1], getType: () => s[0], asTextItem: () => as, asParagraphTextItem: () => as, asMultipleChoiceItem: () => as, asCheckboxItem: () => as, asListItem: () => as };
  };
  const form = {
    getId: () => 'F1', getTitle: () => 'JALAN PANJANG EIGER', getItems: () => w.soal.map(item),
    addParagraphTextItem: () => { const s = ['PARAGRAPH_TEXT', '', 0]; w.soal.push(s); const r = { setTitle: t => { s[1] = t; return r; }, setHelpText: () => r, setRequired: () => r }; return r; },
    createResponse: () => { const isi = []; const r = { withItemResponse: x => { isi.push(x); return r; }, submit: () => { if (gagalKirim) throw new Error('pertanyaan wajib'); w.jawaban.push(isi); } }; return r; },
  };
  const tab = { appendRow: r => w.baris.push([...r]), getLastRow: () => w.baris.length, setFrozenRows() {}, getMaxRows: () => 1000,
    getRange: (b, k) => ({ setNumberFormat() { return this; }, setValue: v => { w.baris[b - 1][k - 1] = v; }, createTextFinder: t => ({ matchEntireCell: () => ({ findNext: () => (w.baris.some(x => x[1] === t) ? {} : null) }) }) }) };
  const folder = { createFile: b => { w.berkas.push(b); return { getUrl: () => 'https://drive.google.com/file/d/X/view' }; }, getId: () => 'D1' };
  const ctx = vm.createContext({
    console: { log() {} },
    FormApp: { getActiveForm: () => form, openById: () => form, ItemType: Object.fromEntries(SOAL.map(s => [s[0], s[0]])) },
    SpreadsheetApp: { create: () => ({ getId: () => 'S1', getUrl: () => 'u', getSheets: () => [tab] }), openById: () => ({ getSheets: () => [tab] }) },
    DriveApp: { createFolder: () => folder, getFolderById: () => folder },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => w.prop[k] ?? null, setProperty: (k, v) => { w.prop[k] = v; } }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    Utilities: { base64Decode: s => Buffer.from(s, 'base64'), newBlob: (b, tipe, nama) => ({ b, tipe, nama }) },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => ({ setMimeType: () => t }) },
  });
  vm.runInContext(readFileSync(new URL('../rekap/Formulir.gs', import.meta.url), 'utf8'), ctx);
  w.pasang = () => ctx.pasang();
  w.kirim = o => JSON.parse(ctx.doPost({ postData: { contents: typeof o === 'string' ? o : JSON.stringify(o) } }));
  return w;
}
const kiriman = (x = {}) => ({ kode: data.kode, nama: data.nama, wa: '6281234567890', isian: jawabanFormulir(ev, data), jersey: data.jersey, total: 'Rp410.000', bukti: { tipe: 'image/jpeg', isi: Buffer.from('foto').toString('base64') }, ...x });

test('skrip: semua jawaban masuk ke pertanyaan yang tepat di Google Form', () => {
  const w = dunia(); w.pasang(); w.pasang();
  assert.equal(w.soal.length, SOAL.length + 1, 'pertanyaan tambahan dibuat sekali saja');
  assert.deepEqual(w.kirim(kiriman()), { ok: true, kode: 'SW-ABC23' });
  const j = Object.fromEntries(w.jawaban[0].map(x => [x.judul, x.v]));
  assert.equal(j['Nama Lengkap Sesuai KTP'], 'Rina');
  assert.equal(j['No WhatsApp'], '6281234567890');
  assert.equal(j['Alamat Tinggal Lengkap'], 'Jl. Contoh 1');
  assert.equal(j[SOAL[5][1]], 'Budi - 6281298765432 - Kakak');
  assert.deepEqual([j[SOAL[7][1]], j[SOAL[8][1]], j[SOAL[9][1]], j[SOAL[10][1]]], ['Belum Pernah', 'Ya', 'Ya', 'Setuju']);
  assert.equal([...j[SOAL[12][1]]].join(), 'L,2XL');
  const web = w.jawaban[0].at(-1).v;
  for (const x of ['SW-ABC23', 'L ×2, 2XL ×1', 'Rp410.000', 'https://drive.google.com/']) assert.ok(web.includes(x), x);
  assert.equal(w.berkas[0].nama, 'SW-ABC23 Rina.jpg');
  assert.equal(w.berkas[0].b.toString(), 'foto');
});

test('skrip: kiriman ulang tidak dobel, kiriman rusak ditolak', () => {
  const w = dunia(); w.pasang(); w.kirim(kiriman());
  assert.equal(w.kirim(kiriman()).ok, true);
  assert.deepEqual([w.jawaban.length, w.berkas.length], [1, 1]);
  for (const x of ['bukan json', kiriman({ kode: 'x' }), kiriman({ kode: 'SW-ABC24', nama: '' }), kiriman({ kode: 'SW-ABC25', bukti: null }), kiriman({ kode: 'SW-ABC26', bukti: { tipe: 'text/html', isi: 'eA==' } })]) assert.equal(w.kirim(x).ok, false);
  assert.equal(w.berkas.length, 1);
});

test('skrip: kalau Google Form menolak, data tetap tersimpan di Sheet cadangan', () => {
  const w = dunia({ gagalKirim: true }); w.pasang();
  assert.equal(w.kirim(kiriman({ nama: '=RUMUS()' })).ok, true);
  assert.equal(w.baris.length, 2);
  assert.ok(w.baris[1].includes("'=RUMUS()"));
  assert.match(w.baris[1].at(-1), /BELUM MASUK.*pertanyaan wajib/);
});
