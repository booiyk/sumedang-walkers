// Memeriksa link Spreadsheet (/exec), lalu menuliskannya ke js/config.js. Dijalankan tombol "Sambungkan Spreadsheet" di tab Actions.
// Link yang salah ditolak sebelum disimpan, jadi website yang sudah tampil tidak terganggu.
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { alamatSkrip, rapikan } from '../js/store.js';
import { linkDaftar, normalizePhone, todayJakarta, upcomingEvents } from '../js/data.js';
import { bacaFormulir } from '../js/formulir.js';

const HILANG = 'Skripnya tidak ditemukan di Google. Salin ulang link-nya sampai lengkap dari Terapkan > Kelola deployment, bagian Aplikasi web.';
const AKSES = 'Google tidak mengizinkan website membaca skrip ini. Di Apps Script: Terapkan > Kelola deployment > ikon pensil, ubah "Yang memiliki akses" menjadi "Siapa saja" (bukan "Siapa saja yang memiliki Akun Google"), lalu Terapkan. Pastikan juga fungsi siapkan sudah pernah dijalankan dan izinnya disetujui.';

export async function periksa(mentah, ambil = fetch, hariIni = todayJakarta()) {
  const teks = String(mentah ?? '').trim(), url = alamatSkrip(teks), hasil = (galat, catatan = []) => ({ url, galat, catatan });
  if (!teks) return hasil('Link-nya masih kosong.');
  if (/docs\.google\.com\/spreadsheets/.test(teks)) return hasil('Ini link Spreadsheet-nya. Yang diperlukan link dari Apps Script: Terapkan > Deployment baru > Aplikasi web, berakhiran /exec.');
  if (!url) return hasil('Link-nya harus berbentuk https://script.google.com/macros/s/.../exec. Salin dari Terapkan > Kelola deployment, bagian Aplikasi web.');

  const tanya = async o => {
    const res = await ambil(url, { signal: AbortSignal.timeout(40000), ...o }), isi = await res.text();
    if (res.status === 404) throw new Error(HILANG);
    try { return JSON.parse(isi); } catch { throw new Error(AKSES); }
  };
  let d;
  try { d = await tanya(); } catch (e) { return hasil([AKSES, HILANG].includes(e.message) ? e.message : `Google tidak menjawab (${e.message}). Coba lagi sebentar lagi.`); }
  if (!d?.ok) return hasil('Skripnya terpasang, tetapi gagal membaca Spreadsheet. Pasang skrip dari menu Ekstensi > Apps Script di Spreadsheet-nya, lalu jalankan fungsi siapkan sekali dan setujui izinnya.');
  const { events, settings, formulir } = rapikan(d);
  if (!events.length) return hasil('Belum ada acara yang terbaca. Pakai Spreadsheet dari sheet-template/, dan jangan mengubah nama tab Acara maupun baris judulnya.');

  // Coba jalur pendaftaran tanpa menyimpan apa pun: cek status untuk kode yang tidak ada.
  try {
    const j = await tanya({ method: 'POST', headers: { 'content-type': 'text/plain' }, body: JSON.stringify({ cek: 'SW-UJI22', wa: '0' }) });
    if (!j.ok && !j.tampil) throw new Error('dijawab gagal');
  } catch (e) { return hasil(`Isi website terbaca, tetapi jalur pendaftaran belum jalan (${e.message}). Pastikan seluruh isi Kode.gs tertempel, lalu buat versi baru di Kelola deployment.`); }

  const catatan = [], tampil = upcomingEvents(events, hariIni);
  if (!normalizePhone(settings.wa_admin_utama)) catatan.push('wa_admin_utama di tab Pengaturan masih kosong, jadi tombol Tanya admin menuju Instagram.');
  if (!tampil.length) catatan.push('Belum ada acara mendatang yang berstatus Buka, jadi daftar acara di beranda kosong.');
  for (const ev of tampil) if (!linkDaftar(ev) && !bacaFormulir(formulir, ev.id).length) catatan.push(`${ev.nama}: belum punya pertanyaan di tab Formulir, jadi belum bisa didaftari.`);
  return hasil('', catatan);
}

export function pasangAlamat(config, url) {
  const pola = /^export const SCRIPT_URL = '[^'\n]*';$/m;
  if (!pola.test(config)) throw new Error('Baris SCRIPT_URL tidak ditemukan di js/config.js.');
  return config.replace(pola, () => `export const SCRIPT_URL = '${url}';`);
}

// Pemakaian: LINK=https://script.google.com/macros/s/.../exec node alat/sambung.mjs
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const { url, galat, catatan } = await periksa(process.env.LINK);
  const laporan = galat ? `### Belum tersambung\n\n${galat}\n\nTidak ada yang diubah di website.\n`
    : `### Spreadsheet tersambung\n\nWebsite sedang dipasang ulang, biasanya selesai dalam beberapa menit. Setelah itu buka website-nya sekali: baris pertama tab Rekap berubah menjadi 🟢 Tersambung. Lalu coba daftar sekali, lihat hasilnya di tab Peserta, dan hapus baris percobaannya.\n${catatan.length ? `\n**Masih perlu diisi:**\n\n${catatan.map(c => `- ${c}`).join('\n')}\n` : ''}`;
  console.log(laporan);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, laporan);
  if (galat) process.exitCode = 1;
  else {
    const f = fileURLToPath(new URL('../js/config.js', import.meta.url));
    writeFileSync(f, pasangAlamat(readFileSync(f, 'utf8'), url));
  }
}
