// Formulir pendaftaran yang disusun admin di tab Formulir. Logika murni, tanpa DOM.
// Aturannya diperiksa lagi oleh spreadsheet/Kode.gs; kalau mengubah jenis pertanyaan, ubah keduanya.
import { parseDaftar, parseDate, todayJakarta, normalizePhone, formatRupiah, namaBarang, terakhir } from './data.js';

const JENIS = [
  [/^nama/, 'nama'], [/whatsapp/, 'wa'], [/telepon/, 'telp'], [/panjang/, 'paragraf'], [/^angka/, 'angka'], [/^email/, 'email'], [/^tanggal/, 'tanggal'],
  [/^centang/, 'centang'], [/turun/, 'daftar'], [/^pilihan/, 'pilihan'], [/^pesanan/, 'pesanan'], [/^unggah/, 'berkas'], [/^penjelasan/, 'penjelasan'], [/^pembayaran/, 'pembayaran'], [/^langkah/, 'langkah'],
];
const BERPILIHAN = ['centang', 'daftar', 'pilihan', 'pesanan'];
const TANPA_ISIAN = ['penjelasan', 'pembayaran', 'langkah'];
const kecil = s => String(s ?? '').trim().toLowerCase();
const angka = s => Number(String(s ?? '').replace(/\D/g, ''));

export const adaIsian = q => !TANPA_ISIAN.includes(q.jenis);

// Baris milik acara itu, sesuai urutannya di Sheet. Kalau tidak ada, dipakai baris yang kolom acaranya kosong.
// Pertanyaan yang tanggal di kolom sampai-nya sudah lewat tidak ditampilkan lagi.
export function bacaFormulir(rows, id, hari = todayJakarta()) {
  const isi = (rows || []).filter(r => String(r.pertanyaan ?? '').trim());
  const sendiri = isi.filter(r => kecil(r.acara) === kecil(id));
  const pernah = {};
  return (sendiri.length ? sendiri : isi.filter(r => !kecil(r.acara))).map((r, i) => {
    const judul = r.pertanyaan.trim(), n = pernah[judul] = (pernah[judul] || 0) + 1;
    const pilihan = parseDaftar(r.pilihan);
    let jenis = JENIS.find(([p]) => p.test(kecil(r.jenis)))?.[1] || 'teks';
    if (BERPILIHAN.includes(jenis) && !pilihan.length) jenis = 'teks';
    return { id: `q${i}`, sampai: parseDate(r.sampai) || '', judul: n > 1 ? `${judul} (${n})` : judul, jenis, wajib: /^(ya|y|wajib)$/.test(kecil(r.wajib)), pilihan, harga: angka(r.harga), syarat: String(r.syarat ?? '').trim(), bantuan: String(r.keterangan ?? '').trim(), foto: String(r.foto ?? '').trim() };
  }).filter(q => !q.sampai || q.sampai >= hari);
}

// Baris berjenis Langkah membagi formulir menjadi beberapa halaman kecil. Tanpa baris itu, semuanya di satu halaman.
export function bagiLangkah(soal) {
  const bagian = [{ judul: '', soal: [] }];
  for (const q of soal) if (q.jenis === 'langkah') bagian.push({ judul: q.judul, soal: [] }); else terakhir(bagian).soal.push(q);
  return bagian.filter(b => b.soal.length);
}

// Dua kolom di layar lebar: isian yang sendirian di barisnya dilebarkan. true = selebar formulir.
export function isiSisa(lebar) {
  const hasil = [...lebar];
  let kiri = -1; // isian di kolom kiri yang belum punya pasangan
  lebar.forEach((l, i) => {
    if (l) { if (kiri >= 0) hasil[kiri] = true; kiri = -1; } else kiri = kiri >= 0 ? -1 : i;
  });
  if (kiri >= 0) hasil[kiri] = true;
  return hasil;
}

// Nomor rekening atau dompet digital di langkah pembayaran, untuk tombol Salin. Nominal rupiah dan tanggal bukan nomor.
export function nomorSalin(teks) {
  const s = String(teks ?? ''), pola = /(^|[^\d.,/])(\d(?:[ -]?\d){7,})(?![\d.,]*\d|\/)/g;
  for (let m; (m = pola.exec(s));) {
    const awal = m.index + m[1].length;
    if (!/rp\s?$/i.test(s.slice(0, awal))) return m[2].replace(/\D/g, '');
    pola.lastIndex = awal + 1;
  }
  return '';
}

export const rincian = pesanan => (pesanan || []).map(([p, n]) => `${p} ×${n}`).join(', ');

export function hitungTotal(biaya, soal, data) {
  const n = angka(biaya) + soal.filter(q => q.jenis === 'pesanan').reduce((a, q) => a + q.harga * (data[q.id] || []).reduce((b, [, k]) => b + k, 0), 0);
  return n ? formatRupiah(n) : '';
}

// Rincian di samping formulir: [nama, harga], satu baris untuk tiap ukuran yang dipesan.
export const rincianBiaya = (biaya, soal, data) => [
  ...(String(biaya ?? '').trim() ? [['Biaya', String(biaya).trim()]] : []),
  ...soal.filter(q => q.jenis === 'pesanan' && q.harga).flatMap(q => (data[q.id] || []).map(([o, n]) => [`${namaBarang(q.judul)} ${o} ×${n}`, formatRupiah(q.harga * n)])),
];

export function cekBerkas(file) {
  const foto = /^image\/(jpeg|png|webp|heic|heif)$/.test(file.type);
  if (!foto && file.type !== 'application/pdf') return 'Pakai foto atau PDF.';
  return !foto && file.size > 5e6 ? 'PDF paling besar 5 MB.' : '';
}

// Kolom syarat: jawaban yang diterima untuk Pilihan (satu per baris), atau rentang seperti 17-60 untuk Angka.
function salahSyarat(q, v) {
  if (!q.syarat) return '';
  if (q.jenis === 'angka') {
    const m = q.syarat.match(/^(\d*)\s*[-–]\s*(\d*)$/);
    if (!m || ((m[1] === '' || +v >= +m[1]) && (m[2] === '' || +v <= +m[2]))) return '';
    return m[1] && m[2] ? `Harus ${m[1]} sampai ${m[2]}.` : m[1] ? `Paling sedikit ${m[1]}.` : `Paling banyak ${m[2]}.`;
  }
  const boleh = q.syarat.split(/[|\n]/).map(x => x.trim()).filter(Boolean);
  if (!['pilihan', 'daftar'].includes(q.jenis) || boleh.some(b => kecil(b) === kecil(v))) return '';
  return `Untuk ikut acara ini, jawabannya harus ${boleh.map(b => `"${q.pilihan.find(p => kecil(p) === kecil(b)) || b}"`).join(' atau ')}.`;
}

const kosong = v => (Array.isArray(v) ? !v.length : typeof v === 'string' ? !v.trim() : !v);

export function periksaJawaban(soal, data) {
  const e = {}, peserta = soal.find(q => q.jenis === 'wa');
  for (const q of soal.filter(adaIsian)) {
    const v = data[q.id];
    if (kosong(v)) {
      if (q.wajib) e[q.id] = { berkas: 'Unggah berkasnya dulu.', centang: 'Centang dulu.', pilihan: 'Pilih salah satu.', daftar: 'Pilih salah satu.', pesanan: 'Pilih paling sedikit satu.' }[q.jenis] || 'Wajib diisi.';
    } else if (q.jenis === 'wa' || q.jenis === 'telp') {
      if (!normalizePhone(v)) e[q.id] = 'Nomornya belum benar. Tulis lengkap, diawali 08.';
      else if (q !== peserta && peserta && normalizePhone(v) === normalizePhone(data[peserta.id])) e[q.id] = 'Pakai nomor yang berbeda dari nomormu.';
    } else if (q.jenis === 'angka') { const s = /^\d{1,9}$/.test(v.trim()) ? salahSyarat(q, v.trim()) : 'Isi dengan angka saja.'; if (s) e[q.id] = s; }
    else if (q.jenis === 'email') { if (!/^\S+@\S+\.\S+$/.test(v.trim())) e[q.id] = 'Alamat emailnya belum benar.'; }
    else if (q.jenis === 'berkas') { const s = cekBerkas(v); if (s) e[q.id] = s; }
    else if (salahSyarat(q, v)) e[q.id] = salahSyarat(q, v);
  }
  return e;
}

// Yang dikirim ke Spreadsheet: [judul, jawaban]. Berkas dikirim terpisah.
export const susunJawaban = (soal, data) => soal.filter(q => adaIsian(q) && q.jenis !== 'berkas' && !kosong(data[q.id]))
  .map(q => [q.judul, q.jenis === 'wa' || q.jenis === 'telp' ? normalizePhone(data[q.id]) : typeof data[q.id] === 'string' ? data[q.id].trim() : data[q.id]]);

// Untuk pesan WhatsApp ke admin.
export const barisJawaban = (soal, data) => susunJawaban(soal, data).map(([j, v]) => {
  const q = soal.find(x => x.judul === j), t = q.jenis === 'pesanan' ? rincian(v) : [].concat(v).join(', ');
  return `${j}${/[?:]$/.test(j) ? '' : ':'} ${t}`;
});
