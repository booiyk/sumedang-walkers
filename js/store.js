import { SCRIPT_URL, TUNGGU_MS, BATAS_MS, INSTAGRAM } from './config.js';
import { parseDate, parseTanya, batasWaktu, jeda, lokal, sesi } from './data.js';
import { SALINAN } from './salinan.js';
import { fallbackEvents, fallbackGallery, fallbackSettings, fallbackTanya, fallbackFormulir } from './fallback.js';

// Asal data (source): 'contoh' = Spreadsheet belum diatur, 'sheet' = data terbaru,
// 'simpanan' = Spreadsheet lambat atau gagal, memakai salinan terakhir, 'gagal' = tidak ada data sama sekali.
// Begitu SCRIPT_URL diisi, acara dan nomor contoh tidak pernah ditampilkan lagi.

export const alamatSkrip = str => /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.exec(String(str ?? '').trim())?.[0] || '';
export const SKRIP = alamatSkrip(SCRIPT_URL); // kosong selama Spreadsheet belum disambungkan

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

// Salinan isi terakhir di HP pengunjung, dipakai saat Spreadsheet lambat atau gagal.
const KUNCI = 'sw-isi-2';
const ambil = () => { try { const d = JSON.parse(lokal.getItem(KUNCI)); return d?.events && d.settings && d.formulir ? d : null; } catch { return null; } };

// Alamat baca untuk website. `dari` menyalakan tanda "Tersambung" di tab Rekap, dan `lihat` menghitung halaman yang dibuka
// sekali per kunjungan. Tidak ada data pengunjung yang dikirim.
export function alamatIsi(halaman = '', url = SKRIP) {
  const kunci = 'sw-lihat-' + halaman, alamat = `${url}?dari=website`;
  if (!halaman || sesi.getItem(kunci)) return alamat;
  sesi.setItem(kunci, 1);
  return `${alamat}&lihat=${encodeURIComponent(halaman)}`;
}

// Jawaban skrip apa adanya. alat/halaman.mjs memakainya untuk membuat js/salinan.js.
export async function ambilIsi(url = SKRIP) {
  const res = await fetch(url, { signal: batasWaktu(BATAS_MS) });
  const d = await res.json();
  if (!d.ok || !Array.isArray(d.acara)) throw new Error('jawabannya tidak dikenal');
  return d;
}

// `halaman` = halaman yang sedang dibuka, untuk hitungan pengunjung di atas.
export async function loadAll(halaman = '') {
  if (!SCRIPT_URL) return { events: fallbackEvents, gallery: fallbackGallery, settings: { ...fallbackSettings }, tanya: parseTanya(fallbackTanya), formulir: fallbackFormulir, source: 'contoh' };
  const lama = ambil() || (SALINAN && rapikan(SALINAN));
  const cadangan = lama ? { ...lama, source: 'simpanan' } : { ...rapikan({}), source: 'gagal' };
  const baru = ambilIsi(alamatIsi(halaman)).then(d => {
    const hasil = rapikan(d);
    lokal.setItem(KUNCI, JSON.stringify(hasil));
    return { ...hasil, source: 'sheet' };
  }).catch(e => { console.warn('[Sumedang Walkers] Spreadsheet gagal dimuat:', e.message); return cadangan; });
  // Sudah ada salinan: jangan menunggu lama. Isi terbaru tetap disimpan untuk kunjungan berikutnya.
  return lama ? Promise.race([baru, jeda(TUNGGU_MS).then(() => cadangan)]) : baru;
}
