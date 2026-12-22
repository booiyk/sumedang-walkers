// Logika halaman absen panitia (panitia.html), tanpa tampilan supaya mudah diuji.
const kecil = s => String(s ?? '').trim().toLowerCase();
const rapat = s => kecil(s).replace(/[^\p{L}\p{N}]/gu, '');

// Cari dengan nama, kode (boleh tanpa SW-), atau 4 angka terakhir nomor WhatsApp.
// Di tahap finish yang tampil hanya yang berangkat. Kalau sedang dicari, semua tampil: bisa saja ada yang terlewat saat start.
export function saring(peserta, cari = '', pilah = '', tahap = 'hadir') {
  const q = kecil(cari).replace(/\s+/g, ' '), k = rapat(cari).replace(/^sw(?=.{5}$)/, '');
  const cocok = { belum: p => !p[tahap], bayar: p => p.status && kecil(p.status) !== 'lunas' }[pilah] || (() => true);
  return peserta
    .filter(p => cocok(p) && (tahap === 'hadir' || q || p.hadir) && (!q || kecil(p.nama).includes(q) || (k.length > 1 && rapat(p.kode).slice(2).includes(k)) || (k.length === 4 && p.wa === k)))
    .sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
}

export function hitungHadir(peserta) {
  const ikut = peserta.filter(p => kecil(p.status) !== 'ditolak'), banyak = k => ikut.filter(p => p[k]).length;
  return { hadir: banyak('hadir'), finish: banyak('finish'), semua: ikut.length };
}

// Tanda yang belum terkirim karena sinyal hilang tetap terlihat di daftar.
// Isi antrean: { 'hadir SW-ABC23': 'ya', 'finish SW-ABC23': '11.42' }. Kosong = dibatalkan.
export const denganAntrean = (peserta, antre) => peserta.map(p => {
  const h = antre['hadir ' + p.kode], f = antre['finish ' + p.kode];
  return h === undefined && f === undefined ? p : { ...p, hadir: !!(f || (h ?? p.hadir)), finish: h === '' && !f ? '' : f ?? p.finish, tunggu: true };
});

// Daftar terakhir, supaya halaman tetap bisa dipakai tanpa sinyal. Isinya data peserta, jadi hanya berlaku sehari.
const KUNCI = 'sw-daftar', UMUR = 24 * 3600e3;
export function simpanDaftar(toko, d, kini = Date.now()) {
  try { toko.setItem(KUNCI, JSON.stringify({ t: kini, d })); } catch { /* penyimpanan penuh atau diblokir */ }
}
export function ambilDaftar(toko, kini = Date.now()) {
  try {
    const x = JSON.parse(toko.getItem(KUNCI));
    if (x && kini - x.t < UMUR) return x;
  } catch { /* isinya rusak */ }
  hapusDaftar(toko);
  return null;
}
export function hapusDaftar(toko) { try { toko.removeItem(KUNCI); } catch { /* penyimpanan diblokir */ } }
