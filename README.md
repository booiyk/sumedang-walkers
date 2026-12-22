# Website Sumedang Walkers

Website komunitas jalan kaki Sumedang Walkers: beranda beranimasi, halaman detail acara, dan pendaftaran acara via WhatsApp. Isi website (jadwal, foto, nomor WA) diatur admin lewat **Google Sheet**.

- `index.html`: beranda (pembuka, tentang, daftar acara, dokumentasi, tanya jawab, jalan Sabtu, gabung)
- `acara.html?id=<id-acara>`: detail acara + form daftar
- `acara-<id-acara>.html`: halaman yang sama, dibuat otomatis per acara supaya link yang dibagikan di WhatsApp memuat nama acaranya
- `acara-jalan-sabtu.html`: halaman jalan Sabtu (peta, rute, bawaan)

---

## Panduan admin

### 1. Siapkan Google Sheet (sekali saja)

1. Unggah `sheet-template/Sheet Admin Sumedang Walkers.xlsx` ke Google Drive, lalu buka.
2. Pilih **File → Simpan sebagai Google Spreadsheet**. Langkah ini wajib: file yang masih berformat Excel tidak bisa dibaca website.
3. Di Sheet yang baru, klik **Bagikan** → "Siapa saja yang memiliki link" → **Pelihat**.
4. Salin ID Sheet, yaitu bagian link di antara `/d/` dan `/edit`, lalu tempel ke `js/config.js`:
   ```js
   export const SHEET_ID = '1AbCdEf...';
   export const SITE_URL = 'https://alamat-website-anda'; // untuk gambar pratinjau link
   ```
5. Pasang ulang website (lihat bagian Netlify). Setelah itu semua isi diatur dari Sheet.

Nama tab (`Acara`, `Dokumentasi`, `Pengaturan`, `Tanya`) dan baris judul jangan diubah. Kalau membuat acara baru di luar baris yang disediakan, pastikan format selnya **Teks biasa** (Format → Angka → Teks biasa), karena sel yang dianggap angka atau tanggal bisa terbaca kosong.

> Sheet ini bisa dibaca siapa pun yang tahu linknya. **Jangan menulis data peserta di sini.** Rekap peserta memakai Sheet lain (bagian 6).

### 2. Mengubah jadwal acara (tab `Acara`)

| Kolom | Isi |
|---|---|
| `id` | Kode unik acara, huruf kecil tanpa spasi, mis. `night-walk-fest-2027`. Jadi alamat halamannya: `acara.html?id=night-walk-fest-2027`. **Jangan diubah** setelah link acara dibagikan. |
| `nama` | Nama acara |
| `tanggal` | `2027-08-21` atau `21/08/2027` |
| `jam` | mis. `18.00` |
| `jarak` | mis. `5K` |
| `batas_waktu` | mis. `7 jam` |
| `titik_kumpul` | Nama tempat start |
| `titik_finish` | Nama tempat finish, kalau berbeda dari titik kumpul |
| `link_maps` | Link Google Maps (boleh kosong; kalau kosong, website mencari nama tempat otomatis) |
| `biaya` | mis. `Gratis` atau `Rp50.000` |
| `link_daftar` | Link Google Form pendaftaran. Kalau diisi, tombol Daftar membuka formulir itu. Kosong = pendaftaran lewat form website ke WhatsApp admin |
| `cara_bayar` | Langkah pembayaran, satu per baris (Alt+Enter) atau dipisah `\|`. Tampil bersama `biaya` di atas form. Kosongkan untuk acara gratis |
| `ada_kaos` | `ya` / `tidak`. Kalau `ya`, form menanyakan ukuran kaos (tabel ukurannya di `tabel_kaos`, tab Pengaturan) |
| `pertanyaan` | Pertanyaan khusus acara ini, satu per baris. Tanda `*` di akhir = wajib diisi. Pilihan ditulis setelah ` = `, dipisah ` / `, mis. `Pernah ikut jalan 20 km?* = Pernah / Belum`. Kalau diisi, pertanyaan ini menggantikan jenis kelamin, catatan, dan centang sehat |
| `pernyataan` | Pernyataan atau disclaimer peserta, satu poin per baris. Tampil di atas form |
| `harga_jersey` | mis. `Rp120.000`. Kalau diisi, form menawarkan jersey (opsional) dan total transfer dihitung otomatis |
| `ukuran_jersey` | mis. `S, M, L, XL, 2XL` |
| `foto_jersey` | Link foto jersey |
| `kirim_url` | Alamat skrip di Google Form panitia, berakhiran `/exec`. Kalau diisi, peserta mengunggah bukti transfer di website dan datanya masuk ke Google Form (lihat bagian "Pendaftaran website masuk ke Google Form"). Kosong = pendaftaran dikirim lewat WhatsApp |
| `data_darurat` | `ya` = form menanyakan usia, kontak darurat, dan pernyataan sehat. `tidak` = tidak ditanyakan. Kosong = otomatis untuk acara 10K ke atas |
| `status` | `Buka` (bisa daftar), `Penuh` (tampil, tidak bisa daftar), `Tutup` (disembunyikan) |
| `foto` | Link foto Google Drive |
| `posisi_foto` | `kiri`, `tengah`, atau `kanan`: bagian foto yang tetap terlihat di layar HP |
| `poster` | Link gambar poster. Kalau diisi, muncul tombol Lihat poster, dan pratinjau link memakai gambar ini |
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

Acara yang tanggalnya sudah lewat otomatis hilang dari daftar. Perubahan di Sheet muncul di website dalam beberapa menit. Acara baru langsung punya halaman; pratinjau link bernama acara baru ada setelah website dipasang ulang.

### 3. Foto dokumentasi (tab `Dokumentasi`)

1. Upload foto ke satu folder Google Drive.
2. Bagikan folder itu: "Siapa saja yang memiliki link" → Pelihat.
3. Untuk tiap foto: klik kanan → **Bagikan → Salin link**, lalu tempel di kolom `foto`.
4. `keterangan` = teks di bawah foto, `urutan` = angka urutan tampil (1 paling awal).

> Foto yang tidak bisa dibuka disembunyikan dari website. Penyebabnya hampir selalu pengaturan berbagi foto/folder belum "Siapa saja yang memiliki link".

### 4. Pengaturan umum (tab `Pengaturan`)

| kunci | nilai |
|---|---|
| `wa_admin_utama` | **Wajib.** Nomor WA penerima pendaftaran, mis. `081234567890`. Selama kosong, form daftar tidak tampil dan pengunjung diarahkan ke Instagram |
| `link_grup_wa` | Link undangan grup WhatsApp |
| `link_instagram` | Link Instagram |
| `tentang` | Cerita singkat komunitas, 1–3 kalimat |
| `angka` | Angka besar di bawah cerita, paling banyak 4: `11,3rb: pengikut Instagram`, satu per baris |
| `pengurus` | `Nama: peran`, satu orang per baris. Kosong = tidak ditampilkan |
| `sabtu_jam`, `sabtu_titik_kumpul`, `sabtu_link_maps` | Info jalan rutin Sabtu pagi |
| `sabtu_jarak`, `sabtu_rute`, `sabtu_susunan`, `sabtu_bawaan`, `sabtu_foto` | Isi halaman jalan Sabtu. `sabtu_rute` ditulis seperti `titik_rute` |
| `sabtu_libur` | Tanggal libur dipisah koma, mis. `2027-03-20, 2027-03-27`, atau `ya` kalau libur sampai ada kabar. Hitung mundur ikut melompat |
| `sabtu_catatan` | Pengumuman singkat, mis. `Sabtu ini kumpul di GOR.` Kosongkan lagi kalau sudah lewat |
| `tabel_kaos` | `S: 48 x 68` (lebar x panjang, cm), satu ukuran per baris |
| `rekap_url` | Alamat rekap otomatis (bagian 6). Boleh kosong |
| `judul_pembuka` | Judul besar di layar pembuka |
| `foto_pembuka` | 1–6 link foto Drive, dipisah koma. Foto berganti cepat dan otomatis diwarnai hitam-oranye; pilih foto yang gelap-terangnya jelas dan ada orangnya |

### 5. Tanya jawab (tab `Tanya`)

Kolom `pertanyaan` dan `jawaban`. Isi yang ada di template masih draf; sesuaikan dengan kebiasaan komunitas. Kalau tabnya kosong, bagian ini tidak ditampilkan.

### 6. Pendaftaran dan rekap otomatis

Pengunjung mengisi form → tekan **Daftar via WhatsApp** → WhatsApp terbuka dengan pesan yang sudah terisi, termasuk kode seperti `SW-7KQ2M` → pengunjung menekan Kirim.

Tanpa pengaturan tambahan, data peserta hanya ada di chat WhatsApp. Supaya juga tercatat otomatis di Google Sheet:

1. Buat Google Sheet **baru**, terpisah dari Sheet isi website. **Jangan dibagikan ke umum**, karena berisi nomor HP dan kontak darurat peserta.
2. Buka **Ekstensi → Apps Script**, hapus isinya, lalu tempel seluruh isi `rekap/Rekap.gs`. Simpan.
3. Klik **Deploy → Deployment baru**, jenis **Aplikasi web**. "Jalankan sebagai": **Saya**. "Yang memiliki akses": **Siapa saja**. Setujui izinnya.
4. Salin URL yang berakhiran `/exec` ke baris `rekap_url` di tab Pengaturan.

Baris di rekap berarti orang itu mengisi form, **belum tentu** menekan Kirim di WhatsApp. Cocokkan kodenya dengan chat yang masuk. Sel `sudah_bayar` diisi admin sendiri.

### Kalau Google Sheet sedang tidak bisa dibuka

Pengunjung yang pernah membuka website melihat salinan terakhir. Pengunjung baru melihat pesan "belum bisa dimuat" dan tombol ke Instagram. Acara contoh tidak pernah tampil setelah `SHEET_ID` diisi.

---

## Yang masih perlu diganti (aset sementara)

- `assets/img/logo.svg`: **logo sementara**, dijiplak dari poster. Ganti dengan file logo asli (SVG, atau PNG transparan bernama `logo.png`, lalu ubah `logo.svg` → `logo.png` di `index.html` dan `acara.html`).
- `assets/demo/*.webp`: **foto demo dari Unsplash**, bukan foto kegiatan Sumedang Walkers (daftar sumbernya di `assets/demo/SUMBER.md`). Ganti dengan foto asli lewat Sheet sebelum website dibuka untuk umum.
- `assets/img/og.jpg`: gambar pratinjau saat link dibagikan di WA/IG (1200×630).
- `js/fallback.js`: **data sementara**, hanya dipakai selama `SHEET_ID` masih kosong. Jalan Panjang with Eiger berasal dari poster resmi; acara lain ditandai contoh.

## Pendaftaran website masuk ke Google Form

Dipasang sekali per Google Form, oleh **pemilik formulirnya** (atau editor), lewat komputer.

1. Buka Google Form dalam mode edit. Pada pertanyaan **Upload Bukti Transfer**, matikan **Wajib diisi**. Google tidak mengizinkan skrip mengisi pertanyaan unggah berkas, jadi selama masih wajib, kiriman dari website ditolak.
2. Klik titik tiga di kanan atas > **Apps Script**. Hapus isinya, tempel seluruh isi `rekap/Formulir.gs`, lalu simpan.
3. Pilih fungsi `pasang`, klik **Jalankan**, dan setujui izinnya. Skrip membuat pertanyaan "Data dari website (kosongkan)" di formulir, folder bukti transfer di Google Drive, dan satu Sheet cadangan.
4. Klik **Terapkan > Deployment baru > Aplikasi web**. Jalankan sebagai **Saya**, akses **Siapa saja**. Salin alamat yang berakhiran `/exec`.
5. Tempel alamat itu di kolom `kirim_url` acaranya, lalu coba daftar sekali. Hapus lagi pendaftaran percobaannya di tab Jawaban.

Hasilnya: jawaban masuk ke tab **Jawaban** di Google Form, dengan kode, jumlah jersey, total, dan link bukti transfer di pertanyaan "Data dari website". Fotonya hanya bisa dibuka pemilik skrip dan orang yang diberi akses ke foldernya.

Kalau Google Form menolak sebuah kiriman (misalnya pertanyaannya diubah), datanya tetap ada di Sheet cadangan dengan status **BELUM MASUK** dan alasannya. Setelah mengubah isi skrip, buat **versi baru** di Kelola deployment.

## Online-kan di Netlify (gratis)

Sebelum mengunggah, jalankan `npm run halaman` di folder ini (perlu Node 18+). Perintah itu membaca Sheet dan membuat halaman tiap acara, peta situs, dan gambar pratinjau link.

1. Buka app.netlify.com → daftar/masuk.
2. **Add new site → Deploy manually**, lalu seret folder `sumedang-walkers` ini ke halaman itu.
3. Website online di alamat `nama-acak.netlify.app` (bisa diganti di Site settings). Domain sendiri bisa ditambahkan di **Domain management**.

Kalau situsnya disambungkan ke GitHub, `npm run halaman` dijalankan Netlify sendiri setiap kali dipasang ulang.

## Untuk pengembang

- Tanpa proses build selain `alat/halaman.mjs`, yang membuat `acara-<id>.html` dari `acara.html` (jangan mengubah hasilnya dengan tangan). Jalankan lokal: `python3 -m http.server` lalu buka `http://localhost:8000` (harus lewat server, bukan klik ganda file, karena memakai ES modules).
- Tes logika: `npm test` (Node 18+).
- Animasi: GSAP 3.15 + ScrollTrigger + Lenis 1.3 (di `vendor/`). Pengunjung dengan pengaturan "kurangi gerakan" mendapat versi tanpa animasi besar.
- `js/fit.js` membuat judul selebar layar, `js/montage.js` mewarnai dan mengganti foto pembuka, `js/anim.js` berisi semua animasi (gerakan yang mengikuti gulir memakai ViewTimeline, dengan cadangan ScrollTrigger untuk browser lama).
- `js/rute.js` mencari rute lewat jalan dari titik-titik di kolom `titik_rute`.
- `js/peta.js` menggambar peta dari `assets/peta/*.js` (jalan, sungai, taman). Data © OpenStreetMap contributors dan Overture Maps Foundation, lisensi ODbL; tulisan sumber di peta wajib dipertahankan.
- Suhu di halaman acara dari Open-Meteo (gratis, tanpa kunci); kalau gagal, kolom suhu disembunyikan.
- Font: Archivo (variable) dan Inter, disimpan lokal di `assets/fonts/` (lisensi OFL).
