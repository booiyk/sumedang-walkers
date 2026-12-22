import { loadAll } from './store.js';
import {
  driveImage, eventStatus, formatDateID, todayJakarta, validateRegistration, buildWaLink, splitLines,
  lokasiAcara, parseDaftar, parseSusunan, estimasi, hariLagi, formatTanggalPanjang, calendarUrl, buildAskLink,
  parsePertanyaan, parseJersey, totalBayar, formatRupiah, kontakDarurat, jawabanAcara,
  rincianJersey, jawabanFormulir, cekBukti,
  isYa, parseKaos, perluDarurat, kodeDaftar, rekapUrl, linkDaftar, normalizePhone, acaraSabtu,
} from './data.js';
import { TEMPAT, adaPeta, petaHtml, buatPeta } from './peta.js';
import { parseTitik, petunjukRute } from './rute.js';
import { $, $$, esc, safeUrl, renderMenu, setupMenu, setupSteps, fetchTemperature, buangKalauRusak, eventHref } from './ui.js';
import { alamatKirim, siapkanBukti, kirimPendaftaran } from './kirim.js';
import { setupFit, linesHtml, maxChars } from './fit.js';

const STATUS_TEXT = { BUKA: 'Pendaftaran dibuka', PENUH: 'Kuota penuh', SELESAI: 'Acara selesai', TUTUP: 'Pendaftaran ditutup', RUTIN: 'Gratis, tanpa daftar' };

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
    <div class="btn-row"><button class="pill pill--solid" type="button" onclick="location.reload()">Coba lagi</button>
    ${ig ? `<a class="pill" href="${esc(ig)}" target="_blank" rel="noopener">Lihat Instagram</a>` : ''}</div>
  </section>`;
}

function render(ev, settings, source) {
  const st = eventStatus(ev, todayJakarta());
  const rutin = st === 'RUTIN';
  const adaKaos = isYa(ev.ada_kaos);
  const darurat = perluDarurat(ev);
  const soal = parsePertanyaan(ev.pertanyaan); // pertanyaan khusus acara ini, menggantikan isian umum
  const jersey = parseJersey(ev), fotoJersey = safeUrl(driveImage(ev.foto_jersey, 1000));
  const admin = normalizePhone(ev.wa_admin || settings.wa_admin_utama);
  const contoh = isYa(ev.contoh);
  const tautan = st === 'BUKA' ? linkDaftar(ev) : '';
  // Tanpa nomor admin, WhatsApp terbuka tanpa penerima. Hanya boleh sebelum Sheet disambungkan, dengan keterangan di atas tombol kirim.
  const tujuan = alamatKirim(ev.kirim_url); // skrip di Google Form panitia
  const langsung = !!tujuan || (source === 'contoh' && !!ev.kirim_url);
  const aktif = langsung ? tujuan : admin;
  const bisaDaftar = st === 'BUKA' && !tautan && (aktif || source === 'contoh');
  const poster = safeUrl(driveImage(ev.poster, 1600));
  const ig = safeUrl(settings.link_instagram);
  const foto = safeUrl(driveImage(ev.foto, 1800));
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
    ['Kaos peserta', adaKaos && 'Ada'],
    ['Jersey (opsional)', jersey && formatRupiah(jersey.harga)],
    ['Kuota', esc(ev.kuota)],
    ['Finish', esc(ev.titik_finish)],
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
  const sisaTeks = contoh ? ' · Contoh, bukan jadwal resmi' : rutin ? (ev.tanggal ? ` · Berikutnya ${formatTanggalPanjang(ev.tanggal).replace(/^\S+, | \d{4}$/g, '')}` : ' · Sedang libur') : sisa === null ? '' : sisa === 0 ? ' · Hari ini!' : sisa === 1 ? ' · Besok' : ` · ${sisa} hari lagi`;

  const f = (nama, label, isian, kelas = '') => `<div class="f ${kelas}" data-f="${nama}"><label class="label" for="f-${nama}">${label}</label>${isian}<div class="err" id="err-${nama}"></div></div>`;
  const input = (nama, atribut) => `<input id="f-${nama}" name="${nama}" aria-describedby="err-${nama}" ${atribut}>`;
  const pilihan = (nama, label, isi, kelas = '') => `<div class="f ${kelas}" data-f="${nama}"><fieldset aria-describedby="err-${nama}"><legend class="label">${label}</legend><div class="choices">${isi}</div></fieldset><div class="err" id="err-${nama}"></div></div>`;
  const ukuran = parseKaos(settings.tabel_kaos);
  const bayar = parseDaftar(ev.cara_bayar);

  const caraBayar = !bayar.length && /\d/.test(ev.biaya || '') ? `<p class="closed">Biaya ${esc(ev.biaya)}.</p>` : bayar.length ? `<div class="langkah"><h3>Cara daftar dan bayar${ev.biaya ? ` <b>${esc(ev.biaya)}</b>` : ''}</h3><ol>${bayar.map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>` : '';
  const pernyataan = parseDaftar(ev.pernyataan);
  const kartuBayar = bayar.length ? `<div class="langkah lebar"><h3>${jersey ? 'Total transfer' : 'Cara daftar dan bayar'} <b id="total" aria-live="polite">${totalBayar(ev, '') || esc(ev.biaya)}</b></h3><ol>${bayar.map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>` : '';
  const satuSoal = q => (q.pilihan.length
    ? pilihan(q.id, esc(q.label), q.pilihan.map(p => `<label><input type="radio" name="${q.id}" value="${esc(p)}"><span>${esc(p)}</span></label>`).join(''))
    : f(q.id, `${esc(q.label)}`, input(q.id, `type="text"${/^alamat/i.test(q.label) ? ' autocomplete="street-address"' : /^kota/i.test(q.label) ? ' autocomplete="address-level2"' : ''}`), q.label.length > 30 ? 'lebar' : ''));
  const pilihJersey = jersey ? `<div class="jersey lebar">${fotoJersey ? `<img src="${esc(fotoJersey)}" alt="Jersey ${esc(ev.nama)}, tampak depan dan belakang" loading="lazy" width="800" height="789">` : ''}
      <div class="f" data-f="jersey"><fieldset><legend class="label">Jersey official event (opsional) <b>${formatRupiah(jersey.harga)}</b></legend><div class="jumlah">${jersey.ukuran.map(u => `<div><b>${esc(u)}</b><button type="button" data-ubah="-1" aria-label="Kurangi jersey ${esc(u)}" disabled>−</button><input type="number" inputmode="numeric" min="0" max="20" value="0" data-ukuran="${esc(u)}" aria-label="Jumlah jersey ukuran ${esc(u)}"><button type="button" data-ubah="1" aria-label="Tambah jersey ${esc(u)}">+</button></div>`).join('')}</div></fieldset><div class="err" id="err-jersey"></div></div></div>` : '';
  const keluar = tautan ? ' target="_blank" rel="noopener"' : '';

  const form = tautan ? `${caraBayar}
    <p class="closed">Pendaftaran lewat formulir resmi panitia${/^https:\/\/(docs\.google\.com\/forms|forms\.gle)\//.test(tautan) ? ' di Google Form' : ''}.</p>
    <div class="btn-row"><a class="pill pill--ink" href="${esc(tautan)}"${keluar}>Isi formulir pendaftaran</a>
    ${ig ? '<a class="pill pill--line" data-link="ig" href="#" target="_blank" rel="noopener">Tanya di Instagram</a>' : ''}</div>`
    : bisaDaftar ? `${pernyataan.length ? `<div class="langkah pernyataan"><h3>Pernyataan peserta</h3><p>Dengan mengisi formulir ini, saya memahami dan menyetujui bahwa:</p><ol>${pernyataan.map(x => `<li>${esc(x)}</li>`).join('')}</ol></div>` : ''}${soal.length ? '' : caraBayar}
    <form class="form" id="reg-form" novalidate>
      ${f('nama', soal.length ? 'Nama lengkap sesuai KTP' : 'Nama lengkap', input('nama', 'type="text" autocomplete="name" required'))}
      ${f('wa', 'No. WhatsApp', input('wa', 'type="tel" inputmode="tel" autocomplete="tel" placeholder="0812 3456 7890" required'))}
      ${soal.length ? '' : pilihan('gender', 'Jenis kelamin', ['Laki-laki', 'Perempuan'].map(g => `<label><input type="radio" name="gender" value="${g}"><span>${g}</span></label>`).join(''))}
      ${darurat ? f('usia', 'Usia', input('usia', 'type="text" inputmode="numeric" maxlength="2" placeholder="Mis. 27" required')) : ''}
      ${adaKaos ? pilihan('kaos', `Ukuran kaos${ukuran[0].d ? ' <small>lebar × panjang, cm</small>' : ''}`, ukuran.map(k => `<label><input type="radio" name="kaos" value="${esc(k.u)}"><span>${esc(k.u)}${k.d ? `<small>${esc(k.d)}</small>` : ''}</span></label>`).join(''), darurat ? 'lebar' : '') : ''}
      ${darurat ? `${f('darurat_nama', 'Kontak darurat: nama', input('darurat_nama', 'type="text" autocomplete="off" placeholder="Keluarga atau teman" required'))}
      ${f('darurat_wa', 'Kontak darurat: no. HP', input('darurat_wa', 'type="tel" inputmode="tel" autocomplete="off" placeholder="Bukan nomormu sendiri" required'))}
      ${soal.length ? f('darurat_hub', 'Kontak darurat: hubungan', input('darurat_hub', 'type="text" autocomplete="off" placeholder="Mis. istri, kakak, teman" required')) : ''}` : ''}
      ${soal.map(satuSoal).join('')}
      ${soal.length ? '' : f('catatan', 'Catatan (opsional)', '<textarea id="f-catatan" name="catatan" placeholder="Mis. ikut bersama 2 teman"></textarea>', 'lebar')}
      ${pilihJersey}
      ${darurat && !soal.length ? `<div class="f lebar centang" data-f="sehat"><label><input type="checkbox" id="f-sehat" name="sehat" value="ya" aria-describedby="err-sehat"><span>Saya sehat dan siap berjalan ${esc(ev.jarak)}.</span></label><div class="err" id="err-sehat"></div></div>` : ''}
      ${aktif ? '' : `<p class="belum lebar"><b>Belum aktif.</b> ${langsung ? 'Form ini belum disambungkan ke Google Form panitia' : 'Nomor WhatsApp admin belum diisi'}, jadi pendaftaran dari sini belum sampai ke panitia.${contoh ? '' : ' Jangan transfer dulu.'}</p>`}
      ${soal.length ? kartuBayar || caraBayar : ''}
      ${langsung ? `<div class="f lebar" data-f="bukti"><label class="unggah"><input type="file" id="f-bukti" accept="image/*,application/pdf" aria-describedby="err-bukti"><img alt="" hidden><span><b>Unggah bukti transfer</b><small>Foto, tangkapan layar, atau PDF</small></span></label><div class="err" id="err-bukti"></div></div>` : ''}
      <button class="pill pill--ink lebar" type="submit">${langsung ? 'Kirim pendaftaran' : 'Daftar via WhatsApp'}</button>
      <p class="privasi lebar">${langsung ? 'Data dan bukti transfer dikirim ke Google Form dan Google Drive panitia, hanya untuk pendaftaran acara ini.' : 'Data ini dikirim ke admin Sumedang Walkers untuk pendaftaran acara ini.'}</p>
      <div id="reg-notice" class="lebar" role="status" hidden></div>
    </form>`
    : rutin ? `<p class="closed">${!ev.tanggal ? 'Jalan Sabtu sedang libur. Kabar berikutnya ada di grup WhatsApp.' : `Tidak perlu daftar. Datang saja ke titik kumpul${ev.jam ? ` sebelum jam ${esc(ev.jam)}` : ''}, lalu jalan bareng. Kabar terbaru ada di grup WhatsApp.`}</p>
       <div class="btn-row"><a class="pill pill--ink" data-link="grup" href="#" target="_blank" rel="noopener">Gabung Grup WhatsApp</a>
       <a class="pill pill--line" href="index.html#acara">Lihat acara besar</a></div>`
    : `<p class="closed">${st === 'BUKA' ? 'Pendaftaran lewat website belum tersedia. Hubungi kami di Instagram untuk mendaftar.'
        : `${st === 'PENUH' ? 'Kuota acara ini sudah penuh.' : st === 'SELESAI' ? 'Acara ini sudah selesai. Terima kasih untuk semua yang ikut melangkah!' : 'Pendaftaran acara ini ditutup.'} Pantau acara berikutnya di grup WhatsApp.`}</p>
       <div class="btn-row">${st === 'BUKA' ? `<a class="pill pill--ink" data-link="ig" href="#" target="_blank" rel="noopener">Buka Instagram</a>` : `<a class="pill pill--ink" data-link="grup" href="#" target="_blank" rel="noopener">Gabung Grup WhatsApp</a>`}
       <a class="pill pill--line" href="index.html#acara">Acara lainnya</a></div>`;
  const ajakan = bisaDaftar || tautan ? 'Daftar' : rutin ? 'Ikut' : '';

  $('#event-root').innerHTML = `
    <section class="ev-head">
      <h1 class="display" aria-label="${esc(ev.nama)}" data-fit="${innerWidth < 700 ? '.2' : '.12'}">${linesHtml(splitLines(ev.nama, maxChars()))}</h1>
    </section>
    ${foto ? `<figure class="ev-photo bw"><div class="ev-zoom"><img src="${esc(foto)}" alt="${esc(ev.nama)}"${posisi ? ` style="object-position: ${posisi} 50%"` : ''}></div></figure>` : ''}
    <div class="display ev-date" data-fit="${innerWidth < 700 ? '.17' : '.1'}">${linesHtml([rutin ? 'Setiap Sabtu' : formatDateID(ev.tanggal)])}</div>
    <p class="ev-status" data-s="${st}">${STATUS_TEXT[st]}<span>${sisaTeks}</span></p>
    <section class="ev-copy">
      ${ev.ajakan ? `<h2>${esc(ev.ajakan)}</h2>` : ''}
      ${ev.deskripsi ? `<p>${esc(ev.deskripsi)}</p>` : ''}
      <div class="btn-row">
        ${ajakan ? `<a class="pill pill--solid" href="${esc(tautan) || '#daftar'}"${keluar}>${rutin ? 'Cara ikut' : 'Daftar sekarang'}</a>` : ''}
        ${kalender ? `<a class="pill" href="${esc(kalender)}" target="_blank" rel="noopener">Simpan ke kalender</a>` : ''}
        <button class="pill" type="button" id="bagikan">Bagikan</button>
        ${poster ? '<button class="pill" type="button" id="lihat-poster">Lihat poster</button>' : ''}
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
    ${catatan.length || tanya || ig ? `<section class="tanya">${catatan.map(c => `<p>${esc(c)}</p>`).join('')}
      ${tanya || ig ? `<div class="tanya__baris"><strong>Ada yang ingin ditanyakan?</strong><a class="pill" href="${esc(tanya || ig)}" target="_blank" rel="noopener">${tanya ? 'Tanya admin' : 'Tanya di Instagram'}</a></div>` : ''}</section>` : ''}
    <section class="reg field" id="daftar">
      <h2 class="display" data-fit="${innerWidth < 700 ? '.28' : '.14'}">${linesHtml([st === 'BUKA' || rutin ? 'Ikut jalan' : STATUS_TEXT[st]])}</h2>
      ${form}
    </section>
    <div class="infobar pergi" id="infobar">
      <div class="infobar__isi">
        <div><span class="label">Acara</span><strong>${esc(ev.nama)}</strong></div>
        <div><span class="label">${rutin ? 'Hari' : 'Tanggal'}</span><strong>${rutin ? 'Setiap Sabtu' : esc(formatDateID(ev.tanggal))}</strong></div>
      </div>
      <a class="pill pill--solid" href="${esc(tautan) || (ajakan ? '#daftar' : 'index.html#acara')}"${keluar}>${ajakan || 'Acara lain'}</a>
    </div>
    ${poster ? `<dialog class="poster" id="poster" aria-label="Poster ${esc(ev.nama)}" data-lenis-prevent><img data-src="${esc(poster)}" alt="Poster ${esc(ev.nama)}"><button class="pill pill--solid" type="button">Tutup</button></dialog>` : ''}`;

  const fotoEl = $('.ev-photo');
  if (fotoEl) buangKalauRusak($('img', fotoEl), fotoEl);

  fetchTemperature().then(t => {
    if (t) $('.infobar__isi').insertAdjacentHTML('beforeend', `<div class="suhu"><span class="label">Suhu Sumedang</span><strong>${esc(t)}</strong></div>`);
  });

  if (bisaDaftar) setupForm(ev, { admin, adaKaos, darurat, tanya: soal, langsung, tujuan, rekap: rekapUrl(settings.rekap_url) });
  setupBagikan(ev);
  setupPoster();
  return berpeta ? { lokasi, titik } : null;
}

// Bilah bawah: selalu ada jalan ke pendaftaran, dan menyingkir begitu bagian daftar terlihat
// supaya tidak menutupi isian atau tombol kirim (juga saat gerak dikurangi).
function setupBilah(tenang) {
  const bar = $('#infobar');
  let daftar = false, siap = false;
  const atur = () => { const pergi = daftar || !siap; bar.classList.toggle('pergi', pergi); bar.inert = pergi; };
  new IntersectionObserver(([e]) => { daftar = e.isIntersecting || e.boundingClientRect.top < 0; atur(); }, { rootMargin: '0px 0px -110px 0px' }).observe($('#daftar'));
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

// Catat ke Sheet pendaftar (kalau admin memasangnya). Jawabannya tidak bisa dibaca dari sini, jadi WhatsApp tetap yang utama.
function kirimRekap(url, ev, data) {
  if (!url) return;
  const isi = {
    kode: data.kode, acara: ev.nama, tanggal_acara: ev.tanggal, nama: data.nama.trim(), wa: normalizePhone(data.wa), jenis_kelamin: data.gender,
    usia: data.usia, kaos: data.kaos, kontak_darurat: kontakDarurat(data), catatan: (data.catatan || '').trim(),
    ...(parseJersey(ev) ? { jersey: data.jersey || 'tidak pesan', total: totalBayar(ev, data.jersey) } : {}), jawaban: jawabanAcara(ev, data).join(' | '),
  };
  fetch(url, { method: 'POST', mode: 'no-cors', keepalive: true, headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(isi) })
    .catch(e => console.warn('[Sumedang Walkers] Rekap gagal dikirim:', e.message));
}

function setupForm(ev, { admin, adaKaos, darurat, tanya, langsung, tujuan, rekap }) {
  const form = $('#reg-form');
  const ISIAN = $$('[data-f]', form).map(x => x.dataset.f);
  const total = $('#total');
  const jumlah = $$('[data-ukuran]', form), bukti = $('#f-bukti');
  const pesanan = () => rincianJersey(jumlah.map(i => [i.dataset.ukuran, Math.min(20, Math.max(0, Math.floor(i.value) || 0))]));
  const hitung = () => {
    jumlah.forEach(i => { i.previousElementSibling.disabled = !(i.value > 0); i.parentElement.classList.toggle('ada', i.value > 0); });
    if (total) total.textContent = totalBayar(ev, pesanan());
  };
  jumlah.forEach(i => {
    i.addEventListener('input', hitung);
    i.addEventListener('change', () => { i.value = Math.min(20, Math.max(0, Math.floor(i.value) || 0)); hitung(); });
  });
  form.addEventListener('click', e => {
    const b = e.target.closest('[data-ubah]');
    if (!b) return;
    const i = $('input', b.parentElement);
    i.value = Math.min(20, Math.max(0, (Math.floor(i.value) || 0) + Number(b.dataset.ubah)));
    hitung();
    if (b.disabled) i.focus();
  });
  hitung(); // browser bisa mengisi ulang jumlahnya saat halaman dimuat kembali
  let gambar = '';
  bukti?.addEventListener('change', () => {
    const file = bukti.files[0], img = $('.unggah img'), salah = file ? cekBukti(file) : '';
    URL.revokeObjectURL(gambar);
    gambar = file && !salah && file.type.startsWith('image/') ? URL.createObjectURL(file) : '';
    img.hidden = !gambar;
    if (gambar) img.src = gambar; else img.removeAttribute('src');
    $('.unggah b').textContent = file ? file.name : 'Unggah bukti transfer';
    $('.unggah small').textContent = file ? 'Ketuk untuk mengganti' : 'Foto, tangkapan layar, atau PDF';
    tandai('bukti', salah);
  });
  if (bukti) $('.unggah img').addEventListener('error', e => { e.target.hidden = true; });
  let terakhir = '', kode = '';
  const periksa = () => {
    const data = Object.fromEntries(ISIAN.map(n => [n, new FormData(form).get(n) || '']));
    if (jumlah.length) data.jersey = pesanan();
    const errs = validateRegistration(data, { adaKaos, darurat, tanya }), salahBukti = bukti && cekBukti(bukti.files[0]);
    if (salahBukti) errs.bukti = salahBukti;
    if (bukti) data.bukti = bukti.files[0] ? `${bukti.files[0].name} ${bukti.files[0].size} ${bukti.files[0].lastModified}` : '';
    return { data, errs };
  };
  const tandai = (n, pesan = '') => {
    const f = $(`[data-f="${n}"]`, form);
    if (!f) return;
    f.classList.toggle('invalid', !!pesan);
    $('.err', f).textContent = pesan;
    $$('input', f).forEach(i => (pesan ? i.setAttribute('aria-invalid', 'true') : i.removeAttribute('aria-invalid')));
  };
  // Pesan salah langsung hilang begitu isiannya benar.
  form.addEventListener('input', e => {
    const n = e.target.name;
    if ($(`[data-f="${n}"]`, form)?.classList.contains('invalid')) tandai(n, periksa().errs[n]);
  });
  const notice = $('#reg-notice'), kirimBtn = $('[type=submit]', form);
  const kabari = html => { notice.hidden = false; notice.classList.add('notice'); notice.innerHTML = html; notice.scrollIntoView({ block: 'center', behavior: 'smooth' }); };

  async function kirimLangsung(data) {
    if (!tujuan) { kabari('<strong>Isian sudah lengkap, tapi belum dikirim.</strong> Form ini belum disambungkan ke Google Form panitia.'); return; }
    kirimBtn.disabled = true;
    kirimBtn.textContent = 'Mengirim…';
    try {
      await kirimPendaftaran(tujuan, { kode: data.kode, nama: data.nama.trim(), wa: normalizePhone(data.wa), isian: jawabanFormulir(ev, data), jersey: data.jersey || '', total: totalBayar(ev, data.jersey), bukti: await siapkanBukti(bukti.files[0]) });
      $$(':scope > :not(#reg-notice)', form).forEach(x => { x.hidden = true; });
      $('.pernyataan')?.remove();
      kabari(`<strong>Pendaftaranmu sudah diterima.</strong> Kode pendaftaranmu <b>${data.kode}</b>. Simpan kode ini.${admin ? ` <a href="${esc(buildWaLink(admin, ev, data))}" target="_blank" rel="noopener">Kabari admin di WhatsApp</a>` : ''}`);
      notice.tabIndex = -1;
      notice.focus({ preventScroll: true });
    } catch (e) {
      console.warn('[Sumedang Walkers] Pendaftaran gagal dikirim:', e.message);
      kirimBtn.disabled = false;
      kirimBtn.textContent = 'Kirim lagi';
      kabari(`<strong>Belum terkirim.</strong> ${/5 MB/.test(e.message) ? esc(e.message) : 'Periksa koneksimu, lalu tekan Kirim lagi. Isianmu masih ada.'}`);
    }
  }

  form.addEventListener('submit', e => {
    e.preventDefault();
    const { data, errs } = periksa();
    ISIAN.forEach(n => tandai(n, errs[n]));
    const salah = ISIAN.find(n => errs[n]);
    if (salah) { $(`[data-f="${salah}"] input`, form)?.focus(); return; }

    const isi = JSON.stringify(data), baru = isi !== terakhir;
    if (baru) { terakhir = isi; kode = kodeDaftar(); }
    data.kode = kode;
    if (langsung) { kirimLangsung(data); return; }
    const url = buildWaLink(admin, ev, data);
    const win = window.open(url, '_blank');
    if (win) win.opener = null;
    if (baru) kirimRekap(rekap, ev, data);
    kabari(`<strong>WhatsApp sudah terbuka.</strong> Tekan <b>Kirim</b> di WhatsApp agar pendaftaranmu masuk ke admin. Kode pendaftaranmu <b>${kode}</b>.${parseDaftar(ev.cara_bayar).length && totalBayar(ev, data.jersey) ? ' Setelah itu kirim foto bukti transfer di chat yang sama.' : ''}
      Kalau WhatsApp tidak terbuka, <a href="${esc(url)}" target="_blank" rel="noopener">klik di sini</a>.
      ${admin ? '' : '<br><b>Mode contoh:</b> nomor admin belum diisi, jadi WhatsApp memintamu memilih kontak sendiri.'}`);
    if (!win) location.href = url;
  });
}

async function main() {
  window.swJalan = true;
  await new Promise(r => (document.readyState === 'loading' ? addEventListener('DOMContentLoaded', r) : r()));
  const anim = await import('./anim.js');
  anim.startScroll();
  anim.setupWipe();
  setupMenu(anim.menuAnim);

  const data = await loadAll();
  renderMenu(data.events, data.settings);
  const id = document.documentElement.dataset.acara || new URLSearchParams(location.search).get('id');
  const ev = data.events.find(e => e.id === id) || (id === 'jalan-sabtu' ? acaraSabtu(data.settings) : null);
  document.documentElement.classList.add('terisi');
  if (!ev) { if (data.source === 'gagal') gagalMuat(safeUrl(data.settings.link_instagram)); else notFound(); await setupFit(); setupSteps(); anim.openCurtain(); return; }
  const peta = render(ev, data.settings, data.source);
  renderMenu(data.events, data.settings); // isi ulang link grup di bagian baru
  const place = () => $('#event-root').style.setProperty('--dh', $('.ev-date').offsetHeight + 'px');
  await setupFit(() => requestAnimationFrame(place));
  place();
  setupSteps();
  anim.eventIntro();
  setupBilah(anim.reduced);
  if (peta) setupPeta(peta, anim.reduced);
  anim.openCurtain();
}

main().catch(e => { console.error(e); window.swJalan = false; window.swGagal(); });
