// Logika murni: tanpa DOM, bisa diuji di Node.

const pad = n => String(n).padStart(2, '0');
export const terakhir = a => a[a.length - 1];

// Sinyal yang membatalkan unduhan setelah `ms`. Yang bawaan browser baru ada di iOS 16.
export function batasWaktu(ms) {
  const c = new AbortController();
  setTimeout(() => c.abort(), ms).unref?.(); // unref: alat pembuat halaman di Node tidak ikut menunggu
  return c.signal;
}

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

// Jam sekarang di Sumedang, mis. "05:30".
export function jamJakarta(now = new Date()) {
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(now);
}

// Acaranya sudah berjalan atau sudah lewat. Tanpa jam: baru dianggap lewat keesokan harinya.
export function sudahMulai(ev, today, jam = '') {
  const d = parseDate(ev.tanggal), mulai = parseJam(ev.jam);
  return !!d && (d < today || (d === today && !!jam && !!mulai && mulai <= jam));
}

export function eventStatus(ev, today, jam = '') {
  const st = (ev.status || '').trim().toLowerCase();
  if (st === 'rutin') return 'RUTIN';
  if (st === 'tutup') return 'TUTUP';
  const d = parseDate(ev.tanggal);
  if (d && d < today) return 'SELESAI';
  if (sudahMulai(ev, today, jam)) return 'DITUTUP';
  if (st === 'penuh') return 'PENUH';
  const tutup = parseDate(ev.tutup_daftar);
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

// Jumlah kolom supaya baris terakhir terisi penuh, atau sisanya paling sedikit. Urutan pilihan = yang lebih disukai.
export const jumlahKolom = (n, pilihan) => pilihan.reduce((a, b) => ((b - n % b) % b < (a - n % a) % a ? b : a));

// "Size jersey official event (khusus yang pesan)" terlalu panjang untuk kotak detail.
export const namaBarang = judul => (/jersey/i.test(judul) ? 'Jersey' : /kaos/i.test(judul) ? 'Kaos' : judul.replace(/\s*\(.*\)\s*$/, ''));

export function driveImage(url, w = 1600) {
  const u = (url ?? '').trim();
  if (!u) return '';
  // Foto demo punya tiga ukuran: kecil/ untuk HP, yang biasa, dan besar/ untuk foto utama di layar komputer.
  if (!/drive\.google\.com/.test(u)) return u.replace(/^assets\/demo\/(?=[\w-]+\.webp$)/, `$&${w > 1800 ? 'besar/' : w > 800 ? '' : 'kecil/'}`);
  const m = u.match(/\/d\/([\w-]+)/) || u.match(/[?&]id=([\w-]+)/);
  return m ? `https://drive.google.com/thumbnail?id=${m[1]}&sz=w${w}` : u;
}

// Foto besar di halaman acara. alat/halaman.mjs memakai alamat yang sama supaya fotonya mulai diunduh lebih awal.
export const fotoAcara = (ev, hp) => driveImage(ev.foto, hp ? 1200 : 2560);

export function normalizePhone(str) {
  const raw = (str ?? '').trim();
  if (!raw || /[^\d\s+().-]/.test(raw)) return null;
  let d = raw.replace(/\D/g, '');
  if (d.startsWith('0')) d = '62' + d.slice(1);
  else if (d.startsWith('8')) d = '62' + d;
  if (!d.startsWith('62') || d.length < 10 || d.length > 15) return null;
  return d;
}

export const formatRupiah = n => `Rp${String(n).replace(/\B(?=(\d{3})+$)/g, '.')}`;

export function buildWaLink(admin, ev, kode, baris) {
  const lines = ['Halo Sumedang Walkers! Saya sudah daftar lewat website.', '', `Acara: ${ev.nama} (${formatDateID(ev.tanggal)})`, `Kode: ${kode}`, ...baris];
  return `https://wa.me/${normalizePhone(admin) || ''}?text=${encodeURIComponent(lines.join('\n'))}`;
}

// ---------- Tampilan dari tab Tampilan ----------
const terang = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(c => (c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4)).reduce((a, c, i) => a + c * [.2126, .7152, .0722][i], 0);

// Warna #rrggbb yang masih terbaca kalau dipasangkan dengan `lawan`. Selain itu kosong, jadi warna bawaan yang dipakai.
export function warnaAman(str, lawan, minimal) {
  let h = String(str ?? '').trim().toLowerCase();
  if (/^#[0-9a-f]{3}$/.test(h)) h = '#' + [...h.slice(1)].map(c => c + c).join('');
  if (!/^#[0-9a-f]{6}$/.test(h)) return '';
  const [a, b] = [terang(h), terang(lawan)].sort((x, y) => y - x);
  return (a + .05) / (b + .05) >= minimal ? h : '';
}
// Campuran dua warna #rrggbb; `bagian` = porsi warna pertama (0–1).
export const campurWarna = (a, b, bagian) => '#' + [1, 3, 5].map(i => Math.round(parseInt(a.slice(i, i + 2), 16) * bagian + parseInt(b.slice(i, i + 2), 16) * (1 - bagian)).toString(16).padStart(2, '0')).join('');

// Warna dari tab Tampilan → variabel CSS, lengkap dengan warna turunannya (dihitung di sini karena color-mix() belum dikenal iPhone lama).
// Yang kosong memakai bawaan di :root (css/style.css).
const TINTA = '#160503';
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
  const beda = utama && utama !== '#fe4119';
  const w = susunWarna(utama || '#fe4119', latar || '#0b0b0c', beda ? campurWarna(utama, TINTA, .38) : '#a52a0f');
  if (!utama) delete w['--orange'];
  if (!beda) delete w['--peralihan'];
  if (!latar) delete w['--bg'];
  return w;
}

export const barisJudul = str => parseDaftar(str).join('|');

const YA = /^(ya|y|yes|true|1)$/i;
export const isYa = str => YA.test(String(str ?? '').trim());

// Kode singkat supaya admin mudah mencocokkan chat WhatsApp dengan tab Peserta. Tanpa 0/O, 1/I/L.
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

// "11,3rb: pengikut Instagram | 52: Sabtu setahun"
export const parseAngka = str => parseDaftar(str).flatMap(b => {
  const m = b.match(/^([^:]{1,10}):\s*(.+)$/);
  return m ? [{ n: m[1].trim(), t: m[2] }] : [];
});

export const parseTanya = rows => rows.filter(r => r.pertanyaan && r.jawaban?.trim()).map(r => ({ t: r.pertanyaan, j: r.jawaban, acara: r.acara || '' }));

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
export function acaraSabtu(s, now = new Date()) {
  const libur = [parseLibur(s.sabtu_libur)].flat().filter(t => t !== true && t >= todayJakarta(now)).map(formatTanggalPanjang).join(' dan ');
  return {
    id: 'jalan-sabtu', nama: 'Jalan Sabtu', status: 'Rutin', biaya: 'Gratis',
    tanggal: sabtuBerikutnya(s.sabtu_jam || '06.00', s.sabtu_libur, now)?.tanggal || '',
    jam: s.sabtu_jam || '06.00', jarak: s.sabtu_jarak || '', titik_kumpul: s.sabtu_titik_kumpul || '',
    link_maps: s.sabtu_link_maps || '', koordinat: s.sabtu_koordinat || '', titik_rute: s.sabtu_rute || '',
    foto: s.sabtu_foto || '', ajakan: parseLibur(s.sabtu_libur) === true ? 'Sedang libur dulu.' : 'Datang saja, lalu jalan bareng.', deskripsi: (s.sabtu_deskripsi || 'Gratis dan terbuka untuk semua, tidak perlu daftar.') + (libur && ` Libur: ${libur}.`),
    susunan_acara: s.sabtu_susunan || '', bawaan: s.sabtu_bawaan || '', info_tambahan: s.sabtu_catatan || '',
  };
}

// Tahun yang ditampilkan di pembuka dan footer.
export const tahunIni = (now = new Date()) => new Date(now.getTime() + WIB).getUTCFullYear();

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

// Perkiraan: 1 langkah = 75 cm, jalan santai 5 km/jam. Mulai 10 km ditulis sebagai rentang, karena ada istirahat dan tanjakan (4 km/jam).
export function estimasi(jarak) {
  const km = kmOf(jarak);
  if (!km) return null;
  const menit = Math.round(km / 5 * 60 / 5) * 5;
  const j = Math.floor(menit / 60), m = menit % 60;
  const langkah = Math.round(km * 1000 / 0.75 / 100) * 100;
  if (km >= 10) return { langkah, waktu: `${Math.floor(km / 5)}–${Math.ceil(km / 4)} jam` };
  return { langkah, waktu: [j && `${j} jam`, m && `${m} menit`].filter(Boolean).join(' ') };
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

// Isi berkas kalender (.ics) sebagai link unduhan: dibuka oleh aplikasi kalender di HP, tanpa membuka website lain.
// Lama acara: minimal 3 jam, atau selama perkiraan jalan.
export function calendarUrl(ev) {
  const day = utcDay(ev.tanggal);
  if (Number.isNaN(day)) return '';
  const m = String(ev.jam ?? '').match(/(\d{1,2})[.:](\d{2})/);
  const fmt = (t, full) => new Date(t).toISOString().replace(/[-:]/g, '').slice(0, full ? 15 : 8);
  const waktu = t => (m ? `;TZID=Asia/Jakarta:${fmt(t, true)}` : `;VALUE=DATE:${fmt(t)}`);
  const teks = v => String(v || '').replace(/[\\;,]/g, '\\$&').replace(/\r?\n/g, '\\n');
  const start = m ? day + (+m[1] * 60 + +m[2]) * 60e3 : day;
  const end = m ? start + Math.max(3, kmOf(ev.jarak) / 5) * 3600e3 : day + 86400e3;
  return 'data:text/calendar;charset=utf-8,' + encodeURIComponent([
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sumedang Walkers//Website//ID',
    'BEGIN:VTIMEZONE', 'TZID:Asia/Jakarta', 'BEGIN:STANDARD', 'DTSTART:19700101T000000', 'TZOFFSETFROM:+0700', 'TZOFFSETTO:+0700', 'TZNAME:WIB', 'END:STANDARD', 'END:VTIMEZONE',
    'BEGIN:VEVENT', `UID:${ev.id || 'acara'}@sumedang-walkers`, `DTSTAMP:${fmt(Date.now(), true)}Z`,
    `DTSTART${waktu(start)}`, `DTEND${waktu(end)}`,
    ...(eventStatus(ev, '') === 'RUTIN' ? ['RRULE:FREQ=WEEKLY;BYDAY=SA'] : []),
    `SUMMARY:${teks(ev.nama)}`, `LOCATION:${teks(ev.titik_kumpul)}`, `DESCRIPTION:${teks(ev.deskripsi)}`,
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n'));
}

export function buildAskLink(admin, ev) {
  const no = normalizePhone(admin);
  if (!no) return '';
  return `https://wa.me/${no}?text=${encodeURIComponent(`Halo Sumedang Walkers! Saya mau tanya tentang ${ev.nama} (${formatDateID(ev.tanggal)}).`)}`;
}
