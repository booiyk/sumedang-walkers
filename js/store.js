import { SCRIPT_URL, TUNGGU_MS, BATAS_MS, INSTAGRAM } from './config.js';
import { parseDate, parseTanya, batasWaktu } from './data.js';
import { SALINAN } from './salinan.js';
import { fallbackEvents, fallbackGallery, fallbackSettings, fallbackTanya, fallbackFormulir } from './fallback.js';

// Asal data (source): 'contoh' = Spreadsheet belum diatur, 'sheet' = data terbaru,
// 'simpanan' = Spreadsheet lambat atau gagal, memakai salinan terakhir, 'gagal' = tidak ada data sama sekali.
// Begitu SCRIPT_URL diisi, acara dan nomor contoh tidak pernah ditampilkan lagi.

export const alamatSkrip = str => /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.exec(String(str ?? '').trim())?.[0] || '';

// Nilai dasar kalau tab Pengaturan atau Tampilan kosong. Sengaja tanpa nomor WA dan link grup.
const DASAR = {
  link_instagram: INSTAGRAM, sabtu_jam: '06.00', sabtu_titik_kumpul: 'Alun-alun Sumedang',
  judul_pembuka: 'Sumedang Walkers', foto_pembuka: fallbackSettings.foto_pembuka,
};
const isi = o => Object.fromEntries(Object.entries(o || {}).filter(([, v]) => v !== ''));

export function rapikan({ acara = [], dokumentasi = [], pengaturan = {}, tanya = [], formulir = [] }) {
  return {
    events: acara.filter(e => e.id && e.nama).map(e => ({ ...e, tanggal: parseDate(e.tanggal) || e.tanggal || '' })),
    gallery: dokumentasi.filter(g => g.foto).sort((a, b) => (Number(a.urutan) || 999) - (Number(b.urutan) || 999)),
    settings: { ...DASAR, ...isi(pengaturan) },
    tanya: parseTanya(tanya),
    formulir,
  };
}

const KUNCI = 'sw-isi-2';
const simpan = d => { try { localStorage.setItem(KUNCI, JSON.stringify(d)); } catch { /* penyimpanan penuh atau diblokir */ } };
const ambil = () => { try { const d = JSON.parse(localStorage.getItem(KUNCI)); return d?.events && d.settings && d.formulir ? d : null; } catch { return null; } };

let cache;
export function loadAll(halaman = '') {
  return (cache ??= load(halaman));
}

// Halaman yang dibuka dihitung sekali per kunjungan, menumpang pengambilan isi website. Tidak ada data pengunjung yang dikirim.
function catat(halaman) {
  if (!halaman) return '';
  try { if (sessionStorage.getItem('sw-lihat-' + halaman)) return ''; sessionStorage.setItem('sw-lihat-' + halaman, 1); } catch { /* penyimpanan diblokir */ }
  return `?lihat=${encodeURIComponent(halaman)}`;
}

// Langsung dari Spreadsheet. `mentah` = jawaban skrip apa adanya, dipakai alat/halaman.mjs untuk membuat salinan.
export async function ambilIsi(url = alamatSkrip(SCRIPT_URL)) {
  const res = await fetch(url, { signal: batasWaktu(BATAS_MS) });
  const d = await res.json();
  if (!d.ok || !Array.isArray(d.acara)) throw new Error('jawabannya tidak dikenal');
  return d;
}

async function load(halaman) {
  if (!SCRIPT_URL) return { events: fallbackEvents, gallery: fallbackGallery, settings: { ...fallbackSettings }, tanya: parseTanya(fallbackTanya), formulir: fallbackFormulir, source: 'contoh' };
  const lama = ambil() || (SALINAN && rapikan(SALINAN));
  const baru = ambilIsi(alamatSkrip(SCRIPT_URL) + catat(halaman)).then(d => { const r = rapikan(d); simpan(r); return { ...r, source: 'sheet' }; });
  const cadangan = () => (lama ? { ...lama, source: 'simpanan' } : { events: [], gallery: [], settings: { ...DASAR }, tanya: [], formulir: [], source: 'gagal' });
  const aman = baru.catch(e => { console.warn('[Sumedang Walkers] Spreadsheet gagal dimuat:', e.message); return cadangan(); });
  // Sudah ada salinan: jangan menunggu lama. Isi terbaru tetap disimpan untuk kunjungan berikutnya.
  return lama ? Promise.race([aman, new Promise(r => setTimeout(() => r(cadangan()), TUNGGU_MS))]) : aman;
}
