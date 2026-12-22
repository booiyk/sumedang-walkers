// Mencatat pendaftar dari website ke Google Sheet KHUSUS PENDAFTAR (jangan dibagikan ke umum).
// Cara pasang ada di README.md, bagian "Rekap pendaftar otomatis".
const NAMA_TAB = 'Pendaftar';
const KOLOM = ['waktu', 'kode', 'acara', 'tanggal_acara', 'nama', 'wa', 'jenis_kelamin', 'usia', 'kaos', 'kontak_darurat', 'catatan', 'jersey', 'total', 'jawaban'];

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return ContentService.createTextOutput('abaikan'); }
  if (!d || !d.nama || !d.wa || !/^SW-[A-Z0-9]{5}$/.test(d.kode)) return ContentService.createTextOutput('abaikan');
  const kunci = LockService.getScriptLock();
  kunci.waitLock(20000);
  try {
    const buku = SpreadsheetApp.getActive();
    const tab = buku.getSheetByName(NAMA_TAB) || buku.insertSheet(NAMA_TAB);
    if (tab.getLastRow() === 0) {
      tab.getRange(1, 1, tab.getMaxRows(), KOLOM.length + 1).setNumberFormat('@');
      tab.appendRow(KOLOM.concat('sudah_bayar'));
      tab.setFrozenRows(1);
    }
    // Tombol kirim ditekan dua kali: cukup dicatat sekali.
    if (tab.getRange(1, 2, tab.getMaxRows(), 1).createTextFinder(d.kode).matchEntireCell(true).findNext()) return ContentService.createTextOutput('sudah ada');
    d.waktu = new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' });
    tab.appendRow(KOLOM.map(k => aman(d[k], k === 'jawaban' ? 2000 : 300)));
    return ContentService.createTextOutput('ok');
  } finally {
    kunci.releaseLock();
  }
}

// Isian yang diawali =, +, -, @ bisa dianggap rumus oleh Sheet; beri tanda kutip di depannya.
function aman(v, batas) {
  const s = String(v === undefined || v === null ? '' : v).slice(0, batas);
  return /^[=+\-@\t]/.test(s) ? "'" + s : s;
}
