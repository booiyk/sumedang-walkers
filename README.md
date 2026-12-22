# Website Sumedang Walkers

Website komunitas jalan kaki Sumedang Walkers: beranda beranimasi, halaman detail acara, dan pendaftaran acara via WhatsApp. Isi website (jadwal, foto, nomor WA) diatur admin lewat **Google Sheet**.

- `index.html`: beranda (pembuka, daftar acara, jalan Sabtu, dokumentasi, gabung)
- `acara.html?id=<id-acara>`: detail acara + form daftar

---

## Panduan admin

### 1. Siapkan Google Sheet (sekali saja)

1. Buat Google Sheet baru, lalu buat **3 tab** dengan nama persis: `Acara`, `Dokumentasi`, `Pengaturan`.
2. Isi baris pertama tiap tab dengan judul kolom seperti di folder `sheet-template/`. Cara paling cepat: di tiap tab buka **File → Impor → Upload**, pilih file CSV yang sesuai, lalu pilih "Ganti sheet saat ini".
3. Klik **Bagikan** → "Umum: Siapa saja yang memiliki link" → **Pelihat** (Viewer).
4. Salin ID Sheet, yaitu bagian link di antara `/d/` dan `/edit`, lalu tempel ke `js/config.js`:
   ```js
   export const SHEET_ID = '1AbCdEf...';
   ```
   (Ini satu-satunya bagian yang perlu diubah di kode. Setelah itu upload ulang website.)

### 2. Mengubah jadwal acara (tab `Acara`)

| Kolom | Isi |
|---|---|
| `id` | Kode unik acara, huruf kecil tanpa spasi, mis. `night-walk-fest-2027`. Jadi alamat halamannya: `acara.html?id=night-walk-fest-2027`. **Jangan diubah** setelah link acara dibagikan. |
| `nama` | Nama acara |
| `tanggal` | `2027-08-21` atau `21/08/2027` |
| `jam` | mis. `18.00` |
| `jarak` | mis. `5K` |
| `titik_kumpul` | Nama tempat |
| `link_maps` | Link Google Maps (boleh kosong; kalau kosong, website mencari nama tempat otomatis) |
| `biaya` | mis. `Gratis` atau `Rp50.000` |
| `ada_kaos` | `ya` / `tidak`. Kalau `ya`, form akan menanyakan ukuran kaos |
| `status` | `Buka` (bisa daftar), `Penuh` (tampil, tidak bisa daftar), `Tutup` (disembunyikan) |
| `foto` | Link foto Google Drive |
| `ajakan` | Kalimat besar di halaman acara |
| `deskripsi` | Penjelasan acara |
| `wa_admin` | Nomor WA khusus acara ini (boleh kosong, nanti memakai nomor utama) |
| `koordinat` | Letak titik kumpul untuk peta, mis. `-6.8597, 107.92074`. Caranya: di Google Maps tekan lama lokasinya, lalu salin angkanya. Boleh kosong kalau `titik_kumpul` memuat "Alun-alun Sumedang", "Gedung Negara", "0 KM Sumedang", atau "IPDN", karena sudah dikenal otomatis |
| `kuota` | mis. `500 peserta` |
| `titik_rute` | Titik-titik rute berurutan dari start sampai finish, satu per baris (Alt+Enter): `Nama titik: -6.85611, 107.91749`. Garis rutenya dicarikan otomatis lewat jalan. Baris berisi koordinat saja (tanpa nama) hanya membelokkan garis dan tidak tampil sebagai titik. Boleh kosong: peta hanya menampilkan titik kumpul |
| `susunan_acara` | Satu kegiatan per baris (Alt+Enter di dalam sel) atau dipisah `\|`, diawali jam: `05.30 Registrasi ulang` |
| `fasilitas` | Yang didapat peserta, satu per baris atau dipisah `\|` |
| `bawaan` | Yang perlu dibawa peserta, satu per baris atau dipisah `\|` |
| `info_tambahan` | Catatan penting lain, satu per baris |

Kolom yang kosong tidak ditampilkan. Perkiraan langkah dan waktu dihitung otomatis dari `jarak` (1 langkah = 75 cm, 5 km/jam).

**Peta** tersedia untuk pusat kota Sumedang, Jatinangor–Tanjungsari, dan koridor Sumedang–Bandung (jalan utama saja). Di luar itu halaman hanya menampilkan tombol ke Google Maps.

**Kalau garis rute lewat jalan yang salah**, tambahkan satu baris koordinat tanpa nama di jalan yang benar, di antara dua titik yang bermasalah. Jarak KM tiap titik dihitung dari garis rute itu, jadi tetap cocokkan dengan hasil survei panitia.

Acara yang tanggalnya sudah lewat otomatis hilang dari daftar. Perubahan di Sheet muncul di website dalam beberapa menit.

### 3. Foto dokumentasi (tab `Dokumentasi`)

1. Upload foto ke satu folder Google Drive.
2. Bagikan folder itu: "Siapa saja yang memiliki link" → Pelihat.
3. Untuk tiap foto: klik kanan → **Bagikan → Salin link**, lalu tempel di kolom `foto`.
4. `keterangan` = teks di bawah foto, `urutan` = angka urutan tampil (1 paling awal).

> Kalau foto tidak muncul, hampir selalu karena pengaturan berbagi foto/folder belum "Siapa saja yang memiliki link".

### 4. Pengaturan umum (tab `Pengaturan`)

| kunci | nilai |
|---|---|
| `wa_admin_utama` | Nomor WA penerima pendaftaran, mis. `081234567890` |
| `link_grup_wa` | Link undangan grup WhatsApp |
| `link_instagram` | Link Instagram |
| `sabtu_jam`, `sabtu_titik_kumpul`, `sabtu_link_maps` | Info jalan rutin Sabtu pagi |
| `judul_pembuka` | Judul besar di layar pembuka |
| `foto_pembuka` | 1–6 link foto Drive, dipisah koma. Foto berganti cepat dan otomatis diwarnai hitam-oranye; pilih foto yang gelap-terangnya jelas dan ada orangnya |

### 5. Cara kerja pendaftaran

Pengunjung mengisi form → tekan **Daftar via WhatsApp** → WhatsApp terbuka dengan pesan pendaftaran yang sudah terisi ke nomor admin → pengunjung menekan Kirim. Website **tidak menyimpan** data peserta; rekap dilakukan dari chat WhatsApp.

---

## Yang masih perlu diganti (aset sementara)

- `assets/img/logo.svg`: **logo sementara**. Ganti dengan file logo asli (SVG, atau PNG transparan bernama `logo.png`, lalu ubah `logo.svg` → `logo.png` di `index.html` dan `acara.html`).
- `assets/demo/*.jpg`: **foto demo dari Unsplash**, bukan foto kegiatan Sumedang Walkers (daftar sumbernya di `assets/demo/SUMBER.md`). Ganti dengan foto asli lewat Sheet sebelum website dibuka untuk umum.
- `assets/img/og.jpg`: gambar pratinjau saat link dibagikan di WA/IG (1200×630).
- `js/fallback.js`: **data contoh** (tanggal, nomor WA, dan acara di dalamnya hanya contoh). Dipakai kalau Sheet belum diatur atau gagal dimuat. Sesekali salin isi Sheet terbaru ke sini.

## Online-kan di Netlify (gratis)

1. Buka app.netlify.com → daftar/masuk.
2. **Add new site → Deploy manually**, lalu seret folder `sumedang-walkers` ini ke halaman itu.
3. Website langsung online di alamat `nama-acak.netlify.app` (bisa diganti di Site settings, mis. `sumedangwalkers.netlify.app`). Domain sendiri bisa ditambahkan di **Domain management**.

## Untuk pengembang

- Tanpa proses build. Jalankan lokal: `python3 -m http.server` lalu buka `http://localhost:8000` (harus lewat server, bukan klik ganda file, karena memakai ES modules).
- Tes logika: `npm test` (Node 18+).
- Animasi: GSAP 3.15 + ScrollTrigger + Lenis 1.3 (di `vendor/`). Pengunjung dengan pengaturan "kurangi gerakan" mendapat versi tanpa animasi besar.
- `js/fit.js` membuat judul selebar layar, `js/montage.js` mewarnai dan mengganti foto pembuka, `js/anim.js` berisi semua animasi (gerakan yang mengikuti gulir memakai ViewTimeline, dengan cadangan ScrollTrigger untuk browser lama).
- `js/rute.js` mencari rute lewat jalan dari titik-titik di kolom `titik_rute`.
- `js/peta.js` menggambar peta dari `assets/peta/*.js` (jalan, sungai, taman). Data © OpenStreetMap contributors dan Overture Maps Foundation, lisensi ODbL; tulisan sumber di peta wajib dipertahankan.
- Suhu di halaman acara dari Open-Meteo (gratis, tanpa kunci); kalau gagal, kolom suhu disembunyikan.
- Font: Archivo (variable) dan Inter, disimpan lokal di `assets/fonts/` (lisensi OFL).
