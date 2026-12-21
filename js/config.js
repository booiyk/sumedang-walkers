// ====== PENGATURAN WEBSITE ======
// Isi SHEET_ID dengan ID Google Sheet admin (bagian di antara /d/ dan /edit pada link Sheet).
// Contoh link: https://docs.google.com/spreadsheets/d/1AbCdEf.../edit  ->  SHEET_ID = '1AbCdEf...'
// Selama kosong, website memakai data contoh di js/fallback.js.
export const SHEET_ID = '';

// Nama tab di Google Sheet (harus sama persis).
export const TABS = { acara: 'Acara', dokumentasi: 'Dokumentasi', pengaturan: 'Pengaturan' };

// Batas waktu menunggu Google Sheet (milidetik) sebelum memakai data cadangan.
export const SHEET_TIMEOUT_MS = 5000;

// Koordinat Sumedang untuk suhu (Open-Meteo).
export const LOKASI = { lat: -6.8575, lon: 107.9208 };
