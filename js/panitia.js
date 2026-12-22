// Halaman absen panitia. PIN-nya diperiksa oleh skrip Spreadsheet. Yang disimpan di HP hanya PIN itu
// dan tanda hadir yang belum terkirim karena sinyal hilang, bukan data peserta.
import { SCRIPT_URL } from './config.js';
import { alamatSkrip } from './store.js';
import { kirim } from './kirim.js';
import { saring, hitungHadir, denganAntrean } from './absen.js';
import { $, $$, esc } from './ui.js';

const TAMPIL = 60, KUNCI_PIN = 'sw-pin', KUNCI_ANTRE = 'sw-absen', KUNCI_TIKET = 'sw-tiket';
const ambil = k => { try { return localStorage.getItem(k) || ''; } catch { return ''; } };
const simpan = (k, v) => { try { if (v) localStorage.setItem(k, v); else localStorage.removeItem(k); } catch { /* penyimpanan diblokir */ } };
const tujuan = alamatSkrip(SCRIPT_URL);
let pin = ambil(KUNCI_PIN), peserta = [], antre = {}, pilah = '', acara = '', mengirim = false, macet = false, ubahan = 0;
try { antre = JSON.parse(ambil(KUNCI_ANTRE) || '{}'); } catch { /* isinya rusak: mulai kosong */ }

// Selama Spreadsheet belum dipasang, yang tampil nama karangan supaya panitia bisa melihat cara kerjanya.
const CONTOH = {
  acara: [{ id: 'contoh', nama: 'Acara contoh' }], pilih: 'contoh',
  peserta: ['Lunas', 'Lunas', 'Belum dicek', 'Lunas', 'Ditolak', 'Lunas'].map((status, i) => ({ kode: `SW-CNT${i + 2}A`, nama: `Peserta Contoh ${i + 1}`, wa: String(1111 * (i + 1)), status, hadir: i === 1, barang: i % 2 ? 'L ×1' : '' })),
};

const info = (teks = '') => { $('#info').hidden = !teks; $('#info').textContent = teks; };

function gambar() {
  const semua = denganAntrean(peserta, antre), { hadir, semua: jumlah } = hitungHadir(semua), hasil = saring(semua, $('#cari').value, pilah);
  $('#hadir').textContent = hadir;
  $('#dari').textContent = `dari ${jumlah} peserta sudah hadir`;
  $('#daftar').innerHTML = hasil.slice(0, TAMPIL).map(p => `<li><div><b>${esc(p.nama)}</b>
    <small>${esc(p.kode)}${p.wa ? ` · WA …${esc(p.wa)}` : ''}</small>
    ${p.barang ? `<small>Pesanan: ${esc(p.barang)}</small>` : ''}
    ${p.status && p.status.toLowerCase() !== 'lunas' ? `<small><em>Pembayaran: ${esc(p.status.toLowerCase())}</em></small>` : ''}
    ${p.tunggu ? `<small><em>${macet ? 'Menunggu sinyal, dikirim otomatis' : 'Menyimpan…'}</em></small>` : ''}</div>
    <button type="button" data-kode="${esc(p.kode)}" aria-pressed="${p.hadir}" aria-label="Hadir: ${esc(p.nama)}">${p.hadir ? 'Hadir ✓' : 'Hadir'}</button></li>`).join('');
  const sisa = hasil.length - TAMPIL;
  $('#sisa').hidden = hasil.length > 0 && sisa <= 0;
  $('#sisa').textContent = !hasil.length ? (peserta.length ? 'Tidak ada yang cocok.' : 'Belum ada pendaftar.') : `${sisa} nama lagi. Ketik nama untuk mencari.`;
}

function pasang(d) {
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

// Kirim tanda hadir satu per satu. Tanpa sinyal, tandanya tetap di antrean dan dicoba lagi nanti.
async function kirimAntre() {
  if (mengirim || !tujuan || !pin) return;
  mengirim = true;
  try {
    for (let kode; (kode = Object.keys(antre)[0]);) {
      const ya = antre[kode];
      let masuk = true;
      try { await kirim(tujuan, { pin, tiket: ambil(KUNCI_TIKET), hadir: kode, ya }); macet = false; } catch (e) {
        if (!e.tampil) { macet = true; gambar(); break; }
        masuk = false;
        info(e.message);
      }
      if (masuk && antre[kode] !== ya) continue; // diubah lagi selagi dikirim: kirim yang terbaru
      delete antre[kode];
      simpanAntre();
      const p = peserta.find(x => x.kode === kode);
      if (p && masuk) p.hadir = ya;
      gambar();
    }
  } finally { mengirim = false; }
}

async function muat(diam = false) {
  if (!tujuan) { pasang(CONTOH); info('Ini contoh. Halaman belum disambungkan ke Spreadsheet, jadi namanya karangan dan tandanya tidak tersimpan.'); return; }
  if (!diam) info('Memuat daftar peserta…');
  try {
    const awal = ubahan, d = await kirim(tujuan, { pin, tiket: ambil(KUNCI_TIKET), acara });
    if (diam && awal !== ubahan) return; // ada tanda baru selagi dimuat: daftar ini sudah ketinggalan
    simpan(KUNCI_PIN, pin); simpan(KUNCI_TIKET, d.tiket);
    $('#keluar').hidden = false;
    if (!diam) info();
    pasang(d);
    kirimAntre();
  } catch (e) {
    if (!e.tampil && diam) return; // sinyal hilang sebentar: daftar yang ada tetap dipakai
    if (e.tampil) { pin = ''; simpan(KUNCI_PIN, ''); $('#isi').hidden = true; } else $('#pin').value = pin;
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
  if (Object.keys(antre).length && !confirm('Ada tanda hadir yang belum terkirim dan akan hilang. Tetap keluar?')) return;
  simpan(KUNCI_PIN, ''); simpan(KUNCI_ANTRE, ''); simpan(KUNCI_TIKET, '');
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
$('#daftar').addEventListener('click', e => {
  const b = e.target.closest('[data-kode]');
  if (!b) return;
  const { kode } = b.dataset, p = denganAntrean(peserta, antre).find(x => x.kode === kode);
  if (p.hadir && !confirm(`Batalkan tanda hadir ${p.nama}?`)) return;
  if (tujuan) { antre[kode] = !p.hadir; ubahan++; simpanAntre(); } else p.hadir = peserta.find(x => x.kode === kode).hadir = !p.hadir;
  gambar();
  $(`[data-kode="${kode}"]`)?.focus({ preventScroll: true });
  kirimAntre();
});

// Beberapa panitia bisa mengabsen bersamaan: ambil daftar terbaru tiap menit dan saat halaman dibuka lagi.
const segarkan = () => { if (!document.hidden && pin && !$('#isi').hidden && !mengirim) muat(true); };
if (tujuan) {
  setInterval(segarkan, 60000);
  document.addEventListener('visibilitychange', segarkan);
  addEventListener('online', kirimAntre);
}

if (tujuan && !pin) { $('#masuk').hidden = false; $('#pin').focus(); } else muat();
