// Membuat satu halaman untuk tiap acara (acara-<id>.html), supaya link yang dibagikan di WhatsApp
// menampilkan nama dan tanggal acaranya. Jalankan: npm run halaman. GitHub menjalankannya sendiri (.github/workflows/pasang.yml).
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, existsSync, unlinkSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { SITE_URL, SCRIPT_URL } from '../js/config.js';
import { loadAll, ambilIsi, rapikan } from '../js/store.js';
import { HALAMAN } from '../js/halaman.js';
import { esc } from '../js/ui.js';
import { buatGambar } from './gambar.mjs';
import { acaraSabtu, driveImage, fotoAcara, eventStatus, formatTanggalPanjang, isYa, parseJam } from '../js/data.js';

export const idAman = id => /^[A-Za-z0-9_-]{1,80}$/.test(id);

const gambar = (ev, situs) => {
  const g = driveImage(ev.poster || ev.foto, 1200) || '';
  if (/^[\w./-]+\.(jpe?g|png)$/i.test(g)) return `${situs ? situs + '/' : ''}${g}`; // WebP tidak selalu tampil di pratinjau link
  return /^https:/.test(g) ? g : `${situs ? situs + '/' : ''}assets/img/og.jpg`;
};

function dataAcara(ev, url, img) {
  const jam = parseJam(ev.jam), harga = String(ev.biaya || '').replace(/\D/g, '');
  const gratis = /gratis/i.test(ev.biaya || '');
  return {
    '@context': 'https://schema.org', '@type': 'Event', name: ev.nama, url, image: img,
    startDate: jam ? `${ev.tanggal}T${jam}:00+07:00` : ev.tanggal,
    description: ev.deskripsi || ev.ajakan || undefined,
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: { '@type': 'Place', name: ev.titik_kumpul || 'Sumedang', address: { '@type': 'PostalAddress', addressRegion: 'Jawa Barat', addressCountry: 'ID' } },
    organizer: { '@type': 'Organization', name: 'Sumedang Walkers' },
    ...(gratis || harga ? { offers: { '@type': 'Offer', price: gratis ? '0' : harga, priceCurrency: 'IDR', url } } : {}),
  };
}

export function buatHalaman(pola, ev, { situs = '', contoh = false, bagikan = '' } = {}) {
  const rutin = eventStatus(ev, '') === 'RUTIN';
  const kapan = rutin ? `Setiap Sabtu${ev.jam ? `, ${ev.jam} WIB` : ''}` : formatTanggalPanjang(ev.tanggal).replace(/^\S+, /, '');
  const file = `acara-${ev.id}.html`, url = `${situs}/${file}`, img = bagikan ? `${situs}/${bagikan}` : gambar(ev, situs);
  const ringkas = [ev.ajakan, [ev.jarak, ev.titik_kumpul, ev.biaya].filter(Boolean).join(', ')].filter(Boolean).join(' ');
  const baris = [['Hari', rutin ? kapan : formatTanggalPanjang(ev.tanggal)], ['Jam', rutin ? '' : ev.jam], ['Jarak', ev.jarak], ['Titik kumpul', ev.titik_kumpul], ['Biaya', ev.biaya]].filter(([, v]) => v);
  // Foto Drive dan foto demo punya ukuran HP dan ukuran komputer, foto lain di folder situs hanya satu.
  const besar = fotoAcara(ev, false), kecil = fotoAcara(ev, true);
  const muat = (u, layar) => `<link rel="preload" as="image" href="${esc(u)}"${layar ? ` media="${layar}"` : ''} fetchpriority="high">`;
  const kepala = [
    ...(!/^(https:|assets\/)/.test(besar) ? [] : besar === kecil ? [muat(besar)] : [muat(kecil, '(max-width: 699px)'), muat(besar, '(min-width: 700px)')]),
    situs && `<link rel="canonical" href="${esc(url)}">`,
    situs && `<meta property="og:url" content="${esc(url)}">`,
    bagikan && '<meta property="og:image:width" content="1200">\n  <meta property="og:image:height" content="630">',
    contoh && '<meta name="robots" content="noindex">',
    situs && !contoh && !rutin && ev.tanggal && `<script type="application/ld+json">${JSON.stringify(dataAcara(ev, url, img)).replace(/</g, '\\u003c')}</script>`,
  ].filter(Boolean).map(x => `  ${x}\n`).join('');
  // Pengganti berupa fungsi: "$" di isi Sheet tidak boleh dianggap kode khusus.
  const ganti = (s, re, isi) => { if (!re.test(s)) throw new Error(`Pola tidak ditemukan: ${re}`); return s.replace(re, () => isi); };
  let h = ganti(pola, /<html lang="id">/, `<html lang="id" data-acara="${esc(ev.id)}">`);
  h = ganti(h, /<title>[\s\S]*?<\/title>/, `<title>${esc(ev.nama)} — Sumedang Walkers</title>`);
  h = ganti(h, /<meta name="description" content="[^"]*">/, `<meta name="description" content="${esc(ringkas)}">`);
  h = ganti(h, /<meta property="og:title" content="[^"]*">/, `<meta property="og:title" content="${esc(ev.nama)}, ${esc(kapan)}">`);
  h = ganti(h, /<meta property="og:description" content="[^"]*">/, `<meta property="og:description" content="${esc(ringkas)}">`);
  h = ganti(h, /<meta property="og:image" content="[^"]*">/, `<meta property="og:image" content="${esc(img)}">`);
  h = ganti(h, /<\/head>/, `${kepala}</head>`);
  return ganti(h, /<main id="event-root">[\s\S]*?<\/main>/, `<main id="event-root">
    <section class="notfound">
      <h1 class="display">${esc(ev.nama)}</h1>
      <p>${esc(ev.deskripsi || ev.ajakan || '')}</p>
      <ul>${baris.map(([k, v]) => `<li>${k}: ${esc(v)}</li>`).join('')}</ul>
      <p>Pendaftaran dan info lengkap ada di <a href="https://www.instagram.com/sumedang_walkers">Instagram kami</a>.</p>
    </section>
  </main>`);
}

// Beranda: alamat resmi untuk mesin pencari, dan gambar pratinjau dengan alamat lengkap.
export function kepalaBeranda(h, situs) {
  return h.replace(/  <(?:link rel="canonical"|meta property="og:url")[^>]*>\n/g, '')
    .replace(/(<meta property="og:image" content=")[^"]*(">)/, (_, a, b) => `${a}${situs}/assets/img/og.jpg${b}`)
    .replace('</head>', () => `  <link rel="canonical" href="${esc(situs)}/">\n  <meta property="og:url" content="${esc(situs)}/">\n</head>`);
}

// Aturan keamanan (CSP): browser hanya menjalankan kode milik website ini, dan hanya menghubungi Google serta Open-Meteo.
// Ditulis saat website dipasang, karena sidik kode di dalam halaman harus dihitung ulang setiap kali kodenya berubah.
export function pasangAturan(h) {
  const sidik = s => `'sha256-${createHash('sha256').update(s).digest('base64')}'`;
  const kode = [...h.matchAll(/<script([^>]*)>([\s\S]*?)<\/script>/g)].filter(([, a, isi]) => isi && !a.includes('ld+json')).map(m => sidik(m[2]));
  const atribut = [...h.matchAll(/ on\w+="([^"]*)"/g)].map(m => sidik(m[1]));
  const aturan = [
    "default-src 'self'",
    ['script-src', "'self'", ...kode, ...(atribut.length ? ["'unsafe-hashes'", ...atribut] : [])].join(' '),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' https: data: blob:",
    "connect-src 'self' https://script.google.com https://script.googleusercontent.com https://api.open-meteo.com",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
  ].join('; ');
  const bersih = h.replace(/\n  <meta http-equiv="Content-Security-Policy"[^>]*>/, '');
  return bersih.replace('<meta charset="utf-8">', () => `<meta charset="utf-8">\n  <meta http-equiv="Content-Security-Policy" content="${aturan}">`);
}

export const petaSitus =(situs, ids) => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['', ...ids.map(i => `acara-${i}.html`)].map(f => `  <url><loc>${situs}/${f}</loc></url>`).join('\n')}
</urlset>
`;

export const isiSalinan = d => `// Dibuat oleh alat/halaman.mjs. Jangan diubah dengan tangan.
// Salinan isi website saat dipasang, supaya halaman cepat tampil walaupun Google sedang lambat. Tanpa data peserta.
export const SALINAN = ${JSON.stringify(d)};
`;

// Google kadang tersendat sebentar: coba tiga kali sebelum menyerah.
async function bacaSheet() {
  for (let ke = 1; ; ke++) {
    try { return await ambilIsi(); } catch (e) {
      if (ke === 3) throw e;
      await new Promise(r => setTimeout(r, Number(process.env.JEDA_MS) || 5000));
    }
  }
}

async function jalankan() {
  const akar = new URL('../', import.meta.url), di = f => fileURLToPath(new URL(f, akar));
  const situs = (SITE_URL || process.env.URL || '').replace(/\/+$/, '');
  let mentah;
  // Berhenti dengan galat, supaya website yang sudah tampil tidak tertimpa isi lama.
  try { if (SCRIPT_URL) mentah = await bacaSheet(); } catch (e) { console.error(`Spreadsheet tidak terbaca (${e.message}); tidak ada yang diubah.`); process.exitCode = 1; return; }
  const { events, settings, source } = mentah ? { ...rapikan(mentah), source: 'sheet' } : await loadAll();
  if (mentah) writeFileSync(di('js/salinan.js'), isiSalinan(mentah));
  const pola = readFileSync(di('acara.html'), 'utf8'), contoh = ev => source === 'contoh' && (ev.contoh || ev.id === 'jalan-sabtu');
  const daftar = [...events.filter(e => idAman(e.id) && e.id !== 'jalan-sabtu'), acaraSabtu(settings)];
  for (const id of HALAMAN) if (!daftar.some(e => e.id === id) && idAman(id) && existsSync(di(`acara-${id}.html`))) unlinkSync(di(`acara-${id}.html`));
  const bergambar = !situs ? [] : await buatGambar(daftar.map(ev => {
    const rutin = eventStatus(ev, '') === 'RUTIN';
    return { id: ev.id, nama: ev.nama, foto: fotoAcara(ev, true), besar: rutin ? 'Setiap Sabtu' : formatTanggalPanjang(ev.tanggal).replace(/^\S+, /, ''), kecil: [isYa(ev.contoh) && 'Contoh', ev.jarak, ev.titik_kumpul].filter(Boolean).join(' · ') };
  }), di('assets/bagikan'));
  for (const ev of daftar) writeFileSync(di(`acara-${ev.id}.html`), buatHalaman(pola, ev, { situs, contoh: !!contoh(ev), bagikan: bergambar.includes(ev.id) ? `assets/bagikan/${ev.id}.jpg` : '' }));
  writeFileSync(di('js/halaman.js'), `// Dibuat oleh alat/halaman.mjs. Jangan diubah dengan tangan.
// Acara yang sudah punya halaman sendiri (acara-<id>.html), supaya pratinjau link-nya memuat nama acara.
export const HALAMAN = ${JSON.stringify(daftar.map(e => e.id))};
`);
  if (situs) {
    writeFileSync(di('index.html'), kepalaBeranda(readFileSync(di('index.html'), 'utf8'), situs));
    writeFileSync(di('acara.html'), readFileSync(di('acara.html'), 'utf8').replace(/(<meta property="og:image" content=")[^"]*(">)/, (_, a, b) => `${a}${situs}/assets/img/og.jpg${b}`));
    // 404.html tampil di alamat mana pun, jadi semua link-nya ditulis dari akar situs.
    const akarSitus = new URL(situs + '/').pathname;
    writeFileSync(di('404.html'), readFileSync(di('404.html'), 'utf8').replace(/ (src|href)="(?!https?:|[/#])/g, (_, a) => ` ${a}="${akarSitus}`));
    for (const f of ['index.html', 'acara.html', 'panitia.html', '404.html', ...daftar.map(e => `acara-${e.id}.html`)]) writeFileSync(di(f), pasangAturan(readFileSync(di(f), 'utf8')));
    writeFileSync(di('sitemap.xml'), petaSitus(situs, daftar.filter(e => !contoh(e)).map(e => e.id)));
    writeFileSync(di('robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${situs}/sitemap.xml\n`);
  }
  console.log(`${daftar.length} halaman acara dibuat (${source}${situs ? `, ${situs}` : ', tanpa alamat situs'}${situs ? `, ${bergambar.length} gambar pratinjau` : ''}).`);
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await jalankan();
