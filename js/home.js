// Halaman beranda.
import { loadAll } from './store.js';
import {
  pad, kecil, isYa, parseDaftar, parseAngka, splitLines, tahunIni, todayJakarta, jamJakarta, formatDateID, formatTanggalPanjang, hariLagi, teksSisa, waktuAcara,
  upcomingEvents, acaraUtama, eventStatus, estimasi, parseLibur, sabtuBerikutnya,
} from './data.js';
import { $, $$, esc, safeUrl, eventHref, mulai, renderMenu, runLoader, setupSteps, buangKalauRusak, terapkanTampilan, tanyaHtml, setupTanya } from './ui.js';
import { setupFit, linesHtml, maxChars } from './fit.js';
import { photoSrc, setupGaleri } from './galeri.js';
import { createMontage, loadImg } from './montage.js';

const dataP = loadAll('beranda');

// Foto acara terdekat baru diunduh setelah layar pembuka siap, supaya tidak berebut sinyal.
let terbuka = false;
const muatFoto = () => { terbuka = true; $$('.utama__foto img[data-src]').forEach(i => { i.src = i.dataset.src; delete i.dataset.src; }); };

const fotoKecil = innerWidth < 800;
const heroPhotos = s => s.foto_pembuka.split(',').map(u => photoSrc(u, fotoKecil ? 1000 : 1400)).filter(Boolean).slice(0, 6);

const faktaHtml = fakta => fakta.filter(([, v]) => v).map(([k, v]) => `<li><span>${k}</span><b>${esc(v)}</b></li>`).join('');

// Bagian yang belum ada isinya dibuang, beserta semua link yang menuju ke sana.
const buangBagian = id => [$(id), ...$$(`a[href$="${id}"]`)].forEach(el => el.remove());

// Judul pembuka selebar layar: satu kata per baris di HP, satu baris di layar lebar.
function renderHero(settings) {
  const words = settings.judul_pembuka.trim().split(/\s+/), satu = words.join(' ');
  $('#hero-title').setAttribute('aria-label', satu);
  $('#hero-title').innerHTML = linesHtml(innerWidth >= 700 ? [satu] : words.length <= 3 ? words : splitLines(satu, 14));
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
  if (!tanya.length) { buangBagian('#tanya-jawab'); return; }
  $('#tj').innerHTML = tanyaHtml(tanya);
  setupTanya($('#tj'));
}

// Acara terdekat: paling besar, dengan sisa hari dan tombol daftar.
function renderUtama(ev) {
  const kotak = $('#utama'), tombol = $('#hero-daftar');
  kotak.hidden = $('#judul-terdekat').hidden = !ev;
  if (!ev) { tombol?.remove(); return; }
  const buka = eventStatus(ev, todayJakarta(), jamJakarta()) === 'BUKA', link = eventHref(ev), ke = buka ? `${link}#daftar` : link;
  const kapan = isYa(ev.contoh) ? 'Contoh, bukan jadwal resmi' : teksSisa(hariLagi(ev.tanggal, todayJakarta())), foto = photoSrc(ev.foto, fotoKecil ? 800 : 1400);
  tombol.href = ke;
  tombol.textContent = buka ? 'Daftar acara terdekat' : 'Lihat acara terdekat';
  kotak.innerHTML = `
    <h3 class="display" aria-label="${esc(ev.nama)}" data-fit="${innerWidth < 700 ? '.2' : '.12'}">${linesHtml(splitLines(ev.nama, maxChars()))}</h3>
    <div class="utama__isi">
      ${foto ? `<a class="utama__foto bw" href="${link}" tabindex="-1" aria-hidden="true"><img ${terbuka ? 'src' : 'data-src'}="${esc(foto)}" alt="" decoding="async"></a>` : ''}
      <div class="utama__info">
        <p class="utama__kapan"><b>${esc(kapan)}</b><span>${esc(waktuAcara(ev))}</span></p>
        <ul class="fakta">${faktaHtml([['Jarak', ev.jarak], ['Biaya', ev.biaya], ['Titik kumpul', ev.titik_kumpul]])}</ul>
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
        <span class="meta"><b>${esc(formatDateID(ev.tanggal))}</b><span>${esc([isYa(ev.contoh) ? 'Contoh' : kecil(ev.status) === 'penuh' ? 'Penuh' : '', ev.titik_kumpul].filter(Boolean).join(' · '))}</span><b>${esc(ev.jarak)}</b></span></a></li>`).join('')
    : source === 'gagal' ? '<li class="empty-note">Jadwal belum bisa dimuat. Coba muat ulang halaman ini, atau lihat Instagram kami.</li>'
      : '<li class="empty-note">Belum ada acara besar terjadwal. Sampai jumpa di jalan Sabtu pagi!</li>';
}

function startCountdown(jam, libur, flip) {
  const box = $('#count');
  if (!sabtuBerikutnya(jam, libur)) { box.remove(); return; }
  const tick = () => {
    const s = Math.max(0, Math.floor((sabtuBerikutnya(jam, libur).waktu - Date.now()) / 1000));
    const isi = { d: String(Math.floor(s / 86400)), h: pad(Math.floor(s / 3600) % 24), m: pad(Math.floor(s / 60) % 60), s: pad(s % 60) };
    for (const k in isi) flip($(`[data-c="${k}"]`, box), isi[k]);
  };
  tick();
  setInterval(() => { if (!document.hidden) tick(); }, 1000);
}

const tanggalPendek = iso => formatTanggalPanjang(iso).replace(/ \d{4}$/, '');

// Jalan Sabtu: jam, tempat, dan jaraknya, atau pemberitahuan kalau sedang libur.
function renderRutin(s) {
  const ikut = $('#sabtu-ikut'), rute = $('#sabtu-rute'), kabar = [];
  if (parseLibur(s.sabtu_libur) === true) {
    const grup = safeUrl(s.link_grup_wa), di = grup ? 'grup WhatsApp' : 'Instagram';
    kabar.push(`Jalan Sabtu sedang libur. Kabar berikutnya di ${di}.`);
    Object.assign(ikut, { href: grup || safeUrl(s.link_instagram), target: '_blank', rel: 'noopener', textContent: `Pantau di ${di}` });
    [$('.sabtu__info'), $('#sabtu-fakta'), $('#hero-sabtu'), rute].forEach(el => el.remove());
  } else {
    const b = sabtuBerikutnya(s.sabtu_jam, s.sabtu_libur), halaman = eventHref({ id: 'jalan-sabtu' }), est = estimasi(s.sabtu_jarak);
    if (b?.dilewati.length) {
      kabar.push(`${b.dilewati.map(tanggalPendek).join(' dan ')} libur. Jalan lagi ${tanggalPendek(b.tanggal)}.`);
      ikut.textContent = 'Ikut Sabtu berikutnya';
    }
    ikut.href = `${halaman}#daftar`;
    rute.href = `${halaman}#lokasi`;
    rute.textContent = s.sabtu_rute ? 'Lihat rute' : 'Lihat lokasi';
    $('#sabtu-jam').textContent = s.sabtu_jam;
    $('#sabtu-titik').textContent = s.sabtu_titik_kumpul;
    $('#sabtu-fakta').innerHTML = faktaHtml([['Jarak', s.sabtu_jarak], ['Lama jalan', est && `±${est.waktu}`], ['Biaya', 'Gratis']]);
  }
  if (s.sabtu_catatan) kabar.push(s.sabtu_catatan); // catatan bebas dari admin
  $('#sabtu-libur').hidden = !kabar.length;
  $('#sabtu-libur').textContent = kabar.join(' ');
}

mulai(async anim => {
  let montage;
  const ready = dataP.then(async ({ events, gallery, settings, tanya, source }) => {
    terapkanTampilan(settings);
    const foto = heroPhotos(settings);
    loadImg(foto[0]); // mulai mengunduh foto pertama selagi huruf disiapkan
    const perLebar = () => { renderHero(settings); renderEvents(events, source); }; // pembagian baris judulnya mengikuti lebar layar
    perLebar();
    renderTentang(settings);
    renderTanya(tanya.filter(x => !x.acara));
    renderRutin(settings);
    if (gallery.length) setupGaleri(gallery, anim.zoomFrom, anim.zoomBack); else buangBagian('#dokumentasi');
    renderMenu(events, settings);
    startCountdown(settings.sabtu_jam, settings.sabtu_libur, anim.flip);
    await setupFit(perLebar);
    montage = await createMontage($('#hero-scene'), foto);
  });

  const loader = await runLoader(ready);
  await ready;
  document.body.classList.remove('is-loading');
  muatFoto();
  setupSteps();
  anim.homeScroll(montage);
  anim.homeIntro(montage, loader ? .3 : .15);
  anim.openCurtain(loader);
});
