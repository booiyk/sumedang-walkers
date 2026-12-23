// Logika yang dipakai bersama: tanpa DOM, jadi bisa diuji di Node.

// ---------- Alat kecil ----------
export const pad = n => String(n).padStart(2, '0');
export const kecil = str => String(str ?? '').trim().toLowerCase();
export const terakhir = a => a[a.length - 1];
export const jeda = (ms = 0) => new Promise(r => { setTimeout(r, ms); });

// Sinyal yang membatalkan unduhan setelah `ms`. Yang bawaan browser baru ada di iOS 16.
export function batasWaktu(ms) {
  const c = new AbortController();
  setTimeout(() => c.abort(), ms).unref?.(); // unref: alat pembuat halaman di Node tidak ikut menunggu
  return c.signal;
}

// Penyimpanan browser yang tidak pernah menghentikan halaman: kalau penuh atau diblokir, bacaannya kosong dan simpanannya dilewati.
const coba = f => { try { return f(); } catch { return null; } };
const penyimpanan = nama => ({
  getItem: k => coba(() => globalThis[nama].getItem(k)),
  setItem: (k, v) => coba(() => globalThis[nama].setItem(k, v)),
  removeItem: k => coba(() => globalThis[nama].removeItem(k)),
});
export const lokal = penyimpanan('localStorage'), sesi = penyimpanan('sessionStorage');

// ---------- Membaca isi Sheet ----------
export const isYa = str => /^(ya|y|yes|true|1)$/i.test(String(str ?? '').trim());
export const parseDaftar = str => String(str ?? '').split(/[|\n]/).map(x => x.trim()).filter(Boolean);
export const barisJudul = str => parseDaftar(str).join('|');

// "11,3rb: pengikut Instagram | 52: Sabtu setahun"
export const parseAngka = str => parseDaftar(str).flatMap(b => {
  const m = b.match(/^([^:]{1,10}):\s*(.+)$/);
  return m ? [{ n: m[1].trim(), t: m[2] }] : [];
});

export const parseTanya = rows => rows.filter(r => r.pertanyaan && r.jawaban?.trim()).map(r => ({ t: r.pertanyaan, j: r.jawaban, acara: r.acara || '' }));

export const parseSusunan = str => parseDaftar(str).map(x => {
  const m = x.match(/^(\d{1,2})[.:](\d{2})\s*(?:WIB)?\s*[-–:]?\s*(.*)$/i);
  return m ? { jam: `${pad(m[1])}.${m[2]}`, isi: m[3] } : { jam: '', isi: x };
});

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

// Nomor WhatsApp dalam bentuk 62…; null kalau bukan nomor Indonesia yang lengkap.
export function normalizePhone(str) {
  const raw = (str ?? '').trim();
  if (!raw || /[^\d\s+().-]/.test(raw)) return null;
  let d = raw.replace(/\D/g, '');
  if (d.startsWith('0')) d = '62' + d.slice(1);
  else if (d.startsWith('8')) d = '62' + d;
  return d.startsWith('62') && d.length >= 10 && d.length <= 15 ? d : null;
}

export function driveImage(url, w = 1600) {
  const u = (url ?? '').trim();
  if (!u) return '';
  // Foto demo punya tiga ukuran: kecil/ untuk HP, yang biasa, dan besar/ untuk foto utama di layar komputer.
  if (!/drive\.google\.com/.test(u)) return u.replace(/^assets\/demo\/(?=[\w-]+\.webp$)/, `$&${w > 1800 ? 'besar/' : w > 800 ? '' : 'kecil/'}`);
  const m = u.match(/\/d\/([\w-]+)/) || u.match(/[?&]id=([\w-]+)/);
  return m ? `https://drive.google.com/thumbnail?id=${m[1]}&sz=w${w}` : u;
}

// Formulir pendaftaran di luar website (mis. Google Form). Kalau diisi, tombol Daftar menuju ke sana.
export const linkDaftar = ev => {
  const u = String(ev.link_daftar ?? '').trim();
  return /^https:\/\/[^\s"'<>]+$/i.test(u) ? u : '';
};

// ---------- Tanggal dan jam ----------
const JAM = 3600e3, HARI = 24 * JAM, WIB = 7 * JAM;
const BULAN = ['JAN', 'FEB', 'MAR', 'APR', 'MEI', 'JUN', 'JUL', 'AGU', 'SEP', 'OKT', 'NOV', 'DES'];

// "2027-1-2" atau "2/1/2027" → "2027-01-02"; null kalau bukan tanggal.
export function parseDate(str) {
  const s = (str ?? '').trim(), iso = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})/), biasa = s.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{4})$/);
  const [y, b, h] = (iso?.slice(1) || biasa?.slice(1).reverse() || []).map(Number);
  return b >= 1 && b <= 12 && h >= 1 && h <= 31 ? `${y}-${pad(b)}-${pad(h)}` : null;
}

// "2 JAN 2027"
export function formatDateID(iso) {
  const p = parseDate(iso);
  if (!p) return iso || '';
  const [y, b, h] = p.split('-').map(Number);
  return `${h} ${BULAN[b - 1]} ${y}`;
}

const utcDay = iso => { const p = parseDate(iso); return p ? Date.parse(p + 'T00:00:00Z') : NaN; };

// "Sabtu, 2 Januari 2027"
export function formatTanggalPanjang(iso) {
  const t = utcDay(iso);
  if (Number.isNaN(t)) return iso || '';
  return new Intl.DateTimeFormat('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(t);
}

// "06.00 WIB" → "06:00"; kosong kalau tidak terbaca.
export function parseJam(str) {
  const m = String(str ?? '').match(/(\d{1,2})[.:](\d{2})/);
  return m ? `${pad(m[1])}:${m[2]}` : '';
}
// Menit sejak tengah malam; null kalau tidak terbaca.
const menitHari = str => { const [j, m] = parseJam(str).split(':'); return m ? +j * 60 + +m : null; };

export function todayJakarta(now = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Jakarta' }).format(now);
}
// Jam sekarang di Sumedang, mis. "05:30".
export function jamJakarta(now = new Date()) {
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now);
}
// Tahun yang ditampilkan di pembuka dan footer.
export const tahunIni = (now = new Date()) => new Date(now.getTime() + WIB).getUTCFullYear();

export function hariLagi(tanggal, today) {
  const n = Math.round((utcDay(tanggal) - utcDay(today)) / HARI);
  return n >= 0 ? n : null;
}
export const teksSisa = n => (n === 0 ? 'Hari ini!' : n === 1 ? 'Besok' : `${n} hari lagi`);

// ---------- Acara ----------
export const isRutin = ev => kecil(ev.status) === 'rutin';

// Acaranya sudah berjalan atau sudah lewat. Tanpa jam: baru dianggap lewat keesokan harinya.
export function sudahMulai(ev, today, jam = '') {
  const d = parseDate(ev.tanggal), mulai = parseJam(ev.jam);
  return !!d && (d < today || (d === today && !!jam && !!mulai && mulai <= jam));
}

export function eventStatus(ev, today, jam = '') {
  const st = kecil(ev.status), tanggal = parseDate(ev.tanggal), tutup = parseDate(ev.tutup_daftar);
  if (isRutin(ev)) return 'RUTIN';
  if (st === 'tutup') return 'TUTUP';
  if (tanggal && tanggal < today) return 'SELESAI';
  if (sudahMulai(ev, today, jam)) return 'DITUTUP';
  if (st === 'penuh') return 'PENUH';
  if (tutup && tutup < today) return 'DITUTUP'; // acaranya masih tampil, pendaftarannya sudah tidak
  return 'BUKA';
}

export function upcomingEvents(evs, today) {
  return evs
    .filter(e => parseDate(e.tanggal) && ['BUKA', 'PENUH', 'DITUTUP'].includes(eventStatus(e, today)))
    .sort((a, b) => parseDate(a.tanggal).localeCompare(parseDate(b.tanggal)));
}

// Acara yang ditampilkan paling besar di beranda: yang terdekat, dan bukan contoh kalau ada yang asli.
export const acaraUtama = up => up.find(e => !isYa(e.contoh)) || up[0];

// "Sabtu, 2 Januari 2027, 05.30 WIB"
export const waktuAcara = ev => formatTanggalPanjang(ev.tanggal) + (ev.jam ? `, ${ev.jam} WIB` : '');

// Foto besar di halaman acara. alat/halaman.mjs memakai alamat yang sama supaya fotonya mulai diunduh lebih awal.
export const fotoAcara = (ev, hp) => driveImage(ev.foto, hp ? 1200 : 2560);

export function lokasiAcara(ev, tempat) {
  const dikenal = () => {
    const nama = kecil(ev.titik_kumpul), t = tempat.find(x => nama.includes(x.cari));
    return t ? { lat: t.lat, lon: t.lon } : null;
  };
  return parseKoordinat(ev.koordinat) || parseKoordinat(ev.link_maps) || dikenal();
}

const kmOf = jarak => {
  const m = String(jarak ?? '').match(/(\d+(?:[.,]\d+)?)\s*k/i);
  return m ? parseFloat(m[1].replace(',', '.')) : 0;
};

// Perkiraan: 1 langkah = 75 cm, jalan santai 5 km/jam. Mulai 10 km ditulis sebagai rentang, karena ada istirahat dan tanjakan (4 km/jam).
export function estimasi(jarak) {
  const km = kmOf(jarak);
  if (!km) return null;
  const langkah = Math.round(km * 1000 / 0.75 / 100) * 100;
  if (km >= 10) return { langkah, waktu: `${Math.floor(km / 5)}–${Math.ceil(km / 4)} jam` };
  const menit = Math.round(km / 5 * 60 / 5) * 5, j = Math.floor(menit / 60), m = menit % 60;
  return { langkah, waktu: [j && `${j} jam`, m && `${m} menit`].filter(Boolean).join(' ') };
}

export const formatRupiah = n => `Rp${String(n).replace(/\B(?=(\d{3})+$)/g, '.')}`;

// "Size jersey official event (khusus yang pesan)" terlalu panjang untuk kotak detail.
export const namaBarang = judul => (/jersey/i.test(judul) ? 'Jersey' : /kaos/i.test(judul) ? 'Kaos' : judul.replace(/\s*\(.*\)\s*$/, ''));

// Jumlah kolom supaya baris terakhir terisi penuh, atau sisanya paling sedikit. Urutan pilihan = yang lebih disukai.
export const jumlahKolom = (n, pilihan) => pilihan.reduce((a, b) => ((b - n % b) % b < (a - n % a) % a ? b : a));

// Bagi nama acara jadi beberapa baris yang panjangnya seimbang (untuk huruf selebar layar).
export function splitLines(name, maxChars) {
  const words = String(name ?? '').trim().split(/\s+/);
  const count = Math.min(words.length, Math.ceil(words.join(' ').length / maxChars));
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

// ---------- Jalan Sabtu ----------
// Waktu jalan Sabtu berikutnya. `jam` mis. "06.00"; null kalau tidak terbaca.
export function nextSaturday(jam, now = new Date()) {
  const menit = menitHari(jam);
  if (menit === null) return null;
  const w = new Date(now.getTime() + WIB);
  const t = Date.UTC(w.getUTCFullYear(), w.getUTCMonth(), w.getUTCDate() + 6 - w.getUTCDay(), 0, menit) - WIB;
  return new Date(t > now.getTime() ? t : t + 7 * HARI);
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
  while (l.includes(iso()) && dilewati.length < 60) { dilewati.push(iso()); waktu = new Date(waktu.getTime() + 7 * HARI); }
  return { waktu, tanggal: iso(), dilewati };
}

// Jalan Sabtu punya halaman sendiri (peta, rute, bawaan) yang isinya dari tab Pengaturan.
export function acaraSabtu(s, now = new Date()) {
  const jam = s.sabtu_jam || '06.00', libur = parseLibur(s.sabtu_libur);
  const tanggalLibur = libur === true ? '' : libur.filter(t => t >= todayJakarta(now)).map(formatTanggalPanjang).join(' dan ');
  return {
    id: 'jalan-sabtu', nama: 'Jalan Sabtu', status: 'Rutin', biaya: 'Gratis', jam,
    tanggal: sabtuBerikutnya(jam, s.sabtu_libur, now)?.tanggal || '',
    jarak: s.sabtu_jarak || '', titik_kumpul: s.sabtu_titik_kumpul || '',
    link_maps: s.sabtu_link_maps || '', koordinat: s.sabtu_koordinat || '', titik_rute: s.sabtu_rute || '',
    foto: s.sabtu_foto || '', ajakan: libur === true ? 'Sedang libur dulu.' : 'Datang saja, lalu jalan bareng.',
    deskripsi: (s.sabtu_deskripsi || 'Gratis dan terbuka untuk semua, tidak perlu daftar.') + (tanggalLibur && ` Libur: ${tanggalLibur}.`),
    susunan_acara: s.sabtu_susunan || '', bawaan: s.sabtu_bawaan || '', info_tambahan: s.sabtu_catatan || '',
  };
}

// ---------- WhatsApp dan kalender ----------
// Kode singkat supaya admin mudah mencocokkan chat WhatsApp dengan tab Peserta. Tanpa 0/O, 1/I/L.
const HURUF = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
export const kodeDaftar = () => 'SW-' + [...globalThis.crypto.getRandomValues(new Uint8Array(5))].map(n => HURUF[n % HURUF.length]).join('');

const linkWa = (nomor, teks) => `https://wa.me/${nomor}?text=${encodeURIComponent(teks)}`;
const sebutAcara = ev => `${ev.nama} (${formatDateID(ev.tanggal)})`;

export const buildWaLink = (admin, ev, kode, baris) => linkWa(normalizePhone(admin) || '',
  ['Halo Sumedang Walkers! Saya sudah daftar lewat website.', '', `Acara: ${sebutAcara(ev)}`, `Kode: ${kode}`, ...baris].join('\n'));

export function buildAskLink(admin, ev) {
  const no = normalizePhone(admin);
  return no ? linkWa(no, `Halo Sumedang Walkers! Saya mau tanya tentang ${sebutAcara(ev)}.`) : '';
}

// Isi berkas kalender (.ics) sebagai link unduhan: dibuka oleh aplikasi kalender di HP, tanpa membuka website lain.
// Lama acara: minimal 3 jam, atau selama perkiraan jalan. Tanpa jam: sehari penuh.
export function calendarUrl(ev) {
  const hari = utcDay(ev.tanggal), menit = menitHari(ev.jam), berjam = menit !== null;
  if (Number.isNaN(hari)) return '';
  const fmt = t => new Date(t).toISOString().replace(/[-:]/g, '').slice(0, 15);
  const waktu = t => (berjam ? `;TZID=Asia/Jakarta:${fmt(t)}` : `;VALUE=DATE:${fmt(t).slice(0, 8)}`);
  const teks = v => String(v || '').replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
  const mulai = berjam ? hari + menit * 60e3 : hari;
  const selesai = berjam ? mulai + Math.max(3, kmOf(ev.jarak) / 5) * JAM : hari + HARI;
  return 'data:text/calendar;charset=utf-8,' + encodeURIComponent([
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sumedang Walkers//Website//ID',
    'BEGIN:VTIMEZONE', 'TZID:Asia/Jakarta', 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:+0700', 'TZOFFSETTO:+0700', 'TZNAME:WIB', 'END:STANDARD', 'END:VTIMEZONE',
    'BEGIN:VEVENT', `UID:${ev.id || 'acara'}@sumedang-walkers`, `DTSTAMP:${fmt(Date.now())}Z`,
    `DTSTART${waktu(mulai)}`, `DTEND${waktu(selesai)}`,
    ...(isRutin(ev) ? ['RRULE:FREQ=WEEKLY;BYDAY=SA'] : []),
    `SUMMARY:${teks(ev.nama)}`, `LOCATION:${teks(ev.titik_kumpul)}`, `DESCRIPTION:${teks(ev.deskripsi)}`,
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n'));
}

// ---------- Warna dari tab Tampilan ----------
const ORANYE = '#fe4119', LATAR = '#0b0b0c', TINTA = '#160503';
const kanal = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); // "#rrggbb" → [r, g, b]
const terang = h => kanal(h).map(c => c / 255).map(c => (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)).reduce((a, c, i) => a + c * [.2126, .7152, .0722][i], 0);

// Warna #rrggbb yang masih terbaca kalau dipasangkan dengan `lawan`. Selain itu kosong, jadi warna bawaan yang dipakai.
export function warnaAman(str, lawan, minimal) {
  let h = kecil(str);
  if (/^#[0-9a-f]{3}$/.test(h)) h = '#' + [...h.slice(1)].map(c => c + c).join('');
  if (!/^#[0-9a-f]{6}$/.test(h)) return '';
  const [a, b] = [terang(h), terang(lawan)].sort((x, y) => y - x);
  return (a + .05) / (b + .05) >= minimal ? h : '';
}

// Campuran dua warna #rrggbb; `bagian` = porsi warna pertama (0–1).
export function campurWarna(a, b, bagian) {
  const lain = kanal(b);
  return '#' + kanal(a).map((v, i) => pad(Math.round(v * bagian + lain[i] * (1 - bagian)).toString(16))).join('');
}

// Warna dari tab Tampilan → variabel CSS, lengkap dengan warna turunannya (dihitung di sini karena color-mix() belum dikenal iPhone lama).
// Yang kosong memakai bawaan di :root (css/style.css).
const susunWarna = (utama, latar, peralihan) => ({
  '--orange': utama, '--peralihan': peralihan, '--bg': latar,
  '--orange-tua': campurWarna(utama, '#000000', .87), '--orange-gelap': campurWarna(utama, TINTA, .44),
  '--orange-terang': campurWarna(utama, '#f4f1ec', .82), '--orange-samar': campurWarna(utama, latar, .24),
  '--sabtu-gelap': campurWarna(peralihan, TINTA, .14), '--bg-85': `${latar}d9`,
});
export const VARIABEL_WARNA = Object.keys(susunWarna(TINTA, TINTA, TINTA));
export function warnaTampilan(s) {
  const utama = warnaAman(s.warna_utama, TINTA, 4.5), latar = warnaAman(s.warna_latar, '#8a8a90', 4.5);
  if (!utama && !latar) return {};
  const beda = utama && utama !== ORANYE;
  const w = susunWarna(utama || ORANYE, latar || LATAR, beda ? campurWarna(utama, TINTA, .38) : '#a52a0f');
  if (!utama) delete w['--orange'];
  if (!beda) delete w['--peralihan'];
  if (!latar) delete w['--bg'];
  return w;
}
