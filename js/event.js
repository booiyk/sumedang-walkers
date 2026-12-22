import { loadAll } from './store.js';
import { driveImage, eventStatus, formatDateID, todayJakarta, validateRegistration, buildWaLink, splitLines } from './data.js';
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

  const detail = [
    ['Jam', ev.jam ? `${esc(ev.jam)} WIB` : '-'],
    ['Titik kumpul', maps ? `<a href="${esc(maps)}" target="_blank" rel="noopener">${esc(ev.titik_kumpul || 'Lihat peta')}</a>` : esc(ev.titik_kumpul || '-')],
    ['Jarak', esc(ev.jarak || '-')],
    ['Biaya', esc(ev.biaya || '-')],
  ];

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
    <p class="ev-status" data-s="${st}">${STATUS_TEXT[st]}</p>
    <section class="ev-copy">
      ${ev.ajakan ? `<h2>${esc(ev.ajakan)}</h2>` : ''}
      ${ev.deskripsi ? `<p>${esc(ev.deskripsi)}</p>` : ''}
    </section>
    <div class="ev-details">${detail.map(([k, v]) => `<div><span class="label">${k}</span><strong>${v}</strong></div>`).join('')}</div>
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
  render(ev, data.settings);
  renderMenu(data.events, data.settings); // isi ulang link grup di bagian baru
  const place = () => $('#event-root').style.setProperty('--dh', $('.ev-date').offsetHeight + 'px');
  await setupFit(() => requestAnimationFrame(place));
  place();
  setupSteps();
  anim.eventIntro();
  anim.openCurtain();
}

main();
