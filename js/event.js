import { loadAll } from './store.js';
import {
  driveImage, eventStatus, formatDateID, todayJakarta, validateRegistration, buildWaLink, splitLines,
  lokasiAcara, parseDaftar, parseSusunan, estimasi, hariLagi, formatTanggalPanjang, calendarUrl, buildAskLink,
} from './data.js';
import { TEMPAT, adaPeta, petaHtml, buatPeta } from './peta.js';
import { parseTitik, petunjukRute } from './rute.js';
import { $, $$, esc, safeUrl, renderMenu, setupMenu, setupSteps, fetchTemperature } from './ui.js';
import { setupFit, linesHtml, maxChars } from './fit.js';

const STATUS_TEXT = { BUKA: 'Pendaftaran dibuka', PENUH: 'Kuota penuh', SELESAI: 'Acara selesai', TUTUP: 'Pendaftaran ditutup' };
const KAOS = ['S', 'M', 'L', 'XL', 'XXL'];

function notFound() {
  document.title = 'Acara tidak ditemukan — Sumedang Walkers';
  $('#event-root').innerHTML = `<section class="notfound">
    <h1 class="display" data-fit=".2" data-lines="Acara tidak|ditemukan"></h1>
    <p>Mungkin link-nya salah atau acaranya sudah dihapus.</p>
    <div class="btn-row"><a class="pill pill--solid" href="index.html#acara">Lihat semua acara</a></div>
  </section>`;
}

function render(ev, settings) {
  const st = eventStatus(ev, todayJakarta());
  const adaKaos = /^(ya|y|yes|true|1)$/i.test(ev.ada_kaos || '');
  const foto = safeUrl(driveImage(ev.foto, 1800));
  const maps = safeUrl(ev.link_maps) ||
    (ev.titik_kumpul ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ev.titik_kumpul + ', Sumedang')}` : '');
  document.title = `${ev.nama} — Sumedang Walkers`;

  // Baris yang kosong di Sheet tidak ditampilkan.
  const est = estimasi(ev.jarak);
  const detail = [
    ['Hari', esc(formatTanggalPanjang(ev.tanggal))],
    ['Jam', ev.jam && `${esc(ev.jam)} WIB`],
    ['Jarak', esc(ev.jarak)],
    ['Perkiraan langkah', est && `±${est.langkah.toLocaleString('id-ID')}`],
    ['Perkiraan waktu jalan', est && `±${est.waktu}`],
    ['Biaya', esc(ev.biaya)],
    ['Kaos peserta', adaKaos && 'Ada'],
    ['Kuota', esc(ev.kuota)],
  ].filter(([, v]) => v);

  const titikSheet = parseTitik(ev.titik_rute);
  const lokasi = lokasiAcara(ev, TEMPAT) || titikSheet[0] || null;
  const semuaTitik = titikSheet.length > 1 ? titikSheet : [];
  // Rute di luar wilayah peta: tampilkan titik kumpulnya saja, rutenya tetap bisa dibuka di Google Maps.
  const titik = lokasi && adaPeta([lokasi, ...semuaTitik]) ? semuaTitik : [];
  const berpeta = !!lokasi && adaPeta([lokasi, ...titik]);
  const rute = lokasi ? `https://www.google.com/maps/dir/?api=1&destination=${lokasi.lat},${lokasi.lon}` : maps;
  const susunan = parseSusunan(ev.susunan_acara);
  const daftar = [['Yang kamu dapat', parseDaftar(ev.fasilitas)], ['Yang perlu dibawa', parseDaftar(ev.bawaan)]].filter(([, x]) => x.length);
  const catatan = parseDaftar(ev.info_tambahan);
  const tanya = buildAskLink(ev.wa_admin || settings.wa_admin_utama, ev);
  const kalender = st === 'SELESAI' ? '' : calendarUrl(ev);
  const sisa = st === 'SELESAI' ? null : hariLagi(ev.tanggal, todayJakarta());
  const sisaTeks = sisa === null ? '' : sisa === 0 ? ' · Hari ini!' : sisa === 1 ? ' · Besok' : ` · ${sisa} hari lagi`;

  const form = st === 'BUKA' ? `
    <form class="form" id="reg-form" novalidate>
      <div class="f"><label class="label" for="f-nama">Nama lengkap</label>
        <input type="text" id="f-nama" name="nama" autocomplete="name" required><div class="err"></div></div>
      <div class="f"><label class="label" for="f-wa">No. WhatsApp</label>
        <input type="tel" id="f-wa" name="wa" inputmode="tel" autocomplete="tel" placeholder="0812 3456 7890" required><div class="err"></div></div>
      <div class="f" data-f="gender"><fieldset><legend class="label">Jenis kelamin</legend>
        <div class="choices">
          <label><input type="radio" name="gender" value="Laki-laki"><span>Laki-laki</span></label>
          <label><input type="radio" name="gender" value="Perempuan"><span>Perempuan</span></label>
        </div></fieldset><div class="err"></div></div>
      ${adaKaos ? `<div class="f" data-f="kaos"><fieldset><legend class="label">Ukuran kaos</legend>
        <div class="choices">${KAOS.map(k => `<label><input type="radio" name="kaos" value="${k}"><span>${k}</span></label>`).join('')}</div>
        </fieldset><div class="err"></div></div>` : ''}
      <div class="f"><label class="label" for="f-catatan">Catatan (opsional)</label>
        <textarea id="f-catatan" name="catatan" placeholder="Mis. ikut bersama 2 teman"></textarea></div>
      <button class="pill pill--ink" type="submit">Daftar via WhatsApp</button>
      <div id="reg-notice" hidden></div>
    </form>`
    : `<p class="closed">${st === 'PENUH' ? 'Kuota acara ini sudah penuh.' : st === 'SELESAI' ? 'Acara ini sudah selesai. Terima kasih untuk semua yang ikut melangkah!' : 'Pendaftaran acara ini ditutup.'}
       Pantau acara berikutnya di grup WhatsApp.</p>
       <div class="btn-row"><a class="pill pill--ink" data-link="grup" href="#" target="_blank" rel="noopener">Gabung Grup WhatsApp</a>
       <a class="pill pill--line" href="index.html#acara">Acara lainnya</a></div>`;

  $('#event-root').innerHTML = `
    <section class="ev-head">
      <h1 class="display" aria-label="${esc(ev.nama)}" data-fit="${innerWidth < 700 ? '.2' : '.12'}">${linesHtml(splitLines(ev.nama, maxChars()))}</h1>
    </section>
    ${foto ? `<figure class="ev-photo bw"><div class="ev-zoom"><img src="${esc(foto)}" alt="${esc(ev.nama)}"></div></figure>` : ''}
    <div class="display ev-date" data-fit="${innerWidth < 700 ? '.17' : '.1'}">${linesHtml([formatDateID(ev.tanggal)])}</div>
    <p class="ev-status" data-s="${st}">${STATUS_TEXT[st]}<span>${sisaTeks}</span></p>
    <section class="ev-copy">
      ${ev.ajakan ? `<h2>${esc(ev.ajakan)}</h2>` : ''}
      ${ev.deskripsi ? `<p>${esc(ev.deskripsi)}</p>` : ''}
      <div class="btn-row">
        ${kalender ? `<a class="pill" href="${esc(kalender)}" target="_blank" rel="noopener">Simpan ke kalender</a>` : ''}
        <button class="pill" type="button" id="bagikan">Bagikan</button>
      </div>
    </section>
    <div class="ev-details">${detail.map(([k, v]) => `<div><span class="label">${k}</span><strong>${v}</strong></div>`).join('')}</div>
    ${ev.titik_kumpul || berpeta ? `<section class="peta" id="lokasi">
      <div class="peta__head"><div><h2 class="lead">Titik kumpul</h2><strong>${esc(ev.titik_kumpul)}</strong></div>
        ${rute ? `<a class="pill pill--solid" href="${esc(rute)}" target="_blank" rel="noopener">${lokasi ? 'Arah ke sini' : 'Cari di Google Maps'}</a>` : ''}</div>
      ${berpeta ? `<div class="peta__isi">${petaHtml(ev.titik_kumpul || ev.nama, titik)}</div>` : ''}
      ${semuaTitik.length ? `<a class="peta__gmaps" href="${esc(petunjukRute(semuaTitik))}" target="_blank" rel="noopener">Buka rute lengkap di Google Maps</a>` : ''}
    </section>` : ''}
    ${susunan.length ? `<section class="susunan"><h2 class="lead">Susunan acara</h2>
      <ol>${susunan.map(s => `<li><svg aria-hidden="true"><use href="#jejak"/></svg><b>${esc(s.jam)}</b><span>${esc(s.isi)}</span></li>`).join('')}</ol></section>` : ''}
    ${daftar.length ? `<section class="bekal">${daftar.map(([j, x]) => `<div><h2 class="lead">${j}</h2><ul>${x.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>`).join('')}</section>` : ''}
    ${catatan.length || tanya ? `<section class="tanya">${catatan.map(c => `<p>${esc(c)}</p>`).join('')}
      ${tanya ? `<div class="tanya__baris"><strong>Ada yang ingin ditanyakan?</strong><a class="pill" href="${esc(tanya)}" target="_blank" rel="noopener">Tanya admin</a></div>` : ''}</section>` : ''}
    <section class="reg field" id="daftar">
      <h2 class="display" data-fit="${innerWidth < 700 ? '.28' : '.14'}">${linesHtml([st === 'BUKA' ? 'Ikut jalan' : STATUS_TEXT[st]])}</h2>
      ${form}
    </section>
    <div class="infobar two" id="infobar">
      <div><span class="label">Acara</span><strong>${esc(ev.nama)}</strong></div>
      <div><span class="label">Tanggal</span><strong>${esc(formatDateID(ev.tanggal))}</strong></div>
    </div>`;

  fetchTemperature().then(t => {
    if (!t) return;
    const bar = $('#infobar');
    bar.classList.remove('two');
    bar.insertAdjacentHTML('beforeend', `<div><span class="label">Suhu Sumedang</span><strong>${esc(t)}</strong></div>`);
  });

  if (st === 'BUKA') setupForm(ev, settings, adaKaos);
  setupBagikan(ev);
  return berpeta ? { lokasi, titik } : null;
}

function setupBagikan(ev) {
  const btn = $('#bagikan');
  btn.addEventListener('click', async () => {
    const data = { title: ev.nama, text: `${ev.nama}, ${formatTanggalPanjang(ev.tanggal)}`, url: location.href };
    try {
      if (navigator.share) { await navigator.share(data); return; }
      await navigator.clipboard.writeText(data.url);
      btn.textContent = 'Link disalin';
    } catch (e) {
      if (e.name === 'AbortError') return; // pengunjung menutup menu bagikan
      btn.textContent = 'Salin link dari bilah alamat';
    }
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

function setupForm(ev, settings, adaKaos) {
  const form = $('#reg-form');
  const fieldOf = name => (form.elements[name]?.closest?.('.f')) || $(`[data-f="${name}"]`, form);
  form.addEventListener('submit', e => {
    e.preventDefault();
    const fd = new FormData(form);
    const data = { nama: fd.get('nama') || '', wa: fd.get('wa') || '', gender: fd.get('gender') || '', kaos: fd.get('kaos') || '', catatan: fd.get('catatan') || '' };
    const errs = validateRegistration(data, { adaKaos });
    ['nama', 'wa', 'gender', 'kaos'].forEach(n => {
      const f = fieldOf(n); if (!f) return;
      f.classList.toggle('invalid', !!errs[n]);
      $('.err', f).textContent = errs[n] || '';
    });
    const firstErr = Object.keys(errs)[0];
    if (firstErr) { (form.elements[firstErr]?.[0] || form.elements[firstErr])?.focus?.(); return; }

    const admin = ev.wa_admin || settings.wa_admin_utama;
    const url = buildWaLink(admin, ev, data);
    const win = window.open(url, '_blank');
    if (win) win.opener = null;
    const notice = $('#reg-notice');
    notice.hidden = false;
    notice.className = 'notice';
    notice.innerHTML = `<strong>WhatsApp sudah terbuka.</strong> Tekan <b>Kirim</b> di WhatsApp agar pendaftaranmu masuk ke admin.
      Kalau WhatsApp tidak terbuka, <a href="${esc(url)}" target="_blank" rel="noopener">klik di sini</a>.`;
    notice.scrollIntoView({ block: 'center', behavior: 'smooth' });
    if (!win) location.href = url;
  });
}

async function main() {
  await new Promise(r => (document.readyState === 'loading' ? addEventListener('DOMContentLoaded', r) : r()));
  const anim = await import('./anim.js');
  anim.startScroll();
  anim.setupWipe();
  setupMenu(anim.menuAnim);

  const data = await loadAll();
  renderMenu(data.events, data.settings);
  const id = new URLSearchParams(location.search).get('id');
  const ev = data.events.find(e => e.id === id);
  if (!ev) { notFound(); await setupFit(); setupSteps(); anim.openCurtain(); return; }
  const peta = render(ev, data.settings);
  renderMenu(data.events, data.settings); // isi ulang link grup di bagian baru
  const place = () => $('#event-root').style.setProperty('--dh', $('.ev-date').offsetHeight + 'px');
  await setupFit(() => requestAnimationFrame(place));
  place();
  setupSteps();
  anim.eventIntro();
  if (peta) setupPeta(peta, anim.reduced);
  anim.openCurtain();
}

main();
