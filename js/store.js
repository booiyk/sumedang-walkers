import { SHEET_ID, TABS, SHEET_TIMEOUT_MS } from './config.js';
import { parseCSV, rowsToObjects, parseSettings, parseDate } from './data.js';
import { fallbackEvents, fallbackGallery, fallbackSettings } from './fallback.js';

const sheetUrl = tab =>
  `https://docs.google.com/spreadsheets/d/${SHEET_ID}/gviz/tq?tqx=out:csv&sheet=${encodeURIComponent(tab)}`;

async function fetchTab(tab, signal) {
  const res = await fetch(sheetUrl(tab), { signal, cache: 'no-store' });
  if (!res.ok) throw new Error(`Sheet ${tab}: ${res.status}`);
  const text = await res.text();
  if (/^\s*</.test(text)) throw new Error(`Sheet ${tab}: bukan CSV (Sheet belum dibagikan?)`);
  return rowsToObjects(parseCSV(text));
}

function fallback() {
  return { events: fallbackEvents, gallery: fallbackGallery, settings: { ...fallbackSettings }, source: 'fallback' };
}

let cache;
export function loadAll() {
  return (cache ??= load());
}

async function load() {
  if (!SHEET_ID) return fallback();
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), SHEET_TIMEOUT_MS);
  try {
    const [events, gallery, settingsRows] = await Promise.all([
      fetchTab(TABS.acara, ctrl.signal),
      fetchTab(TABS.dokumentasi, ctrl.signal).catch(() => fallbackGallery),
      fetchTab(TABS.pengaturan, ctrl.signal).catch(() => []),
    ]);
    const cleanEvents = events
      .filter(e => e.id && e.nama)
      .map(e => ({ ...e, tanggal: parseDate(e.tanggal) || e.tanggal }));
    if (!cleanEvents.length) throw new Error('Tab Acara kosong');
    const sortedGallery = gallery
      .filter(g => g.foto)
      .sort((a, b) => (Number(a.urutan) || 999) - (Number(b.urutan) || 999));
    return {
      events: cleanEvents,
      gallery: sortedGallery.length ? sortedGallery : fallbackGallery,
      settings: { ...fallbackSettings, ...parseSettings(settingsRows) },
      source: 'sheet',
    };
  } catch (err) {
    console.warn('[Sumedang Walkers] Memakai data cadangan:', err.message);
    return fallback();
  } finally {
    clearTimeout(timer);
  }
}
