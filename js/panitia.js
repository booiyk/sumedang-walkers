// Halaman absen panitia: mencatat yang hadir dan yang finish. PIN-nya diperiksa oleh skrip Spreadsheet.
// Yang disimpan di HP: PIN, tanda yang belum terkirim, dan daftar terakhir (berlaku sehari, dihapus lewat tombol Keluar).
import { SKRIP, alamatIsi, ambilIsi } from './store.js';
import { kirim } from './kirim.js';
import { saring, hitungHadir, denganAntrean, simpanDaftar, ambilDaftar, hapusDaftar, tandaSambungan } from './absen.js';
import { kecil, jamJakarta, lokal, sesi } from './data.js';
import { $, $$, esc, jedaTirai } from './ui.js';

const TAMPIL = 60, KUNCI_PIN = 'sw-pin', KUNCI_ANTRE = 'sw-absen', KUNCI_TIKET = 'sw-tiket', KUNCI_TAHAP = 'sw-tahap';
const ambil = k => lokal.getItem(k) || '';
const simpan = (k, v) => { if (v) lokal.setItem(k, v); else lokal.removeItem(k); };
const jam = t => jamJakarta(t).replace(':', '.');

let pin = ambil(KUNCI_PIN), acara = '', pilah = '', tahap = ambil(KUNCI_TAHAP) === 'finish' ? 'finish' : 'hadir';
let isiDaftar, dimuat, peserta = [], basi = false; // jawaban terakhir dari Spreadsheet, waktunya, dan apakah itu simpanan lama
let antre = {}, ubahan = 0, mengirim = false, macet = false; // tanda yang belum terkirim, mis. { 'hadir SW-AB234': 'ya' }
try { antre = JSON.parse(ambil(KUNCI_ANTRE) || '{}'); } catch { /* isinya rusak: mulai kosong */ }

// Selama Spreadsheet belum dipasang, yang tampil nama karangan supaya panitia bisa melihat cara kerjanya.
const CONTOH = {
  acara: [{ id: 'contoh', nama: 'Acara contoh' }], pilih: 'contoh',
  peserta: ['Lunas', 'Lunas', 'Belum dicek', 'Lunas', 'Ditolak', 'Lunas'].map((status, i) => ({ kode: `SW-CNT${i + 2}A`, nama: `Peserta Contoh ${i + 1}`, wa: '', status, hadir: i < 3, finish: i === 1 ? '11.42' : '', barang: i % 2 ? 'L ×1' : '' })),
};

const info = (teks = '') => { $('#info').hidden = !teks; $('#info').textContent = teks; };

// Baris paling atas. Pembaca layar hanya diberi tahu saat keadaannya berubah, bukan setiap jamnya diperbarui.
let menjawab, terbaca = 0; // apakah Spreadsheet menjawab, dan kapan datanya terakhir diterima
function sambungan(ya, kapan = terbaca) {
  menjawab = ya;
  terbaca = kapan;
  const { tanda, teks, ket } = tandaSambungan({ skrip: SKRIP, menjawab, jam: terbaca && jam(new Date(terbaca)) });
  if ($('#sambung').dataset.tanda !== tanda) { $('#sambung').dataset.tanda = tanda; $('#sambung-teks').textContent = teks; }
  $('#sambung-ket').textContent = ket;
}
// Sebelum PIN diisi: cukup dibaca seperti halaman lain membacanya.
const cekSambungan = () => {
  const awal = terbaca;
  return ambilIsi(alamatIsi()).then(() => sambungan(true, Date.now()), () => { if (terbaca === awal) sambungan(false); }); // sudah masuk selagi menunggu: abaikan
};

function gambar() {
  const semua = denganAntrean(peserta, antre), n = hitungHadir(semua), hasil = saring(semua, $('#cari').value, pilah, tahap), finish = tahap === 'finish';
  $('#hadir').textContent = n[tahap];
  $('#dari').textContent = finish ? `dari ${n.hadir} yang berangkat sudah finish` : `dari ${n.semua} peserta sudah hadir`;
  $('#pilah-belum').textContent = finish ? 'Belum finish' : 'Belum hadir';
  $$('.absen__tahap button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.tahap === tahap)));
  $('#daftar').innerHTML = hasil.slice(0, TAMPIL).map(p => `<li><div><b>${esc(p.nama)}</b>
    <small>${esc(p.kode)}${p.wa ? ` · WA …${esc(p.wa)}` : ''}</small>
    ${p.barang ? `<small>Pesanan: ${esc(p.barang)}</small>` : ''}
    ${p.status && kecil(p.status) !== 'lunas' ? `<small><em>Pembayaran: ${esc(kecil(p.status))}</em></small>` : ''}
    ${p.tunggu ? `<small><em>${macet ? 'Menunggu sinyal, dikirim otomatis' : 'Menyimpan…'}</em></small>` : ''}
    <button type="button" data-kontak="${esc(p.kode)}" aria-label="Kontak darurat ${esc(p.nama)}">Kontak darurat</button></div>
    <button type="button" data-kode="${esc(p.kode)}" aria-pressed="${!!p[tahap]}" aria-label="${finish ? 'Finish' : 'Hadir'}: ${esc(p.nama)}">${finish ? (p.finish ? `${esc(p.finish)} ✓` : 'Finish') : p.hadir ? 'Hadir ✓' : 'Hadir'}</button></li>`).join('');
  const sisa = hasil.length - TAMPIL;
  const kosong = !peserta.length ? 'Belum ada pendaftar.'
    : finish && !n.hadir ? 'Belum ada yang ditandai hadir.'
    : finish && pilah === 'belum' && !$('#cari').value ? 'Semua sudah finish.' : 'Tidak ada yang cocok.';
  $('#sisa').hidden = hasil.length > 0 && sisa <= 0;
  $('#sisa').textContent = hasil.length ? `${sisa} nama lagi. Ketik nama untuk mencari.` : kosong;
}

function pasang(d, t = Date.now()) {
  isiDaftar = d;
  dimuat = t;
  peserta = d.peserta;
  acara = d.pilih;
  const s = $('#acara');
  s.hidden = d.acara.length < 2;
  s.innerHTML = d.acara.map(a => `<option value="${esc(a.id)}">${esc(a.nama)}</option>`).join('');
  s.value = acara;
  $('#masuk').hidden = true;
  $('#isi').hidden = false;
  gambar();
}

const simpanAntre = () => simpan(KUNCI_ANTRE, Object.keys(antre).length ? JSON.stringify(antre) : '');
// Tanda yang sudah pasti masuk ke daftar, jadi tidak lagi ditulis "menunggu".
const catat = tanda => { peserta = denganAntrean(peserta, tanda).map(({ tunggu, ...p }) => p); };

// Kirim tandanya satu per satu. Tanpa sinyal, tandanya tetap di antrean dan dicoba lagi nanti.
async function kirimAntre() {
  if (mengirim || !SKRIP || !pin) return;
  mengirim = true;
  try {
    for (let kunci; (kunci = Object.keys(antre)[0]);) {
      const isi = antre[kunci], [jenis, kode] = kunci.split(' ');
      let masuk = true;
      try { await kirim(SKRIP, { pin, tiket: ambil(KUNCI_TIKET), [jenis]: kode, ya: !!isi, jam: isi }); macet = false; sambungan(true); } catch (e) {
        sambungan(!!e.tampil);
        if (!e.tampil) { macet = true; gambar(); break; }
        masuk = false;
        info(e.message);
      }
      if (masuk && antre[kunci] !== isi) continue; // diubah lagi selagi dikirim: kirim yang terbaru
      if (masuk) catat({ [kunci]: isi });
      delete antre[kunci];
      simpanDaftar(lokal, { ...isiDaftar, peserta }, dimuat); // yang sudah terkirim tetap terlihat kalau dibuka lagi tanpa sinyal
      simpanAntre();
      gambar();
    }
  } finally { mengirim = false; }
  if (basi && !macet) muat(true); // sinyal sudah kembali: ambil daftar terbaru
}

async function muat(diam = false) {
  if (!SKRIP) { pasang(CONTOH); info('Nama di bawah ini karangan, dan tandanya tidak tersimpan.'); return; }
  if (!diam) info('Memuat daftar peserta…');
  try {
    const awal = ubahan, d = await kirim(SKRIP, { pin, tiket: ambil(KUNCI_TIKET), acara });
    sambungan(true);
    if (diam && awal !== ubahan) return; // ada tanda baru selagi dimuat: daftar ini sudah ketinggalan
    simpan(KUNCI_PIN, pin); simpan(KUNCI_TIKET, d.tiket);
    $('#keluar').hidden = false;
    if (!diam || basi) info();
    basi = false;
    pasang(d);
    sambungan(true, dimuat);
    simpanDaftar(lokal, d, dimuat);
    kirimAntre();
  } catch (e) {
    sambungan(!!e.tampil);
    if (!e.tampil && diam) return; // sinyal hilang sebentar: daftar yang ada tetap dipakai
    const lama = !e.tampil && ambil(KUNCI_PIN) === pin && ambilDaftar(lokal);
    if (lama) {
      basi = true;
      $('#keluar').hidden = false;
      info('Tidak ada sinyal. Kamu tetap bisa menandai peserta.');
      sambungan(false, lama.t);
      pasang(lama.d, lama.t);
      return;
    }
    if (e.tampil) { pin = ''; simpan(KUNCI_PIN, ''); hapusDaftar(lokal); $('#isi').hidden = true; } else $('#pin').value = pin;
    info(e.tampil ? e.message : 'Belum bisa dimuat. Periksa sinyal, lalu tekan Masuk lagi.');
    $('#masuk').hidden = !$('#isi').hidden;
    if (!$('#masuk').hidden) $('#pin').focus();
  }
}

$('#masuk').addEventListener('submit', async e => {
  e.preventDefault();
  const b = $('#masuk button');
  pin = $('#pin').value.trim();
  b.disabled = true;
  await muat();
  b.disabled = false;
});
$('#keluar').addEventListener('click', () => {
  if (Object.keys(antre).length && !confirm('Ada tanda yang belum terkirim dan akan hilang. Tetap keluar?')) return;
  [KUNCI_PIN, KUNCI_ANTRE, KUNCI_TIKET, KUNCI_TAHAP].forEach(k => simpan(k, ''));
  hapusDaftar(lokal);
  location.reload();
});
$('#cari').addEventListener('input', gambar);
$('#acara').addEventListener('change', e => { acara = e.target.value; muat(); });
$('.absen__pilah').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  pilah = b.dataset.pilah;
  $$('.absen__pilah button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  gambar();
});
$('.absen__tahap').addEventListener('click', e => {
  const b = e.target.closest('button');
  if (!b) return;
  tahap = b.dataset.tahap;
  simpan(KUNCI_TAHAP, tahap);
  gambar();
});

// Kontak darurat tidak ikut di daftar dan tidak disimpan di HP; diambil satu per satu saat tombolnya ditekan.
const nomor = v => (/^62\d{8,13}$/.test(v) ? `<a href="tel:+${v}">Telepon +${v}</a><a href="https://wa.me/${v}" target="_blank" rel="noopener">WhatsApp</a>` : '');
async function bukaKontak(kode) {
  const p = peserta.find(x => x.kode === kode), kotak = $('#kontak-isi');
  $('#kontak-nama').textContent = p.nama;
  kotak.innerHTML = '<p role="status">Mengambil kontak…</p>';
  $('#kontak').showModal();
  try {
    const d = SKRIP ? await kirim(SKRIP, { pin, tiket: ambil(KUNCI_TIKET), kontak: kode }) : { kontak: [['Kontak darurat', 'Contoh. Di sini tampil nama, nomor, dan hubungannya.']] };
    if ($('#kontak-nama').textContent !== p.nama) return;
    kotak.innerHTML = [...d.kontak, ...(d.wa ? [['Nomor peserta', d.wa]] : [])].map(([j, v]) => `<p><small>${esc(j.charAt(0).toUpperCase() + j.slice(1))}</small>${nomor(v) || `<b>${esc(v)}</b>`}</p>`).join('') || '<p>Peserta ini tidak mengisi kontak darurat.</p>';
  } catch (e) { kotak.innerHTML = `<p>${e.tampil ? esc(e.message) : 'Belum bisa diambil karena tidak ada sinyal. Coba lagi, atau hubungi panitia yang memegang Spreadsheet.'}</p>`; }
}
$('#kontak-tutup').addEventListener('click', () => $('#kontak').close());
$('#kontak').addEventListener('close', () => { $('#kontak-isi').textContent = ''; });

$('#daftar').addEventListener('click', e => {
  const k = e.target.closest('[data-kontak]');
  if (k) { bukaKontak(k.dataset.kontak); return; }
  const b = e.target.closest('[data-kode]');
  if (!b) return;
  const { kode } = b.dataset, p = denganAntrean(peserta, antre).find(x => x.kode === kode);
  if (p[tahap] && !confirm(`Batalkan tanda ${tahap} ${p.nama}?`)) return;
  const tanda = { [`${tahap} ${kode}`]: p[tahap] ? '' : tahap === 'finish' ? jam() : 'ya' };
  if (SKRIP) {
    if (tahap === 'hadir' && p.hadir) delete antre['finish ' + kode]; // batal hadir juga membatalkan finish
    Object.assign(antre, tanda); ubahan++; simpanAntre();
  } else catat(tanda);
  gambar();
  $(`[data-kode="${kode}"]`)?.focus({ preventScroll: true });
  kirimAntre();
});

// Beberapa panitia bisa mengabsen bersamaan: ambil daftar terbaru tiap menit dan saat halaman dibuka lagi.
const segarkan = () => {
  if (document.hidden || mengirim) return;
  if (pin && !$('#isi').hidden) muat(true); else if (menjawab === false) cekSambungan();
};
if (SKRIP) {
  setInterval(segarkan, 60000);
  document.addEventListener('visibilitychange', segarkan);
  addEventListener('online', () => { macet = false; if (Object.keys(antre).length) kirimAntre(); else segarkan(); });
}

sambungan();
if (SKRIP && !pin) { $('#masuk').hidden = false; $('#pin').focus(); cekSambungan(); } else muat();

// Supaya halaman ini tetap terbuka saat tidak ada sinyal (sw-panitia.js). Tidak berlaku untuk halaman lain.
try { navigator.serviceWorker?.register('sw-panitia.js', { scope: 'panitia.html' }).catch(() => {}); } catch { /* browser melarangnya, mis. di dalam pratinjau */ }

// Layar oranye dari beranda membuka ke bawah, sama seperti halaman lain. Kembali ke beranda juga lewat layar yang sama.
const akar = document.documentElement, tirai = $('.wipe'), tenang = matchMedia('(prefers-reduced-motion: reduce)').matches;
const geser = (dari, ke, duration) => {
  const o = { duration, easing: 'cubic-bezier(.87, 0, .13, 1)', fill: 'forwards' };
  tirai.firstElementChild.animate([{ transform: `translateY(${-dari}%)` }, { transform: `translateY(${-ke}%)` }], o);
  return tirai.animate([{ transform: `translateY(${dari}%)` }, { transform: `translateY(${ke}%)` }], o).finished;
};
const bersihkan = () => { tirai.classList.remove('jalan'); [tirai, tirai.firstElementChild].forEach(x => x.getAnimations().forEach(a => a.cancel())); };
if (akar.classList.contains('from-wipe')) {
  jedaTirai().then(async () => {
    tirai.classList.add('jalan');
    akar.classList.remove('from-wipe');
    if (!tenang) await geser(0, 100, 800);
    bersihkan();
  });
}
$('.nav__logo').addEventListener('click', async e => {
  if (tenang || e.metaKey || e.ctrlKey || e.shiftKey || tirai.classList.contains('jalan')) return;
  e.preventDefault();
  const { href } = e.currentTarget;
  sesi.setItem('wipe', Date.now());
  akar.style.setProperty('--w', '0ms'); akar.style.setProperty('--ke', '"Sumedang Walkers"');
  tirai.classList.add('jalan');
  await geser(-100, 0, 600);
  location.href = href;
});
addEventListener('pageshow', e => { if (e.persisted) { bersihkan(); sesi.removeItem('wipe'); } });

// Android menawarkan pemasangan lewat acara ini. Di iPhone: tombol Bagikan > Tambah ke Layar Utama.
let tawaran;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); tawaran = e; $('#pasang').hidden = false; });
$('#pasang button').addEventListener('click', () => { $('#pasang').hidden = true; tawaran?.prompt(); });
