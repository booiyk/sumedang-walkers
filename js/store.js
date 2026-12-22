import { SHEET_ID, TABS, SHEET_TIMEOUT_MS, INSTAGRAM } from './config.js';
import { parseCSV, rowsToObjects, parseSettings, parseDate, parseTanya } from './data.js';
import { fallbackEvents, fallbackGallery, fallbackSettings, fallbackTanya } from './fallback.js';

// Asal data (source): 'contoh' = Sheet belum diatur, 'sheet' = data terbaru,
// 'simpanan' = Sheet gagal dimuat, memakai salinan dari kunjungan terakhir, 'gagal' = tidak ada data sama sekali.
// Begitu SHEET_ID diisi, acara dan nomor contoh tidak pernah ditampilkan lagi.

export const sheetUrl = tab =>
  `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&headers=1&sheet=${encodeURIComponent(tab)}`;

export function bacaTab(text, tab = '') {
  if (/^\s*</.test(text)) throw new Error(`Sheet ${tab}: bukan CSV (Sheet belum dibagikan?)`);
  return rowsToObjects(parseCSV(text));
}

async function fetchTab(tab, signal) {
  const res = await fetch(sheetUrl(tab), { signal, cache: 'no-store' });
  if (!res.ok) throw new Error(`Sheet ${tab}: ${res.status}`);
  return bacaTab(await res.text(), tab);
}

// Nilai dasar kalau tab Pengaturan kosong atau gagal. Sengaja tanpa nomor WA dan link grup.
const DASAR = {
  link_instagram: INSTAGRAM, sabtu_jam: '06.00', sabtu_titik_kumpul: 'Alun-alun Sumedang',
  judul_pembuka: 'Sumedang Walkers', foto_pembuka: fallbackSettings.foto_pembuka,
};
const isi = o => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== ''));

export function rapikan(events, gallery, settingsRows, tanyaRows) {
  return {
    events: events.filter(e => e.id && e.nama).map(e => ({ ...e, tanggal: parseDate(e.tanggal) || e.tanggal })),
    gallery: gallery.filter(g => g.foto).sort((a, b) => (Number(a.urutan) || 999) - (Number(b.urutan) || 999)),
    settings: { ...DASAR, ...isi(parseSettings(settingsRows)) },
    tanya: parseTanya(tanyaRows),
  };
}

const KUNCI = 'sw-isi';
const simpan = d => { try { localStorage.setItem(KUNCI, JSON.stringify(d)); } catch { /* penyimpanan penuh atau diblokir */ } };
const ambil = () => { try { const d = JSON.parse(localStorage.getItem(KUNCI)); return d?.events && d.settings ? d : null; } catch { return null; } };

let cache;
export function loadAll() {
  return (cache ??= load());
}

async function load() {
  if (!SHEET_ID) return { events: fallbackEvents, gallery: fallbackGallery, settings: { ...fallbackSettings }, tanya: fallbackTanya, source: 'contoh' };
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), SHEET_TIMEOUT_MS);
  const lama = ambil();
  try {
    // Tab Acara wajib ada; tab lain boleh menyusul (memakai salinan terakhir kalau gagal).
    let lengkap = true;
    const boleh = (tab, k) => fetchTab(tab, ctrl.signal).catch(e => { console.warn('[Sumedang Walkers]', e.message); lengkap = false; return k; });
    const [ev, gal, set, tan] = await Promise.all([
      fetchTab(TABS.acara, ctrl.signal), boleh(TABS.dokumentasi, []), boleh(TABS.pengaturan, []), boleh(TABS.tanya, []),
    ]);
    const d = rapikan(ev, gal, set, tan);
    if (lengkap) simpan(d);
    else if (lama) {
      if (!d.gallery.length) d.gallery = lama.gallery;
      if (!set.length) d.settings = lama.settings;
      if (!d.tanya.length) d.tanya = lama.tanya;
    }
    return { ...d, source: 'sheet' };
  } catch (err) {
    console.warn('[Sumedang Walkers] Google Sheet gagal dimuat:', err.message);
    return lama ? { ...lama, source: 'simpanan' } : { events: [], gallery: [], settings: { ...DASAR }, tanya: [], source: 'gagal' };
  } finally {
    clearTimeout(timer);
  }
}
