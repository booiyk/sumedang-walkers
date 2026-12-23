// Formulir pendaftaran yang disusun admin di tab Formulir. Logika murni, tanpa DOM.
// Aturannya diperiksa lagi oleh spreadsheet/Kode.gs; kalau mengubah jenis pertanyaan, ubah keduanya.
import { kecil, parseDaftar, parseDate, todayJakarta, normalizePhone, formatRupiah, namaBarang, terakhir } from './data.js';

const JENIS = [
  [/^nama/, 'nama'], [/whatsapp/, 'wa'], [/telepon/, 'telp'], [/panjang/, 'paragraf'], [/^angka/, 'angka'], [/^email/, 'email'], [/^tanggal/, 'tanggal'],
  [/^centang/, 'centang'], [/turun/, 'daftar'], [/^pilihan/, 'pilihan'], [/^pesanan/, 'pesanan'], [/^unggah/, 'berkas'], [/^penjelasan/, 'penjelasan'], [/^pembayaran/, 'pembayaran'], [/^langkah/, 'langkah'],
];
const BERPILIHAN = ['centang', 'daftar', 'pilihan', 'pesanan'];
const TANPA_ISIAN = ['penjelasan', 'pembayaran', 'langkah'];
const utuh = s => String(s ?? '').trim();
const angka = s => Number(String(s ?? '').replace(/\D/g, ''));

export const adaIsian = q => !TANPA_ISIAN.includes(q.jenis);

// Baris milik acara itu, sesuai urutannya di Sheet. Kalau tidak ada, dipakai baris yang kolom acaranya kosong.
// Pertanyaan yang tanggal di kolom sampai-nya sudah lewat tidak ditampilkan lagi.
export function bacaFormulir(rows, id, hari = todayJakarta()) {
  const isi = (rows || []).filter(r => utuh(r.pertanyaan));
  const sendiri = isi.filter(r => kecil(r.acara) === kecil(id));
  const pernah = {};
  return (sendiri.length ? sendiri : isi.filter(r => !kecil(r.acara))).map((r, i) => {
    const judul = r.pertanyaan.trim(), n = pernah[judul] = (pernah[judul] || 0) + 1;
    const pilihan = parseDaftar(r.pilihan);
    let jenis = JENIS.find(([p]) => p.test(kecil(r.jenis)))?.[1] || 'teks';
    if (BERPILIHAN.includes(jenis) && !pilihan.length) jenis = 'teks';
    return {
      id: `q${i}`, judul: n > 1 ? `${judul} (${n})` : judul, jenis, wajib: /^(ya|y|wajib)$/.test(kecil(r.wajib)), pilihan, harga: angka(r.harga),
      bantuan: utuh(r.keterangan), foto: utuh(r.foto), syarat: utuh(r.syarat), sampai: parseDate(r.sampai) || '',
    };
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
  const pesanan = soal.filter(q => q.jenis === 'pesanan').flatMap(q => (data[q.id] || []).map(([, n]) => q.harga * n));
  const total = pesanan.reduce((a, b) => a + b, angka(biaya));
  return total ? formatRupiah(total) : '';
}

// Rincian di samping formulir: [nama, harga], satu baris untuk tiap ukuran yang dipesan.
export const rincianBiaya = (biaya, soal, data) => [
  ...(utuh(biaya) ? [['Biaya', utuh(biaya)]] : []),
  ...soal.filter(q => q.jenis === 'pesanan' && q.harga).flatMap(q => (data[q.id] || []).map(([o, n]) => [`${namaBarang(q.judul)} ${o} ×${n}`, formatRupiah(q.harga * n)])),
];

export function cekBerkas(file) {
  const foto = /^image\/(jpeg|png|webp|heic|heif)$/.test(file.type);
  if (!foto && file.type !== 'application/pdf') return 'Pakai foto atau PDF.';
  return !foto && file.size > 5e6 ? 'PDF paling besar 5 MB.' : '';
}

// Kolom syarat: jawaban yang diterima untuk Pilihan (satu per baris), atau rentang seperti 17-60 untuk Angka.
function salahSyarat(q, v) {
  if (q.jenis === 'angka') {
    const [, dari, sampai] = q.syarat.match(/^(\d*)\s*[-–]\s*(\d*)$/) || [];
    if ((!dari || +v >= +dari) && (!sampai || +v <= +sampai)) return '';
    return dari && sampai ? `Harus ${dari} sampai ${sampai}.` : dari ? `Paling sedikit ${dari}.` : `Paling banyak ${sampai}.`;
  }
  const boleh = parseDaftar(q.syarat);
  if (!['pilihan', 'daftar'].includes(q.jenis) || !boleh.length || boleh.some(b => kecil(b) === kecil(v))) return '';
  return `Untuk ikut acara ini, jawabannya harus ${boleh.map(b => `"${q.pilihan.find(p => kecil(p) === kecil(b)) || b}"`).join(' atau ')}.`;
}

const kosong = v => (Array.isArray(v) ? !v.length : typeof v === 'string' ? !v.trim() : !v);
const BELUM_DIISI = { berkas: 'Unggah berkasnya dulu.', centang: 'Centang dulu.', pilihan: 'Pilih salah satu.', daftar: 'Pilih salah satu.', pesanan: 'Pilih paling sedikit satu.' };

// Kesalahan tiap isian, mis. { q3: 'Wajib diisi.' }. Kosong = semuanya sudah benar.
export function periksaJawaban(soal, data) {
  const peserta = soal.find(q => q.jenis === 'wa');
  const salah = q => {
    const v = data[q.id];
    if (kosong(v)) return q.wajib ? BELUM_DIISI[q.jenis] || 'Wajib diisi.' : '';
    switch (q.jenis) {
      case 'wa': case 'telp':
        if (!normalizePhone(v)) return 'Nomornya belum benar. Tulis lengkap, diawali 08.';
        return peserta && q !== peserta && normalizePhone(v) === normalizePhone(data[peserta.id]) ? 'Pakai nomor yang berbeda dari nomormu.' : '';
      case 'angka': return /^\d{1,9}$/.test(v.trim()) ? salahSyarat(q, v.trim()) : 'Isi dengan angka saja.';
      case 'email': return /^\S+@\S+\.\S+$/.test(v.trim()) ? '' : 'Alamat emailnya belum benar.';
      case 'berkas': return cekBerkas(v);
      default: return salahSyarat(q, v);
    }
  };
  return Object.fromEntries(soal.filter(adaIsian).map(q => [q.id, salah(q)]).filter(([, pesan]) => pesan));
}

// Yang dikirim ke Spreadsheet: [judul, jawaban]. Berkas dikirim terpisah.
export const susunJawaban = (soal, data) => soal.filter(q => adaIsian(q) && q.jenis !== 'berkas' && !kosong(data[q.id])).map(q => {
  const v = data[q.id];
  return [q.judul, ['wa', 'telp'].includes(q.jenis) ? normalizePhone(v) : typeof v === 'string' ? v.trim() : v];
});

// Untuk pesan WhatsApp ke admin.
export const barisJawaban = (soal, data) => susunJawaban(soal, data).map(([j, v]) => {
  const q = soal.find(x => x.judul === j), t = q.jenis === 'pesanan' ? rincian(v) : [].concat(v).join(', ');
  return `${j}${/[?:]$/.test(j) ? '' : ':'} ${t}`;
});
