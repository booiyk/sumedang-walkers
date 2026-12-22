// Isian formulir yang belum terkirim, disimpan di HP peserta. Berkas tidak bisa disimpan, jadi harus dipilih lagi.
const KUNCI = 'sw-draf', UMUR = 24 * 3600e3;
const baca = toko => { try { const d = JSON.parse(toko.getItem(KUNCI)); return d && typeof d === 'object' ? d : {}; } catch { return {}; } };
const tulis = (toko, d) => { try { if (Object.keys(d).length) toko.setItem(KUNCI, JSON.stringify(d)); else toko.removeItem(KUNCI); } catch { /* penyimpanan penuh atau diblokir */ } };

export function simpanDraf(toko, id, draf, kini = Date.now()) {
  tulis(toko, { ...baca(toko), [id]: { ...draf, t: kini } });
}
export function hapusDraf(toko, id) {
  const { [id]: _, ...sisa } = baca(toko);
  tulis(toko, sisa);
}
// Draf yang lebih dari sehari dibuang, karena isinya data pribadi.
export function ambilDraf(toko, id, kini = Date.now()) {
  const semua = baca(toko), segar = Object.fromEntries(Object.entries(semua).filter(([, d]) => kini - d?.t < UMUR));
  if (Object.keys(segar).length < Object.keys(semua).length) tulis(toko, segar);
  return segar[id] || null;
}
