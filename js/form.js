// Menggambar dan menjalankan formulir pendaftaran dari baris-baris tab Formulir.
import { $, $$, esc, safeUrl } from './ui.js';
import { driveImage, formatRupiah, buildWaLink, kodeDaftar } from './data.js';
import { adaIsian, periksaJawaban, hitungTotal, susunJawaban, barisJawaban, cekBerkas } from './formulir.js';
import { siapkanBerkas, kirimPendaftaran } from './kirim.js';

const MAKS_PESAN = 20;
const KETIK = {
  nama: 'type="text" autocomplete="name"', wa: 'type="tel" inputmode="tel" autocomplete="tel" placeholder="0812 3456 7890"', telp: 'type="tel" inputmode="tel" autocomplete="off" placeholder="Bukan nomormu sendiri"',
  angka: 'type="text" inputmode="numeric" maxlength="9"', email: 'type="email" autocomplete="email"', tanggal: 'type="date"', teks: 'type="text"',
};

function satuSoal(q, total) {
  const foto = safeUrl(driveImage(q.foto, 1000)), id = `f-${q.id}`, ket = `aria-describedby="err-${q.id}"`;
  const gambar = foto ? `<img class="f__foto" src="${esc(foto)}" alt="" loading="lazy" onerror="this.remove()">` : '';
  const bantuan = q.bantuan ? `<small class="bantuan">${esc(q.bantuan)}</small>` : '';
  if (q.jenis === 'penjelasan' || q.jenis === 'pembayaran') {
    const bayar = q.jenis === 'pembayaran';
    return `<div class="langkah lebar${bayar ? '' : ' pernyataan'}"><h3>${esc(q.judul)}${bayar ? ` <b id="total" aria-live="polite">${esc(total)}</b>` : ''}</h3>${q.bantuan ? `<p>${esc(q.bantuan)}</p>` : ''}${gambar}
      ${q.pilihan.length ? `<ol>${q.pilihan.map(x => `<li>${esc(x)}</li>`).join('')}</ol>` : ''}</div>`;
  }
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
    return bungkus(`${gambar}<label class="unggah"><input type="file" id="${id}" data-berkas="${q.id}" accept="image/*,application/pdf" ${ket}><img alt="" hidden><span><b>${esc(q.judul)}</b><small>${esc(q.bantuan || 'Foto, tangkapan layar, atau PDF')}</small></span></label>`, true);
  }
  const label = `<label class="label" for="${id}">${esc(q.judul)}${q.wajib ? '' : ' <small>(opsional)</small>'}</label>${bantuan}${gambar}`;
  const wajib = q.wajib ? ' required' : '';
  if (q.jenis === 'paragraf') return bungkus(`${label}<textarea id="${id}" name="${q.id}" ${ket}${wajib}></textarea>`, true);
  if (q.jenis === 'daftar') return bungkus(`${label}<select id="${id}" name="${q.id}" ${ket}${wajib}><option value="">Pilih</option>${q.pilihan.map(p => `<option>${esc(p)}</option>`).join('')}</select>`);
  return bungkus(`${label}<input id="${id}" name="${q.id}" ${KETIK[q.jenis] || KETIK.teks} ${ket}${wajib}>`, q.judul.length > 30);
}

export function formHtml(ev, soal, { tujuan, tombol }) {
  const total = hitungTotal(ev.biaya, soal, {});
  return `<form class="form" id="reg-form" novalidate>
    ${tujuan ? '' : `<p class="belum lebar"><b>Belum aktif.</b> Form ini belum disambungkan ke Spreadsheet panitia, jadi pendaftaran dari sini belum terkirim.${total ? ' Jangan transfer dulu.' : ''}</p>`}
    ${soal.map(q => satuSoal(q, total || 'Gratis')).join('')}
    <button class="pill pill--ink lebar" type="submit">${esc(tombol)}</button>
    <p class="privasi lebar">Data${soal.some(q => q.jenis === 'berkas') ? ' dan berkas' : ''} dikirim ke panitia Sumedang Walkers, hanya untuk pendaftaran acara ini.</p>
    <div id="reg-notice" class="lebar" role="status" hidden></div>
  </form>`;
}

export function setupForm(ev, soal, { tujuan, admin }) {
  const form = $('#reg-form'), total = $('#total'), isian = soal.filter(adaIsian), jumlah = $$('[data-opsi]', form);
  const batasi = i => Math.min(MAKS_PESAN, Math.max(0, Math.floor(i.value) || 0));

  const baca = () => {
    const fd = new FormData(form), data = {};
    for (const q of isian) {
      data[q.id] = q.jenis === 'pesanan' ? jumlah.filter(i => i.dataset.soal === q.id).map(i => [i.dataset.opsi, batasi(i)]).filter(([, n]) => n)
        : q.jenis === 'berkas' ? $(`[data-berkas="${q.id}"]`, form).files[0] : q.jenis === 'centang' ? fd.getAll(q.id) : fd.get(q.id) || '';
    }
    return data;
  };
  const hitung = () => {
    jumlah.forEach(i => { i.previousElementSibling.disabled = !(i.value > 0); i.parentElement.classList.toggle('ada', i.value > 0); });
    if (total) total.textContent = hitungTotal(ev.biaya, soal, baca()) || 'Gratis';
  };
  const tandai = (id, pesan = '') => {
    const f = $(`[data-f="${id}"]`, form);
    f.classList.toggle('invalid', !!pesan);
    $('.err', f).textContent = pesan;
    $$('input, textarea, select', f).forEach(i => (pesan ? i.setAttribute('aria-invalid', 'true') : i.removeAttribute('aria-invalid')));
  };

  jumlah.forEach(i => i.addEventListener('change', () => { i.value = batasi(i); hitung(); }));
  form.addEventListener('click', e => {
    const b = e.target.closest('[data-ubah]');
    if (!b) return;
    const i = $('input', b.parentElement);
    i.value = Math.min(MAKS_PESAN, Math.max(0, batasi(i) + Number(b.dataset.ubah)));
    hitung();
    if (b.disabled) i.focus();
  });
  // Pesan salah langsung hilang begitu isiannya benar.
  form.addEventListener('input', e => {
    hitung();
    const f = e.target.closest('.f.invalid');
    if (f) tandai(f.dataset.f, periksaJawaban(soal, baca())[f.dataset.f]);
  });
  hitung(); // browser bisa mengisi ulang jumlahnya saat halaman dimuat kembali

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

  const notice = $('#reg-notice'), tombol = $('[type=submit]', form);
  const kabari = html => { notice.hidden = false; notice.classList.add('notice'); notice.innerHTML = html; notice.scrollIntoView({ block: 'center', behavior: 'smooth' }); };
  let terakhir = '', kode = '';

  form.addEventListener('submit', async e => {
    e.preventDefault();
    const data = baca(), salah = periksaJawaban(soal, data);
    isian.forEach(q => tandai(q.id, salah[q.id]));
    const pertama = isian.find(q => salah[q.id]);
    if (pertama) { $('input, textarea, select', $(`[data-f="${pertama.id}"]`, form)).focus(); return; }
    if (!tujuan) { kabari('<strong>Isian sudah lengkap, tapi belum dikirim.</strong> Form ini belum disambungkan ke Spreadsheet panitia.'); return; }

    // Kirim ulang isian yang sama memakai kode yang sama, jadi tidak tercatat dua kali.
    const berkas = isian.filter(q => q.jenis === 'berkas' && data[q.id]);
    const sidik = JSON.stringify([susunJawaban(soal, data), berkas.map(q => [data[q.id].name, data[q.id].size, data[q.id].lastModified])]);
    if (sidik !== terakhir) { terakhir = sidik; kode = kodeDaftar(); }
    const tulisan = tombol.textContent;
    tombol.disabled = true;
    tombol.textContent = 'Mengirim…';
    try {
      await kirimPendaftaran(tujuan, { kode, acara: ev.id, jawaban: susunJawaban(soal, data), berkas: await Promise.all(berkas.map(async q => [q.judul, await siapkanBerkas(data[q.id])])) });
      $$(':scope > :not(#reg-notice)', form).forEach(x => { x.hidden = true; });
      const wa = admin && buildWaLink(admin, ev, kode, barisJawaban(soal, data));
      kabari(`<strong>Pendaftaranmu sudah diterima.</strong> Kode pendaftaranmu <b>${kode}</b>. Simpan kode ini.${wa ? ` <a href="${esc(wa)}" target="_blank" rel="noopener">Kabari admin di WhatsApp</a>` : ''}`);
      notice.tabIndex = -1;
      notice.focus({ preventScroll: true });
    } catch (err) {
      console.warn('[Sumedang Walkers] Pendaftaran gagal dikirim:', err.message);
      tombol.disabled = false;
      tombol.textContent = tulisan;
      kabari(`<strong>Belum terkirim.</strong> ${err.tampil ? esc(err.message) : 'Periksa koneksimu, lalu coba kirim lagi. Isianmu masih ada.'}`);
    }
  });
}
