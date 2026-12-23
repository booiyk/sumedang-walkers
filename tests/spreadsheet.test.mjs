import test from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import { readFileSync } from 'node:fs';
import { bacaFormulir, susunJawaban } from '../js/formulir.js';
import { fallbackEvents, fallbackFormulir } from '../js/fallback.js';

const ev = fallbackEvents.find(e => !e.contoh);
const soal = bacaFormulir(fallbackFormulir, ev.id, '2026-12-22');
const cari = x => soal.find(q => q.judul.toLowerCase().includes(x)).id;
const isi = { [cari('nama lengkap sesuai')]: 'Rina', [cari('no whatsapp')]: '081234567890', [cari('usia')]: '27', [cari('kota')]: 'Sumedang', [cari('alamat')]: 'Jl. Contoh 1',
  [cari('darurat: nama')]: 'Budi', [cari('darurat: nomor')]: '081298765432', [cari('darurat: hub')]: 'Kakak', [cari('20 km')]: 'Belum Pernah', [cari('self-supp')]: 'Ya', [cari('berhenti')]: 'Ya', [cari('sadar')]: 'Setuju',
  [cari('size jersey')]: [['L', 2], ['2XL', 1]] };
const BUKTI = soal.find(q => q.jenis === 'berkas').judul;
const kiriman = (x = {}) => ({ kode: 'SW-ABC23', acara: ev.id, jawaban: susunJawaban(soal, isi), berkas: [[BUKTI, { tipe: 'image/jpeg', isi: Buffer.from([0xff, 0xd8, 0xff, 0xe0]).toString('base64') }]], ...x });

// Peserta lain: kode, nama, dan nomornya berbeda.
const orang = (n, x = {}) => { const k = kiriman({ kode: `SW-ABC${n}`, ...x }); k.jawaban = k.jawaban.map(([j, v]) => [j, /^Nama lengkap/.test(j) ? `Peserta ${n}` : /^No WhatsApp/.test(j) ? `6281234567${100 + n}` : v]); return k; };
const jawab = (k, judul, v) => ({ ...k, jawaban: k.jawaban.map(([j, x]) => [j, j.toLowerCase().includes(judul) ? v : x]) });

// Judul persis seperti di Google Form panitia, termasuk salah ketiknya.
const SOAL = [['TEXT', 'Nama Lengkap Sesuai KTP'], ['TEXT', 'No WhatsApp'], ['TEXT', 'Usia'], ['TEXT', 'Kota/Kabupaten'], ['PARAGRAPH_TEXT', 'Alamat Tinggal Lengkap'],
  ['TEXT', 'Kontak Daruat (nama lengkap - nomor WA - hubungan)'], ['TEXT', 'Tuliskan Riwayat Penyakit Kronis Selama 1 Tahun Terakhir (jika ada)'],
  ['MULTIPLE_CHOICE', 'Apakah Anda pernah mengikuti aktivitas jalan kaki/lari jarak jauh sebelumnya (dengan jarak minimal 20 KM)  ?', ['Pernah', 'Belum Pernah']],
  ['MULTIPLE_CHOICE', 'Apakah Anda memahami bahwa ini adalah event self-supported?', ['Ya', 'Belum']],
  ['MULTIPLE_CHOICE', 'Jika diminta berhenti oleh panitia karena kondisi tidak memungkinkan, apakah Anda bersedia?', ['Ya', 'Tidak']],
  ['MULTIPLE_CHOICE', 'Saya menyatakan bahwa: saya mengikuti kegiatan ini secara sadar,  memahami risiko yang ada, dan siap bertanggung jawab atas diri saya sendiri', ['Setuju', 'Tidak']],
  ['IMAGE', 'PO READY'], ['CHECKBOX', 'SIZE JERY (khusus yang pesan)', ['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL']], ['FILE_UPLOAD', 'Upload Bukti Transfer HTM']];

const tabel = (kolom, baris) => [kolom, ...baris.map(b => kolom.map(k => b[k] ?? ''))];
function dunia({ gagalKirim = false, acara = {}, googleForm = 'https://docs.google.com/forms/d/F1/edit', email = '', gagalEmail = false } = {}) {
  const w = { email: [], berkas: [], jawaban: [], prop: {}, cache: {}, umur: {}, format: [], soal: SOAL.map(s => [...s]) };
  const tab = {
    Acara: tabel(['id', 'nama', 'tanggal', 'jam', 'biaya', 'status', 'kuota', 'google_form', 'tutup_daftar'], [{ ...ev, google_form: googleForm, ...acara }]),
    Formulir: tabel(['acara', 'pertanyaan', 'jenis', 'wajib', 'pilihan', 'harga', 'keterangan', 'foto', 'syarat', 'sampai'], fallbackFormulir),
    Pengaturan: [['kunci', 'nilai', 'penjelasan'], ['wa_admin_utama', '0811', 'x'], ['email_panitia', email, 'x']], Tampilan: [['kunci', 'nilai'], ['warna_utama', '#00ff00']],
    Tanya: [['pertanyaan', 'jawaban'], ['A?', 'B']], Dokumentasi: [['foto', 'urutan']], Keuangan: [['rahasia'], ['123']],
  };
  w.tab = tab;
  const lembar = n => tab[n] && {
    getName: () => n, getLastRow: () => tab[n].length, getLastColumn: () => tab[n][0]?.length || 0, setFrozenRows() {}, clear: () => { tab[n] = []; }, setColumnWidth() {},
    getDataRange: () => ({ getDisplayValues: () => tab[n].map(r => tab[n][0].map((_, i) => String(r[i] ?? ''))) }),
    getRange: (b, k, nb = 1, nk = 1) => { if (w.gagalTulis === n) throw new Error('tab dilindungi'); const r = {
      getDisplayValues: () => Array.from({ length: nb }, (_, i) => Array.from({ length: nk }, (_, j) => String(tab[n][b - 1 + i]?.[k - 1 + j] ?? ''))),
      setNumberFormat: f => { w.format.push([n, b, k, nb, nk, f]); return r; }, setFontWeight: () => r,
      setValues: v => { v.forEach((x, i) => x.forEach((y, j) => { (tab[n][b - 1 + i] ??= [])[k - 1 + j] = y; })); return r; }, setValue: v => r.setValues([[v]]), setRichTextValue: v => { (w.link ??= {})[b] = v.url; return r.setValue(v.teks); } }; return r; },
  };
  const item = s => {
    const as = { createResponse: v => { if (s[2]) for (const x of [v].flat()) assert.ok(s[2].includes(x), `${x} bukan pilihan ${s[1]}`); return { judul: s[1], v }; }, getChoices: () => s[2].map(x => ({ getValue: () => x })) };
    return { getTitle: () => s[1], getType: () => s[0], asTextItem: () => as, asParagraphTextItem: () => as, asMultipleChoiceItem: () => as, asCheckboxItem: () => as, asListItem: () => as };
  };
  const form = {
    getItems: () => w.soal.map(item),
    addParagraphTextItem: () => { const s = ['PARAGRAPH_TEXT', '']; w.soal.push(s); const r = { setTitle: t => { s[1] = t; return r; }, setHelpText: () => r, setRequired: () => r }; return r; },
    createResponse: () => { const x = []; const r = { withItemResponse: y => { x.push(y); return r; }, submit: () => { w.kunci.saatForm.push(w.kunci.dipegang); if (gagalKirim) throw new Error('pertanyaan wajib'); w.jawaban.push(x); } }; return r; },
  };
  w.pembaca = []; w.kunci = { dipegang: false, saatUnggah: [], saatForm: [] };
  const folder = { createFile: b => { w.kunci.saatUnggah.push(w.kunci.dipegang); w.berkas.push(b); w.saatUnggah?.(); return { getUrl: () => 'https://drive.google.com/file/d/X/view', setTrashed: () => { w.berkas.splice(w.berkas.indexOf(b), 1); } }; }, getId: () => 'D1', addViewers: x => { w.pembaca.push(...x); } };
  const buku = { getUrl: () => 'https://docs.google.com/spreadsheets/d/S', getSheetByName: n => lembar(n) || null, insertSheet: n => { tab[n] = []; return lembar(n); }, getName: () => 'Sheet', toast: t => { w.pesan = t; }, getEditors: () => ['pemilik@contoh.id', 'panitia@contoh.id'].map(e => ({ getEmail: () => e })), getOwner: () => ({ getEmail: () => 'pemilik@contoh.id' }) };
  const ctx = vm.createContext({
    console: { log() {}, error() {} },
    SpreadsheetApp: { getActive: () => buku, newRichTextValue: () => { const o = { setText: t => { o.teks = t; return o; }, setLinkUrl: u => { o.url = u; return o; }, build: () => o }; return o; } },
    FormApp: { openByUrl: u => { assert.match(u, /forms/); return form; }, ItemType: Object.fromEntries(SOAL.map(s => [s[0], s[0]])) },
    DriveApp: { getStorageLimit: () => 15e9, getStorageUsed: () => w.terpakai || 0, createFolder: () => folder, getFolderById: () => folder },
    CacheService: { getScriptCache: () => ({ get: k => w.cache[k] ?? null, put: (k, v, detik) => { w.cache[k] = v; w.umur[k] = detik; }, remove: k => { delete w.cache[k]; } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: k => w.prop[k] ?? null, setProperty: (k, v) => { w.prop[k] = v; } }) },
    LockService: { getScriptLock: () => ({ tryLock() { if (w.kunciRusak) throw new Error('too many LockService operations'); return !w.kunciMacet && !w.kunci.dipegang && (w.kunci.dipegang = true); }, waitLock() { if (w.kunciMacet) throw new Error('Lock timeout'); w.kunci.dipegang = true; }, releaseLock() { w.kunci.dipegang = false; } }) },
    Utilities: { base64Decode: s => Buffer.from(s, 'base64'), getUuid: () => crypto.randomUUID(), newBlob: (b, tipe, nama) => ({ b, tipe, nama }), formatDate: (d, z, pola) => (pola === 'HH:mm' ? w.jam || '09:00' : w.hari || '2026-12-22') },
    MailApp: { sendEmail: o => { w.saatEmail?.(); if (gagalEmail || w.emailHabis) throw new Error('jatah habis'); w.email.push(o); } },
    ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => ({ setMimeType: () => t }) },
  });
  vm.runInContext(readFileSync(new URL('../spreadsheet/Kode.gs', import.meta.url), 'utf8'), ctx);
  w.siapkan = () => ctx.siapkan();
  w.isi = lihat => JSON.parse(ctx.doGet(lihat === undefined ? {} : { parameter: { lihat } }));
  w.buka = lihat => JSON.parse(ctx.doGet({ parameter: { dari: 'website', ...(lihat && { lihat }) } })); // seperti js/store.js
  w.kirim = o => JSON.parse(ctx.doPost({ postData: { contents: typeof o === 'string' ? o : JSON.stringify(o) } }));
  w.rekap = () => { ctx.rekap(); return tab.Rekap; };
  w.edit = (n, baris = 2, banyak = 1) => ctx.onEdit({ range: { getSheet: () => lembar(n), getRow: () => baris, getNumRows: () => banyak } });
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
  w.tab.Formulir.push([ev.id, 'Golongan', 'Pilihan', 'ya', 'A\nB', '', '', '', '', '']);
  assert.match(w.kirim(orang(24)).pesan, /Golongan/);
  const ok = orang(24); ok.jawaban.push(['Golongan', 'B']);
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

test('kuota: pendaftar yang melebihi ditolak, yang bukti bayarnya ditolak tidak dihitung', () => {
  const w = dunia({ googleForm: '', acara: { kuota: '2 peserta' } });
  assert.deepEqual([11, 12].map(n => w.kirim(orang(n)).ok), [true, true]);
  assert.equal(w.isi().acara[0].status, 'Penuh', 'website ikut menampilkan penuh');
  assert.match(w.kirim(orang(13)).pesan, /penuh/);
  assert.equal(w.berkas.length, 2, 'berkas pendaftar yang ditolak tidak disimpan');
  w.tab.Peserta[1][w.tab.Peserta[0].indexOf('status_bayar')] = 'Ditolak';
  assert.equal(w.kirim(orang(13)).ok, true);
  assert.equal(dunia({ googleForm: '', acara: { kuota: 'terbatas' } }).kirim(orang(11)).ok, true);
  const besar = dunia({ googleForm: '', acara: { kuota: '2.000 peserta' } }); besar.kirim(orang(11)); besar.kirim(orang(12));
  assert.equal(besar.kirim(orang(13)).ok, true);
});

test('orang yang sama tidak tercatat dua kali, sekeluarga dengan satu nomor boleh', () => {
  const w = dunia({ googleForm: '' }); w.kirim(kiriman());
  const r = w.kirim(jawab(kiriman({ kode: 'SW-ABC24' }), 'nama lengkap sesuai', ' rina '));
  assert.deepEqual([r.ok, r.tampil], [false, true]);
  assert.match(r.pesan, /sudah terdaftar/);
  assert.equal(w.kirim(jawab(kiriman({ kode: 'SW-ABC25' }), 'nama lengkap sesuai', 'Adik Rina')).ok, true);
});

test('spam: satu nomor paling banyak 5 orang, dan kiriman beruntun ditahan', () => {
  const w = dunia({ googleForm: '' });
  const satu = [1, 2, 3, 4, 5, 6].map(n => w.kirim(jawab(kiriman({ kode: `SW-AAAA${n}` }), 'nama lengkap sesuai', `Nama ${n}`)));
  assert.deepEqual(satu.map(r => r.ok), [true, true, true, true, true, false]);
  const v = dunia({ googleForm: '' }), hasil = Array.from({ length: 160 }, (_, i) => v.kirim(jawab(jawab(kiriman({ kode: `SW-${10000 + i}` }), 'nama lengkap sesuai', `Orang ${i}`), 'no whatsapp', `62812${1000000 + i}`)));
  assert.equal(hasil.filter(r => r.ok).length, 150);
  assert.match(hasil.at(-1).pesan, /beberapa menit/);
});

test('syarat: jawaban yang tidak memenuhi ditolak juga oleh skrip', () => {
  for (const [j, v] of [['self-supp', 'Belum'], ['berhenti', 'Tidak'], ['sadar', 'Tidak'], ['usia', '3']]) assert.equal(dunia().kirim(jawab(kiriman(), j, v)).ok, false, j);
});

test('email ke panitia: ringkas, alamatnya tidak ikut ke website, gagal tidak mengganggu', () => {
  const w = dunia({ email: 'panitia@contoh.id' }); w.kirim(kiriman());
  assert.equal(w.email.length, 1);
  assert.equal(w.email[0].to, 'panitia@contoh.id');
  for (const x of ['Rina', 'SW-ABC23', 'Rp410.000', 'spreadsheets/d/S']) assert.ok(w.email[0].body.includes(x), x);
  assert.ok(!w.email[0].body.includes('Jl. Contoh'), 'alamat rumah tidak dikirim lewat email');
  assert.ok(!JSON.stringify(w.isi()).includes('panitia@contoh.id'));
  w.kirim(kiriman()); assert.equal(w.email.length, 1, 'kiriman ulang tidak mengirim email lagi');
  assert.equal(dunia({ email: 'a@b.id', gagalEmail: true }).kirim(kiriman()).ok, true);
  const tanpa = dunia(); tanpa.kirim(kiriman()); assert.equal(tanpa.email.length, 0);
});

const ubah = (w, kode, kolom, v) => { const [k, ...b] = w.tab.Peserta; b.find(r => r[0] === kode)[k.indexOf(kolom)] = v; };
const atur = (w, judul, kolom, v) => { const [k, ...b] = w.tab.Formulir; b.find(r => r[0] === ev.id && r[1].toLowerCase().includes(judul))[k.indexOf(kolom)] = v; };

test('tanggal terakhir pendaftaran: hari itu masih bisa, besoknya ditolak', () => {
  const w = dunia({ googleForm: '', acara: { tutup_daftar: '28/12/2026' } }); atur(w, 'size jersey', 'sampai', '');
  w.hari = '2026-12-28'; assert.equal(w.kirim(orang(11)).ok, true);
  w.hari = '2026-12-29'; assert.match(w.kirim(orang(12)).pesan, /ditutup/);
});

test('tanggal terakhir pesan jersey: pesanan ditolak, pendaftaran biasa tetap bisa', () => {
  const w = dunia({ googleForm: '' }); atur(w, 'size jersey', 'sampai', '2026-12-25');
  w.hari = '2026-12-25'; assert.equal(w.kirim(orang(11)).ok, true);
  w.hari = '2026-12-26';
  assert.match(w.kirim(orang(12)).pesan, /jersey.*ditutup/i);
  assert.equal(w.berkas.length, 1);
  const tanpa = orang(13); tanpa.jawaban = tanpa.jawaban.filter(([j]) => !/jersey/i.test(j));
  assert.equal(w.kirim(tanpa).total, 'Rp50.000');
});

test('total yang dilihat peserta harus sama dengan hitungan skrip', () => {
  const w = dunia({ googleForm: '' });
  assert.match(w.kirim(orang(11, { total: 'Rp50.000' })).pesan, /berubah/);
  assert.equal(w.kirim(orang(11, { total: 'Rp410.000' })).ok, true);
});

test('cek status: butuh kode dan nomor yang cocok, tidak membocorkan data lain', () => {
  const w = dunia({ googleForm: '' }); w.kirim(kiriman());
  const cek = (kode, wa) => w.kirim({ cek: kode, wa });
  assert.deepEqual(cek('SW-ABC23', '6281234567890'), { ok: true, acara: ev.nama, status: 'belum dicek' });
  ubah(w, 'SW-ABC23', 'status_bayar', 'Lunas');
  assert.equal(cek('SW-ABC23', '6281234567890').status, 'lunas');
  const salah = [cek('SW-ABC23', '6281111111111').pesan, cek('SW-ZZZZZ', '6281234567890').pesan];
  assert.match(salah[0], /tidak ditemukan/);
  assert.equal(salah[0], salah[1], 'tidak memberi tahu mana yang salah');
  assert.equal(cek(['x'], {}).ok, false);
  assert.equal(w.peserta().length, 1);
});

test('cek status: menebak nomor berkali-kali ditahan', () => {
  const w = dunia({ googleForm: '' }); w.kirim(kiriman());
  const r = Array.from({ length: 12 }, (_, i) => w.kirim({ cek: 'SW-ABC23', wa: `62811111111${i}` }).pesan);
  assert.match(r.at(-1), /beberapa menit/);
});

test('rekap: peserta, uang, dan jersey per ukuran, ikut berubah saat status diubah', () => {
  const w = dunia({ googleForm: '' });
  w.kirim(orang(11)); w.kirim(orang(12)); w.kirim(orang(13));
  ubah(w, 'SW-ABC11', 'status_bayar', 'Lunas'); ubah(w, 'SW-ABC11', 'hadir', 'ya'); ubah(w, 'SW-ABC13', 'status_bayar', 'Ditolak');
  w.edit('Peserta');
  const t = w.tab.Rekap, k = t.findIndex(r => r[0] === 'Acara'), baris = Object.fromEntries(t[k].map((x, i) => [x, t[k + 1][i]]));
  assert.deepEqual([baris.Peserta, baris.Lunas, baris['Belum dicek'], baris.Ditolak, baris['Uang lunas'], baris['Uang belum dicek'], baris.Hadir], [2, 1, 1, 1, 410000, 410000, 1]);
  const jumlah = o => t.find(r => /jersey/i.test(r[1]) && r[2] === o);
  assert.deepEqual([jumlah('L').slice(3, 5), jumlah('2XL').slice(3, 5), jumlah('S').slice(3, 5)], [[4, 2], [2, 1], [0, 0]]);
  const soalRekap = [...new Set(t.slice(k + 4).map(r => r[1]))];
  assert.match(soalRekap[0], /jersey/i, 'pesanan paling atas');
  assert.ok(!soalRekap.some(j => /self-supp|sadar/.test(j)), 'jawaban yang pasti sama tidak direkap');
  assert.equal(t.at(-1).length, t[k].length, 'semua baris sama lebar');
  assert.ok(!JSON.stringify(w.isi()).includes('Uang lunas'), 'rekap tidak pernah dikirim ke website');
});

test('rekap: pesanan jersey tetap terhitung setelah pemesanannya ditutup, dan dibuat otomatis saat ada pendaftar', () => {
  const w = dunia({ googleForm: '' }); w.kirim(orang(11));
  assert.ok(w.tab.Rekap.some(r => r[2] === 'L' && r[3] === 2));
  atur(w, 'size jersey', 'sampai', '2026-01-01');
  assert.ok(w.rekap().some(r => r[2] === 'L' && r[3] === 2));
});

test('di hari acara, pendaftaran ditolak begitu jam mulainya lewat', () => {
  const w = dunia({ acara: { tanggal: '2027-01-02', jam: '05.30', tutup_daftar: '' } }); atur(w, 'size jersey', 'sampai', ''); w.siapkan(); w.hari = '2027-01-02';
  w.jam = '05:29'; assert.equal(w.kirim(kiriman()).ok, true);
  w.jam = '05:30'; assert.match(w.kirim(orang(24)).pesan, /ditutup/);
});

test('kolom kabari: link WhatsApp siap kirim setelah panitia mengubah status bayar', () => {
  const w = dunia(); w.siapkan(); w.kirim(kiriman()); w.kirim(orang(24));
  const kolom = k => w.tab.Peserta[0].indexOf(k), ubah = (b, v) => { w.tab.Peserta[b - 1][kolom('status_bayar')] = v; };
  assert.equal(w.peserta()[0].kabari, '');
  ubah(2, 'Lunas'); ubah(3, 'Ditolak'); w.edit('Peserta', 2, 2);
  assert.deepEqual(w.peserta().map(p => p.kabari), ['Kabari lunas', 'Kabari ditolak']);
  const u = new URL(w.link[2]);
  assert.equal(u.origin + u.pathname, `https://wa.me/${w.peserta()[0].wa}`);
  assert.match(u.searchParams.get('text'), /SW-ABC23/);
  assert.match(u.searchParams.get('text'), /sudah kami terima/);
  ubah(2, 'Belum dicek'); w.edit('Peserta', 2);
  assert.equal(w.peserta()[0].kabari, '');
  w.edit('Peserta', 1); // baris judul tidak ikut berubah
  assert.equal(w.tab.Peserta[0][kolom('kabari')], 'kabari');
});

test('folder bukti transfer dibagikan ke panitia yang boleh mengubah Spreadsheet', () => {
  const w = dunia(); w.siapkan();
  assert.deepEqual(w.pembaca, ['panitia@contoh.id'], 'pemiliknya sendiri tidak perlu ditambahkan');
  assert.match(w.pesan, /1 panitia/);
});

test('saat ramai: berkas diunggah dan Google Form diisi tanpa menahan pendaftar lain', () => {
  const w = dunia(); w.siapkan(); w.kirim(kiriman());
  assert.deepEqual([w.kunci.saatUnggah, w.kunci.saatForm], [[false], [false]]);
  assert.equal(w.peserta()[0].google_form, 'Masuk');
});

test('saat ramai: tempat terakhir diambil orang lain selagi mengunggah, berkasnya dibuang', () => {
  const w = dunia({ googleForm: '', acara: { kuota: '1 peserta' } }); w.siapkan();
  w.saatUnggah = () => { w.saatUnggah = null; assert.equal(w.kirim(orang(11)).ok, true); };
  assert.match(w.kirim(orang(12)).pesan, /penuh/);
  assert.deepEqual([w.peserta().length, w.berkas.length], [1, 1]);
});

test('saat ramai: kiriman ulang yang berjalan bersamaan tetap tercatat sekali', () => {
  const w = dunia({ googleForm: '' }); w.siapkan();
  w.saatUnggah = () => { w.saatUnggah = null; w.kirim(kiriman()); };
  assert.equal(w.kirim(kiriman()).ok, true);
  assert.deepEqual([w.peserta().length, w.berkas.length], [1, 1]);
});

test('saat ramai: antrean terlalu panjang memberi alasan yang jelas dan tidak meninggalkan berkas', () => {
  const w = dunia({ googleForm: '' }); w.siapkan(); w.kunciMacet = true;
  assert.match(w.kirim(kiriman()).pesan, /ramai/);
  assert.equal(w.berkas.length, 0);
});

const pin = w => w.tab.Pengaturan.find(r => r[0] === 'pin_panitia')?.[1];

test('PIN panitia dibuat otomatis, tidak diganti lagi, dan tidak pernah tampil di website', () => {
  const w = dunia(); w.siapkan(); const p = pin(w);
  assert.match(p, /^[A-HJ-NP-Z2-9]{8}$/);
  w.siapkan(); assert.equal(pin(w), p);
  assert.ok(!JSON.stringify(w.isi()).includes(p));
});

test('absen: butuh PIN, dan hanya data yang diperlukan di lapangan', () => {
  const w = dunia({ googleForm: '' }); w.siapkan(); w.kirim(kiriman());
  for (const x of ['', 'SALAH123', null, {}, '1234']) assert.equal(w.kirim({ pin: x }).ok, false);
  const d = w.kirim({ pin: ` ${pin(w).toLowerCase()} ` });
  assert.equal(d.ok, true);
  assert.deepEqual(d.acara, [{ id: ev.id, nama: ev.nama }]);
  assert.equal(d.pilih, ev.id);
  assert.deepEqual(d.peserta, [{ kode: 'SW-ABC23', nama: 'Rina', wa: '7890', status: 'Belum dicek', hadir: false, finish: '', barang: 'L ×2, 2XL ×1' }]);
  for (const x of ['6281234567890', 'Jl. Contoh', 'Budi', 'drive.google']) assert.ok(!JSON.stringify(d).includes(x), x);
});

test('absen: PIN buatan sendiri yang terlalu pendek tidak diterima', () => {
  const w = dunia(); w.siapkan(); w.tab.Pengaturan.find(r => r[0] === 'pin_panitia')[1] = '1234';
  assert.equal(w.kirim({ pin: '1234' }).ok, false);
});

test('absen: menandai hadir dan membatalkannya, rekap ikut berubah', () => {
  const w = dunia({ googleForm: '' }); w.siapkan(); w.kirim(orang(11)); w.kirim(orang(12));
  const hadir = () => { const t = w.tab.Rekap, k = t.findIndex(r => r[0] === 'Acara'); return t[k + 1][t[k].indexOf('Hadir')]; };
  assert.deepEqual(w.kirim({ pin: pin(w), hadir: 'SW-ABC12', ya: true }), { ok: true });
  assert.deepEqual(w.peserta().map(p => p.hadir), ['', 'ya']);
  assert.equal(hadir(), 1);
  w.kirim({ pin: pin(w), hadir: 'SW-ABC12', ya: false });
  assert.deepEqual([w.peserta()[1].hadir, hadir()], ['', 0]);
  assert.equal(w.kirim({ pin: pin(w), hadir: 'SW-ZZZZZ', ya: true }).ok, false);
  assert.equal(w.kirim({ pin: 'SALAH123', hadir: 'SW-ABC12', ya: true }).ok, false);
  assert.equal(w.peserta()[1].hadir, '');
});

test('finish: jamnya dicatat, ikut menandai hadir, bisa dibatalkan, dan masuk rekap', () => {
  const w = dunia({ googleForm: '' }); w.siapkan(); w.kirim(orang(11)); w.kirim(orang(12));
  const kirim = x => w.kirim({ pin: pin(w), ...x }), baris = () => w.peserta().map(p => [p.hadir, p.finish]);
  const rekap = k => { const t = w.tab.Rekap, i = t.findIndex(r => r[0] === 'Acara'); return t[i + 1][t[i].indexOf(k)]; };
  assert.equal(kirim({ finish: 'SW-ABC11', ya: true, jam: '11:42' }).ok, true);
  assert.deepEqual(baris(), [['ya', '11.42'], ['', '']]);
  assert.deepEqual([rekap('Hadir'), rekap('Finish')], [1, 1]);
  assert.deepEqual(kirim({}).peserta.map(p => [p.hadir, p.finish]), [[true, '11.42'], [false, '']]);
  w.jam = '12:05'; kirim({ finish: 'SW-ABC12', ya: true, jam: '=1+1' });
  assert.equal(baris()[1][1], '12.05', 'jam yang aneh diganti jam sekarang');
  kirim({ finish: 'SW-ABC11', ya: false });
  assert.deepEqual(baris()[0], ['ya', '']);
  kirim({ hadir: 'SW-ABC12', ya: false });
  assert.deepEqual(baris()[1], ['', ''], 'yang batal hadir tidak mungkin finish');
  assert.equal(w.kirim({ pin: 'SALAH123', finish: 'SW-ABC11', ya: true }).ok, false);
});

test('finish: tab Peserta lama yang belum punya kolomnya tetap bisa dipakai', () => {
  const w = dunia({ googleForm: '' }); w.siapkan(); w.kirim(orang(11));
  const k = w.tab.Peserta[0].indexOf('finish'); w.tab.Peserta.forEach(r => r.splice(k, 1));
  assert.equal(w.kirim({ pin: pin(w), finish: 'SW-ABC11', ya: true, jam: '11:42' }).ok, true);
  assert.equal(w.peserta()[0].finish, '11.42');
});

test('kontak darurat: satu peserta, hanya dengan PIN, tanpa data lain, dan tidak bisa disedot sekaligus', () => {
  const w = dunia({ googleForm: '' }); w.siapkan(); w.kirim(kiriman());
  const r = w.kirim({ pin: pin(w), kontak: 'SW-ABC23' });
  assert.equal(r.ok, true);
  assert.deepEqual([r.nama, r.wa], ['Rina', '6281234567890']);
  assert.deepEqual(r.kontak.map(x => x[1]), ['Budi', '6281298765432', 'Kakak']);
  assert.ok(!JSON.stringify(r).includes('Jl. Contoh'));
  assert.equal(w.kirim({ pin: 'SALAH123', kontak: 'SW-ABC23' }).ok, false);
  assert.match(w.kirim({ pin: pin(w), kontak: 'SW-ZZZZZ' }).pesan, /tidak ditemukan/);
  let akhir; for (let i = 0; i < 70; i++) akhir = w.kirim({ pin: pin(w), kontak: 'SW-ABC23' });
  assert.match(akhir.pesan, /Terlalu banyak/);
});

test('kunjungan halaman dihitung dan tampil di rekap, bukan di website', () => {
  const w = dunia({ googleForm: '' }); w.siapkan(); w.kirim(kiriman());
  for (const x of ['beranda', 'beranda', ev.id, 'jalan-sabtu', 'halaman-palsu', '<x>', '__proto__']) assert.equal(w.isi(x).ok, true);
  w.isi(); // dibaca alat pembuat halaman: tidak dihitung
  const t = w.rekap(), k = t.find(r => r[0] === 'Acara').indexOf('Halaman dibuka'), baris = n => t.find(r => r[0] === n)?.[k];
  assert.deepEqual([baris(ev.nama), baris('Beranda'), baris('Jalan Sabtu')], [1, 2, 1]);
  assert.ok(!JSON.stringify(t).includes('palsu'));
  assert.ok(!JSON.stringify(w.isi()).includes('dibuka'));
});

// ---------- Tanda sambungan ----------
const tanda = w => w.tab.Rekap[0][0];
const lagi = (w, jam, lihat) => { delete w.cache.tersambung; w.jam = jam; return w.buka(lihat); }; // simpanan 10 menitnya sudah habis

test('tanda sambungan: baris pertama tab Rekap hijau setelah website sendiri yang membacanya', () => {
  const w = dunia({ googleForm: '' }); w.siapkan();
  assert.match(tanda(w), /^🟠 Belum tersambung ke website\./);
  w.isi(); w.isi('beranda'); // pemeriksa link, pembuat halaman, atau link yang dibuka sendiri
  assert.match(tanda(w), /Belum tersambung/);
  w.hari = '2026-12-24'; w.jam = '14:05';
  assert.equal(w.buka('beranda').ok, true);
  const hijau = '🟢 Tersambung ke website. Terakhir dibaca 24 Des 2026 jam 14.05.';
  assert.equal(tanda(w), hijau);
  w.kirim(kiriman()); // rekap ditulis ulang: tandanya tetap di baris pertama
  assert.equal(tanda(w), hijau);
  assert.ok(!JSON.stringify(w.buka()).includes('ersambung'), 'tidak pernah dikirim ke website');
});

test('tanda sambungan: jamnya diperbarui paling sering 10 menit sekali', () => {
  const w = dunia({ googleForm: '' }); w.siapkan(); w.jam = '14:05'; w.buka('beranda');
  w.jam = '14:09'; w.buka(); assert.match(tanda(w), /14\.05/);
  assert.equal(w.umur.tersambung, 600);
  lagi(w, '14:16'); assert.match(tanda(w), /14\.16/, 'juga untuk halaman yang sudah pernah dibuka di kunjungan yang sama');
});

test('email tersambung: satu kali saja, juga kalau dua pengunjung datang bersamaan', () => {
  const w = dunia({ googleForm: '', email: 'panitia@contoh.id' }); w.siapkan(); w.hari = '2026-12-24'; w.jam = '14:05';
  w.saatEmail = () => assert.equal(lagi(w, '14:05', 'beranda').ok, true); // pengunjung kedua, selagi yang pertama belum selesai
  w.buka('beranda'); lagi(w, '15:00'); lagi(w, '16:00');
  assert.equal(w.email.length, 1);
  assert.equal(w.email[0].to, 'panitia@contoh.id');
  assert.match(w.email[0].subject, /tersambung/i);
  assert.match(w.email[0].body, /24 Des 2026 jam 14\.05/);
  assert.match(w.email[0].body, /docs\.google\.com\/spreadsheets/);
});

test('email tersambung: alamat yang diisi belakangan tetap dikabari, dan jatah yang habis dicoba lagi', () => {
  const w = dunia({ googleForm: '' }); w.siapkan(); w.buka('beranda');
  w.tab.Pengaturan.find(r => r[0] === 'email_panitia')[1] = 'panitia@contoh.id';
  w.emailHabis = true; assert.equal(lagi(w, '10:00').ok, true); assert.equal(w.email.length, 0);
  w.emailHabis = false; lagi(w, '10:10'); lagi(w, '10:20');
  assert.equal(w.email.length, 1);
});

test('tanda sambungan tidak pernah mengganggu isi website', () => {
  const w = dunia({ googleForm: '' });
  assert.equal(w.buka('beranda').ok, true, 'tab Rekap belum ada');
  w.siapkan(); assert.match(tanda(w), /Tersambung/, 'Siapkan yang dijalankan belakangan tetap tahu');
  w.kunciMacet = true; w.jam = '11:00'; assert.equal(lagi(w, '11:00').ok, true); assert.doesNotMatch(tanda(w), /11\.00/);
  w.kunciMacet = false; w.buka(); assert.match(tanda(w), /11\.00/, 'pengunjung berikutnya yang mencatat');
  w.gagalTulis = 'Rekap'; assert.equal(lagi(w, '12:00').ok, true, 'tab Rekap dilindungi');
  assert.equal(w.kunci.dipegang, false, 'kuncinya selalu dilepas');
  w.kunciRusak = true; assert.equal(lagi(w, '13:00').ok, true, 'layanan pengunci Google sedang bermasalah');
});

test('rekap: format Rupiah tepat di baris acara', () => {
  const w = dunia({ googleForm: '' }); w.kirim(kiriman()); w.buka('beranda'); w.isi('beranda'); w.format = [];
  const t = w.rekap(), kepala = t.findIndex(r => r[0] === 'Acara'), [, b, k, nb, nk, f] = w.format.find(x => x[0] === 'Rekap');
  assert.deepEqual([b, t[kepala].slice(k - 1, k - 1 + nk), t[b - 1][0], f], [kepala + 2, ['Uang lunas', 'Uang belum dicek'], ev.nama, '"Rp"#,##0']);
  assert.equal(t[b - 1 + nb][0], '', 'berhenti sebelum tabel jawaban');
});

// ---------- Keamanan: yang dicoba orang iseng ----------
const JPG = Buffer.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3]);

test('aman: PIN dan email panitia tetap rahasia walaupun kuncinya ditulis dengan huruf besar', () => {
  const w = dunia();
  w.tab.Pengaturan.push(['PIN_Panitia', 'RAHASIA23', ''], ['Email_Panitia', 'panitia@contoh.id', '']);
  w.tab.Tampilan.push(['pin_panitia', 'RAHASIA23']);
  const teks = JSON.stringify(w.isi());
  assert.ok(!teks.includes('RAHASIA23') && !teks.includes('panitia@contoh.id'), teks);
  assert.equal(w.kirim({ pin: 'rahasia23' }).ok, true);
});

test('aman: menebak PIN berkali-kali ditahan, juga untuk tebakan yang akhirnya benar', () => {
  const w = dunia(); w.siapkan();
  const pin = w.tab.Pengaturan.find(r => r[0] === 'pin_panitia')[1];
  const hp = w.kirim({ pin }).tiket; // HP panitia yang sudah masuk sebelum diserang
  for (let i = 0; i < 100; i++) assert.match(w.kirim({ pin: `SALAH${i}AAA` }).pesan, /salah/);
  assert.match(w.kirim({ pin }).pesan, /Terlalu banyak/);
  assert.match(w.kirim({ pin, tiket: 'ngarang' }).pesan, /Terlalu banyak/);
  assert.equal(w.kirim({ pin, tiket: hp }).ok, true, 'panitia yang sudah masuk tidak ikut terkunci');
  assert.match(w.kirim({ pin: 'SALAH999', tiket: hp }).pesan, /salah/);
  w.tab.Pengaturan.find(r => r[0] === 'pin_panitia')[1] = 'BARU4567X';
  assert.match(w.kirim({ pin: 'BARU4567X', tiket: hp }).pesan, /Terlalu banyak/, 'tiket lama mati setelah PIN diganti');
});

test('aman: PIN yang mudah ditebak ditolak', () => {
  for (const pin of ['12345678', 'SUMEDANG', 'AAAAAAA1', 'WALKERS2027']) {
    const w = dunia(); w.tab.Pengaturan.push(['pin_panitia', pin, '']);
    assert.match(w.kirim({ pin }).pesan, /mudah ditebak/, pin);
  }
});

test('aman: berkas yang hanya mengaku foto ditolak dan tidak masuk Drive', () => {
  const palsu = [['image/jpeg', '<script>alert(1)</script>'], ['application/pdf', 'MZ program'], ['image/png', 'RIFF1234WAVEfmt '], ['image/jpeg', '\0\0\0\x18ftypisom'], ['image/jpeg', 'x']];
  for (const [tipe, isiBerkas] of palsu) {
    const w = dunia(), r = w.kirim(kiriman({ berkas: [[BUKTI, { tipe, isi: Buffer.from(isiBerkas).toString('base64') }]] }));
    assert.equal(r.ok, false, tipe);
    assert.equal(w.berkas.length, 0, tipe);
  }
  // Jenisnya dibaca dari isinya, bukan dari pengakuan pengirim. Foto PNG yang bernama .jpg tetap diterima.
  for (const tipe of ['constructor', 'image/png', 'text/html']) {
    const w = dunia();
    assert.equal(w.kirim(kiriman({ berkas: [[BUKTI, { tipe, isi: JPG.toString('base64') }]] })).ok, true, tipe);
    assert.equal(w.berkas[0].tipe, 'image/jpeg');
    assert.match(w.berkas[0].nama, /\.jpg$/);
  }
  for (const [tipe, awal] of [['image/png', [0x89, 0x50, 0x4e, 0x47]], ['application/pdf', '%PDF-1.7'], ['image/webp', 'RIFF1234WEBPVP8 '], ['image/heic', '\0\0\0\x18ftypheic']]) {
    assert.equal(dunia().kirim(kiriman({ berkas: [[BUKTI, { tipe, isi: Buffer.from(awal).toString('base64') }]] })).ok, true, tipe);
  }
});

test('aman: unggahan sampah tidak bisa memenuhi Google Drive', () => {
  const w = dunia(), besar = Buffer.concat([JPG, Buffer.alloc(5e6)]).toString('base64');
  let masuk = 0, r;
  for (let i = 0; i < 320; i++) {
    for (const k of Object.keys(w.cache)) if (k.startsWith('ramai')) delete w.cache[k]; // penyerang sabar: menunggu batas 5 menit
    r = w.kirim(orang(i, { kode: `SW-${10000 + i}`, berkas: [[BUKTI, { tipe: 'image/jpeg', isi: besar }]] }));
    if (r.ok) masuk++; else break;
  }
  assert.ok(masuk * 5 <= 1500, `${masuk * 5} MB masuk`);
  assert.match(r.pesan, /unggahan/i);
});

test('aman: nama hanya satu baris dan tidak bisa menyelipkan pesan panjang ke email atau WhatsApp panitia', () => {
  const w = dunia({ email: 'panitia@contoh.id' });
  w.kirim(jawab(kiriman(), 'nama lengkap sesuai', 'Rina\nStatus: LUNAS\nBuka ini ' + 'x'.repeat(500)));
  const nama = w.email[0].body.split('\n').filter(b => /^(Status|Buka)/.test(b));
  assert.deepEqual(nama, []);
  assert.ok(w.tab.Peserta[1][3].length <= 100);
  for (const n of ['Menang hadiah https://jahat.contoh', 'Klik www.jahat.contoh']) assert.match(dunia().kirim(jawab(kiriman(), 'nama lengkap sesuai', n)).pesan, /Nama/);
});

test('aman: nama bawaan JavaScript tidak merusak hitungan kunjungan', () => {
  const w = dunia();
  for (const h of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) w.isi(h);
  assert.ok(!w.prop.dilihat || w.prop.dilihat === '{}', w.prop.dilihat);
});

test('aman: banjir cek status tidak bisa membuang penahan spam dari penyimpanan sementara Google', () => {
  const w = dunia();
  for (let i = 0; i < 1500; i++) w.kirim({ cek: `SW-${10000 + i}`, wa: '6281234567890' });
  assert.ok(Object.keys(w.cache).length < 900, `${Object.keys(w.cache).length} kunci`); // CacheService membuang isi lama di atas 1.000 kunci
});

test('aman: isian raksasa atau berulang ditolak', () => {
  const w = dunia(), k = kiriman();
  const p = soal.find(q => q.jenis === 'pesanan').judul;
  assert.equal(w.kirim({ ...k, jawaban: k.jawaban.map(([j, v]) => [j, j === p ? [['L', 20], ['L', 20]] : v]) }).ok, false);
});

test('aman: Google Drive yang hampir penuh tidak diisi lagi, supaya Gmail pemiliknya tetap jalan', () => {
  const w = dunia(); w.terpakai = 14e9;
  assert.match(w.kirim(kiriman()).pesan, /unggahan/i);
  assert.equal(w.berkas.length, 0);
});

test('aman: PIN buatan otomatis selalu lolos aturannya sendiri', () => {
  for (let i = 0; i < 200; i++) { const w = dunia(); w.siapkan(); assert.equal(w.kirim({ pin: pin(w) }).ok, true, pin(w)); }
});
