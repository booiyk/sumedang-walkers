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

export function validateRegistration(data, { adaKaos }) {
  const e = {};
  if (!(data.nama || '').trim()) e.nama = 'Nama wajib diisi.';
  if (!normalizePhone(data.wa)) e.wa = 'Nomor WhatsApp tidak valid (contoh: 0812 3456 7890).';
  if (!data.gender) e.gender = 'Pilih jenis kelamin.';
  if (adaKaos && !data.kaos) e.kaos = 'Pilih ukuran kaos.';
  return e;
}

export function buildWaLink(admin, ev, data) {
  const lines = [
    'Halo Sumedang Walkers! Saya mau daftar.',
    '',
    `Acara: ${ev.nama} (${formatDateID(ev.tanggal)})`,
    `Nama: ${data.nama.trim()}`,
    `No WA: ${normalizePhone(data.wa)}`,
    `Jenis kelamin: ${data.gender}`,
  ];
  if (data.kaos) lines.push(`Ukuran kaos: ${data.kaos}`);
  if ((data.catatan || '').trim()) lines.push(`Catatan: ${data.catatan.trim()}`);
  return `https://wa.me/${normalizePhone(admin) || ''}?text=${encodeURIComponent(lines.join('\n'))}`;
}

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

// Tahun yang ditampilkan di pembuka dan footer.
export function seasonYear(now = new Date()) {
  const local = new Date(now.getTime() + WIB);
  return local.getUTCFullYear() + (local.getUTCMonth() === 11 ? 1 : 0);
}
