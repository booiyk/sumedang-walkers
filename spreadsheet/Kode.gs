// Skrip Spreadsheet admin Sumedang Walkers: mengirim isi website dan menerima pendaftaran.
// Dipasang di Spreadsheet: Ekstensi > Apps Script. Langkahnya ada di tab Petunjuk dan README.md.
// Spreadsheet-nya TIDAK perlu dibagikan ke umum. Hanya tab di TAB_WEB yang dikirim ke website; data peserta tidak pernah.
const TAB_WEB = ['Acara', 'Formulir', 'Dokumentasi', 'Tanya', 'Pengaturan', 'Tampilan'];
const KOLOM_RAHASIA = ['google_form', 'catatan_admin'];
const rahasia = kunci => /^(pin|email|sandi|password)/.test(kecil(kunci)); // baris Pengaturan yang tidak pernah dikirim ke website
const TAB_PESERTA = 'Peserta', TAB_REKAP = 'Rekap';
const KOLOM_PESERTA = ['kode', 'waktu', 'acara', 'nama', 'wa', 'total', 'status_bayar', 'hadir', 'finish', 'kabari', 'google_form', 'id_acara'];
const SOAL_WEBSITE = 'Data dari website (kosongkan)';
const HALAMAN_TETAP = { beranda: 'Beranda', 'jalan-sabtu': 'Jalan Sabtu' };
const AKHIRAN = { 'image/jpeg': '.jpg', 'image/png': '.png', 'image/webp': '.webp', 'image/heic': '.heic', 'application/pdf': '.pdf' };
const MAKS_BERKAS = 7100000; // 5 MB setelah diubah menjadi teks
const MAKS_PER_NOMOR = 5; // orang yang boleh didaftarkan dengan satu nomor WhatsApp, per acara
const MAKS_BERUNTUN = 150; // pendaftaran yang diterima dalam 5 menit, untuk menahan spam
const MAKS_CEK = 10; // cek status untuk satu kode dalam 5 menit, supaya nomornya tidak bisa ditebak-tebak
const MAKS_CEK_SEMUA = 300; // cek status untuk semua kode dalam 5 menit
const MAKS_KONTAK = 60; // kontak darurat yang dibuka panitia dalam 5 menit, supaya tidak bisa disedot sekaligus
const MAKS_PIN_SALAH = 100; // PIN salah dalam 5 menit
const MAKS_UNGGAH = 1000; // MB yang diterima dalam 6 jam, supaya Google Drive tidak bisa dipenuhi orang iseng
const SISA_DRIVE = 2e9; // ruang Google Drive yang selalu disisakan. Kalau Drive penuh, Gmail pemiliknya ikut berhenti

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Website').addItem('Siapkan', 'siapkan').addItem('Tampilkan perubahan sekarang', 'segarkan').addItem('Perbarui rekap', 'rekap').addToUi();
}

// Rekap ikut berubah begitu panitia mengubah tab Peserta, mis. status_bayar menjadi Lunas.
function onEdit(e) {
  if (!e || !e.range || e.range.getSheet().getName() !== TAB_PESERTA) return;
  kabarPeserta(e.range.getSheet(), e.range.getRow(), e.range.getNumRows());
  rekap();
}

// Kolom kabari: link WhatsApp yang pesannya sudah tertulis, menurut status_bayar. Panitia tinggal mengetuk dan mengirim.
function kabarPeserta(tab, dari, banyak) {
  const isi = tab.getDataRange().getDisplayValues(), judul = isi[0].map(kecil), di = judul.indexOf('kabari');
  if (di < 0) return;
  for (let b = Math.max(dari, 2); b < dari + banyak && b <= isi.length; b++) {
    const p = {}, sel = tab.getRange(b, di + 1);
    judul.forEach((j, i) => { p[j] = isi[b - 1][i].trim(); });
    const pesan = {
      lunas: `Halo ${p.nama}, pembayaranmu untuk ${p.acara} sudah kami terima. Kode pendaftaranmu ${p.kode}. Sampai jumpa di acara!`,
      ditolak: `Halo ${p.nama}, bukti transfermu untuk ${p.acara} (kode ${p.kode}) belum bisa kami terima. Boleh kirim ulang buktinya di sini?`,
    }[kecil(p.status_bayar)];
    if (pesan && /^62\d{8,13}$/.test(p.wa)) sel.setRichTextValue(SpreadsheetApp.newRichTextValue().setText('Kabari ' + kecil(p.status_bayar)).setLinkUrl(`https://wa.me/${p.wa}?text=${encodeURIComponent(pesan)}`).build());
    else if (isi[b - 1][di]) sel.setValue('');
  }
}

// Jalankan sekali, dan setiap kali kolom google_form diisi. Aman dijalankan ulang.
function siapkan() {
  tabPeserta();
  rekap();
  pinPanitia();
  const dibagikan = bagikanFolder();
  bacaTab('Acara').filter(a => a.google_form).forEach(a => soalWebsite(FormApp.openByUrl(a.google_form)));
  segarkan();
  SpreadsheetApp.getActive().toast(`Siap. Folder bukti transfer bisa dibuka ${dibagikan} panitia lain. Lanjutkan ke Terapkan > Deployment baru.`, 'Website');
}

// Folder bukti transfer hanya bisa dibuka pemiliknya. Bagikan ke panitia yang memang sudah boleh mengubah Spreadsheet ini.
// Kalau panitianya bertambah, jalankan Siapkan sekali lagi.
function bagikanFolder() {
  const folder = folderBerkas(), buku = SpreadsheetApp.getActive();
  try {
    const pemilik = buku.getOwner() ? buku.getOwner().getEmail() : '', ke = buku.getEditors().map(u => u.getEmail()).filter(x => x && x !== pemilik);
    if (ke.length) folder.addViewers(ke);
    return ke.length;
  } catch (e) { console.error(e); return 0; } // mis. dibatasi oleh akun kantor
}

// PIN untuk halaman absen (panitia.html). Dibuat otomatis, dan bisa dilihat atau diganti di tab Pengaturan.
function pinPanitia() {
  const tab = SpreadsheetApp.getActive().getSheetByName('Pengaturan'), isi = tab.getDataRange().getDisplayValues();
  let b = isi.findIndex(r => kecil(r[0]) === 'pin_panitia');
  if (b >= 0 && isi[b][1].trim()) return;
  const huruf = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let baru;
  do {
    const acak = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, '');
    baru = [0, 1, 2, 3, 4, 5, 16, 17].map(i => huruf[parseInt(acak.substr(i * 2, 2), 16) % 32]).join('');
  } while (!pinKuat(baru));
  if (b < 0) { b = isi.length; tab.getRange(b + 1, 1).setValue('pin_panitia'); }
  tab.getRange(b + 1, 2).setNumberFormat('@').setValue(baru);
}
function segarkan() { CacheService.getScriptCache().remove('isi'); }

const balas = teks => ContentService.createTextOutput(teks).setMimeType(ContentService.MimeType.JSON);
const balasIsi = isi => balas(JSON.stringify(isi));
const tolak = pesan => Object.assign(new Error(pesan), { tampil: true }); // alasan yang boleh dibaca pengunjung

// ---------- Isi website ----------
function doGet(e) {
  try {
    const cache = CacheService.getScriptCache();
    let isi = cache.get('isi');
    if (!isi) {
      isi = JSON.stringify(isiWeb());
      try { cache.put('isi', isi, 60); } catch (err) { /* terlalu besar untuk disimpan sementara */ }
    }
    catatLihat(e, isi);
    catatSambungan(e);
    return balas(isi);
  } catch (err) {
    console.error(err);
    return balasIsi({ ok: false });
  }
}

// Berapa kali tiap halaman dibuka. Hanya angka, tanpa data pengunjung. Saat sangat ramai bisa terlewat beberapa.
function catatLihat(e, isi) {
  const h = str(e && e.parameter && e.parameter.lihat);
  if (!/^[A-Za-z0-9_-]{1,80}$/.test(h) || !(Object.keys(HALAMAN_TETAP).includes(h) || isi.includes(`"id":"${h}"`))) return;
  try {
    const n = dilihat();
    n[h] = (n[h] || 0) + 1;
    PropertiesService.getScriptProperties().setProperty('dilihat', JSON.stringify(n));
  } catch (err) { console.error(err); } // isi website lebih penting daripada hitungannya
}
const dilihat = () => JSON.parse(PropertiesService.getScriptProperties().getProperty('dilihat') || '{}');

// Tanda "Tersambung" di baris pertama tab Rekap. Hanya website sendiri yang menyebut dari=website, jadi tandanya tidak menyala
// saat link-nya baru diperiksa atau dibuka sendiri. Ditulis paling sering 10 menit sekali supaya website tidak ikut melambat.
function catatSambungan(e) {
  if (str(e && e.parameter && e.parameter.dari) !== 'website') return;
  try {
    const cache = CacheService.getScriptCache(), kunci = LockService.getScriptLock();
    if (cache.get('tersambung') || !kunci.tryLock(100)) return;
    try {
      cache.put('tersambung', '1', 600);
      const p = PropertiesService.getScriptProperties(), tab = SpreadsheetApp.getActive().getSheetByName(TAB_REKAP);
      p.setProperty('tersambung', sekarang());
      if (!p.getProperty('dikabari') && kabariSambungan()) p.setProperty('dikabari', '1');
      if (tab) tab.getRange(1, 1).setValue(tandaSambungan());
    } finally { kunci.releaseLock(); }
  } catch (err) { console.error(err); } // isi website lebih penting daripada tandanya
}
function tandaSambungan() {
  const kapan = PropertiesService.getScriptProperties().getProperty('tersambung');
  return kapan ? `🟢 Tersambung ke website. Terakhir dibaca ${kapan}.` : '🟠 Belum tersambung ke website. Baris ini berubah sendiri setelah tersambung.';
}

function isiWeb() {
  const o = { ok: true, pengaturan: {} };
  TAB_WEB.forEach(n => {
    const baris = bacaTab(n);
    if (n === 'Pengaturan' || n === 'Tampilan') baris.forEach(b => { if (b.kunci && !rahasia(b.kunci)) o.pengaturan[kecil(b.kunci)] = b.nilai || ''; });
    else o[n.toLowerCase()] = baris.map(b => { KOLOM_RAHASIA.forEach(k => { delete b[k]; }); return b; });
  });
  const peserta = bacaTab(TAB_PESERTA);
  o.acara.forEach(a => { if (penuh(a, peserta)) a.status = 'Penuh'; });
  return o;
}

const aturan = kunci => (bacaTab('Pengaturan').find(b => kecil(b.kunci) === kunci) || {}).nilai || '';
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
// Yang status_bayar-nya "Ditolak" tidak dihitung, jadi tempatnya bisa dipakai orang lain.
const milikAcara = (a, peserta) => peserta.filter(p => p.id_acara === a.id && kecil(p.status_bayar) !== 'ditolak');
function penuh(a, peserta) {
  const kuota = str(a.kuota).match(/\d[\d.]*/); // "2.000 peserta" = 2000. Tanpa angka = tidak dibatasi.
  return kecil(a.status) !== 'tutup' && !!kuota && milikAcara(a, peserta).length >= angka(kuota[0]);
}

function doPost(e) {
  try {
    const { surat, ...jawaban } = layani(JSON.parse(e.postData.contents));
    if (surat) kabari(surat);
    return balasIsi(jawaban);
  } catch (err) {
    console.error(err);
    return balasIsi(err.tampil ? { ok: false, tampil: true, pesan: err.message } : { ok: false });
  }
}

// Satu alamat untuk semua kiriman: cek status, halaman absen (memakai PIN), dan pendaftaran. Dibedakan dari isinya.
function layani(d) {
  const ada = k => !!d && d[k] !== undefined;
  if (ada('cek')) return cekStatus(d);
  if (!ada('pin')) return terima(d);
  if (ada('kontak')) return kontakDarurat(d);
  return ada('hadir') || ada('finish') ? tandai(d) : daftarHadir(d);
}

// Peserta mengecek pendaftarannya sendiri. Harus tahu kode dan nomornya; yang dijawab hanya nama acara dan status bayar.
function cekStatus(d) {
  const kode = String(d.cek).trim().toUpperCase();
  if (!/^SW-[A-Z0-9]{5}$/.test(kode)) throw tolak('Kodenya belum benar. Contoh: SW-AB234.');
  const sering = 'Terlalu sering dicek. Coba lagi beberapa menit lagi.';
  tahan('cek', MAKS_CEK_SEMUA, sering);
  tahan('cek-' + kode, MAKS_CEK, sering);
  const p = bacaTab(TAB_PESERTA).find(x => x.kode === kode && str(x.wa) === str(d.wa));
  if (!p) throw tolak('Pendaftaran tidak ditemukan. Periksa lagi kode dan nomor WhatsApp-nya.');
  return { ok: true, acara: p.acara || '', status: kecil(p.status_bayar) };
}

// ---------- Absen di hari acara (panitia.html) ----------
function periksaPin(d) {
  const pin = aturan('pin_panitia').toUpperCase();
  if (!pinKuat(pin)) throw tolak('PIN panitia belum ada atau mudah ditebak. Kosongkan pin_panitia di tab Pengaturan, lalu pilih menu Website > Siapkan.');
  // HP yang sudah pernah masuk membawa tiket, jadi panitia tidak ikut terkunci saat ada yang menebak-nebak PIN.
  if (d.tiket !== tiketPanitia(pin)) hitungan('pin', MAKS_PIN_SALAH, 'Terlalu banyak PIN yang salah. Coba lagi 5 menit lagi.');
  if (String(d.pin).trim().toUpperCase() === pin) return pin;
  tambah('pin');
  throw tolak('PIN-nya salah. Lihat pin_panitia di tab Pengaturan.');
}
const pinKuat = pin => pin.length >= 8 && /[A-Z]/.test(pin) && /\d/.test(pin) && new Set(pin).size >= 5 && !/SUMEDANG|WALKER|PANITIA|EIGER|ADMIN/.test(pin);
function tiketPanitia(pin) {
  const p = PropertiesService.getScriptProperties(), [lama, tiket] = (p.getProperty('tiket') || '').split(' ');
  if (lama === pin && tiket) return tiket;
  const baru = Utilities.getUuid();
  p.setProperty('tiket', `${pin} ${baru}`);
  return baru;
}

// Hanya yang diperlukan di lapangan: tanpa nomor lengkap, alamat, riwayat kesehatan, atau bukti transfer.
function daftarHadir(d) {
  const tiket = tiketPanitia(periksaPin(d));
  const semua = bacaTab(TAB_PESERTA), hari = hariIni(), t = a => tanggalIso(a.tanggal);
  const acara = bacaTab('Acara').filter(a => a.id && semua.some(p => p.id_acara === a.id)).sort((a, b) => (t(a) < t(b) ? -1 : 1));
  const a = acara.find(x => x.id === d.acara) || acara.find(x => t(x) >= hari) || acara[acara.length - 1];
  const barang = a ? bacaFormulir(a.id).filter(q => q.jenis === 'pesanan' || /kaos|jersey|ukuran/i.test(q.judul)).map(q => kecil(q.judul)) : [];
  const ringkas = p => ({
    kode: p.kode, nama: p.nama || '', wa: str(p.wa).slice(-4), status: p.status_bayar || '', hadir: sudahHadir(p), finish: p.finish || '',
    barang: barang.map(k => p[k]).filter(Boolean).join(', '),
  });
  return { ok: true, tiket, acara: acara.map(x => ({ id: x.id, nama: x.nama })), pilih: a ? a.id : '', peserta: a ? semua.filter(p => p.id_acara === a.id).map(ringkas) : [] };
}
const sudahHadir = p => /^(ya|y|hadir)$/.test(kecil(p.hadir));

// { hadir: kode, ya } saat berangkat, { finish: kode, ya, jam } saat tiba. Jamnya dari HP panitia, karena bisa terkirim belakangan.
function tandai(d) {
  periksaPin(d);
  const finish = d.finish !== undefined, kode = String(finish ? d.finish : d.hadir), kunci = LockService.getScriptLock();
  const isi = (kolom, nilai) => { const sel = selPeserta(kode, kolom); if (!sel) throw tolak('Kode peserta ini tidak ditemukan.'); sel.setNumberFormat('@').setValue(nilai); };
  kunci.waitLock(20000);
  try {
    if (finish) isi('finish', d.ya ? (/^([01]\d|2[0-3])[.:][0-5]\d$/.test(d.jam) ? d.jam : jamIni()).replace(':', '.') : '');
    if (!finish || d.ya) isi('hadir', d.ya ? 'ya' : '');
    if (!finish && !d.ya) isi('finish', '');
    try { rekap(); } catch (err) { console.error(err); }
    return { ok: true };
  } finally { kunci.releaseLock(); }
}

// Dibuka satu per satu saat ada peserta yang butuh pertolongan. Riwayat penyakit dan alamat tetap hanya di Spreadsheet.
function kontakDarurat(d) {
  periksaPin(d);
  tahan('kontak', MAKS_KONTAK, 'Terlalu banyak kontak dibuka. Lihat tab Peserta di Spreadsheet.');
  const p = bacaTab(TAB_PESERTA).find(x => x.kode === String(d.kontak));
  if (!p) throw tolak('Kode peserta ini tidak ditemukan.');
  return { ok: true, nama: p.nama || '', wa: p.wa || '', kontak: Object.keys(p).filter(k => /darurat/.test(k)).map(k => [k, p[k]]) };
}

// Dicari dari kodenya, karena barisnya bisa berpindah kalau panitia mengurutkan tabel.
function selPeserta(kode, kolom) {
  const tab = tabPeserta(), isi = tab.getDataRange().getDisplayValues(), b = isi.findIndex((r, i) => i && r[0] === kode), k = isi[0].map(kecil).indexOf(kolom);
  if (b < 0) return null;
  if (k >= 0) return tab.getRange(b + 1, k + 1);
  tab.getRange(1, isi[0].length + 1).setValue(kolom).setFontWeight('bold'); // tab lama yang belum punya kolom ini
  return tab.getRange(b + 1, isi[0].length + 1);
}

// Tertutup kalau ditutup admin, tanggal tutupnya sudah lewat, atau acaranya sudah mulai.
function sudahTutup(a) {
  const hari = hariIni(), tanggal = tanggalIso(a.tanggal), batas = tanggalIso(a.tutup_daftar), mulai = str(a.jam).match(/(\d{1,2})[.:](\d{2})/);
  if (kecil(a.status) === 'tutup' || (tanggal && tanggal < hari) || (batas && batas < hari)) return true;
  return tanggal === hari && !!mulai && `${mulai[1].padStart(2, '0')}:${mulai[2]}` <= jamIni();
}

function terima(d) {
  if (!d || !/^SW-[A-Z0-9]{5}$/.test(d.kode) || !Array.isArray(d.jawaban) || !Array.isArray(d.berkas)) throw tolak('Isian tidak lengkap.');
  const acara = bacaTab('Acara').find(a => a.id === d.acara);
  if (!acara) throw tolak('Acaranya tidak ditemukan.');
  if (kecil(acara.status) === 'penuh') throw tolak('Kuota acara ini sudah penuh.');
  if (sudahTutup(acara)) throw tolak('Pendaftaran acara ini sudah ditutup.');
  const hari = hariIni(), semua = bacaFormulir(d.acara), lewat = q => q.sampai && q.sampai < hari, soal = semua.filter(q => !lewat(q));
  // Halaman yang dibuka sebelum tanggal ini masih menampilkan pertanyaannya. Jangan sampai pesanannya hilang diam-diam.
  const telat = semua.find(q => lewat(q) && d.jawaban.some(x => Array.isArray(x) && x[0] === q.judul));
  if (telat) throw tolak(`"${telat.judul}" sudah ditutup. Muat ulang halaman ini, lalu periksa lagi totalnya.`);
  const jawab = periksa(soal, d), total = hitungTotal(acara.biaya, soal, jawab);
  if (d.total !== undefined && String(d.total) !== total) throw tolak('Biaya acara ini baru saja berubah. Muat ulang halaman ini, lalu periksa lagi totalnya.');

  const milik = j => { const q = soal.find(x => x.jenis === j); return (q && jawab[q.judul]) || ''; };
  const nama = String(milik('nama')), sudah = { ok: true, kode: d.kode, total };
  // true = kode ini sudah tercatat, mis. dikirim dua kali karena koneksi putus.
  const tercatat = () => {
    const peserta = bacaTab(TAB_PESERTA);
    if (peserta.some(p => p.kode === d.kode)) return true;
    if (penuh(acara, peserta)) { segarkan(); throw tolak('Kuota acara ini sudah penuh.'); }
    // Satu nomor boleh dipakai sekeluarga, tapi nama yang sama dengan nomor yang sama berarti orang yang sama.
    const senomor = milik('wa') ? milikAcara(acara, peserta).filter(p => p.wa === milik('wa')) : [];
    if (senomor.some(p => rapat(p.nama) === rapat(nama))) throw tolak('Nama dan nomor WhatsApp ini sudah terdaftar di acara ini. Hubungi panitia kalau ada yang perlu diubah.');
    if (senomor.length >= MAKS_PER_NOMOR) throw tolak(`Satu nomor WhatsApp hanya bisa mendaftarkan ${MAKS_PER_NOMOR} orang. Hubungi panitia untuk rombongan.`);
    return false;
  };
  if (tercatat()) return sudah;
  tahanSpam();
  tahanUnggahan(Object.values(jawab).reduce((n, v) => n + (v.isi ? v.isi.length * .75 : 0), 0));

  // Mengunggah berkas paling lama, jadi dikerjakan sebelum mengunci supaya pendaftar lain tidak ikut menunggu.
  const link = {}, berkas = [], kunci = LockService.getScriptLock();
  let beres = false, dikunci = false;
  try {
    soal.filter(q => q.jenis === 'berkas' && jawab[q.judul]).forEach((q, i) => {
      const b = jawab[q.judul], file = `${d.kode} ${nama.replace(/[^\p{L}\p{N} .'-]/gu, '').slice(0, 60)}${i ? ` ${i + 1}` : ''}${AKHIRAN[b.tipe]}`;
      berkas.push(folderBerkas().createFile(Utilities.newBlob(Utilities.base64Decode(b.isi), b.tipe, file)));
      link[q.judul] = berkas[berkas.length - 1].getUrl();
    });
    try { kunci.waitLock(30000); dikunci = true; } catch (err) { throw tolak('Pendaftaran sedang sangat ramai. Coba kirim lagi sebentar lagi, isianmu masih ada.'); }
    if (tercatat()) return sudah; // diperiksa sekali lagi: tempatnya bisa terisi selagi mengunggah
    const baris = { kode: d.kode, waktu: new Date().toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' }), acara: acara.nama, nama, wa: milik('wa'), total, status_bayar: total ? 'Belum dicek' : '', hadir: '', finish: '', google_form: acara.google_form ? 'Sedang dikirim' : '', id_acara: acara.id };
    const pertama = ['nama', 'wa'].map(j => soal.find(q => q.jenis === j));
    soal.forEach(q => { if (jawab[q.judul] && !pertama.includes(q)) baris[q.judul] = link[q.judul] || teks(q, jawab[q.judul]); });
    tulis(tabPeserta(), baris);
    beres = true;
    try { rekap(); } catch (err) { console.error(err); } // pendaftarannya sudah tercatat
    if (penuh(acara, bacaTab(TAB_PESERTA))) segarkan(); // website langsung menampilkan penuh
  } finally {
    if (dikunci) kunci.releaseLock();
    if (!beres) berkas.forEach(f => { try { f.setTrashed(true); } catch (err) { console.error(err); } });
  }
  // Setelah tercatat di Spreadsheet, jadi data tetap ada walaupun Google Form menolaknya.
  if (acara.google_form) {
    let hasil = 'Masuk';
    try { isiForm(FormApp.openByUrl(acara.google_form), d.kode, soal, jawab, total, link); } catch (err) { hasil = 'GAGAL: ' + (err.message || err); }
    try { const sel = selPeserta(d.kode, 'google_form'); if (sel) sel.setValue(aman(hasil)); } catch (err) { console.error(err); }
  }
  return { ...sudah, surat: { kode: d.kode, nama, wa: milik('wa'), total, acara: acara.nama } };
}

const tahanSpam = () => tahan('ramai', MAKS_BERUNTUN, 'Pendaftaran sedang sangat ramai. Coba lagi beberapa menit lagi, isianmu masih ada.');
function tahanUnggahan(besar) {
  if (!besar) return;
  const alasan = 'Unggahan sedang ditutup sementara karena terlalu banyak. Coba lagi beberapa jam lagi, atau hubungi panitia.', enamJam = 21600;
  let sisa = Infinity;
  try { const batas = DriveApp.getStorageLimit(); if (batas > 0) sisa = batas - DriveApp.getStorageUsed(); } catch (e) { console.error(e); }
  if (sisa < SISA_DRIVE) throw tolak(alasan);
  hitungan('unggah', MAKS_UNGGAH, alasan, enamJam);
  tambah('unggah', besar / 1e6, enamJam);
}
// Penghitung sementara: hitungan() menolak kalau sudah mencapai batas, tambah() menaikkannya.
const kunciHitung = (nama, detik) => nama + '-' + Math.floor(Date.now() / 1000 / detik);
function hitungan(nama, maks, pesan, detik = 300) {
  if ((Number(CacheService.getScriptCache().get(kunciHitung(nama, detik))) || 0) >= maks) throw tolak(pesan);
}
function tambah(nama, n = 1, detik = 300) {
  const cache = CacheService.getScriptCache(), k = kunciHitung(nama, detik);
  cache.put(k, String((Number(cache.get(k)) || 0) + n), Math.min(detik * 2, 21600));
}
function tahan(nama, maks, pesan) { hitungan(nama, maks, pesan); tambah(nama); }

// ---------- Rekap panitia ----------
// Ditulis ulang seluruhnya setiap kali ada perubahan. Peserta yang status_bayar-nya Ditolak hanya dihitung di kolom Ditolak.
function rekap() {
  const LEBAR = 10, isi = (...x) => [...x, ...Array(LEBAR - x.length).fill('')], lihat = dilihat();
  const peserta = bacaTab(TAB_PESERTA), semuaAcara = bacaTab('Acara').filter(a => a.id), acara = semuaAcara.filter(a => peserta.some(p => p.id_acara === a.id));
  const st = p => kecil(p.status_bayar), uang = x => x.reduce((n, p) => n + angka(p.total), 0);
  const baris = [isi(tandaSambungan()), isi('Rekap pendaftaran. Terisi otomatis, jangan diubah di sini.'), isi(), ['Acara', 'Peserta', 'Lunas', 'Belum dicek', 'Ditolak', 'Uang lunas', 'Uang belum dicek', 'Hadir', 'Finish', 'Halaman dibuka']];
  const kepala = baris.length, tebal = [1, 2, kepala];
  semuaAcara.filter(a => acara.includes(a) || lihat[a.id]).forEach(a => {
    const semua = peserta.filter(p => p.id_acara === a.id), ikut = semua.filter(p => st(p) !== 'ditolak'), lunas = ikut.filter(p => st(p) === 'lunas'), belum = ikut.filter(p => st(p) === 'belum dicek');
    baris.push([aman(a.nama), ikut.length, lunas.length, belum.length, semua.length - ikut.length, uang(lunas), uang(belum), ikut.filter(sudahHadir).length, ikut.filter(p => p.finish).length, lihat[a.id] || 0]);
  });
  Object.keys(HALAMAN_TETAP).filter(h => lihat[h]).forEach(h => { const b = isi(HALAMAN_TETAP[h]); b[LEBAR - 1] = lihat[h]; baris.push(b); });
  const uangSampai = baris.length;
  baris.push(isi(), isi('Acara', 'Pertanyaan', 'Jawaban', 'Jumlah', 'Jumlah lunas'));
  tebal.push(baris.length);
  // Pesanan paling atas. Pertanyaan bersyarat dilewati, karena jawabannya pasti sama.
  const direkap = id => { const s = bacaFormulir(id); return [...s.filter(q => q.jenis === 'pesanan'), ...s.filter(q => ['pilihan', 'daftar', 'centang'].includes(q.jenis) && !q.syarat)]; };
  acara.forEach(a => direkap(a.id).forEach(q => q.pilihan.forEach(o => {
    const ikut = peserta.filter(p => p.id_acara === a.id && st(p) !== 'ditolak'), n = x => x.reduce((s, p) => s + banyak(q, o, p[kecil(q.judul)]), 0);
    baris.push(isi(aman(a.nama), aman(q.judul), aman(o), n(ikut), n(ikut.filter(p => st(p) === 'lunas'))));
  })));
  const buku = SpreadsheetApp.getActive(), tab = buku.getSheetByName(TAB_REKAP) || buku.insertSheet(TAB_REKAP);
  tab.clear();
  tab.getRange(1, 1, baris.length, LEBAR).setValues(baris);
  tebal.forEach(b => tab.getRange(b, 1, 1, LEBAR).setFontWeight('bold'));
  if (uangSampai > kepala) tab.getRange(kepala + 1, 6, uangSampai - kepala, 2).setNumberFormat('"Rp"#,##0');
  return baris;
}

// Berapa kali pilihan ini ada di jawaban yang sudah berbentuk teks, mis. "L ×2, 2XL ×1".
function banyak(q, pilihan, jawaban) {
  const t = `, ${jawaban || ''}, `;
  if (q.jenis === 'pilihan' || q.jenis === 'daftar') return jawaban === pilihan ? 1 : 0;
  if (q.jenis === 'centang') return t.includes(`, ${pilihan}, `) ? 1 : 0;
  const i = t.indexOf(`, ${pilihan} ×`);
  return i < 0 ? 0 : parseInt(t.slice(i + pilihan.length + 4), 10) || 0;
}

// Email ke panitia. Alamat rumah dan riwayat kesehatan pendaftar sengaja tidak ikut dikirim.
const kabari = s => suratPanitia(`Pendaftar baru: ${s.acara}`, [`Nama: ${s.nama}`, `WhatsApp: ${s.wa}`, `Kode: ${s.kode}`, `Total: ${s.total || 'gratis'}`, '', `Data lengkap dan bukti transfer: ${SpreadsheetApp.getActive().getUrl()}`]);
const kabariSambungan = () => suratPanitia('Website sudah tersambung ke Spreadsheet', [
  `Website Sumedang Walkers sudah tersambung ke Spreadsheet ini. Terakhir dibaca ${sekarang()}.`,
  'Mulai sekarang isi website dan pendaftarannya mengikuti Spreadsheet.', '',
  'Coba daftar sekali di website, lihat hasilnya di tab Peserta, lalu hapus baris percobaannya.', '', `Spreadsheet: ${SpreadsheetApp.getActive().getUrl()}`, '', 'Email ini hanya dikirim satu kali.']);
function suratPanitia(judul, baris) {
  try {
    const ke = aturan('email_panitia');
    if (!ke) return false;
    MailApp.sendEmail({ to: ke, subject: judul, name: 'Website Sumedang Walkers', body: baris.join('\n') });
    return true;
  } catch (e) { console.error(e); return false; } // jatah email harian habis: pendaftarannya tetap tercatat
}

function bacaFormulir(id) {
  const isi = bacaTab('Formulir').filter(r => r.pertanyaan), sendiri = isi.filter(r => kecil(r.acara) === kecil(id)), pernah = {};
  const JENIS = [[/^nama/, 'nama'], [/whatsapp/, 'wa'], [/telepon/, 'telp'], [/^angka/, 'angka'], [/^centang/, 'centang'], [/turun/, 'daftar'], [/^pilihan/, 'pilihan'], [/^pesanan/, 'pesanan'], [/^unggah/, 'berkas'], [/^(penjelasan|pembayaran|langkah)/, '']];
  return (sendiri.length ? sendiri : isi.filter(r => !kecil(r.acara))).map(r => {
    const n = pernah[r.pertanyaan] = (pernah[r.pertanyaan] || 0) + 1, pilihan = str(r.pilihan).split(/[|\n]/).map(x => x.trim()).filter(Boolean);
    const cocok = JENIS.find(j => j[0].test(kecil(r.jenis)));
    let jenis = cocok ? cocok[1] : 'teks';
    if (['centang', 'daftar', 'pilihan', 'pesanan'].includes(jenis) && !pilihan.length) jenis = 'teks';
    return { judul: n > 1 ? `${r.pertanyaan} (${n})` : r.pertanyaan, jenis, pilihan, wajib: /^(ya|y|wajib)$/.test(kecil(r.wajib)), harga: angka(r.harga), syarat: r.syarat || '', sampai: tanggalIso(r.sampai) };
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
    if (q.jenis === 'berkas') {
      const tipe = typeof v.isi === 'string' && v.isi.length <= MAKS_BERKAS ? jenisBerkas(v.isi) : '';
      if (!tipe) throw tolak(`Berkas "${q.judul}" bukan foto atau PDF yang bisa dibuka. Coba pakai tangkapan layar.`);
      v = { tipe, isi: v.isi };
    } else if (q.jenis === 'pesanan') {
      const sah = x => Array.isArray(x) && q.pilihan.includes(x[0]) && Number.isInteger(x[1]) && x[1] > 0 && x[1] <= 20;
      if (!Array.isArray(v) || !v.every(sah) || new Set(v.map(x => x[0])).size < v.length) throw salah();
    } else if (q.jenis === 'centang') {
      if (!Array.isArray(v) || !v.every(x => q.pilihan.includes(x)) || new Set(v).size < v.length) throw salah();
    } else {
      v = String(v).trim().slice(0, 2000);
      // Nama ikut masuk ke email dan pesan WhatsApp panitia: satu baris, pendek, tanpa link.
      if (q.jenis === 'nama') { v = v.replace(/[\s\p{C}]+/gu, ' ').trim().slice(0, 100); if (/:\/\/|www\./i.test(v)) throw salah(); }
      if ((q.jenis === 'pilihan' || q.jenis === 'daftar') && !q.pilihan.includes(v)) throw salah();
      if ((q.jenis === 'wa' || q.jenis === 'telp') && !/^62\d{8,13}$/.test(v)) throw salah();
      if (q.jenis === 'angka' && !/^\d{1,9}$/.test(v)) throw salah();
      if (v && !memenuhi(q, v)) throw tolak(`Jawaban "${q.judul}" belum memenuhi syarat acara ini.`);
      if (!v) { if (q.wajib) throw salah(); return; }
    }
    hasil[q.judul] = v;
  });
  return hasil;
}

// Jenis berkas dibaca dari isinya, karena jenis yang disebut pengirim bisa bohong. '' = bukan foto atau PDF.
function jenisBerkas(isi) {
  let awal;
  try { awal = Array.from(Utilities.base64Decode(isi.slice(0, 16))).map(b => String.fromCharCode(b & 255)).join(''); } catch (e) { return ''; }
  const cocok = [[/^\xff\xd8\xff/, 'image/jpeg'], [/^\x89PNG/, 'image/png'], [/^RIFF[^]{4}WEBP/, 'image/webp'], [/^[^]{4}ftyp(hei|hev|mif1|msf1)/, 'image/heic'], [/^%PDF/, 'application/pdf']].find(x => x[0].test(awal));
  return cocok ? cocok[1] : '';
}

// Kolom syarat: jawaban yang diterima untuk Pilihan (satu per baris), atau rentang seperti 17-60 untuk Angka.
function memenuhi(q, v) {
  if (!q.syarat) return true;
  if (q.jenis === 'angka') {
    const m = q.syarat.match(/^(\d*)\s*[-–]\s*(\d*)$/);
    return !m || ((m[1] === '' || Number(v) >= Number(m[1])) && (m[2] === '' || Number(v) <= Number(m[2])));
  }
  return !['pilihan', 'daftar'].includes(q.jenis) || q.syarat.split(/[|\n]/).map(kecil).includes(kecil(v));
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
}

function folderBerkas() {
  const p = PropertiesService.getScriptProperties();
  if (!p.getProperty('folder')) p.setProperty('folder', DriveApp.createFolder('Berkas pendaftar - ' + SpreadsheetApp.getActive().getName()).getId());
  return DriveApp.getFolderById(p.getProperty('folder'));
}

// ---------- Salinan ke Google Form panitia (hanya kalau kolom google_form diisi) ----------
function soalWebsite(form) {
  const cari = () => form.getItems().find(i => i.getTitle() === SOAL_WEBSITE), ada = cari();
  if (ada) return ada;
  form.addParagraphTextItem().setTitle(SOAL_WEBSITE).setHelpText('Diisi otomatis untuk peserta yang mendaftar lewat website.').setRequired(false);
  return cari();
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
const str = s => String(s === undefined || s === null ? '' : s);
const kecil = s => str(s).trim().toLowerCase();
const rapat = s => kecil(s).replace(/\s+/g, ' ');
const hariIni = () => Utilities.formatDate(new Date(), 'Asia/Jakarta', 'yyyy-MM-dd');
const jamIni = () => Utilities.formatDate(new Date(), 'Asia/Jakarta', 'HH:mm');
const BULAN = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const sekarang = () => { const [t, b, h] = hariIni().split('-'); return `${Number(h)} ${BULAN[b - 1]} ${t} jam ${jamIni().replace(':', '.')}`; }; // mis. 24 Des 2026 jam 14.05
const angka = s => Number(str(s).replace(/\D/g, ''));
function tanggalIso(s) {
  const dua = n => n.padStart(2, '0'), t = str(s);
  let m = t.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  if (m) return `${m[1]}-${dua(m[2])}-${dua(m[3])}`;
  m = t.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  return m ? `${m[3]}-${dua(m[2])}-${dua(m[1])}` : '';
}
// Isian yang diawali =, +, -, @ bisa dianggap rumus oleh Sheet; beri tanda kutip di depannya.
function aman(v) {
  const s = str(v);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}
