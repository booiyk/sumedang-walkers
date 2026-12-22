// ====== PENGATURAN WEBSITE ======
// Alamat skrip Spreadsheet (spreadsheet/Kode.gs), berakhiran /exec. Diisi oleh Actions > Sambungkan Spreadsheet; caranya ada di README.md.
// Selama kosong, website memakai data contoh di js/fallback.js dan formulirnya belum mengirim apa pun.
export const SCRIPT_URL = '';

// Boleh dibiarkan kosong: di GitHub Pages alamatnya terisi sendiri. Isi hanya kalau memasang di tempat lain (tanpa garis miring di akhir).
// Dipakai alat/halaman.mjs untuk gambar pratinjau saat link dibagikan di WhatsApp dan Instagram.
export const SITE_URL = '';

// Dipakai kalau Spreadsheet gagal dimuat, supaya pengunjung tetap punya jalan menghubungi komunitas.
export const INSTAGRAM = 'https://www.instagram.com/sumedang_walkers';

// Menunggu Spreadsheet (milidetik): TUNGGU kalau sudah ada salinan isi yang lama, BATAS kalau belum ada sama sekali.
export const TUNGGU_MS = 2500, BATAS_MS = 12000;

// Koordinat Sumedang untuk suhu (Open-Meteo).
export const LOKASI = { lat: -6.8575, lon: 107.9208 };
