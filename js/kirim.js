// Mengirim pendaftaran beserta berkasnya ke skrip Spreadsheet (spreadsheet/Kode.gs).
import { batasWaktu } from './data.js';

const bacaBase64 = b => new Promise((ok, gagal) => {
  const r = new FileReader();
  r.onload = () => ok(r.result.slice(r.result.indexOf(',') + 1));
  r.onerror = () => gagal(new Error('berkas tidak bisa dibaca'));
  r.readAsDataURL(b);
});

// Pesan yang boleh dibaca pengunjung, bukan pesan teknis.
const untukPengunjung = pesan => Object.assign(new Error(pesan), { tampil: true });

// Foto layar HP bisa beberapa MB. Dikecilkan dulu supaya cepat terkirim, tulisannya tetap terbaca.
async function kecilkan(file) {
  if (!file.type.startsWith('image/')) return file;
  try {
    const g = await createImageBitmap(file), s = Math.min(1, 1800 / Math.max(g.width, g.height)), c = document.createElement('canvas');
    c.width = Math.round(g.width * s); c.height = Math.round(g.height * s);
    const x = c.getContext('2d');
    x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    x.drawImage(g, 0, 0, c.width, c.height);
    const b = await new Promise(r => c.toBlob(r, 'image/jpeg', .85));
    return b && b.size < file.size ? b : file;
  } catch { return file; } // mis. HEIC di browser yang tidak bisa membukanya: kirim apa adanya
}

export async function siapkanBerkas(file) {
  const b = await kecilkan(file);
  if (b.size > 5e6) throw untukPengunjung('Berkasnya lebih dari 5 MB. Pakai tangkapan layar saja.');
  return { tipe: b.type, isi: await bacaBase64(b) };
}

// text/plain supaya browser tidak meminta izin dulu ke Google (Apps Script tidak menjawabnya).
// Mengirim pendaftaran, atau { cek, wa } untuk menanyakan statusnya.
export async function kirim(url, isi) {
  const r = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(isi), signal: batasWaktu(90000) });
  const j = await r.json();
  if (!j.ok) throw j.tampil ? untukPengunjung(j.pesan) : new Error('ditolak');
  return j;
}
