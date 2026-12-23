// Gambar bukti daftar yang bisa disimpan peserta: nama, kode, dan acaranya. Dibuat di HP peserta, tidak dikirim ke mana pun.
import { terakhir } from './data.js';

const L = 1080, T = 1350, TEPI = 80;
const judul = u => `800 ${u}px Archivo, "Arial Narrow", sans-serif`, isiHuruf = u => `600 ${u}px Inter, sans-serif`;
const gaya = nama => getComputedStyle(document.documentElement).getPropertyValue(nama).trim();

function baris(x, teks, lebar) {
  const hasil = [''];
  for (const k of teks.split(/\s+/)) {
    const coba = `${terakhir(hasil)} ${k}`.trim();
    if (terakhir(hasil) && x.measureText(coba).width > lebar) hasil.push(k); else hasil[hasil.length - 1] = coba;
  }
  return hasil;
}

// Tulis teks sebesar mungkin, paling banyak `maks` baris. Mengembalikan letak di bawahnya.
function tulis(x, teks, y, { font, besar, kecil, maks = 1, warna, jarak = font === isiHuruf ? 1.22 : .98 }) {
  let ukuran = besar, isi;
  for (;; ukuran -= 4) {
    x.font = font(ukuran);
    isi = baris(x, teks, L - TEPI * 2);
    if ((isi.length <= maks && isi.every(b => x.measureText(b).width <= L - TEPI * 2)) || ukuran <= kecil) break;
  }
  x.fillStyle = warna;
  for (const b of isi.slice(0, maks)) { y += ukuran * jarak; x.fillText(b, TEPI, y, L - TEPI * 2); }
  return y;
}

export async function gambarBukti(data, denganLogo = true) {
  const { nama, kode, acara, kapan, tempat, catatan } = data;
  await Promise.all([document.fonts.load(judul(80), 'A'), document.fonts.load(isiHuruf(40), 'A')]).catch(() => {});
  const c = document.createElement('canvas'), x = c.getContext('2d'), utama = gaya('--orange'), putih = gaya('--white');
  c.width = L; c.height = T;
  x.fillStyle = gaya('--bg'); x.fillRect(0, 0, L, T);
  const logo = document.querySelector('.nav__logo img');
  if (denganLogo && logo?.naturalWidth) x.drawImage(logo, TEPI, TEPI, 300, 300 * logo.naturalHeight / logo.naturalWidth);
  let y = tulis(x, acara.toUpperCase(), 230, { font: judul, besar: 130, kecil: 64, maks: 3, warna: utama });
  y = tulis(x, kapan, y + 34, { font: isiHuruf, besar: 40, kecil: 30, maks: 2, warna: putih });
  tulis(x, tempat, y + 14, { font: isiHuruf, besar: 40, kecil: 30, maks: 2, warna: putih });
  x.fillStyle = utama; x.fillRect(0, 850, L, T - 850);
  const gelap = gaya('--ink');
  y = tulis(x, nama, 890, { font: isiHuruf, besar: 56, kecil: 34, maks: 2, warna: gelap });
  tulis(x, kode, y + 10, { font: judul, besar: 210, kecil: 90, warna: gelap });
  tulis(x, catatan, T - 130, { font: isiHuruf, besar: 32, kecil: 26, maks: 2, warna: gelap });
  // Logo dari Google Drive tidak boleh ikut disimpan oleh browser. Kalau begitu, gambarnya dibuat tanpa logo.
  try { return await new Promise(r => c.toBlob(r, 'image/png')); } catch { return denganLogo ? gambarBukti(data, false) : null; }
}
