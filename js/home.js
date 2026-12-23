import { loadAll } from './store.js';
import { upcomingEvents, acaraUtama, eventStatus, hariLagi, isYa, todayJakarta, jamJakarta, formatDateID, formatTanggalPanjang, splitLines, sabtuBerikutnya, parseLibur, parseAngka, parseDaftar, estimasi, tahunIni } from './data.js';
import { $, $$, esc, safeUrl, eventHref, renderMenu, setupMenu, runLoader, setupSteps, buangKalauRusak, terapkanTampilan, tanyaHtml, setupTanya } from './ui.js';
import { setupFit, linesHtml, maxChars } from './fit.js';
import { photoSrc, setupGaleri } from './galeri.js';
import { createMontage, loadImg } from './montage.js';

const dataP = loadAll('beranda');

// Foto acara terdekat baru diunduh setelah layar pembuka siap, supaya tidak berebut sinyal.
let terbuka = false;
const muatFoto = () => { terbuka = true; $$('.utama__foto img[data-src]').forEach(i => { i.src = i.dataset.src; delete i.dataset.src; }); };

const kecil = innerWidth < 800;
const heroPhotos = s => String(s.foto_pembuka || '').split(',').map(u => photoSrc(u, kecil ? 1000 : 1400)).filter(Boolean).slice(0, 6);

// Judul pembuka selebar layar: satu kata per baris di HP, satu baris di layar lebar.
function renderHero(settings) {
  const words = (settings.judul_pembuka || 'Sumedang Walkers').trim().split(/\s+/);
  $('#hero-title').setAttribute('aria-label', words.join(' '));
  $('#hero-title').innerHTML = linesHtml(innerWidth >= 700 ? [words.join(' ')] : words.length <= 3 ? words : splitLines(words.join(' '), 14));
  $$('.season').forEach(el => { el.textContent = `© ${tahunIni()}`; });
}

// Tentang komunitas: cerita singkat, angka besar, dan pengurus (dari tab Pengaturan).
function renderTentang(s) {
  if (s.tentang) $('#tentang').textContent = s.tentang;
  const angka = parseAngka(s.angka).slice(0, 4), ul = $('#angka');
  if (angka.length) ul.innerHTML = angka.map(a => `<li><b class="display">${esc(a.n)}</b><span>${esc(a.t)}</span></li>`).join(''); else ul.remove();
  const orang = parseDaftar(s.pengurus).map(x => x.split(/\s*[:–]\s*/)), box = $('#pengurus');
  if (!orang.length) { box.remove(); return; }
  box.hidden = false;
  box.innerHTML = `<h3 class="lead">Pengurus</h3><ul>${orang.map(([n, p]) => `<li><b>${esc(n)}</b>${p ? `<span>${esc(p)}</span>` : ''}</li>`).join('')}</ul>`;
}

function renderTanya(tanya) {
  if (!tanya.length) { $('#tanya-jawab').remove(); $$('a[href$="#tanya-jawab"]').forEach(a => a.remove()); return; }
  $('#tj').innerHTML = tanyaHtml(tanya);
  setupTanya($('#tj'));
}

// Acara terdekat: paling besar, dengan sisa hari dan tombol daftar.
function renderUtama(ev) {
  const kotak = $('#utama'), tombol = $('#hero-daftar');
  kotak.hidden = $('#judul-terdekat').hidden = !ev;
  if (!ev) { tombol.remove(); return; }
  const buka = eventStatus(ev, todayJakarta(), jamJakarta()) === 'BUKA', sisa = hariLagi(ev.tanggal, todayJakarta());
  const kapan = isYa(ev.contoh) ? 'Contoh, bukan jadwal resmi' : sisa === 0 ? 'Hari ini!' : sisa === 1 ? 'Besok' : `${sisa} hari lagi`;
  const link = eventHref(ev), foto = photoSrc(ev.foto, kecil ? 800 : 1400), ke = buka ? `${link}#daftar` : link;
  if (tombol) { tombol.href = ke; tombol.textContent = buka ? 'Daftar acara terdekat' : 'Lihat acara terdekat'; }
  kotak.innerHTML = `
    <h3 class="display" aria-label="${esc(ev.nama)}" data-fit="${innerWidth < 700 ? '.2' : '.12'}">${linesHtml(splitLines(ev.nama, maxChars()))}</h3>
    <div class="utama__isi">
      ${foto ? `<a class="utama__foto bw" href="${link}" tabindex="-1" aria-hidden="true"><img ${terbuka ? 'src' : 'data-src'}="${esc(foto)}" alt="" decoding="async"></a>` : ''}
      <div class="utama__info">
        <p class="utama__kapan"><b>${esc(kapan)}</b><span>${esc(formatTanggalPanjang(ev.tanggal))}${ev.jam ? `, ${esc(ev.jam)} WIB` : ''}</span></p>
        <ul class="fakta">${[['Jarak', ev.jarak], ['Biaya', ev.biaya], ['Titik kumpul', ev.titik_kumpul]].filter(([, v]) => v).map(([k, v]) => `<li><span>${k}</span><b>${esc(v)}</b></li>`).join('')}</ul>
        <div class="btn-row">${buka ? `<a class="pill pill--solid" href="${ke}">Daftar sekarang</a>` : ''}<a class="pill" href="${link}">Lihat detail</a></div>
      </div>
    </div>`;
  const f = $('.utama__foto', kotak);
  if (f) buangKalauRusak($('img', f), f);
}

function renderEvents(events, source) {
  const semua = upcomingEvents(events, todayJakarta()), utama = acaraUtama(semua), up = semua.filter(e => e !== utama);
  renderUtama(utama);
  $('#judul-acara').hidden = $('#event-stack').hidden = !!utama && !up.length;
  $('#event-stack').innerHTML = up.length
    ? up.map(ev => `<li><a href="${eventHref(ev)}" data-foto="${esc(photoSrc(ev.foto, 600))}" aria-label="${esc(ev.nama)}">
        <span class="display">${esc(ev.nama)}</span>
        <span class="meta"><b>${esc(formatDateID(ev.tanggal))}</b><span>${esc([isYa(ev.contoh) ? 'Contoh' : ev.status?.toLowerCase() === 'penuh' ? 'Penuh' : '', ev.titik_kumpul].filter(Boolean).join(' · '))}</span><b>${esc(ev.jarak || '')}</b></span></a></li>`).join('')
    : source === 'gagal' ? '<li class="empty-note">Jadwal belum bisa dimuat. Coba muat ulang halaman ini, atau lihat Instagram kami.</li>'
      : '<li class="empty-note">Belum ada acara besar terjadwal. Sampai jumpa di jalan Sabtu pagi!</li>';
}

function startCountdown(jam, libur, flip) {
  const box = $('#count');
  if (!sabtuBerikutnya(jam, libur)) { box.remove(); return; }
  const cell = k => $(`[data-c="${k}"]`, box);
  const pad = n => String(n).padStart(2, '0');
  const tick = () => {
    const s = Math.max(0, Math.floor((sabtuBerikutnya(jam, libur).waktu - Date.now()) / 1000));
    flip(cell('d'), String(Math.floor(s / 86400)));
    flip(cell('h'), pad(Math.floor(s / 3600) % 24));
    flip(cell('m'), pad(Math.floor(s / 60) % 60));
    flip(cell('s'), pad(s % 60));
  };
  tick();
  setInterval(() => { if (!document.hidden) tick(); }, 1000);
}

const tanggalPendek = iso => formatTanggalPanjang(iso).replace(/ \d{4}$/, '');

function renderRutin(s) {
  const jam = s.sabtu_jam || '06.00', b = sabtuBerikutnya(jam, s.sabtu_libur);
  const libur = parseLibur(s.sabtu_libur) === true, grup = safeUrl(s.link_grup_wa);
  if (libur) { $('.sabtu__info').remove(); $('#sabtu-fakta').remove(); $('#hero-sabtu').remove(); $('#sabtu-rute').remove(); }
  else $('#sabtu-jam').textContent = jam;
  if (!libur) $('#sabtu-titik').textContent = s.sabtu_titik_kumpul || '';
  // Pemberitahuan libur, dan catatan bebas dari admin.
  const kabar = [
    libur ? `Jalan Sabtu sedang libur. Kabar berikutnya di ${grup ? 'grup WhatsApp' : 'Instagram'}.`
      : b?.dilewati.length ? `${b.dilewati.map(tanggalPendek).join(' dan ')} libur. Jalan lagi ${tanggalPendek(b.tanggal)}.` : '',
    s.sabtu_catatan,
  ].filter(Boolean);
  const ikut = $('#sabtu-ikut'), sabtu = eventHref({ id: 'jalan-sabtu' });
  ikut.href = libur ? grup || safeUrl(s.link_instagram) : `${sabtu}#daftar`;
  if (libur) { ikut.target = '_blank'; ikut.rel = 'noopener'; ikut.textContent = grup ? 'Pantau di grup WhatsApp' : 'Pantau di Instagram'; }
  else if (b?.dilewati.length) ikut.textContent = 'Ikut Sabtu berikutnya';
  $('#sabtu-libur').hidden = !kabar.length;
  $('#sabtu-libur').textContent = kabar.join(' ');
  if (libur) return;
  const est = estimasi(s.sabtu_jarak);
  $('#sabtu-fakta').innerHTML = [['Jarak', s.sabtu_jarak], ['Lama jalan', est && `±${est.waktu}`], ['Biaya', 'Gratis']]
    .filter(([, v]) => v).map(([k, v]) => `<li><span>${k}</span><b>${esc(v)}</b></li>`).join('');
  const a = $('#sabtu-rute');
  a.href = `${sabtu}#lokasi`;
  a.textContent = s.sabtu_rute ? 'Lihat rute' : 'Lihat lokasi';
}

async function main() {
  window.swJalan = true;
  // Tunggu script animasi (defer) siap sebelum mengimpor anim.js.
  await new Promise(r => (document.readyState === 'loading' ? addEventListener('DOMContentLoaded', r) : r()));
  const anim = await import('./anim.js');
  anim.startScroll();
  anim.setupWipe();
  setupMenu(anim.menuAnim);

  let montage, data;
  const ready = dataP.then(async d => {
    data = d;
    terapkanTampilan(d.settings);
    const foto = heroPhotos(d.settings);
    loadImg(foto[0]); // mulai mengunduh foto pertama selagi huruf disiapkan
    renderHero(d.settings);
    renderTentang(d.settings);
    renderEvents(d.events, d.source);
    renderTanya(d.tanya.filter(x => !x.acara));
    renderRutin(d.settings);
    if (d.gallery.length) setupGaleri(d.gallery, anim.zoomFrom, anim.zoomBack);
    else { $('#dokumentasi').remove(); $$('a[href$="#dokumentasi"]').forEach(a => a.remove()); }
    renderMenu(d.events, d.settings);
    startCountdown(d.settings.sabtu_jam || '06.00', d.settings.sabtu_libur, anim.flip);
    await setupFit(() => { renderHero(d.settings); renderEvents(d.events, d.source); });
    montage = await createMontage($('#hero-scene'), foto, anim.reduced);
  });

  const loader = await runLoader(ready);
  await ready;
  document.body.classList.remove('is-loading');
  muatFoto();
  setupSteps();
  anim.homeScroll(montage);
  anim.homeIntro(montage, loader ? .3 : .15);
  // Lompat ke bagian yang dituju (mis. index.html#acara) sebelum tirai dibuka.
  if (location.hash.length > 1) document.getElementById(location.hash.slice(1))?.scrollIntoView();
  anim.openCurtain(loader);
}

main().catch(e => { console.error(e); window.swJalan = false; window.swGagal(); });
