// Skrip Spreadsheet admin Sumedang Walkers: mengirim isi website dan menerima pendaftaran.
// Dipasang di Spreadsheet: Ekstensi > Apps Script. Langkahnya ada di tab Petunjuk dan README.md.
// Spreadsheet-nya TIDAK perlu dibagikan ke umum. Hanya tab di TAB_WEB yang dikirim ke website; data peserta tidak pernah.
const TAB_WEB = ['Acara', 'Formulir', 'Dokumentasi', 'Tanya', 'Pengaturan', 'Tampilan'];
const KOLOM_RAHASIA = ['google_form', 'catatan_admin'];
const TAB_PESERTA = 'Peserta';
const KOLOM_PESERTA = ['kode', 'waktu', 'acara', 'nama', 'wa', 'total', 'status_bayar', 'google_form'];
const SOAL_WEBSITE = 'Data dari website (kosongkan)';
const AKHIRAN = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/heic': '.heic', 'image/heif': '.heif', 'application/pdf': '.pdf' };
const MAKS_BERKAS = 7100000; // 5 MB setelah diubah menjadi teks

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Website').addItem('Siapkan', 'siapkan').addItem('Tampilkan perubahan sekarang', 'segarkan').addToUi();
}

// Jalankan sekali, dan setiap kali kolom google_form diisi. Aman dijalankan ulang.
function siapkan() {
  tabPeserta();
  folderBerkas();
  bacaTab('Acara').filter(a => a.google_form).forEach(a => soalWebsite(FormApp.openByUrl(a.google_form)));
  segarkan();
  SpreadsheetApp.getActive().toast('Siap. Lanjutkan ke Terapkan > Deployment baru.', 'Website');
}
function segarkan() { CacheService.getScriptCache().remove('isi'); }

const balas = teks => ContentService.createTextOutput(teks).setMimeType(ContentService.MimeType.JSON);
const tolak = pesan => Object.assign(new Error(pesan), { tampil: true }); // alasan yang boleh dibaca pengunjung

// ---------- Isi website ----------
function doGet() {
  try {
    const cache = CacheService.getScriptCache(), lama = cache.get('isi');
    if (lama) return balas(lama);
    const isi = JSON.stringify(isiWeb());
    try { cache.put('isi', isi, 60); } catch (e) { /* terlalu besar untuk disimpan sementara */ }
    return balas(isi);
  } catch (e) {
    console.error(e);
    return balas(JSON.stringify({ ok: false }));
  }
}

function isiWeb() {
  const o = { ok: true, pengaturan: {} };
  TAB_WEB.forEach(n => {
    const baris = bacaTab(n);
    if (n === 'Pengaturan' || n === 'Tampilan') baris.forEach(b => { if (b.kunci) o.pengaturan[b.kunci] = b.nilai || ''; });
    else o[n.toLowerCase()] = baris.map(b => { KOLOM_RAHASIA.forEach(k => { delete b[k]; }); return b; });
  });
  return o;
}

function bacaTab(nama) {
  const tab = SpreadsheetApp.getActive().getSheetByName(nama);
  if (!tab) return [];
  const isi = tab.getDataRange().getDisplayValues(), judul = isi[0].map(kecil);
  return isi.slice(1).filter(r => r.some(x => x.trim())).map(r => {
    const o = {};
    judul.forEach((j, i) => { if (j && r[i].trim()) o[j] = r[i].trim(); });
    return o;
  });
}

// ---------- Pendaftaran ----------
function doPost(e) {
  try { return balas(JSON.stringify(terima(JSON.parse(e.postData.contents)))); } catch (err) {
    console.error(err);
    return balas(JSON.stringify(err.tampil ? { ok: false, tampil: true, pesan: err.message } : { ok: false }));
  }
}

function terima(d) {
  if (!d || !/^SW-[A-Z0-9]{5}$/.test(d.kode) || !Array.isArray(d.jawaban) || !Array.isArray(d.berkas)) throw tolak('Isian tidak lengkap.');
  const acara = bacaTab('Acara').find(a => a.id === d.acara);
  if (!acara) throw tolak('Acaranya tidak ditemukan.');
  const st = kecil(acara.status), tgl = tanggalIso(acara.tanggal);
  if (st === 'penuh') throw tolak('Kuota acara ini sudah penuh.');
  if (st === 'tutup' || (tgl && tgl < Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd'))) throw tolak('Pendaftaran acara ini sudah ditutup.');
  const soal = bacaFormulir(d.acara), jawab = periksa(soal, d);
  const total = hitungTotal(acara.biaya, soal, jawab);

  const kunci = LockService.getScriptLock();
  kunci.waitLock(30000);
  try {
    const tab = tabPeserta();
    // Dikirim dua kali karena koneksi putus: cukup dicatat sekali.
    if (tab.getLastRow() > 1 && tab.getRange(2, 1, tab.getLastRow() - 1, 1).getDisplayValues().some(r => r[0] === d.kode)) return { ok: true, kode: d.kode, total };
    const milik = j => { const q = soal.find(x => x.jenis === j); return (q && jawab[q.judul]) || ''; };
    const nama = String(milik('nama')), link = {};
    soal.filter(q => q.jenis === 'berkas' && jawab[q.judul]).forEach((q, i) => {
      const b = jawab[q.judul], file = `${d.kode} ${nama.replace(/[^\p{L}\p{N} .'-]/gu, '').slice(0, 60)}${i ? ` ${i + 1}` : ''}${AKHIRAN[b.tipe]}`;
      link[q.judul] = folderBerkas().createFile(Utilities.newBlob(Utilities.base64Decode(b.isi), b.tipe, file)).getUrl();
    });
    const baris = { kode: d.kode, waktu: new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }), acara: acara.nama, nama, wa: milik('wa'), total, status_bayar: total ? 'Belum dicek' : '', google_form: acara.google_form ? 'Sedang dikirim' : '' };
    const pertama = ['nama', 'wa'].map(j => soal.find(q => q.jenis === j));
    soal.forEach(q => { if (jawab[q.judul] && !pertama.includes(q)) baris[q.judul] = link[q.judul] || teks(q, jawab[q.judul]); });
    // Ditulis lebih dulu ke Spreadsheet, jadi data tetap ada walaupun Google Form menolaknya.
    const sel = tulis(tab, baris);
    if (acara.google_form) {
      let hasil = 'Masuk';
      try { isiForm(FormApp.openByUrl(acara.google_form), d.kode, soal, jawab, total, link); } catch (err) { hasil = 'GAGAL: ' + (err.message || err); }
      sel('google_form').setValue(aman(hasil));
    }
    return { ok: true, kode: d.kode, total };
  } finally {
    kunci.releaseLock();
  }
}

function bacaFormulir(id) {
  const isi = bacaTab('Formulir').filter(r => r.pertanyaan), sendiri = isi.filter(r => kecil(r.acara) === kecil(id)), pernah = {};
  const JENIS = [[/^nama/, 'nama'], [/whatsapp/, 'wa'], [/telepon/, 'telp'], [/^angka/, 'angka'], [/^centang/, 'centang'], [/turun/, 'daftar'], [/^pilihan/, 'pilihan'], [/^pesanan/, 'pesanan'], [/^unggah/, 'berkas'], [/^(penjelasan|pembayaran)/, '']];
  return (sendiri.length ? sendiri : isi.filter(r => !kecil(r.acara))).map(r => {
    const n = pernah[r.pertanyaan] = (pernah[r.pertanyaan] || 0) + 1, pilihan = String(r.pilihan || '').split(/[|\n]/).map(x => x.trim()).filter(Boolean);
    const cocok = JENIS.find(j => j[0].test(kecil(r.jenis)));
    let jenis = cocok ? cocok[1] : 'teks';
    if (['centang', 'daftar', 'pilihan', 'pesanan'].includes(jenis) && !pilihan.length) jenis = 'teks';
    return { judul: n > 1 ? `${r.pertanyaan} (${n})` : r.pertanyaan, jenis, pilihan, wajib: /^(ya|y|wajib)$/.test(kecil(r.wajib)), harga: angka(r.harga) };
  }).filter(q => q.jenis);
}

// Isian dari website diperiksa ulang di sini, karena alamat skrip ini bisa dikirimi siapa saja.
function periksa(soal, d) {
  const masuk = {}, berkas = {}, hasil = {};
  d.jawaban.forEach(x => { if (Array.isArray(x)) masuk[x[0]] = x[1]; });
  d.berkas.forEach(x => { if (Array.isArray(x)) berkas[x[0]] = x[1]; });
  if (!soal.length) throw tolak('Formulir acara ini belum dibuat.');
  soal.forEach(q => {
    const salah = () => tolak(`Periksa lagi isian "${q.judul}".`);
    let v = q.jenis === 'berkas' ? berkas[q.judul] : masuk[q.judul];
    if (v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length)) { if (q.wajib) throw salah(); return; }
    if (q.jenis === 'berkas') { if (!AKHIRAN[v.tipe] || typeof v.isi !== 'string' || !v.isi || v.isi.length > MAKS_BERKAS) throw salah(); }
    else if (q.jenis === 'pesanan') { if (!Array.isArray(v) || v.length > q.pilihan.length || !v.every(x => Array.isArray(x) && q.pilihan.includes(x[0]) && Number.isInteger(x[1]) && x[1] > 0 && x[1] <= 20)) throw salah(); }
    else if (q.jenis === 'centang') { if (!Array.isArray(v) || !v.every(x => q.pilihan.includes(x))) throw salah(); }
    else {
      v = String(v).trim().slice(0, 2000);
      if ((q.jenis === 'pilihan' || q.jenis === 'daftar') && !q.pilihan.includes(v)) throw salah();
      if ((q.jenis === 'wa' || q.jenis === 'telp') && !/^62\d{8,13}$/.test(v)) throw salah();
      if (q.jenis === 'angka' && !/^\d{1,9}$/.test(v)) throw salah();
      if (!v) { if (q.wajib) throw salah(); return; }
    }
    hasil[q.judul] = v;
  });
  return hasil;
}

const teks = (q, v) => (q.jenis === 'pesanan' ? v.map(x => `${x[0]} ×${x[1]}`).join(', ') : [].concat(v).join(', '));

function hitungTotal(biaya, soal, jawab) {
  const n = angka(biaya) + soal.filter(q => q.jenis === 'pesanan').reduce((a, q) => a + q.harga * (jawab[q.judul] || []).reduce((b, x) => b + x[1], 0), 0);
  return n ? 'Rp' + String(n).replace(/\B(?=(\d{3})+$)/g, '.') : '';
}

function tabPeserta() {
  const buku = SpreadsheetApp.getActive(), tab = buku.getSheetByName(TAB_PESERTA) || buku.insertSheet(TAB_PESERTA);
  if (!tab.getLastRow()) { tab.getRange(1, 1, 1, KOLOM_PESERTA.length).setValues([KOLOM_PESERTA]).setFontWeight('bold'); tab.setFrozenRows(1); }
  return tab;
}

// Tiap pertanyaan punya kolom sendiri. Pertanyaan baru mendapat kolom baru di paling kanan.
function tulis(tab, isi) {
  const judul = tab.getRange(1, 1, 1, tab.getLastColumn()).getDisplayValues()[0], baru = Object.keys(isi).filter(k => !judul.includes(k));
  if (baru.length) { tab.getRange(1, judul.length + 1, 1, baru.length).setValues([baru.map(aman)]).setFontWeight('bold'); judul.push(...baru); }
  const b = tab.getLastRow() + 1;
  tab.getRange(b, 1, 1, judul.length).setNumberFormat('@').setValues([judul.map(k => aman(isi[k]))]);
  return k => tab.getRange(b, judul.indexOf(k) + 1);
}

function folderBerkas() {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('folder')) p.setProperty('folder', DriveApp.createFolder('Berkas pendaftar - ' + SpreadsheetApp.getActive().getName()).getId());
  return DriveApp.getFolderById(p.getProperty('folder'));
}

// ---------- Salinan ke Google Form panitia (hanya kalau kolom google_form diisi) ----------
function soalWebsite(form) {
  return form.getItems().find(i => i.getTitle() === SOAL_WEBSITE) ||
    (form.addParagraphTextItem().setTitle(SOAL_WEBSITE).setHelpText('Diisi otomatis untuk peserta yang mendaftar lewat website.').setRequired(false), form.getItems().find(i => i.getTitle() === SOAL_WEBSITE));
}

function isiForm(form, kode, soal, jawab, total, link) {
  const T = FormApp.ItemType, buat = {
    [T.TEXT]: (i, v) => i.asTextItem().createResponse([].concat(v).join(', ')), [T.PARAGRAPH_TEXT]: (i, v) => i.asParagraphTextItem().createResponse([].concat(v).join(', ')),
    [T.MULTIPLE_CHOICE]: (i, v) => i.asMultipleChoiceItem().createResponse(pilih(i.asMultipleChoiceItem(), v)),
    [T.LIST]: (i, v) => i.asListItem().createResponse(pilih(i.asListItem(), v)),
    [T.CHECKBOX]: (i, v) => i.asCheckboxItem().createResponse([].concat(v).map(x => pilih(i.asCheckboxItem(), x))),
  };
  const web = soalWebsite(form);
  // "Kontak darurat: nama" dan "Kontak darurat: nomor" di website digabung menjadi satu jawaban.
  const isian = [];
  soal.filter(q => q.jenis !== 'berkas' && jawab[q.judul]).forEach(q => {
    const v = q.jenis === 'pesanan' ? jawab[q.judul].map(x => x[0]) : jawab[q.judul], p = q.judul.match(/^([^:]+): (.+)$/), akhir = isian[isian.length - 1];
    if (p && akhir && akhir.awalan === p[1]) { akhir.judul += ' ' + p[2]; akhir.v += ' - ' + v; } else isian.push({ judul: q.judul, awalan: p && p[1], v });
  });
  const tanya = form.getItems().filter(i => buat[i.getType()] && i.getTitle() !== SOAL_WEBSITE);
  // Judul di website dan di Google Form tidak harus sama persis: pasangkan yang kata-katanya paling mirip.
  const calon = [];
  tanya.forEach((s, a) => isian.forEach((x, b) => { const n = mirip(s.getTitle(), x.judul); if (n >= 0.4) calon.push([n, a, b]); }));
  calon.sort((x, y) => y[0] - x[0]);
  const pasangan = {}, terpakai = {};
  calon.forEach(c => { if (!(c[1] in pasangan) && !terpakai[c[2]]) { pasangan[c[1]] = c[2]; terpakai[c[2]] = true; } });
  const r = form.createResponse();
  tanya.forEach((s, a) => { if (a in pasangan) r.withItemResponse(buat[s.getType()](s, isian[pasangan[a]].v)); });
  const pesanan = soal.filter(q => q.jenis === 'pesanan').map(q => `${q.judul}: ${jawab[q.judul] ? teks(q, jawab[q.judul]) : 'tidak pesan'}`);
  const sisa = isian.filter((x, b) => !terpakai[b]).map(x => `${x.judul}: ${[].concat(x.v).join(', ')}`);
  r.withItemResponse(web.asParagraphTextItem().createResponse([`Kode: ${kode}`, ...pesanan, `Total: ${total || 'gratis'}`, ...Object.keys(link).map(k => `${k}: ${link[k]}`), ...sisa].join('\n')));
  r.submit();
}

const kata = s => s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
function mirip(a, b) {
  const x = new Set(kata(a)), y = new Set(kata(b));
  return 2 * [...x].filter(k => y.has(k)).length / (x.size + y.size);
}
function pilih(item, v) {
  const sama = item.getChoices().map(c => c.getValue()).find(c => kecil(c) === kecil(v));
  if (!sama) throw new Error(`"${v}" tidak ada di pilihan Google Form`);
  return sama;
}

// ---------- Kecil-kecil ----------
const kecil = s => String(s === undefined || s === null ? '' : s).trim().toLowerCase();
const angka = s => Number(String(s === undefined || s === null ? '' : s).replace(/\D/g, ''));
function tanggalIso(s) {
  const dua = n => String(n).padStart(2, '0'), t = String(s || '');
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return `${m[1]}-${dua(m[2])}-${dua(m[3])}`;
  m = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  return m ? `${m[3]}-${dua(m[2])}-${dua(m[1])}` : '';
}
// Isian yang diawali =, +, -, @ bisa dianggap rumus oleh Sheet; beri tanda kutip di depannya.
function aman(v) {
  const s = String(v === undefined || v === null ? '' : v);
  return /^[=+\-@\t]/.test(s) ? "'" + s : s;
}
