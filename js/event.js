// Halaman satu acara: rincian, peta, dan pendaftarannya.
import { loadAll, SKRIP } from './store.js';
import {
  kecil, isYa, parseDaftar, parseSusunan, normalizePhone, driveImage, linkDaftar, parseDate, formatDateID, formatTanggalPanjang, todayJakarta, jamJakarta, hariLagi, teksSisa,
  isRutin, sudahMulai, eventStatus, fotoAcara, lokasiAcara, estimasi, formatRupiah, namaBarang, jumlahKolom, splitLines, acaraSabtu, buildAskLink, calendarUrl,
} from './data.js';
import { bacaFormulir } from './formulir.js';
import { setupGaleri } from './galeri.js';
import { formHtml, setupForm, cekHtml, ringkasHtml, setupCek } from './form.js';
import { TEMPAT, adaPeta, petaHtml, buatPeta } from './peta.js';
import { parseTitik, petunjukRute } from './rute.js';
import {
  $, esc, safeUrl, eventHref, mulai, renderMenu, setupSteps, fetchTemperature, buangKalauRusak, saatTampak, terapkanTampilan, tanyaHtml, setupTanya, jedaTirai, salinTeks,
} from './ui.js';
import { setupFit, linesHtml, maxChars } from './fit.js';

const STATUS_TEXT = { BUKA: 'Pendaftaran dibuka', PENUH: 'Kuota penuh', SELESAI: 'Acara selesai', TUTUP: 'Pendaftaran ditutup', DITUTUP: 'Pendaftaran ditutup', RUTIN: 'Gratis, tanpa daftar' };
const LUAR = ' target="_blank" rel="noopener"'; // link ke luar website dibuka di tab baru
const linkLuar = (kelas, href, teks) => `<a class="${kelas}" href="${esc(href)}"${LUAR}>${teks}</a>`;

// Pengganti isi halaman kalau acaranya tidak ada, atau datanya tidak bisa diambil.
function tanpaAcara({ source, settings }) {
  const ig = safeUrl(settings.link_instagram);
  const [judul, kalimat, tombol] = source === 'gagal'
    ? ['Belum bisa|dimuat', 'Data acara sedang tidak bisa diambil. Periksa koneksimu lalu coba lagi.',
      `<button class="pill pill--solid" type="button" id="muat-ulang">Coba lagi</button> ${ig && linkLuar('pill', ig, 'Lihat Instagram')}`]
    : ['Acara tidak|ditemukan', 'Mungkin link-nya salah atau acaranya sudah dihapus.', '<a class="pill pill--solid" href="index.html#acara">Lihat semua acara</a>'];
  document.title = `${judul.replace('|', ' ')} — Sumedang Walkers`;
  $('#event-root').innerHTML = `<section class="notfound">
    <h1 class="display" data-fit=".2" data-lines="${judul}"></h1>
    <p>${kalimat}</p>
    <div class="btn-row">${tombol}</div>
  </section>`;
  $('#muat-ulang')?.addEventListener('click', () => location.reload());
}

// Titik kumpul dan rute acara. `rute` = semua titik dari Sheet, `titik` = yang digambar di peta. Rute di luar wilayah peta
// tidak digambar, hanya titik kumpulnya; rutenya tetap bisa dibuka di Google Maps.
function bacaLokasi(ev) {
  const sheet = parseTitik(ev.titik_rute), rute = sheet.length > 1 ? sheet : [];
  const lokasi = lokasiAcara(ev, TEMPAT) || sheet[0] || null;
  const titik = lokasi && adaPeta([lokasi, ...rute]) ? rute : [];
  return { lokasi, rute, titik, berpeta: !!lokasi && adaPeta([lokasi, ...titik]) };
}

// Isi bagian Daftar kalau formulirnya tidak ada di halaman ini: alasannya, dan ke mana selanjutnya.
function tanpaFormulir(ev, st, tautan, ig, grup) {
  const kabar = grup ? 'grup WhatsApp' : 'Instagram';
  const ikuti = grup ? linkLuar('pill pill--ink', grup, 'Gabung Grup WhatsApp') : ig && linkLuar('pill pill--ink', ig, 'Ikuti Instagram');
  const isi = (kalimat, ...tombol) => `<p class="closed">${kalimat}</p> <div class="btn-row">${tombol.join(' ')}</div>`;
  const acaraLain = teks => `<a class="pill pill--line" href="index.html#acara">${teks}</a>`;

  if (tautan) {
    const biaya = /\d/.test(ev.biaya || '') ? `<p class="closed">Biaya ${esc(ev.biaya)}.</p>` : '';
    const google = /^https:\/\/(docs\.google\.com\/forms|forms\.gle)\//.test(tautan) ? ' di Google Form' : '';
    return `${biaya} ${isi(`Pendaftaran lewat formulir resmi panitia${google}.`, linkLuar('pill pill--ink', tautan, 'Isi formulir pendaftaran'), ig && linkLuar('pill pill--line', ig, 'Tanya di Instagram'))}`;
  }
  if (st === 'RUTIN') {
    const datang = `Tidak perlu daftar. Datang saja ke titik kumpul${ev.jam ? ` sebelum jam ${esc(ev.jam)}` : ''}, lalu jalan bareng. Kabar terbaru`;
    return isi(`${ev.tanggal ? datang : 'Jalan Sabtu sedang libur. Kabar berikutnya'} ada di ${kabar}.`, ikuti, acaraLain('Lihat acara besar'));
  }
  if (st === 'BUKA') return isi('Pendaftaran lewat website belum tersedia. Hubungi kami di Instagram untuk mendaftar.', ig && linkLuar('pill pill--ink', ig, 'Buka Instagram'), acaraLain('Acara lainnya'));
  const alasan = { PENUH: 'Kuota acara ini sudah penuh.', SELESAI: 'Acara ini sudah selesai. Terima kasih untuk semua yang ikut melangkah!' }[st] || 'Pendaftaran acara ini ditutup.';
  return isi(`${alasan} Pantau acara berikutnya di ${kabar}.`, ikuti, acaraLain('Acara lainnya'));
}

// `foto` = foto acara ini dari tab Dokumentasi. Mengembalikan isi petanya, atau null kalau tanpa peta.
function render(ev, { settings, source, formulir, tanya }, foto) {
  const hariIni = todayJakarta(), jam = jamJakarta(), hp = innerWidth < 700;
  const st = eventStatus(ev, hariIni, jam), rutin = st === 'RUTIN', selesai = st === 'SELESAI';
  const ig = safeUrl(settings.link_instagram), grup = safeUrl(settings.link_grup_wa);
  const admin = normalizePhone(ev.wa_admin || settings.wa_admin_utama), tanyaAdmin = buildAskLink(admin, ev);
  document.title = `${ev.nama} — Sumedang Walkers`;

  // Pendaftaran: formulir di halaman ini, atau formulir panitia di luar website (kolom link_daftar).
  const soal = bacaFormulir(formulir, ev.id), diLuar = linkDaftar(ev), aktif = SKRIP || source === 'contoh';
  const tautan = st === 'BUKA' ? diLuar : '', bisaDaftar = st === 'BUKA' && !diLuar && soal.length > 0 && aktif;
  const denganCek = !rutin && !selesai && !diLuar && soal.some(q => q.jenis !== 'penjelasan') && aktif;
  const isiDaftar = (bisaDaftar ? formHtml(ev, soal, { tujuan: SKRIP, tombol: settings.tombol_kirim || 'Kirim pendaftaran', dihapus: settings.data_dihapus }) : tanpaFormulir(ev, st, tautan, ig, grup))
    + (denganCek ? cekHtml(soal.some(q => q.jenis === 'wa')) : '');
  const ajakan = bisaDaftar || tautan ? 'Daftar' : rutin ? 'Ikut' : '', keDaftar = tautan ? `href="${esc(tautan)}"${LUAR}` : 'href="#daftar"';

  const n = hariLagi(ev.tanggal, hariIni);
  const sisa = isYa(ev.contoh) ? 'Contoh, bukan jadwal resmi'
    : rutin ? (ev.tanggal ? `Berikutnya ${formatTanggalPanjang(ev.tanggal).replace(/^\S+, | \d{4}$/g, '')}` : 'Sedang libur')
    : n === null ? '' : teksSisa(n);
  const kalender = !rutin && sudahMulai(ev, hariIni, jam) ? '' : calendarUrl(ev);
  const gambar = safeUrl(fotoAcara(ev, hp)), poster = safeUrl(driveImage(ev.poster, 1600));
  const posisi = { kiri: '28%', kanan: '72%' }[kecil(ev.posisi_foto)]; // bagian foto yang tetap terlihat di layar HP

  // Baris yang kosong di Sheet tidak ditampilkan.
  const est = estimasi(ev.jarak);
  const detail = [
    ['Hari', rutin ? 'Setiap Sabtu' : esc(formatTanggalPanjang(ev.tanggal))],
    ['Jam', ev.jam && `${esc(ev.jam)} WIB`],
    ['Jarak', esc(ev.jarak)],
    ['Perkiraan langkah', est && `±${est.langkah.toLocaleString('id-ID')}`],
    ['Perkiraan waktu jalan', est && `±${est.waktu}`],
    ['Batas waktu', esc(ev.batas_waktu)],
    ['Biaya', esc(ev.biaya)],
    ...soal.filter(q => q.jenis === 'pesanan' && q.harga).map(q => [esc(namaBarang(q.judul)), formatRupiah(q.harga)]),
    ['Kuota', esc(ev.kuota)],
    ['Finish', esc(ev.titik_finish)],
    ['Daftar paling lambat', st === 'BUKA' && ev.tutup_daftar && esc(formatTanggalPanjang(parseDate(ev.tutup_daftar) || ev.tutup_daftar))],
  ].filter(([, v]) => v);
  const susunan = parseSusunan(ev.susunan_acara), catatan = parseDaftar(ev.info_tambahan);
  const daftar = [['Yang kamu dapat', parseDaftar(ev.fasilitas)], ['Yang perlu dibawa', parseDaftar(ev.bawaan)], ['Ketentuan', parseDaftar(ev.ketentuan), 'ketentuan']].filter(([, x]) => x.length);

  // Tombol yang membuka Google Maps hanya tampil kalau panitia menyalakannya.
  const { lokasi, rute, titik, berpeta } = bacaLokasi(ev), google = isYa(settings.tombol_maps);
  const maps = safeUrl(ev.link_maps) || (ev.titik_kumpul ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ev.titik_kumpul + ', Sumedang')}` : '');
  const arah = !google ? '' : lokasi ? `https://www.google.com/maps/dir/?api=1&destination=${lokasi.lat},${lokasi.lon}` : maps;

  // Setelah acaranya selesai, fotonya naik ke atas.
  const galeri = foto.length ? `<section class="gallery" id="foto-acara">
      <div class="gallery__head"><h2 class="lead">Foto acara</h2><span class="gallery__count"><b id="g-now">1</b> dari <span id="g-all">1</span></span></div>
      <div class="strip" id="gallery-grid" tabindex="0" aria-label="Foto acara, geser ke samping"></div>
    </section>` : '';

  $('#event-root').innerHTML = `
    <section class="ev-head">
      <h1 class="display" aria-label="${esc(ev.nama)}" data-fit="${hp ? '.2' : '.12'}">${linesHtml(splitLines(ev.nama, maxChars()))}</h1>
    </section>
    ${gambar ? `<figure class="ev-photo bw"><div class="ev-zoom"><img src="${esc(gambar)}" alt="${esc(ev.nama)}" fetchpriority="high"${posisi ? ` style="object-position: ${posisi} 50%"` : ''}></div></figure>` : ''}
    <div class="display ev-date" data-fit="${hp ? '.17' : '.1'}">${linesHtml([rutin ? 'Setiap Sabtu' : formatDateID(ev.tanggal)])}</div>
    <p class="ev-status" data-s="${st}">${bisaDaftar && !SKRIP ? 'Pendaftaran belum aktif' : STATUS_TEXT[st]}<span>${sisa && ` · ${sisa}`}</span></p>
    <section class="ev-copy${ev.ajakan ? ' ev-copy--dua' : ''}">
      <div class="btn-row btn-row--acara">
        ${ajakan ? `<a class="pill pill--solid" ${keDaftar}>${rutin ? 'Cara ikut' : esc(settings.tombol_daftar || 'Daftar sekarang')}</a>` : ''}
        ${kalender ? `<a class="pill" href="${esc(kalender)}" download="${esc(ev.id)}.ics" aria-label="Simpan ke kalender"><span class="utuh">Simpan ke kalender</span><span class="singkat">Kalender</span></a>` : ''}
        <button class="pill" type="button" id="bagikan">Bagikan</button>
        ${poster ? '<button class="pill" type="button" id="lihat-poster">Lihat poster</button>' : ''}
      </div>
      ${ev.ajakan ? `<h2>${esc(ev.ajakan)}</h2>` : ''}
      ${ev.deskripsi ? `<p>${esc(ev.deskripsi)}</p>` : ''}
    </section>
    ${selesai ? galeri : ''}
    <div class="ev-details" style="--kolom:${jumlahKolom(detail.length, [4, 5, 3])};--kolom-sedang:${jumlahKolom(detail.length, [3, 2])}">${detail.map(([k, v]) => `<div><span class="label">${k}</span><strong>${v}</strong></div>`).join('')}</div>
    ${ev.titik_kumpul || berpeta ? `<section class="peta" id="lokasi">
      <div class="peta__head"><div><h2 class="lead">Titik kumpul</h2><strong>${esc(ev.titik_kumpul)}</strong></div>
        ${arah && linkLuar('pill pill--solid', arah, lokasi ? 'Arah ke sini' : 'Cari di Google Maps')}</div>
      ${berpeta ? `<div class="peta__isi">${petaHtml(ev.titik_kumpul || ev.nama, titik)}</div>` : ''}
      ${google && rute.length ? linkLuar('peta__gmaps', petunjukRute(rute), 'Buka rute lengkap di Google Maps') : ''}
    </section>` : ''}
    <div class="ev-info">
    ${susunan.length ? `<section class="susunan"><h2 class="lead">Susunan acara</h2>
      <ol>${susunan.map(s => `<li><svg aria-hidden="true"><use href="#jejak"/></svg><b>${esc(s.jam)}</b><span>${esc(s.isi)}</span></li>`).join('')}</ol></section>` : ''}
    ${daftar.length ? `<section class="bekal">${daftar.map(([j, x, id]) => `<div${id ? ` id="${id}"` : ''}><h2 class="lead">${j}</h2><ul>${x.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>`).join('')}</section>` : ''}
    ${catatan.length || tanyaAdmin || ig ? `<section class="tanya">${catatan.map(c => `<p>${esc(c)}</p>`).join('')}
      ${tanyaAdmin || ig ? `<div class="tanya__baris"><strong>Ada yang ingin ditanyakan?</strong>${linkLuar('pill', tanyaAdmin || ig, tanyaAdmin ? 'Tanya admin' : 'Tanya di Instagram')}</div>` : ''}</section>` : ''}
    </div>
    ${selesai ? '' : galeri}
    ${tanya.length ? `<section class="tj"><h2 class="lead">Sering ditanya</h2><div class="tj__isi" id="tj">${tanyaHtml(tanya)}</div></section>` : ''}
    <section class="reg field" id="daftar">
      <h2 class="display" data-fit="${hp ? '.28' : '.14'}">${linesHtml([st === 'BUKA' || rutin ? settings.judul_daftar || 'Ikut jalan' : STATUS_TEXT[st]])}</h2>
      ${bisaDaftar ? `<div class="reg__isi"><div>${isiDaftar}</div>${ringkasHtml(ev, soal)}</div>` : isiDaftar}
    </section>
    <div class="infobar pergi" id="infobar" inert>
      <div class="infobar__isi">
        <div><span class="label">Acara</span><strong>${esc(ev.nama)}</strong></div>
        <div><span class="label">${rutin ? 'Hari' : 'Tanggal'}</span><strong>${rutin ? 'Setiap Sabtu' : esc(formatDateID(ev.tanggal))}</strong></div>
      </div>
      <a class="pill pill--solid" ${ajakan ? keDaftar : 'href="index.html#acara"'}>${ajakan || 'Acara lain'}</a>
    </div>
    ${poster ? `<dialog class="poster" id="poster" aria-label="Poster ${esc(ev.nama)}" data-lenis-prevent><img data-src="${esc(poster)}" alt="Poster ${esc(ev.nama)}"><button class="pill pill--solid" type="button">Tutup</button></dialog>` : ''}
    ${galeri && '<div class="lightbox" id="lightbox" role="dialog" aria-modal="true" aria-label="Foto acara"><button class="pill" id="lightbox-close">Tutup</button><figure><img alt=""><p></p></figure></div>'}`;

  const fotoEl = $('.ev-photo');
  if (fotoEl) buangKalauRusak($('img', fotoEl), fotoEl);

  fetchTemperature().then(t => {
    if (!t) return;
    $('.infobar__isi').insertAdjacentHTML('beforeend', `<div class="suhu"><span class="label">Suhu Sumedang</span><strong>${esc(t)}</strong></div>`);
    $('.ev-status').insertAdjacentHTML('beforeend', `<em>Sumedang sekarang ${esc(t)}</em>`); // layar lebar: bilahnya hanya tombol
  });

  if (bisaDaftar) setupForm(ev, soal, { tujuan: SKRIP, admin });
  if (denganCek) setupCek(ev, { tujuan: SKRIP });
  if (tanya.length) setupTanya($('#tj'));
  if (poster) setupPoster();
  setupBagikan(ev);
  return berpeta ? { lokasi, titik } : null;
}

// Layar komputer: tombol daftarnya di samping tulisan, jadi di layar pertama diwakili tombol kecil di pojok.
// Di HP dan tablet, tombolnya tepat di bawah tanggal. (Batasnya sama dengan di css/style.css.)
const pojok = matchMedia('(min-width: 1000px) and (min-height: 500px)');

// Tinggi foto mengikuti sisa layar, supaya tanggal, status, dan jalan ke pendaftaran selalu muat di layar pertama.
function aturFoto() {
  const isi = $('#event-root'), foto = $('.ev-photo');
  isi.style.setProperty('--dh', $('.ev-date').offsetHeight + 'px');
  if (!foto) return;
  // Dijumlahkan dari offsetTop, bukan getBoundingClientRect, supaya tidak terpengaruh animasi pembuka yang sedang berjalan.
  const batas = $(pojok.matches ? '.ev-status' : '.btn-row--acara');
  let akhir = batas.offsetHeight;
  for (let e = batas; e && e !== isi; e = e.offsetParent) akhir += e.offsetTop;
  isi.style.setProperty('--sisa', Math.ceil(akhir - foto.offsetHeight + (pojok.matches ? $('#infobar').offsetHeight + 32 : 16)) + 'px');
}

// Bilah bawah: jalan ke pendaftaran setelah tombol utamanya terlewat. Menyingkir begitu bagian daftar terlihat,
// supaya tidak menutupi isian atau tombol kirim (juga saat gerak dikurangi).
function setupBilah(tenang) {
  const bar = $('#infobar'), baris = $('.btn-row--acara'), daftar = $('#daftar');
  let siap = false;
  // Dihitung tiap gulir, bukan dengan IntersectionObserver: di dalam iframe, jarak pemicunya (rootMargin) diabaikan browser.
  const atur = () => {
    const tombol = baris.getBoundingClientRect();
    const terlewat = tombol.bottom < 60, belum = pojok.matches && tombol.top > innerHeight * .94; // 94% = saat tombolnya mulai muncul (riseIn di anim.js)
    const pergi = !siap || !(terlewat || belum) || daftar.getBoundingClientRect().top < innerHeight - 110;
    if (pergi === bar.inert) return;
    bar.classList.toggle('pergi', pergi);
    bar.inert = pergi;
  };
  addEventListener('scroll', atur, { passive: true });
  addEventListener('resize', () => { aturFoto(); atur(); });
  setTimeout(() => { siap = true; atur(); }, tenang ? 0 : 900);
}

// Poster baru diunduh saat dibuka. Ditutup dengan tombol, Esc, atau mengetuk di luar gambar.
function setupPoster() {
  const btn = $('#lihat-poster'), box = $('#poster'), img = $('img', box);
  btn.addEventListener('click', () => {
    if (img.dataset.src) { img.src = img.dataset.src; delete img.dataset.src; }
    box.showModal();
    document.body.style.overflow = 'hidden';
  });
  box.addEventListener('click', e => { if (e.target !== img) box.close(); });
  box.addEventListener('close', () => { document.body.style.overflow = ''; });
  img.addEventListener('error', () => { box.close(); btn.remove(); });
}

function setupBagikan(ev) {
  const btn = $('#bagikan');
  btn.addEventListener('click', async () => {
    const data = { title: ev.nama, text: `${ev.nama}, ${isRutin(ev) ? 'setiap Sabtu' : formatTanggalPanjang(ev.tanggal)}`, url: new URL(eventHref(ev), location.href).href };
    try { if (navigator.share) { await navigator.share(data); return; } }
    catch (e) { if (e.name === 'AbortError') return; } // pengunjung menutup menu bagikan
    btn.textContent = await salinTeks(data.url) ? 'Link disalin' : 'Gagal salin';
    setTimeout(() => { btn.textContent = 'Bagikan'; }, 2500);
  });
}

// Peta baru dimuat saat hampir terlihat, dan animasinya mulai saat masuk layar.
function setupPeta(peta, tenang) {
  const el = $('.peta__isi');
  let siap;
  const muat = () => {
    if (!siap) { siap = buatPeta(el, { ...peta, tenang }); siap.catch(e => { console.warn('[Sumedang Walkers] Peta gagal dimuat:', e.message); el.remove(); }); }
    return siap;
  };
  setTimeout(() => saatTampak(el, '700px 0px', muat), tenang ? 0 : 1600); // jangan berebut dengan animasi pembuka
  // Kalau halaman langsung melompat ke peta, pemicu ini bisa datang lebih dulu; muat() memastikan petanya tetap dimuat.
  saatTampak(el, '0px 0px -22% 0px', () => muat().then(masuk => masuk(), () => {}));
}

mulai(async anim => {
  const id = document.documentElement.dataset.acara || new URLSearchParams(location.search).get('id') || '';
  const data = await loadAll(id);
  terapkanTampilan(data.settings);
  renderMenu(data.events, data.settings);
  document.documentElement.classList.add('terisi');
  const ev = data.events.find(e => e.id === id) || (id === 'jalan-sabtu' ? acaraSabtu(data.settings) : null);
  if (!ev) {
    tanpaAcara(data);
    await setupFit();
    setupSteps();
    anim.openCurtain();
    return;
  }
  const milikAcara = daftar => daftar.filter(x => x.acara === id), foto = milikAcara(data.gallery);
  const peta = render(ev, { ...data, tanya: milikAcara(data.tanya) }, foto);
  if (foto.length) setupGaleri(foto, anim.zoomFrom, anim.zoomBack);
  await setupFit(() => requestAnimationFrame(aturFoto));
  aturFoto();
  document.fonts?.ready.then(aturFoto); // di sinyal lambat, huruf judulnya baru datang sekarang dan tinggi barisnya berubah
  setupSteps();
  if (!anim.reduced) await jedaTirai();
  anim.eventIntro();
  setupBilah(anim.reduced);
  if (peta) setupPeta(peta, anim.reduced);
  anim.openCurtain();
});
