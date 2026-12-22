// Halaman absen panitia: mencatat yang hadir dan yang finish. PIN-nya diperiksa oleh skrip Spreadsheet.
// Yang disimpan di HP: PIN, tanda yang belum terkirim, dan daftar terakhir (berlaku sehari, dihapus lewat tombol Keluar).
import { SCRIPT_URL } from './config.js';
import { alamatSkrip } from './store.js';
import { kirim } from './kirim.js';
import { saring, hitungHadir, denganAntrean, simpanDaftar, ambilDaftar, hapusDaftar } from './absen.js';
import { jamJakarta } from './data.js';
import { $, $$, esc } from './ui.js';

const TAMPIL = 60, KUNCI_PIN = 'sw-pin', KUNCI_ANTRE = 'sw-absen', KUNCI_TIKET = 'sw-tiket', KUNCI_TAHAP = 'sw-tahap';
const ambil = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
const simpan = (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch { /* penyimpanan diblokir */ } };
const tujuan = alamatSkrip(SCRIPT_URL);
let pin = ambil(KUNCI_PIN), peserta = [], antre = {}, pilah = '', acara = '', mengirim = false, macet = false, ubahan = 0, isiDaftar, dimuat, basi = false, tahap = ambil(KUNCI_TAHAP) === 'finish' ? 'finish' : 'hadir';
const toko = (() => { try { return localStorage; } catch { return null; } })();
try { antre = JSON.parse(ambil(KUNCI_ANTRE) || '{}'); } catch { /* isinya rusak: mulai kosong */ }

// Selama Spreadsheet belum dipasang, yang tampil nama karangan supaya panitia bisa melihat cara kerjanya.
const CONTOH = {
  acara: [{ id: 'contoh', nama: 'Acara contoh' }], pilih: 'contoh',
  peserta: ['Lunas', 'Lunas', 'Belum dicek', 'Lunas', 'Ditolak', 'Lunas'].map((status, i) => ({ kode: `SW-CNT${i + 2}A`, nama: `Peserta Contoh ${i + 1}`, wa: String(1111 * (i + 1)), status, hadir: i < 3, finish: i === 1 ? '11.42' : '', barang: i % 2 ? 'L ×1' : '' })),
};

const info = (teks = '') => { $('#info').hidden = !teks; $('#info').textContent = teks; };

function gambar() {
  const semua = denganAntrean(peserta, antre), n = hitungHadir(semua), hasil = saring(semua, $('#cari').value, pilah, tahap), finish = tahap === 'finish';
  $('#hadir').textContent = n[tahap];
  $('#dari').textContent = finish ? `dari ${n.hadir} yang berangkat sudah finish` : `dari ${n.semua} peserta sudah hadir`;
  $('#pilah-belum').textContent = finish ? 'Belum finish' : 'Belum hadir';
  $$('.absen__tahap button').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.tahap === tahap)));
  $('#daftar').innerHTML = hasil.slice(0, TAMPIL).map(p => `<li><div><b>${esc(p.nama)}</b>
    <small>${esc(p.kode)}${p.wa ? ` · WA …${esc(p.wa)}` : ''}</small>
    ${p.barang ? `<small>Pesanan: ${esc(p.barang)}</small>` : ''}
    ${p.status && p.status.toLowerCase() !== 'lunas' ? `<small><em>Pembayaran: ${esc(p.status.toLowerCase())}</em></small>` : ''}
    ${p.tunggu ? `<small><em>${macet ? 'Menunggu sinyal, dikirim otomatis' : 'Menyimpan…'}</em></small>` : ''}
    <button type="button" data-kontak="${esc(p.kode)}" aria-label="Kontak darurat ${esc(p.nama)}">Kontak darurat</button></div>
    <button type="button" data-kode="${esc(p.kode)}" aria-pressed="${!!p[tahap]}" aria-label="${finish ? 'Finish' : 'Hadir'}: ${esc(p.nama)}">${finish ? (p.finish ? `${esc(p.finish)} ✓` : 'Finish') : p.hadir ? 'Hadir ✓' : 'Hadir'}</button></li>`).join('');
  const sisa = hasil.length - TAMPIL;
  $('#sisa').hidden = hasil.length > 0 && sisa <= 0;
  $('#sisa').textContent = !hasil.length ? (!peserta.length ? 'Belum ada pendaftar.' : finish && !n.hadir ? 'Belum ada yang ditandai hadir.' : finish && pilah === 'belum' && !$('#cari').value ? 'Semua sudah finish.' : 'Tidak ada yang cocok.') : `${sisa} nama lagi. Ketik nama untuk mencari.`;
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

// Kirim tandanya satu per satu. Tanpa sinyal, tandanya tetap di antrean dan dicoba lagi nanti.
async function kirimAntre() {
  if (mengirim || !tujuan || !pin) return;
  mengirim = true;
  try {
    for (let kunci; (kunci = Object.keys(antre)[0]);) {
      const isi = antre[kunci], [jenis, kode] = kunci.split(' ');
      let masuk = true;
      try { await kirim(tujuan, { pin, tiket: ambil(KUNCI_TIKET), [jenis]: kode, ya: !!isi, jam: isi }); macet = false; } catch (e) {
        if (!e.tampil) { macet = true; gambar(); break; }
        masuk = false;
        info(e.message);
      }
      if (masuk && antre[kunci] !== isi) continue; // diubah lagi selagi dikirim: kirim yang terbaru
      if (masuk) peserta = denganAntrean(peserta, { [kunci]: isi }).map(({ tunggu, ...p }) => p);
      delete antre[kunci];
      simpanDaftar(toko, { ...isiDaftar, peserta }, dimuat); // yang sudah terkirim tetap terlihat kalau dibuka lagi tanpa sinyal
      simpanAntre();
      gambar();
    }
  } finally { mengirim = false; }
  if (basi && !macet) muat(true); // sinyal sudah kembali: ambil daftar terbaru
}

async function muat(diam = false) {
  if (!tujuan) { pasang(CONTOH); info('Ini contoh. Halaman belum disambungkan ke Spreadsheet, jadi namanya karangan dan tandanya tidak tersimpan.'); return; }
  if (!diam) info('Memuat daftar peserta…');
  try {
    const awal = ubahan, d = await kirim(tujuan, { pin, tiket: ambil(KUNCI_TIKET), acara });
    if (diam && awal !== ubahan) return; // ada tanda baru selagi dimuat: daftar ini sudah ketinggalan
    simpan(KUNCI_PIN, pin); simpan(KUNCI_TIKET, d.tiket);
    $('#keluar').hidden = false;
    if (!diam || basi) info();
    basi = false;
    pasang(d);
    simpanDaftar(toko, d, dimuat);
    kirimAntre();
  } catch (e) {
    if (!e.tampil && diam) return; // sinyal hilang sebentar: daftar yang ada tetap dipakai
    const lama = !e.tampil && ambil(KUNCI_PIN) === pin && ambilDaftar(toko);
    if (lama) {
      basi = true;
      $('#keluar').hidden = false;
      info(`Tidak ada sinyal. Ini daftar terakhir, dari jam ${jamJakarta(new Date(lama.t)).replace(':', '.')}. Kamu tetap bisa menandai peserta.`);
      pasang(lama.d, lama.t);
      return;
    }
    if (e.tampil) { pin = ''; simpan(KUNCI_PIN, ''); hapusDaftar(toko); $('#isi').hidden = true; } else $('#pin').value = pin;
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
  simpan(KUNCI_PIN, ''); simpan(KUNCI_ANTRE, ''); simpan(KUNCI_TIKET, ''); simpan(KUNCI_TAHAP, ''); hapusDaftar(toko);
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
    const d = tujuan ? await kirim(tujuan, { pin, tiket: ambil(KUNCI_TIKET), kontak: kode }) : { kontak: [['Kontak darurat', 'Contoh. Di sini tampil nama, nomor, dan hubungannya.']] };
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
  const baru = { [`${tahap} ${kode}`]: p[tahap] ? '' : tahap === 'finish' ? jamJakarta().replace(':', '.') : 'ya' };
  if (tujuan) {
    if (tahap === 'hadir' && p.hadir) delete antre['finish ' + kode]; // batal hadir juga membatalkan finish
    Object.assign(antre, baru); ubahan++; simpanAntre();
  } else peserta = denganAntrean(peserta, baru).map(({ tunggu, ...x }) => x);
  gambar();
  $(`[data-kode="${kode}"]`)?.focus({ preventScroll: true });
  kirimAntre();
});

// Beberapa panitia bisa mengabsen bersamaan: ambil daftar terbaru tiap menit dan saat halaman dibuka lagi.
const segarkan = () => { if (!document.hidden && pin && !$('#isi').hidden && !mengirim) muat(true); };
if (tujuan) {
  setInterval(segarkan, 60000);
  document.addEventListener('visibilitychange', segarkan);
  addEventListener('online', () => { macet = false; if (Object.keys(antre).length) kirimAntre(); else segarkan(); });
}

if (tujuan && !pin) { $('#masuk').hidden = false; $('#pin').focus(); } else muat();

// Supaya halaman ini tetap terbuka saat tidak ada sinyal (sw-panitia.js). Tidak berlaku untuk halaman lain.
try { navigator.serviceWorker?.register('sw-panitia.js', { scope: 'panitia.html' }).catch(() => {}); } catch { /* browser melarangnya, mis. di dalam pratinjau */ }
