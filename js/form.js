// Menggambar dan menjalankan formulir pendaftaran dari baris-baris tab Formulir.
import { $, $$, esc, safeUrl, buangKalauRusak, salinTeks } from './ui.js';
import { lokal, driveImage, formatRupiah, formatTanggalPanjang, waktuAcara, normalizePhone, buildWaLink, kodeDaftar } from './data.js';
import { adaIsian, bagiLangkah, isiSisa, periksaJawaban, hitungTotal, rincianBiaya, susunJawaban, barisJawaban, cekBerkas, nomorSalin } from './formulir.js';
import { siapkanBerkas, kirim } from './kirim.js';
import { gambarBukti } from './tiket.js';
import { simpanDraf, ambilDraf, hapusDraf } from './draf.js';

const MAKS_PESAN = 20;
const batasi = n => Math.min(MAKS_PESAN, Math.max(0, Math.floor(n) || 0));
const KETIK = {
  nama: 'type="text" autocomplete="name"', wa: 'type="tel" inputmode="tel" autocomplete="tel"', telp: 'type="tel" inputmode="tel" autocomplete="off" placeholder="Bukan nomormu sendiri"',
  angka: 'type="text" inputmode="numeric" maxlength="9"', email: 'type="email" autocomplete="email"', tanggal: 'type="date"', teks: 'type="text"',
};
const adaBerkas = soal => soal.some(q => q.jenis === 'berkas');

function satuSoal(q, total) {
  const foto = safeUrl(driveImage(q.foto, 1000)), id = `f-${q.id}`, ket = `aria-describedby="err-${q.id}"`;
  const gambar = foto ? `<img class="f__foto" src="${esc(foto)}" alt="" loading="lazy">` : '';

  if (q.jenis === 'penjelasan' || q.jenis === 'pembayaran') {
    const isi = (q.bantuan ? `<p>${esc(q.bantuan)}</p>` : '') + gambar;
    const urutan = baris => (q.pilihan.length ? `<ol>${q.pilihan.map(x => `<li><span>${baris(x)}</span></li>`).join('')}</ol>` : '');
    if (q.jenis === 'penjelasan') {
      return `<div class="langkah lebar pernyataan"><h3>${esc(q.judul)}</h3>${isi}
      ${urutan(esc)}</div>`;
    }
    const salin = (apa, teks) => `<button class="salin" type="button" data-salin="${apa}">${teks}</button>`;
    return `<div class="langkah lebar"><div><h3>${esc(q.judul)} <b id="total" aria-live="polite">${esc(total)}</b></h3>${salin('total', 'Salin total')}${isi}</div>
      ${urutan(x => { const nomor = nomorSalin(x); return esc(x) + (nomor ? ` ${salin(nomor, 'Salin nomor')}` : ''); })}</div>`;
  }

  const keterangan = [q.bantuan, q.sampai && `Paling lambat ${formatTanggalPanjang(q.sampai)}.`].filter(Boolean).join(' ');
  const bantuan = keterangan ? `<small class="bantuan">${esc(keterangan)}</small>` : '';
  const bungkus = (isi, lebar) => `<div class="f${lebar ? ' lebar' : ''}" data-f="${q.id}">${isi}<div class="err" id="err-${q.id}"></div></div>`;
  const kelompok = (isi, kelas) => `<fieldset ${ket}><legend class="label">${esc(q.judul)}${q.harga ? ` <b>${formatRupiah(q.harga)}</b>` : ''}</legend>${bantuan}${gambar}<div class="${kelas}">${isi}</div></fieldset>`;
  if (q.jenis === 'pilihan' || q.jenis === 'centang') {
    const panjang = Math.max(...q.pilihan.map(p => p.length)), banyak = q.pilihan.length, tipe = q.jenis === 'centang' ? 'checkbox' : 'radio';
    const turun = panjang > 16 || banyak * Math.max(panjang, 4) > 34; // tidak muat sebaris di HP
    return bungkus(kelompok(q.pilihan.map(p => `<label><input type="${tipe}" name="${q.id}" value="${esc(p)}"><span>${esc(p)}</span></label>`).join(''), `choices${turun ? ' choices--turun' : ''}`), turun);
  }
  if (q.jenis === 'pesanan') {
    return bungkus(kelompok(q.pilihan.map(u => `<div><b>${esc(u)}</b><button type="button" data-ubah="-1" aria-label="Kurangi ${esc(u)}" disabled>−</button><input type="number" inputmode="numeric" min="0" max="${MAKS_PESAN}" value="0" data-soal="${q.id}" data-opsi="${esc(u)}" aria-label="Jumlah ${esc(u)}"><button type="button" data-ubah="1" aria-label="Tambah ${esc(u)}">+</button></div>`).join(''), 'jumlah'), true);
  }
  if (q.jenis === 'berkas') {
    return bungkus(`${gambar}<label class="unggah"><input type="file" id="${id}" data-berkas="${q.id}" accept="image/*,application/pdf" ${ket}><img alt="" hidden><span><b>${esc(q.judul)}</b><small>${esc(keterangan || 'Foto, tangkapan layar, atau PDF')}</small></span></label>`, true);
  }
  const label = `<label class="label" for="${id}">${esc(q.judul)}${q.wajib ? '' : ' <small>(opsional)</small>'}</label>${bantuan}${gambar}`;
  const wajib = q.wajib ? ' required' : '';
  if (q.jenis === 'paragraf') return bungkus(`${label}<textarea id="${id}" name="${q.id}" ${ket}${wajib}></textarea>`, true);
  if (q.jenis === 'daftar') return bungkus(`${label}<select id="${id}" name="${q.id}" ${ket}${wajib}><option value="">Pilih</option>${q.pilihan.map(p => `<option>${esc(p)}</option>`).join('')}</select>`);
  return bungkus(`${label}<input id="${id}" name="${q.id}" ${KETIK[q.jenis] || KETIK.teks} ${ket}${wajib}>`, q.judul.length > 30);
}

export function formHtml(ev, soal, { tujuan, tombol, dihapus }) {
  const total = hitungTotal(ev.biaya, soal, {}), langkah = bagiLangkah(soal), banyak = langkah.length > 1, berkas = adaBerkas(soal);
  return `<form class="form" id="reg-form" novalidate>
    <p class="belum lebar" id="draf" hidden><b>Isianmu yang tadi masih ada.</b>${berkas ? ' Berkasnya perlu dipilih lagi.' : ''} <button type="button">Kosongkan</button></p>
    ${tujuan ? '' : `<p class="belum lebar"><b>Belum aktif.</b> Form ini belum disambungkan ke Spreadsheet panitia, jadi pendaftaran dari sini belum terkirim.${total ? ' Jangan transfer dulu.' : ''}</p>`}
    ${banyak ? `<ol class="tangga lebar" tabindex="-1">${langkah.map((l, i) => `<li><b>${i + 1}</b><span>${esc(l.judul || 'Mulai')}</span></li>`).join('')}</ol>` : ''}
    ${langkah.map((l, i) => `<div class="tahap lebar"${i ? ' hidden' : ''}>${l.soal.map(q => satuSoal(q, total || 'Gratis')).join('')}</div>`).join('')}
    <div class="maju lebar">${banyak ? '<button class="pill pill--line" type="button" data-kembali hidden>Kembali</button><button class="pill pill--ink" type="button" data-lanjut>Lanjut</button>' : ''}
      <button class="pill pill--ink" type="submit"${banyak ? ' hidden' : ''}>${esc(tombol)}</button></div>
    <p class="privasi lebar">Data${berkas ? ' dan berkas' : ''} hanya dilihat panitia Sumedang Walkers dan hanya dipakai untuk acara ini.${dihapus ? ` Data dihapus ${esc(dihapus.replace(/\.$/, ''))}.` : ''} Isian yang belum terkirim disimpan di perangkat ini supaya tidak hilang.${String(ev.ketentuan ?? '').trim() ? ' Dengan mendaftar, kamu menyetujui <a href="#ketentuan">ketentuan acara</a>.' : ''}</p>
    <div id="reg-notice" class="lebar" role="status" hidden></div>
  </form>`;
}

// Layar lebar: acara dan biayanya tetap terlihat di samping formulir. Di HP tidak tampil.
const isiBiaya = (ev, soal, data) => {
  const baris = rincianBiaya(ev.biaya, soal, data), total = hitungTotal(ev.biaya, soal, data);
  return baris.map(([n, h]) => `<div><dt>${esc(n)}</dt><dd>${esc(h)}</dd></div>`).join('') + (total ? `<div class="ringkas__total"><dt>Total</dt><dd>${total}</dd></div>` : '');
};
export const ringkasHtml = (ev, soal) => `<aside class="ringkas" aria-label="Ringkasan pendaftaran">
    <h3>${esc(ev.nama)}</h3>
    <p>${[waktuAcara(ev), ev.titik_kumpul].filter(Boolean).map(esc).join('<br>')}</p>
    <dl id="ringkas-biaya">${isiBiaya(ev, soal, {})}</dl>
    ${ev.tutup_daftar ? `<p>Daftar paling lambat ${esc(formatTanggalPanjang(ev.tutup_daftar))}.</p>` : ''}
  </aside>`;

// ---------- Cek status ----------
// Untuk yang sudah mendaftar. Tetap ada walaupun pendaftarannya sudah penuh atau ditutup.
export const cekHtml = denganWa => `<details class="cek"><summary>Sudah daftar? Cek statusnya</summary>
    <form class="form" id="cek-form" novalidate>
      <div class="f"><label class="label" for="cek-kode">Kode pendaftaran</label><input id="cek-kode" name="kode" type="text" autocomplete="off" autocapitalize="characters" placeholder="SW-AB234" required></div>
      ${denganWa ? '<div class="f"><label class="label" for="cek-wa">Nomor WhatsApp yang didaftarkan</label><input id="cek-wa" name="wa" type="tel" inputmode="tel" autocomplete="tel" required></div>' : ''}
      <button class="pill pill--ink lebar" type="submit">Cek status</button>
      <div class="notice lebar" role="status" hidden></div>
    </form></details>`;

const STATUS_BAYAR = {
  '': 'Kamu sudah terdaftar.', 'belum dicek': 'Pendaftaranmu sudah masuk. Bukti transfernya belum dicek panitia.', lunas: 'Pembayaranmu sudah diterima. Sampai jumpa di acara!',
  ditolak: 'Pembayaranmu belum bisa diterima. Hubungi panitia.',
};
const kunciKode = ev => `sw-kode-${ev.id}`;

export function setupCek(ev, { tujuan }) {
  const form = $('#cek-form'), notice = $('.notice', form), tombol = $('button', form), kabar = html => { notice.hidden = false; notice.innerHTML = html; };
  form.kode.value = lokal.getItem(kunciKode(ev)) || '';
  form.addEventListener('submit', async e => {
    e.preventDefault();
    const cek = form.kode.value.trim().toUpperCase(), wa = form.wa ? normalizePhone(form.wa.value) : '';
    if (!/^SW-[A-Z0-9]{5}$/.test(cek)) { kabar('Kodenya belum benar. Contoh: SW-AB234.'); form.kode.focus(); return; }
    if (form.wa && !wa) { kabar('Nomornya belum benar. Tulis lengkap, diawali 08.'); form.wa.focus(); return; }
    if (!tujuan) { kabar('Belum bisa dicek. Website ini belum disambungkan ke Spreadsheet panitia.'); return; }
    tombol.disabled = true;
    kabar('Mengecek…');
    try {
      const j = await kirim(tujuan, { cek, wa });
      kabar(`<strong>${esc(j.acara)}:</strong> ${esc(STATUS_BAYAR[j.status] || `Status pembayaran: ${j.status}.`)}`);
    } catch (err) {
      kabar(err.tampil ? esc(err.message) : 'Belum bisa dicek. Periksa koneksimu, lalu coba lagi.');
    }
    tombol.disabled = false;
  });
}

// ---------- Formulir ----------
// Gambarnya disiapkan lebih dulu, karena iPhone hanya mau membagikan berkas tepat saat tombolnya ditekan.
function setupBukti(ev, kode, nama) {
  const b = $('#simpan-bukti'), berkas = `${kode}.png`;
  const gambar = gambarBukti({ nama, kode, acara: ev.nama, kapan: waktuAcara(ev), tempat: ev.titik_kumpul || '', catatan: 'Tunjukkan kode ini ke panitia. Status pembayaran dicek di halaman acaranya.' }).catch(() => null);
  let siap; gambar.then(g => { siap = g; if (!g) b.remove(); });
  b.addEventListener('click', async () => {
    const g = siap || await gambar, f = g && new File([g], berkas, { type: 'image/png' });
    if (!f) return;
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [f] })) {
      try { await navigator.share({ files: [f] }); return; } catch (e) { if (e.name === 'AbortError') return; } // tidak jadi dibagikan
    }
    const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(f), download: berkas });
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  });
}

export function setupForm(ev, soal, { tujuan, admin }) {
  const form = $('#reg-form'), total = $('#total'), isian = soal.filter(adaIsian), jumlah = $$('[data-opsi]', form);

  const baca = () => {
    const fd = new FormData(form), data = {};
    for (const q of isian) {
      data[q.id] = q.jenis === 'pesanan' ? jumlah.filter(i => i.dataset.soal === q.id).map(i => [i.dataset.opsi, batasi(i.value)]).filter(([, n]) => n)
        : q.jenis === 'berkas' ? $(`[data-berkas="${q.id}"]`, form).files[0] : q.jenis === 'centang' ? fd.getAll(q.id) : fd.get(q.id) || '';
    }
    return data;
  };
  const hitung = () => {
    jumlah.forEach(i => { i.previousElementSibling.disabled = !(i.value > 0); i.parentElement.classList.toggle('ada', i.value > 0); });
    const data = baca();
    $('#ringkas-biaya').innerHTML = isiBiaya(ev, soal, data);
    if (!total) return;
    total.textContent = hitungTotal(ev.biaya, soal, data) || 'Gratis';
    $('[data-salin=total]', form).hidden = !/\d/.test(total.textContent);
  };
  const tandai = (id, pesan = '') => {
    const f = $(`[data-f="${id}"]`, form);
    f.classList.toggle('invalid', !!pesan);
    $('.err', f).textContent = pesan;
    $$('input, textarea, select', f).forEach(i => (pesan ? i.setAttribute('aria-invalid', 'true') : i.removeAttribute('aria-invalid')));
  };

  let terakhir = '', kode = '', kini = 0; // isian terakhir yang dikirim, kodenya, dan langkah yang sedang tampil

  // Formulir bertahap: satu langkah tampil, sisanya menunggu.
  const tahap = $$('.tahap', form), langkah = bagiLangkah(soal), anak = $$('.tangga li', form);
  tahap.forEach(t => { const isi = [...t.children]; isiSisa(isi.map(x => x.classList.contains('lebar'))).forEach((l, i) => isi[i].classList.toggle('lebar', l)); });
  const tampil = (n, pindah = true) => {
    kini = Math.min(Math.max(n, 0), tahap.length - 1);
    tahap.forEach((t, i) => { t.hidden = i !== kini; });
    if (!anak.length) return;
    anak.forEach((li, i) => { li.classList.toggle('lewat', i < kini); if (i === kini) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current'); });
    $('[data-kembali]', form).hidden = !kini;
    $('[data-lanjut]', form).hidden = kini === tahap.length - 1;
    $('[type=submit]', form).hidden = kini < tahap.length - 1;
    if (!pindah) return;
    const tangga = $('.tangga', form);
    tangga.focus({ preventScroll: true });
    tangga.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };
  // Menandai yang salah dan membawa peserta ke isian salah yang pertama. true = semuanya benar.
  const periksa = daftar => {
    const salah = periksaJawaban(soal, baca());
    daftar.forEach(q => tandai(q.id, salah[q.id]));
    const pertama = daftar.find(q => salah[q.id]);
    if (!pertama) return true;
    const di = langkah.findIndex(l => l.soal.includes(pertama));
    if (di !== kini) tampil(di, false);
    const kotak = $(`[data-f="${pertama.id}"]`, form);
    $('input, textarea, select', kotak).focus();
    kotak.scrollIntoView({ block: 'nearest' }); // nama kolomnya juga terlihat, tidak tertutup header
    return false;
  };
  const lanjut = () => { if (periksa(langkah[kini].soal.filter(adaIsian))) { tampil(kini + 1); simpan(); } };
  $('[data-lanjut]', form)?.addEventListener('click', lanjut);
  $('[data-kembali]', form)?.addEventListener('click', () => { tampil(kini - 1); simpan(); });

  // Peserta sering pindah ke aplikasi bank untuk transfer, dan HP bisa memuat ulang halamannya. Isiannya disimpan supaya tidak hilang.
  const simpan = () => {
    const data = baca(), isi = Object.fromEntries(isian.filter(q => q.jenis !== 'berkas' && data[q.id].length).map(q => [q.judul, data[q.id]]));
    if (Object.keys(isi).length) simpanDraf(lokal, ev.id, { isian: isi, terakhir, kode, langkah: kini }); else hapusDraf(lokal, ev.id);
  };
  const pulihkan = () => {
    const d = ambilDraf(lokal, ev.id), kotak = $('#draf');
    if (!d?.isian) return;
    ({ terakhir = '', kode = '' } = d);
    for (const q of isian) {
      const v = d.isian[q.judul];
      if (v === undefined || q.jenis === 'berkas') continue;
      if (q.jenis === 'pesanan') jumlah.filter(i => i.dataset.soal === q.id).forEach(i => { i.value = v.find(([o]) => o === i.dataset.opsi)?.[1] || 0; });
      else if (q.jenis === 'pilihan' || q.jenis === 'centang') $$(`[name="${q.id}"]`, form).forEach(i => { i.checked = [].concat(v).includes(i.value); });
      else form.elements[q.id].value = v;
    }
    tampil(d.langkah || 0, false);
    kotak.hidden = false;
    $('button', kotak).addEventListener('click', () => { kosongkan(); $('input, textarea, select', form)?.focus(); });
  };
  const kosongkan = () => {
    form.reset();
    terakhir = kode = '';
    hapusDraf(lokal, ev.id);
    $$('[data-berkas]', form).forEach(i => i.dispatchEvent(new Event('change')));
    isian.forEach(q => tandai(q.id));
    hitung();
    tampil(0, false);
    $('#draf', form).hidden = true;
  };

  // Salin nomor rekening atau total tanpa titik dan Rp, supaya tinggal ditempel di aplikasi bank.
  form.addEventListener('click', async e => {
    const b = e.target.closest('[data-salin]');
    if (!b) return;
    const asli = (b.dataset.asli ??= b.textContent);
    b.textContent = await salinTeks(b.dataset.salin === 'total' ? total.textContent.replace(/\D/g, '') : b.dataset.salin) ? 'Tersalin' : 'Tekan lama angkanya';
    clearTimeout(b.jeda);
    b.jeda = setTimeout(() => { b.textContent = asli; }, 2200);
  });

  jumlah.forEach(i => i.addEventListener('change', () => { i.value = batasi(i.value); hitung(); simpan(); }));
  form.addEventListener('click', e => {
    const b = e.target.closest('[data-ubah]');
    if (!b) return;
    const i = $('input', b.parentElement);
    i.value = batasi(batasi(i.value) + Number(b.dataset.ubah));
    hitung();
    simpan();
    if (b.disabled) i.focus();
  });
  // Pesan salah langsung hilang begitu isiannya benar.
  form.addEventListener('input', e => {
    hitung();
    simpan();
    const f = e.target.closest('.f.invalid');
    if (f) tandai(f.dataset.f, periksaJawaban(soal, baca())[f.dataset.f]);
  });
  tampil(0, false);
  pulihkan();
  hitung(); // browser bisa mengisi ulang jumlahnya saat halaman dimuat kembali

  $$('.f__foto', form).forEach(i => buangKalauRusak(i, i));
  $$('[data-berkas]', form).forEach(input => {
    const kotak = input.parentElement, img = $('img', kotak), judul = $('b', kotak), ket = $('small', kotak), awal = [judul.textContent, ket.textContent];
    let gambar = '';
    input.addEventListener('change', () => {
      const file = input.files[0], salah = file ? cekBerkas(file) : '';
      URL.revokeObjectURL(gambar);
      gambar = file && !salah && file.type.startsWith('image/') ? URL.createObjectURL(file) : '';
      img.hidden = !gambar;
      if (gambar) img.src = gambar; else img.removeAttribute('src');
      judul.textContent = file ? file.name : awal[0];
      ket.textContent = file ? 'Ketuk untuk mengganti' : awal[1];
      tandai(input.dataset.berkas, salah);
    });
    img.addEventListener('error', () => { img.hidden = true; });
  });

  const notice = $('#reg-notice'), tombol = $('[type=submit]', form), tulisan = tombol.textContent;
  const kabari = html => { notice.hidden = false; notice.classList.add('notice'); notice.innerHTML = html; notice.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
  const siapkanTombol = () => { tombol.disabled = false; tombol.textContent = tulisan; };

  // Sudah tercatat di Spreadsheet: formulirnya diganti kode pendaftaran dan tombol lanjutannya.
  const terkirim = data => {
    hapusDraf(lokal, ev.id);
    lokal.setItem(kunciKode(ev), kode);
    const cek = $('#cek-form');
    if (cek) cek.kode.value = kode;
    const tampak = $$(':scope > :not(#reg-notice)', form).filter(x => !x.hidden);
    tampak.forEach(x => { x.hidden = true; });
    const wa = admin && buildWaLink(admin, ev, kode, barisJawaban(soal, data));
    kabari(`<strong>Pendaftaranmu sudah diterima.</strong> Kode pendaftaranmu <b>${kode}</b>. Simpan kode ini untuk mengecek status pembayaranmu di bawah.${wa ? ` <a href="${esc(wa)}" target="_blank" rel="noopener">Kabari admin di WhatsApp</a>` : ''}<br><span class="btn-row"><button class="pill pill--solid" type="button" id="simpan-bukti">Simpan bukti daftar</button><button class="pill" type="button" id="orang-lain">Daftarkan orang lain</button></span>`);
    setupBukti(ev, kode, data[soal.find(q => q.jenis === 'nama')?.id] || '');
    // Sekeluarga biasanya memakai satu nomor: nomornya tetap terisi, sisanya kosong.
    $('#orang-lain').addEventListener('click', () => {
      const nomor = soal.find(q => q.jenis === 'wa');
      kosongkan();
      if (nomor) form.elements[nomor.id].value = data[nomor.id];
      tampak.forEach(x => { x.hidden = false; });
      notice.hidden = true;
      siapkanTombol();
      tampil(0);
      $('input, textarea, select', form)?.focus({ preventScroll: true });
      if (!anak.length) form.scrollIntoView({ block: 'start', behavior: 'smooth' });
    });
    notice.tabIndex = -1;
    notice.focus({ preventScroll: true });
  };

  form.addEventListener('submit', async e => {
    e.preventDefault();
    if (kini < tahap.length - 1) { lanjut(); return; } // Enter di langkah awal
    if (!periksa(isian)) return;
    const data = baca();
    if (!tujuan) { kabari('<strong>Isian sudah lengkap, tapi belum dikirim.</strong> Form ini belum disambungkan ke Spreadsheet panitia.'); return; }

    // Kirim ulang isian yang sama memakai kode yang sama, jadi tidak tercatat dua kali.
    const berkas = isian.filter(q => q.jenis === 'berkas' && data[q.id]), jawaban = susunJawaban(soal, data);
    const sidik = JSON.stringify([jawaban, berkas.map(q => [data[q.id].name, data[q.id].size, data[q.id].lastModified])]);
    if (sidik !== terakhir) { terakhir = sidik; kode = kodeDaftar(); simpan(); }
    tombol.disabled = true;
    tombol.textContent = 'Mengirim…';
    try {
      await kirim(tujuan, { kode, acara: ev.id, total: hitungTotal(ev.biaya, soal, data), jawaban, berkas: await Promise.all(berkas.map(async q => [q.judul, await siapkanBerkas(data[q.id])])) });
      terkirim(data);
    } catch (err) {
      console.warn('[Sumedang Walkers] Pendaftaran gagal dikirim:', err.message);
      siapkanTombol();
      kabari(`<strong>Belum terkirim.</strong> ${err.tampil ? esc(err.message) : 'Periksa koneksimu, lalu coba kirim lagi. Isianmu masih ada.'}`);
    }
  });
}
