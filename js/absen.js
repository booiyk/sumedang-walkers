// Logika halaman absen panitia (panitia.html), tanpa tampilan supaya mudah diuji.
const kecil = s => String(s ?? '').trim().toLowerCase();
const rapat = s => kecil(s).replace(/[^\p{L}\p{N}]/gu, '');

const PILAH = { belum: p => !p.hadir, bayar: p => p.status && kecil(p.status) !== 'lunas' };

// Cari dengan nama, kode (boleh tanpa SW-), atau 4 angka terakhir nomor WhatsApp.
export function saring(peserta, cari = '', pilah = '') {
  const q = kecil(cari).replace(/\s+/g, ' '), k = rapat(cari).replace(/^sw(?=.{5}$)/, '');
  return peserta
    .filter(p => (PILAH[pilah]?.(p) ?? true) && (!q || kecil(p.nama).includes(q) || (k.length > 1 && rapat(p.kode).slice(2).includes(k)) || (k.length === 4 && p.wa === k)))
    .sort((a, b) => a.nama.localeCompare(b.nama, 'id'));
}

export function hitungHadir(peserta) {
  const ikut = peserta.filter(p => kecil(p.status) !== 'ditolak');
  return { hadir: ikut.filter(p => p.hadir).length, semua: ikut.length };
}

// Tanda yang belum terkirim karena sinyal hilang tetap terlihat di daftar.
export const denganAntrean = (peserta, antre) => peserta.map(p => (p.kode in antre ? { ...p, hadir: antre[p.kode], tunggu: true } : p));
