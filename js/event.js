import { loadAll, alamatSkrip } from './store.js';
import { SCRIPT_URL } from './config.js';
import {
  driveImage, fotoAcara, eventStatus, sudahMulai, parseDate, formatDateID, todayJakarta, jamJakarta, splitLines, formatRupiah,
  lokasiAcara, parseDaftar, parseSusunan, estimasi, hariLagi, formatTanggalPanjang, calendarUrl, buildAskLink,
  isYa, jumlahKolom, namaBarang, linkDaftar, normalizePhone, acaraSabtu,
} from './data.js';
import { bacaFormulir } from './formulir.js';
import { setupGaleri } from './galeri.js';
import { formHtml, setupForm, cekHtml, ringkasHtml, setupCek } from './form.js';
import { TEMPAT, adaPeta, petaHtml, buatPeta } from './peta.js';
import { parseTitik, petunjukRute } from './rute.js';
import { $, $$, esc, safeUrl, renderMenu, setupMenu, setupSteps, fetchTemperature, buangKalauRusak, eventHref, terapkanTampilan, tanyaHtml, setupTanya, jedaTirai, salinTeks } from './ui.js';
import { setupFit, linesHtml, maxChars } from './fit.js';

const STATUS_TEXT = { BUKA: 'Pendaftaran dibuka', PENUH: 'Kuota penuh', SELESAI: 'Acara selesai', TUTUP: 'Pendaftaran ditutup', DITUTUP: 'Pendaftaran ditutup', RUTIN: 'Gratis, tanpa daftar' };

function notFound() {
  document.title = 'Acara tidak ditemukan — Sumedang Walkers';
  $('#event-root').innerHTML = `<section class="notfound">
    <h1 class="display" data-fit=".2" data-lines="Acara tidak|ditemukan"></h1>
    <p>Mungkin link-nya salah atau acaranya sudah dihapus.</p>
    <div class="btn-row"><a class="pill pill--solid" href="index.html#acara">Lihat semua acara</a></div>
  </section>`;
}

function gagalMuat(ig) {
  document.title = 'Belum bisa dimuat — Sumedang Walkers';
  $('#event-root').innerHTML = `<section class="notfound">
    <h1 class="display" data-fit=".2" data-lines="Belum bisa|dimuat"></h1>
    <p>Data acara sedang tidak bisa diambil. Periksa koneksimu lalu coba lagi.</p>
    <div class="btn-row"><button class="pill pill--solid" type="button" id="muat-ulang">Coba lagi</button>
    ${ig ? `<a class="pill" href="${esc(ig)}" target="_blank" rel="noopener">Lihat Instagram</a>` : ''}</div>
  </section>`;
  $('#muat-ulang').addEventListener('click', () => location.reload());
}

function render(ev, settings, source, formulir, tj, fotoAcaraIni) {
  const st = eventStatus(ev, todayJakarta(), jamJakarta());
  const rutin = st === 'RUTIN';
  const soal = bacaFormulir(formulir, ev.id);
  const admin = normalizePhone(ev.wa_admin || settings.wa_admin_utama);
  const contoh = isYa(ev.contoh);
  const tautan = st === 'BUKA' ? linkDaftar(ev) : '';
  const tujuan = alamatSkrip(SCRIPT_URL);
  const bisaDaftar = st === 'BUKA' && !tautan && soal.length > 0 && (tujuan || source === 'contoh');
  const denganCek = !rutin && st !== 'SELESAI' && !linkDaftar(ev) && soal.some(q => q.jenis !== 'penjelasan') && (tujuan || source === 'contoh');
  const poster = safeUrl(driveImage(ev.poster, 1600));
  const ig = safeUrl(settings.link_instagram), grup = safeUrl(settings.link_grup_wa);
  const kabar = grup ? 'grup WhatsApp' : 'Instagram';
  const tombolKabar = `<a class="pill pill--ink" data-link="${grup ? 'grup' : 'ig'}" href="#" target="_blank" rel="noopener">${grup ? 'Gabung Grup WhatsApp' : 'Ikuti Instagram'}</a>`;
  const google = isYa(settings.tombol_maps); // tombol yang membuka Google Maps hanya tampil kalau panitia menyalakannya
  const foto = safeUrl(fotoAcara(ev, innerWidth < 700));
  const posisi = { kiri: '28%', kanan: '72%' }[String(ev.posisi_foto || '').trim().toLowerCase()]; // bagian foto yang tetap terlihat di layar HP
  const maps = safeUrl(ev.link_maps) ||
    (ev.titik_kumpul ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ev.titik_kumpul + ', Sumedang')}` : '');
  document.title = `${ev.nama} — Sumedang Walkers`;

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

  const titikSheet = parseTitik(ev.titik_rute);
  const lokasi = lokasiAcara(ev, TEMPAT) || titikSheet[0] || null;
  const semuaTitik = titikSheet.length > 1 ? titikSheet : [];
  // Rute di luar wilayah peta: tampilkan titik kumpulnya saja, rutenya tetap bisa dibuka di Google Maps.
  const titik = lokasi && adaPeta([lokasi, ...semuaTitik]) ? semuaTitik : [];
  const berpeta = !!lokasi && adaPeta([lokasi, ...titik]);
  const rute = !google ? '' : lokasi ? `https://www.google.com/maps/dir/?api=1&destination=${lokasi.lat},${lokasi.lon}` : maps;
  const susunan = parseSusunan(ev.susunan_acara);
  const daftar = [['Yang kamu dapat', parseDaftar(ev.fasilitas)], ['Yang perlu dibawa', parseDaftar(ev.bawaan)], ['Ketentuan', parseDaftar(ev.ketentuan), 'ketentuan']].filter(([, x]) => x.length);
  const catatan = parseDaftar(ev.info_tambahan);
  const tanya = buildAskLink(ev.wa_admin || settings.wa_admin_utama, ev);
  const kalender = !rutin && sudahMulai(ev, todayJakarta(), jamJakarta()) ? '' : calendarUrl(ev);
  const sisa = st === 'SELESAI' ? null : hariLagi(ev.tanggal, todayJakarta());
  const sisaTeks = contoh ? ' · Contoh, bukan jadwal resmi' : rutin ? (ev.tanggal ? ` · Berikutnya ${formatTanggalPanjang(ev.tanggal).replace(/^\S+, | \d{4}$/g, '')}` : ' · Sedang libur') : sisa === null ? '' : sisa === 0 ? ' · Hari ini!' : sisa === 1 ? ' · Besok' : ` · ${sisa} hari lagi`;

  const caraBayar = /\d/.test(ev.biaya || '') ? `<p class="closed">Biaya ${esc(ev.biaya)}.</p>` : '';
  const keluar = tautan ? ' target="_blank" rel="noopener"' : '';

  const form = tautan ? `${caraBayar}
    <p class="closed">Pendaftaran lewat formulir resmi panitia${/^https:\/\/(docs\.google\.com\/forms|forms\.gle)\//.test(tautan) ? ' di Google Form' : ''}.</p>
    <div class="btn-row"><a class="pill pill--ink" href="${esc(tautan)}"${keluar}>Isi formulir pendaftaran</a>
    ${ig ? '<a class="pill pill--line" data-link="ig" href="#" target="_blank" rel="noopener">Tanya di Instagram</a>' : ''}</div>`
    : bisaDaftar ? formHtml(ev, soal, { tujuan, tombol: settings.tombol_kirim || 'Kirim pendaftaran', dihapus: settings.data_dihapus })
    : rutin ? `<p class="closed">${!ev.tanggal ? `Jalan Sabtu sedang libur. Kabar berikutnya ada di ${kabar}.` : `Tidak perlu daftar. Datang saja ke titik kumpul${ev.jam ? ` sebelum jam ${esc(ev.jam)}` : ''}, lalu jalan bareng. Kabar terbaru ada di ${kabar}.`}</p>
       <div class="btn-row">${tombolKabar}
       <a class="pill pill--line" href="index.html#acara">Lihat acara besar</a></div>`
    : `<p class="closed">${st === 'BUKA' ? 'Pendaftaran lewat website belum tersedia. Hubungi kami di Instagram untuk mendaftar.'
        : `${st === 'PENUH' ? 'Kuota acara ini sudah penuh.' : st === 'SELESAI' ? 'Acara ini sudah selesai. Terima kasih untuk semua yang ikut melangkah!' : 'Pendaftaran acara ini ditutup.'} Pantau acara berikutnya di ${kabar}.`}</p>
       <div class="btn-row">${st === 'BUKA' ? `<a class="pill pill--ink" data-link="ig" href="#" target="_blank" rel="noopener">Buka Instagram</a>` : tombolKabar}
       <a class="pill pill--line" href="index.html#acara">Acara lainnya</a></div>`;
  const cek = denganCek ? cekHtml(soal.some(q => q.jenis === 'wa')) : '';
  const ajakan = bisaDaftar || tautan ? 'Daftar' : rutin ? 'Ikut' : '';

  // Foto acara ini, dari tab Dokumentasi. Setelah acaranya selesai, fotonya naik ke atas.
  const galeri = fotoAcaraIni.length ? `<section class="gallery" id="foto-acara">
      <div class="gallery__head"><h2 class="lead">Foto acara</h2><span class="gallery__count"><b id="g-now">1</b> dari <span id="g-all">1</span></span></div>
      <div class="strip" id="gallery-grid" tabindex="0" aria-label="Foto acara, geser ke samping"></div>
    </section>` : '';
  $('#event-root').innerHTML = `
    <section class="ev-head">
      <h1 class="display" aria-label="${esc(ev.nama)}" data-fit="${innerWidth < 700 ? '.2' : '.12'}">${linesHtml(splitLines(ev.nama, maxChars()))}</h1>
    </section>
    ${foto ? `<figure class="ev-photo bw"><div class="ev-zoom"><img src="${esc(foto)}" alt="${esc(ev.nama)}" fetchpriority="high"${posisi ? ` style="object-position: ${posisi} 50%"` : ''}></div></figure>` : ''}
    <div class="display ev-date" data-fit="${innerWidth < 700 ? '.17' : '.1'}">${linesHtml([rutin ? 'Setiap Sabtu' : formatDateID(ev.tanggal)])}</div>
    <p class="ev-status" data-s="${st}">${bisaDaftar && !tujuan ? 'Pendaftaran belum aktif' : STATUS_TEXT[st]}<span>${sisaTeks}</span></p>
    <section class="ev-copy${ev.ajakan ? ' ev-copy--dua' : ''}">
      <div class="btn-row btn-row--acara">
        ${ajakan ? `<a class="pill pill--solid" href="${esc(tautan) || '#daftar'}"${keluar}>${rutin ? 'Cara ikut' : esc(settings.tombol_daftar || 'Daftar sekarang')}</a>` : ''}
        ${kalender ? `<a class="pill" href="${esc(kalender)}" download="${esc(ev.id)}.ics" aria-label="Simpan ke kalender"><span class="utuh">Simpan ke kalender</span><span class="singkat">Kalender</span></a>` : ''}
        <button class="pill" type="button" id="bagikan">Bagikan</button>
        ${poster ? '<button class="pill" type="button" id="lihat-poster">Lihat poster</button>' : ''}
      </div>
      ${ev.ajakan ? `<h2>${esc(ev.ajakan)}</h2>` : ''}
      ${ev.deskripsi ? `<p>${esc(ev.deskripsi)}</p>` : ''}
    </section>
    ${st === 'SELESAI' ? galeri : ''}
    <div class="ev-details" style="--kolom:${jumlahKolom(detail.length, [4, 5, 3])};--kolom-sedang:${jumlahKolom(detail.length, [3, 2])}">${detail.map(([k, v]) => `<div><span class="label">${k}</span><strong>${v}</strong></div>`).join('')}</div>
    ${ev.titik_kumpul || berpeta ? `<section class="peta" id="lokasi">
      <div class="peta__head"><div><h2 class="lead">Titik kumpul</h2><strong>${esc(ev.titik_kumpul)}</strong></div>
        ${rute ? `<a class="pill pill--solid" href="${esc(rute)}" target="_blank" rel="noopener">${lokasi ? 'Arah ke sini' : 'Cari di Google Maps'}</a>` : ''}</div>
      ${berpeta ? `<div class="peta__isi">${petaHtml(ev.titik_kumpul || ev.nama, titik)}</div>` : ''}
      ${google && semuaTitik.length ? `<a class="peta__gmaps" href="${esc(petunjukRute(semuaTitik))}" target="_blank" rel="noopener">Buka rute lengkap di Google Maps</a>` : ''}
    </section>` : ''}
    <div class="ev-info">
    ${susunan.length ? `<section class="susunan"><h2 class="lead">Susunan acara</h2>
      <ol>${susunan.map(s => `<li><svg aria-hidden="true"><use href="#jejak"/></svg><b>${esc(s.jam)}</b><span>${esc(s.isi)}</span></li>`).join('')}</ol></section>` : ''}
    ${daftar.length ? `<section class="bekal">${daftar.map(([j, x, id]) => `<div${id ? ` id="${id}"` : ''}><h2 class="lead">${j}</h2><ul>${x.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>`).join('')}</section>` : ''}
    ${catatan.length || tanya || ig ? `<section class="tanya">${catatan.map(c => `<p>${esc(c)}</p>`).join('')}
      ${tanya || ig ? `<div class="tanya__baris"><strong>Ada yang ingin ditanyakan?</strong><a class="pill" href="${esc(tanya || ig)}" target="_blank" rel="noopener">${tanya ? 'Tanya admin' : 'Tanya di Instagram'}</a></div>` : ''}</section>` : ''}
    </div>
    ${st === 'SELESAI' ? '' : galeri}
    ${tj.length ? `<section class="tj tj--acara"><h2 class="lead">Sering ditanya</h2><div class="tj__isi" id="tj">${tanyaHtml(tj)}</div></section>` : ''}
    <section class="reg field" id="daftar">
      <h2 class="display" data-fit="${innerWidth < 700 ? '.28' : '.14'}">${linesHtml([st === 'BUKA' || rutin ? settings.judul_daftar || 'Ikut jalan' : STATUS_TEXT[st]])}</h2>
      ${bisaDaftar ? `<div class="reg__isi"><div>${form}${cek}</div>${ringkasHtml(ev, soal)}</div>` : form + cek}
    </section>
    <div class="infobar pergi" id="infobar" inert>
      <div class="infobar__isi">
        <div><span class="label">Acara</span><strong>${esc(ev.nama)}</strong></div>
        <div><span class="label">${rutin ? 'Hari' : 'Tanggal'}</span><strong>${rutin ? 'Setiap Sabtu' : esc(formatDateID(ev.tanggal))}</strong></div>
      </div>
      <a class="pill pill--solid" href="${esc(tautan) || (ajakan ? '#daftar' : 'index.html#acara')}"${keluar}>${ajakan || 'Acara lain'}</a>
    </div>
    ${poster ? `<dialog class="poster" id="poster" aria-label="Poster ${esc(ev.nama)}" data-lenis-prevent><img data-src="${esc(poster)}" alt="Poster ${esc(ev.nama)}"><button class="pill pill--solid" type="button">Tutup</button></dialog>` : ''}
    ${galeri ? `<div class="lightbox" id="lightbox" role="dialog" aria-modal="true" aria-label="Foto acara"><button class="pill" id="lightbox-close">Tutup</button><figure><img alt=""><p></p></figure></div>` : ''}`;

  const fotoEl = $('.ev-photo');
  if (fotoEl) buangKalauRusak($('img', fotoEl), fotoEl);

  fetchTemperature().then(t => {
    if (!t) return;
    $('.infobar__isi').insertAdjacentHTML('beforeend', `<div class="suhu"><span class="label">Suhu Sumedang</span><strong>${esc(t)}</strong></div>`);
    $('.ev-status').insertAdjacentHTML('beforeend', `<em>Sumedang sekarang ${esc(t)}</em>`); // layar lebar: bilahnya hanya tombol
  });

  if (bisaDaftar) setupForm(ev, soal, { tujuan, admin });
  if (denganCek) setupCek(ev, { tujuan });
  if (tj.length) setupTanya($('#tj'));
  setupBagikan(ev);
  setupPoster();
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
  const btn = $('#lihat-poster'), box = $('#poster');
  if (!btn) return;
  const img = $('img', box);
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
    const data = { title: ev.nama, text: `${ev.nama}, ${eventStatus(ev, '') === 'RUTIN' ? 'setiap Sabtu' : formatTanggalPanjang(ev.tanggal)}`, url: new URL(eventHref(ev), location.href).href };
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
  const lihat = (margin, cb) => { const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { o.disconnect(); cb(); } }, { rootMargin: margin }); o.observe(el); };
  const muat = () => {
    if (!siap) { siap = buatPeta(el, { ...peta, tenang }); siap.catch(e => { console.warn('[Sumedang Walkers] Peta gagal dimuat:', e.message); el.remove(); }); }
    return siap;
  };
  setTimeout(() => lihat('700px 0px', muat), tenang ? 0 : 1600); // jangan berebut dengan animasi pembuka
  // Kalau halaman langsung melompat ke peta, pemicu ini bisa datang lebih dulu; muat() memastikan petanya tetap dimuat.
  lihat('0px 0px -22% 0px', () => muat().then(masuk => masuk(), () => {}));
}

async function main() {
  window.swJalan = true;
  await new Promise(r => (document.readyState === 'loading' ? addEventListener('DOMContentLoaded', r) : r()));
  const anim = await import('./anim.js');
  anim.startScroll();
  anim.setupWipe();
  setupMenu(anim.menuAnim);

  const id = document.documentElement.dataset.acara || new URLSearchParams(location.search).get('id');
  const data = await loadAll(id || '');
  terapkanTampilan(data.settings);
  renderMenu(data.events, data.settings);
  const ev = data.events.find(e => e.id === id) || (id === 'jalan-sabtu' ? acaraSabtu(data.settings) : null);
  document.documentElement.classList.add('terisi');
  if (!ev) { if (data.source === 'gagal') gagalMuat(safeUrl(data.settings.link_instagram)); else notFound(); await setupFit(); setupSteps(); anim.openCurtain(); return; }
  const peta = render(ev, data.settings, data.source, data.formulir, data.tanya.filter(x => x.acara === ev.id), data.gallery.filter(g => g.acara === ev.id));
  if ($('#gallery-grid')) setupGaleri(data.gallery.filter(g => g.acara === ev.id), anim.zoomFrom, anim.zoomBack);
  renderMenu(data.events, data.settings); // isi ulang link grup di bagian baru
  await setupFit(() => requestAnimationFrame(aturFoto));
  aturFoto();
  document.fonts?.ready.then(aturFoto); // di sinyal lambat, huruf judulnya baru datang sekarang dan tinggi barisnya berubah
  setupSteps();
  if (!anim.reduced) await jedaTirai();
  anim.eventIntro();
  setupBilah(anim.reduced);
  if (peta) setupPeta(peta, anim.reduced);
  // Datang dari tombol Daftar di beranda: langsung ke formulirnya.
  if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  anim.openCurtain();
}

main().catch(e => { console.error(e); window.swJalan = false; window.swGagal(); });
