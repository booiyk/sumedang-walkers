// ====== PENGATURAN WEBSITE ======
// Isi SHEET_ID dengan ID Google Sheet admin (bagian di antara /d/ dan /edit pada link Sheet).
// Contoh link: https://docs.google.com/spreadsheets/d/1AbCdEf.../edit  ->  SHEET_ID = '1AbCdEf...'
// Selama kosong, website memakai data contoh di js/fallback.js.
export const SHEET_ID = '';

// Alamat website setelah online, mis. 'https://sumedangwalkers.netlify.app' (tanpa garis miring di akhir).
// Dipakai alat/halaman.mjs untuk gambar pratinjau saat link dibagikan di WhatsApp dan Instagram.
export const SITE_URL = '';

// Dipakai kalau Google Sheet gagal dimuat, supaya pengunjung tetap punya jalan menghubungi komunitas.
export const INSTAGRAM = 'https://www.instagram.com/sumedang_walkers';

// Nama tab di Google Sheet (harus sama persis).
export const TABS = { acara: 'Acara', dokumentasi: 'Dokumentasi', pengaturan: 'Pengaturan', tanya: 'Tanya' };

// Batas waktu menunggu Google Sheet (milidetik).
export const SHEET_TIMEOUT_MS = 5000;

// Koordinat Sumedang untuk suhu (Open-Meteo).
export const LOKASI = { lat: -6.8575, lon: 107.9208 };
