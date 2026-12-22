// Logika murni: tanpa DOM, bisa diuji di Node.

export function parseCSV(text) {
  const rows = [];
  let row = [], cell = '', inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') { cell += '"'; i++; } else inQuotes = false;
      } else cell += ch;
    } else if (ch === '"') inQuotes = true;
    else if (ch === ',') { row.push(cell); cell = ''; }
    else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += ch;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.filter(r => r.some(c => c.trim() !== ''));
}

export function rowsToObjects(rows) {
  if (!rows.length) return [];
  const head = rows[0].map(h => h.trim().toLowerCase());
  return rows.slice(1).map(r => {
    const o = {};
    head.forEach((h, i) => { if (h) o[h] = (r[i] ?? '').trim(); });
    return o;
  });
}

export function parseSettings(objs) {
  const s = {};
  for (const o of objs) if (o.kunci) s[o.kunci.trim()] = (o.nilai ?? '').trim();
  return s;
}

const pad = n => String(n).padStart(2, '0');

export function parseDate(str) {
  const s = (str ?? '').trim();
  let m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/);
  let y, mo, d;
  if (m) [, y, mo, d] = m.map(Number);
  else if ((m = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/))) [, d, mo, y] = m.map(Number);
  else return null;
  if (mo < 1 || mo > 12 || d < 1 || d > 31) return null;
  return `${y}-${pad(mo)}-${pad(d)}`;
}

const BULAN = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES'];

export function formatDateID(iso) {
  const p = parseDate(iso);
  if (!p) return iso || '';
  const [y, m, d] = p.split('-').map(Number);
  return `${d} ${BULAN[m - 1]} ${y}`;
}

export function todayJakarta(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(now);
}

export function eventStatus(ev, today) {
  const st = (ev.status || '').trim().toLowerCase();
  if (st === 'rutin') return 'RUTIN';
  if (st === 'tutup') return 'TUTUP';
  const d = parseDate(ev.tanggal);
  if (d && d < today) return 'SELESAI';
  if (st === 'penuh') return 'PENUH';
  return 'BUKA';
}

export function upcomingEvents(evs, today) {
  return evs
    .filter(e => parseDate(e.tanggal) && ['BUKA', 'PENUH'].includes(eventStatus(e, today)))
    .sort((a, b) => parseDate(a.tanggal).localeCompare(parseDate(b.tanggal)));
}

export function driveImage(url, w = 1600) {
  const u = (url ?? '').trim();
  if (!u) return '';
  if (!/drive\.google\.com/.test(u)) return u;
  const m = u.match(/\/d\/([\w-]+)/) || u.match(/[?&]id=([\w-]+)/);
  return m ? `https://drive.google.com/thumbnail?id=${m[1]}&sz=w${w}` : u;
}

export function normalizePhone(str) {
  const raw = (str ?? '').trim();
  if (!raw || /[^\d\s+().-]/.test(raw)) return null;
  let d = raw.replace(/\D/g, '');
  if (d.startsWith('0')) d = '62' + d.slice(1);
  else if (d.startsWith('8')) d = '62' + d;
  if (!d.startsWith('62') || d.length < 10 || d.length > 15) return null;
  return d;
}

// Pertanyaan khusus acara, satu per baris. "Kota*" = wajib. "Pernah ikut?* = Ya / Tidak" = pilihan.
export const parsePertanyaan = str => parseDaftar(str).map((b, i) => {
  const [, kiri, kanan] = b.match(/^(.*?)\s+=\s+(.+)$/) || [null, b, ''];
  return { id: `q${i}`, label: kiri.replace(/\s*\*$/, ''), wajib: /\*$/.test(kiri), pilihan: kanan.split(/\s+\/\s+/).map(x => x.trim()).filter(Boolean) };
});

const rupiah = str => Number(String(str ?? '').replace(/\D/g, ''));
export const formatRupiah = n => `Rp${String(n).replace(/\B(?=(\d{3})+$)/g, '.')}`;

// Jersey yang bisa dipesan bersama pendaftaran. Tanpa harga = tidak ada.
export function parseJersey(ev) {
  const harga = rupiah(ev.harga_jersey);
  if (!harga) return null;
  const ukuran = String(ev.ukuran_jersey ?? '').split(/[,|\n]/).map(x => x.trim()).filter(Boolean);
  return { harga, ukuran: ukuran.length ? ukuran : ['S', 'M', 'L', 'XL', 'XXL'] };
}

// Pesanan jersey ditulis "L ×2, 2XL ×1".
export const rincianJersey = isi => isi.filter(([, n]) => n > 0).map(([u, n]) => `${u} ×${n}`).join(', ');
const pecahJersey = str => String(str || '').split(', ').filter(Boolean).map(x => { const [u, n] = x.split(' ×'); return [u, Number(n) || 1]; });

export function totalBayar(ev, jersey) {
  const total = rupiah(ev.biaya) + pecahJersey(jersey).reduce((a, [, n]) => a + n, 0) * (parseJersey(ev)?.harga || 0);
  return total ? formatRupiah(total) : '';
}

export function validateRegistration(data, { adaKaos, darurat, tanya = [] }) {
  const e = {};
  if (!(data.nama || '').trim()) e.nama = 'Nama wajib diisi.';
  if (!normalizePhone(data.wa)) e.wa = 'Nomor WhatsApp tidak valid (contoh: 0812 3456 7890).';
  if (!tanya.length && !data.gender) e.gender = 'Pilih jenis kelamin.';
  if (adaKaos && !data.kaos) e.kaos = 'Pilih ukuran kaos.';
  if (darurat) {
    const usia = Number(data.usia);
    if (!(Number.isInteger(usia) && usia >= 5 && usia <= 99)) e.usia = 'Isi usia dengan angka, misalnya 27.';
    if (!(data.darurat_nama || '').trim()) e.darurat_nama = 'Isi nama orang yang bisa dihubungi.';
    const no = normalizePhone(data.darurat_wa);
    if (!no) e.darurat_wa = 'Nomor kontak darurat tidak valid.';
    else if (no === normalizePhone(data.wa)) e.darurat_wa = 'Pakai nomor yang berbeda dari nomormu.';
    if (tanya.length && !(data.darurat_hub || '').trim()) e.darurat_hub = 'Isi hubungannya denganmu.';
    if (!tanya.length && !data.sehat) e.sehat = 'Centang dulu kalau kamu sehat dan siap ikut.';
  }
  for (const q of tanya) if (q.wajib && !(data[q.id] || '').trim()) e[q.id] = q.pilihan.length ? 'Pilih salah satu.' : 'Wajib diisi.';
  return e;
}

export const kontakDarurat = d => (d.darurat_nama ? [d.darurat_nama.trim(), normalizePhone(d.darurat_wa), (d.darurat_hub || '').trim()].filter(Boolean).join(', ') : '');
export const jawabanAcara = (ev, d) => parsePertanyaan(ev.pertanyaan).filter(q => (d[q.id] || '').trim())
  .map(q => `${q.label}${/[?:]$/.test(q.label) ? '' : ':'} ${d[q.id].trim()}`);

// Jawaban untuk Google Form panitia: [judul, jawaban]. Skripnya memasangkan judul yang mirip.
export const jawabanFormulir = (ev, d) => [
  ['Nama lengkap sesuai KTP', d.nama.trim()], ['No WhatsApp', normalizePhone(d.wa)], ['Usia', d.usia], ['Jenis kelamin', d.gender], ['Ukuran kaos', d.kaos],
  ['Kontak darurat (nama lengkap - nomor WA - hubungan)', kontakDarurat(d).split(', ').join(' - ')],
  ...parsePertanyaan(ev.pertanyaan).map(q => [q.label, (d[q.id] || '').trim()]),
  ['Size jersey (khusus yang pesan)', pecahJersey(d.jersey).map(([u]) => u)], ['Catatan', (d.catatan || '').trim()],
].filter(([, v]) => v?.length);

export function cekBukti(file) {
  if (!file || !file.size) return 'Unggah foto bukti transfer dulu.';
  const foto = /^image\/(jpeg|png|webp|heic|heif)$/.test(file.type);
  if (!foto && file.type !== 'application/pdf') return 'Pakai foto atau PDF.';
  return !foto && file.size > 5e6 ? 'PDF paling besar 5 MB.' : '';
}

export function buildWaLink(admin, ev, data) {
  const lines = [
    'Halo Sumedang Walkers! Saya mau daftar.',
    '',
    `Acara: ${ev.nama} (${formatDateID(ev.tanggal)})`,
    ...(data.kode ? [`Kode: ${data.kode}`] : []),
    `Nama: ${data.nama.trim()}`,
    `No WA: ${normalizePhone(data.wa)}`,
  ];
  if (data.gender) lines.push(`Jenis kelamin: ${data.gender}`);
  if (data.usia) lines.push(`Usia: ${data.usia}`);
  if (data.kaos) lines.push(`Ukuran kaos: ${data.kaos}`);
  if (data.darurat_nama) lines.push(`Kontak darurat: ${kontakDarurat(data)}`);
  lines.push(...jawabanAcara(ev, data));
  if (parseJersey(ev)) lines.push(`Jersey: ${data.jersey || 'tidak pesan'}`, `Total transfer: ${totalBayar(ev, data.jersey)}`);
  if ((data.catatan || '').trim()) lines.push(`Catatan: ${data.catatan.trim()}`);
  return `https://wa.me/${normalizePhone(admin) || ''}?text=${encodeURIComponent(lines.join('\n'))}`;
}

const YA = /^(ya|y|yes|true|1)$/i;
export const isYa = str => YA.test(String(str ?? '').trim());

// "S: 48 x 68 | M: 50 x 70" (lebar x panjang, cm). Kosong = ukuran umum tanpa angka.
export function parseKaos(str) {
  const x = parseDaftar(str).flatMap(b => {
    const m = b.match(/^([^:]+):\s*(\d+(?:[.,]\d+)?)\s*[x×*]\s*(\d+(?:[.,]\d+)?)/i);
    return m ? [{ u: m[1].trim(), d: `${m[2]}×${m[3]}` }] : [];
  });
  return x.length ? x : ['S', 'M', 'L', 'XL', 'XXL'].map(u => ({ u, d: '' }));
}

// Usia dan kontak darurat diminta untuk 10K ke atas, kecuali kolom data_darurat diisi ya/tidak.
export function perluDarurat(ev) {
  const v = String(ev.data_darurat ?? '').trim();
  return v ? isYa(v) : kmOf(ev.jarak) >= 10;
}

// Kode singkat supaya admin mudah mencocokkan chat WhatsApp dengan rekap. Tanpa 0/O, 1/I/L.
const HURUF = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export function kodeDaftar() {
  const a = new Uint8Array(5);
  globalThis.crypto.getRandomValues(a);
  return 'SW-' + [...a].map(n => HURUF[n % HURUF.length]).join('');
}

// Formulir pendaftaran di luar website (mis. Google Form). Kalau diisi, tombol Daftar menuju ke sana.
export const linkDaftar = ev => {
  const u = String(ev.link_daftar ?? '').trim();
  return /^https:\/\/[^\s"'<>]+$/i.test(u) ? u : '';
};

export const rekapUrl = str => (/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.exec(String(str ?? '').trim()) || [''])[0];

// "11,3rb: pengikut Instagram | 52: Sabtu setahun"
export const parseAngka = str => parseDaftar(str).flatMap(b => {
  const m = b.match(/^([^:]{1,10}):\s*(.+)$/);
  return m ? [{ n: m[1].trim(), t: m[2] }] : [];
});

export const parseTanya = rows => rows.filter(r => r.pertanyaan && r.jawaban).map(r => ({ t: r.pertanyaan, j: r.jawaban }));

// Bagi nama acara jadi beberapa baris yang panjangnya seimbang (untuk huruf selebar layar).
export function splitLines(name, maxChars) {
  const words = String(name ?? '').trim().split(/\s+/);
  const total = words.join(' ').length;
  const count = Math.min(words.length, Math.ceil(total / maxChars));
  if (count <= 1) return [words.join(' ')];
  let best = null;
  const walk = (start, left, lines) => {
    if (left === 1) {
      const all = [...lines, words.slice(start).join(' ')];
      const longest = Math.max(...all.map(l => l.length));
      if (!best || longest < best.longest) best = { longest, all };
      return;
    }
    for (let i = start + 1; i <= words.length - left + 1; i++) walk(i, left - 1, [...lines, words.slice(start, i).join(' ')]);
  };
  walk(0, count, []);
  return best.all;
}

const WIB = 7 * 3600e3;

// "06.00 WIB" -> "06:00"; kosong kalau tidak terbaca.
export function parseJam(str) {
  const m = String(str ?? '').match(/(\d{1,2})[.:](\d{2})/);
  return m ? `${m[1].padStart(2, '0')}:${m[2]}` : '';
}

// Waktu jalan Sabtu berikutnya (WIB). `jam` mis. "06.00"; null kalau tidak terbaca.
export function nextSaturday(jam, now = new Date()) {
  const m = String(jam ?? '').match(/(\d{1,2})[.:](\d{2})/);
  if (!m) return null;
  const local = new Date(now.getTime() + WIB);
  const days = (6 - local.getUTCDay() + 7) % 7;
  let t = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate() + days, +m[1], +m[2]) - WIB;
  if (t <= now.getTime()) t += 7 * 86400e3;
  return new Date(t);
}

// Kolom sabtu_libur: "ya" (libur sampai ada kabar) atau daftar tanggal.
export function parseLibur(str) {
  const s = String(str ?? '').trim();
  if (/^(ya|y|libur)$/i.test(s)) return true;
  return s.split(/[,|;\n]/).map(parseDate).filter(Boolean);
}

// Jalan Sabtu berikutnya, melewati tanggal libur. null = sedang libur atau jamnya tidak terbaca.
export function sabtuBerikutnya(jam, libur, now = new Date()) {
  const l = parseLibur(libur);
  let waktu = l === true ? null : nextSaturday(jam, now);
  if (!waktu) return null;
  const dilewati = [];
  const iso = () => new Date(waktu.getTime() + WIB).toISOString().slice(0, 10);
  while (l.includes(iso()) && dilewati.length < 60) { dilewati.push(iso()); waktu = new Date(waktu.getTime() + 7 * 86400e3); }
  return { waktu, tanggal: iso(), dilewati };
}

// Jalan Sabtu punya halaman sendiri (peta, rute, bawaan) yang isinya dari tab Pengaturan.
export function acaraSabtu(s, now) {
  return {
    id: 'jalan-sabtu', nama: 'Jalan Sabtu', status: 'Rutin', biaya: 'Gratis',
    tanggal: sabtuBerikutnya(s.sabtu_jam || '06.00', s.sabtu_libur, now)?.tanggal || '',
    jam: s.sabtu_jam || '06.00', jarak: s.sabtu_jarak || '', titik_kumpul: s.sabtu_titik_kumpul || '',
    link_maps: s.sabtu_link_maps || '', koordinat: s.sabtu_koordinat || '', titik_rute: s.sabtu_rute || '',
    foto: s.sabtu_foto || '', ajakan: parseLibur(s.sabtu_libur) === true ? 'Sedang libur dulu.' : 'Datang saja, lalu jalan bareng.', deskripsi: s.sabtu_deskripsi || 'Gratis dan terbuka untuk semua, tidak perlu daftar.',
    susunan_acara: s.sabtu_susunan || '', bawaan: s.sabtu_bawaan || '', info_tambahan: s.sabtu_catatan || '',
  };
}

// Tahun yang ditampilkan di pembuka dan footer.
export function seasonYear(now = new Date()) {
  const local = new Date(now.getTime() + WIB);
  return local.getUTCFullYear() + (local.getUTCMonth() === 11 ? 1 : 0);
}

// ---------- Informasi lengkap acara ----------

// "-6.8597, 107.92074" atau link Google Maps panjang. Link pendek (maps.app.goo.gl) tidak memuat koordinat.
export function parseKoordinat(str) {
  const s = String(str ?? '').trim();
  const N = '(-?\\d{1,3}(?:\\.\\d+)?)';
  const m = s.match(new RegExp(`!3d${N}!4d${N}`)) || s.match(new RegExp(`@${N},${N}`)) ||
    s.match(new RegExp(`[?&](?:q|query|ll|destination)=${N}(?:,|%2C)\\s*${N}`, 'i')) || s.match(new RegExp(`^${N}\\s*[,;]\\s*${N}$`));
  if (!m) return null;
  const lat = +m[1], lon = +m[2];
  return Math.abs(lat) <= 90 && Math.abs(lon) <= 180 ? { lat, lon } : null;
}

export function lokasiAcara(ev, tempat) {
  const dikenal = () => {
    const nama = (ev.titik_kumpul || '').toLowerCase();
    const t = tempat.find(x => nama.includes(x.cari));
    return t ? { lat: t.lat, lon: t.lon } : null;
  };
  return parseKoordinat(ev.koordinat) || parseKoordinat(ev.link_maps) || dikenal();
}

export const parseDaftar = str => String(str ?? '').split(/[|\n]/).map(x => x.trim()).filter(Boolean);

export const parseSusunan = str => parseDaftar(str).map(x => {
  const m = x.match(/^(\d{1,2})[.:](\d{2})\s*(?:WIB)?\s*[-–:]?\s*(.*)$/i);
  return m ? { jam: `${pad(m[1])}.${m[2]}`, isi: m[3] } : { jam: '', isi: x };
});

const kmOf = jarak => {
  const m = String(jarak ?? '').match(/(\d+(?:[.,]\d+)?)\s*k/i);
  return m ? parseFloat(m[1].replace(',', '.')) : 0;
};

// Perkiraan: 1 langkah = 75 cm, jalan santai 5 km/jam.
export function estimasi(jarak) {
  const km = kmOf(jarak);
  if (!km) return null;
  const menit = Math.round(km / 5 * 60 / 5) * 5;
  const j = Math.floor(menit / 60), m = menit % 60;
  return { langkah: Math.round(km * 1000 / 0.75 / 100) * 100, waktu: [j && `${j} jam`, m && `${m} menit`].filter(Boolean).join(' ') };
}

const utcDay = iso => { const p = parseDate(iso); return p ? Date.parse(p + 'T00:00:00Z') : NaN; };

export function hariLagi(tanggal, today) {
  const n = Math.round((utcDay(tanggal) - utcDay(today)) / 86400e3);
  return n >= 0 ? n : null;
}

export function formatTanggalPanjang(iso) {
  const t = utcDay(iso);
  if (Number.isNaN(t)) return iso || '';
  return new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(t);
}

// Link "tambah ke Google Kalender". Lama acara: minimal 3 jam, atau selama perkiraan jalan.
export function calendarUrl(ev) {
  const day = utcDay(ev.tanggal);
  if (Number.isNaN(day)) return '';
  const m = String(ev.jam ?? '').match(/(\d{1,2})[.:](\d{2})/);
  const fmt = (t, full) => new Date(t).toISOString().replace(/[-:]/g, '').slice(0, full ? 15 : 8);
  const start = m ? day + (+m[1] * 60 + +m[2]) * 60e3 : day;
  const end = m ? start + Math.max(3, kmOf(ev.jarak) / 5) * 3600e3 : day + 86400e3;
  const q = new URLSearchParams({ action: 'TEMPLATE', text: ev.nama || '', dates: `${fmt(start, m)}/${fmt(end, m)}`, ctz: 'Asia/Jakarta', location: ev.titik_kumpul || '', details: ev.deskripsi || '' });
  if (eventStatus(ev, '') === 'RUTIN') q.set('recur', 'RRULE:FREQ=WEEKLY;BYDAY=SA');
  return `https://calendar.google.com/calendar/render?${q}`;
}

export function buildAskLink(admin, ev) {
  const no = normalizePhone(admin);
  if (!no) return '';
  return `https://wa.me/${no}?text=${encodeURIComponent(`Halo Sumedang Walkers! Saya mau tanya tentang ${ev.nama} (${formatDateID(ev.tanggal)}).`)}`;
}
