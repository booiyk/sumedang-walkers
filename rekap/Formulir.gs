// Menerima pendaftaran dari website, lengkap dengan bukti transfer, lalu memasukkannya ke Google Form ini.
// Dipasang DI DALAM Google Form (menu titik tiga > Apps Script). Langkahnya ada di README.md, bagian "Pendaftaran website masuk ke Google Form".
// Fotonya disimpan di Google Drive pemilik skrip, dan link-nya ditulis di pertanyaan tambahan "Data dari website".
const SOAL_WEBSITE = 'Data dari website (kosongkan)';
const KOLOM = ['waktu', 'kode', 'nama', 'wa', 'jersey', 'total', 'bukti', 'jawaban', 'status'];
const AKHIRAN = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/heic': '.heic', 'application/pdf': '.pdf' };
const MAKS_ISI = 7100000; // 5 MB setelah diubah menjadi teks

// Jalankan sekali dari editor. Aman dijalankan ulang.
function pasang() {
  const form = FormApp.getActiveForm(), p = PropertiesService.getScriptProperties();
  p.setProperty('form', form.getId());
  if (!form.getItems().some(i => i.getTitle() === SOAL_WEBSITE)) {
    form.addParagraphTextItem().setTitle(SOAL_WEBSITE).setHelpText('Diisi otomatis untuk peserta yang mendaftar lewat website.').setRequired(false);
  }
  if (!p.getProperty('folder')) p.setProperty('folder', DriveApp.createFolder(`Bukti transfer website - ${form.getTitle()}`).getId());
  if (!p.getProperty('sheet')) {
    const buku = SpreadsheetApp.create(`Cadangan pendaftar website - ${form.getTitle()}`), tab = buku.getSheets()[0];
    tab.getRange(1, 1, tab.getMaxRows(), KOLOM.length).setNumberFormat('@');
    tab.appendRow(KOLOM);
    tab.setFrozenRows(1);
    p.setProperty('sheet', buku.getId());
  }
  console.log('Siap. Pastikan pertanyaan unggah berkas TIDAK wajib, lalu Deploy sebagai aplikasi web.');
}

function doPost(e) {
  try { return balas(terima(JSON.parse(e.postData.contents))); } catch (err) { return balas({ ok: false, pesan: String(err.message || err) }); }
}
const balas = o => ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);

function terima(d) {
  const b = d && d.bukti;
  if (!d || !/^SW-[A-Z0-9]{5}$/.test(d.kode) || !d.nama || !d.wa || !Array.isArray(d.isian) || d.isian.length > 60) throw new Error('Isian tidak lengkap.');
  if (!b || !AKHIRAN[b.tipe] || !b.isi || b.isi.length > MAKS_ISI) throw new Error('Bukti transfer tidak bisa diterima.');
  const p = PropertiesService.getScriptProperties(), kunci = LockService.getScriptLock();
  kunci.waitLock(30000);
  try {
    const tab = SpreadsheetApp.openById(p.getProperty('sheet')).getSheets()[0];
    // Dikirim dua kali karena koneksi putus: cukup dicatat sekali.
    if (tab.getRange(1, 2, tab.getMaxRows(), 1).createTextFinder(d.kode).matchEntireCell(true).findNext()) return { ok: true, kode: d.kode };
    const nama = `${d.kode} ${String(d.nama).replace(/[^\p{L}\p{N} .'-]/gu, '').slice(0, 60)}${AKHIRAN[b.tipe]}`;
    const link = DriveApp.getFolderById(p.getProperty('folder')).createFile(Utilities.newBlob(Utilities.base64Decode(b.isi), b.tipe, nama)).getUrl();
    const waktu = new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' });
    // Cadangan ditulis lebih dulu, jadi data tetap ada walaupun Google Form menolaknya.
    tab.appendRow([waktu, d.kode, d.nama, d.wa, d.jersey, d.total, link, d.isian.map(x => x[0] + ': ' + [].concat(x[1]).join(', ')).join('\n'), 'sedang dikirim'].map(aman));
    const baris = tab.getLastRow();
    let status = 'masuk Google Form';
    try { isiForm(FormApp.openById(p.getProperty('form')), d, link); } catch (err) { status = 'BELUM MASUK Google Form: ' + (err.message || err); }
    tab.getRange(baris, KOLOM.length).setValue(status);
    return { ok: true, kode: d.kode };
  } finally {
    kunci.releaseLock();
  }
}

function isiForm(form, d, link) {
  const T = FormApp.ItemType, jawab = {
    [T.TEXT]: (i, v) => i.asTextItem().createResponse(v), [T.PARAGRAPH_TEXT]: (i, v) => i.asParagraphTextItem().createResponse(v),
    [T.MULTIPLE_CHOICE]: (i, v) => i.asMultipleChoiceItem().createResponse(pilih(i.asMultipleChoiceItem(), v)),
    [T.LIST]: (i, v) => i.asListItem().createResponse(pilih(i.asListItem(), v)),
    [T.CHECKBOX]: (i, v) => i.asCheckboxItem().createResponse([].concat(v).map(x => pilih(i.asCheckboxItem(), x))),
  };
  const semua = form.getItems(), soal = semua.filter(i => jawab[i.getType()] && i.getTitle() !== SOAL_WEBSITE);
  // Judul di website dan di Google Form tidak harus sama persis: pasangkan yang kata-katanya paling mirip.
  const calon = [];
  soal.forEach((s, a) => d.isian.forEach((x, b) => { const n = mirip(s.getTitle(), String(x[0])); if (n >= .5) calon.push([n, a, b]); }));
  calon.sort((x, y) => y[0] - x[0]);
  const pasangan = {}, terpakai = {};
  calon.forEach(([, a, b]) => { if (!(a in pasangan) && !terpakai[b]) { pasangan[a] = b; terpakai[b] = true; } });
  const r = form.createResponse();
  soal.forEach((s, a) => { if (a in pasangan) { const v = d.isian[pasangan[a]][1]; r.withItemResponse(jawab[s.getType()](s, Array.isArray(v) ? v : String(v))); } });
  const web = semua.find(i => i.getTitle() === SOAL_WEBSITE);
  if (!web) throw new Error('pertanyaan "' + SOAL_WEBSITE + '" tidak ada, jalankan pasang() lagi');
  const sisa = d.isian.filter((x, b) => !terpakai[b]).map(x => x[0] + ': ' + x[1]);
  r.withItemResponse(web.asParagraphTextItem().createResponse([`Kode: ${d.kode}`, `Jersey: ${d.jersey || 'tidak pesan'}`, `Total transfer: ${d.total}`, `Bukti transfer: ${link}`, ...sisa].join('\n')));
  r.submit();
}

const kata = s => s.toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
function mirip(a, b) {
  const x = new Set(kata(a)), y = new Set(kata(b));
  return 2 * [...x].filter(k => y.has(k)).length / (x.size + y.size);
}
function pilih(item, v) {
  const sama = item.getChoices().map(c => c.getValue()).find(c => c.trim().toLowerCase() === String(v).trim().toLowerCase());
  if (!sama) throw new Error(`"${v}" tidak ada di pilihan Google Form`);
  return sama;
}

// Isian yang diawali =, +, -, @ bisa dianggap rumus oleh Sheet; beri tanda kutip di depannya.
function aman(v) {
  const s = String(v === undefined || v === null ? '' : v).slice(0, 5000);
  return /^[=+\-@\t]/.test(s) ? "'" + s : s;
}
