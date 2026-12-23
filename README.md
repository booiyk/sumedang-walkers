# Website Sumedang Walkers

Website komunitas jalan kaki Sumedang Walkers: beranda beranimasi, halaman detail acara, dan formulir pendaftaran. Semua isinya diatur dari **satu Google Spreadsheet**, dan data peserta masuk ke Spreadsheet yang sama.

**[Buka website](https://booiyk.github.io/sumedang-walkers/)** · [Fitur](#fitur) · [Animasi](#animasi) · [Panduan admin](#panduan-admin)

[![Video animasi Sumedang Walkers](dokumen/video-sumedang-walkers.webp)](dokumen/video-sumedang-walkers.mp4)

*Ketuk gambarnya untuk membuka video dengan suara (18 detik).*

![Beranda, halaman acara, peta rute, dan halaman absen panitia di HP](dokumen/tampilan.jpg)

> Selama Spreadsheet belum disambungkan, website memakai data contoh dan formulirnya belum mengirim pendaftaran. Cara menyambungkannya ada di [Panduan admin](#panduan-admin).

## Fitur

**Untuk peserta**

- **Jadwal acara** dengan halaman sendiri untuk tiap acara: tanggal, jam, jarak, biaya, susunan acara, bawaan, serta perkiraan langkah dan waktu jalan.
- **Peta rute** dari start sampai finish, dengan titik-titik yang bisa diketuk.
- **Pendaftaran langsung di website**, dibagi beberapa langkah. Jersey boleh lebih dari satu dan totalnya terhitung sendiri.
- **Upload bukti transfer**, berupa foto atau PDF. Foto besar dikecilkan otomatis.
- **Isian tidak hilang** kalau halaman tertutup atau sinyal putus sebelum terkirim.
- **Kode pendaftaran**, gambar bukti daftar yang bisa disimpan, dan cek status pembayaran.
- **Jalan Sabtu**: hitung mundur, titik kumpul, rute, dan hari libur.
- **Simpan ke kalender HP dan bagikan.** Pratinjau link di WhatsApp memuat nama, tanggal, dan jarak acaranya.
- **Dokumentasi foto dan tanya jawab.** Foto dibuka besar dengan satu ketukan, lalu digeser dengan jari untuk melihat yang berikutnya.

**Untuk panitia**

- **Satu Google Spreadsheet** untuk isi website, pertanyaan formulir, data peserta, dan rekap. Tidak perlu mengubah kode.
- **Tampilan komputer**: ringkasan acara dan biaya di samping formulir, tombol Daftar kecil di pojok, dan tulisan yang ikut membesar di monitor besar.
- **Kuota dan batas waktu** menutup pendaftaran sendiri. Pendaftar ganda ditolak.
- **Absen lewat HP** dengan PIN: tandai **Hadir** saat berangkat dan **Finish** saat tiba, jamnya tercatat sendiri.
- **Tetap jalan tanpa sinyal.** Tandanya dikirim saat sinyal kembali.
- **Kontak darurat** peserta bisa dibuka dari halaman absen.
- **Rekap otomatis**: jumlah peserta, uang masuk, ukuran jersey, yang hadir, dan yang finish.
- **Tanda tersambung**: halaman panitia dan tab Rekap menunjukkan apakah website dan Spreadsheet sudah terhubung, dan panitia mendapat satu email saat pertama kali tersambung.
- **Email pemberitahuan** setiap ada pendaftar, dan pesan WhatsApp siap kirim setelah pembayaran dicek.
- **Bisa dipasang di layar utama HP** seperti aplikasi.

**Keamanan dan kenyamanan**

- Data peserta hanya ada di Spreadsheet panitia dan tidak pernah dikirim ke halaman umum.
- Ada batas untuk menahan spam, dan jenis berkas yang diunggah diperiksa dari isinya.
- Kalau Google lambat, pengunjung tetap melihat salinan isi terakhir.
- Foto baru dimuat saat hampir terlihat, supaya hemat kuota. HP mendapat foto kecil, komputer mendapat foto besar yang tajam.
- Tetap jalan di HP lama, termasuk iPhone dengan iOS 15.

## Animasi

| Bagian | Gerakannya |
|---|---|
| Pindah halaman | Tirai oranye turun, jejak kaki melangkah, dan nama halaman tujuan tampil |
| Pembuka | Foto dua warna saling membuka, huruf judul naik satu per satu |
| Menu | Panel terbuka rata dari atas ke bawah, isinya menyusul berurutan, lalu naik lagi saat ditutup |
| Penghitung langkah | Angka di header bertambah selama halaman digulir |
| Jejak kaki | Tercetak kiri dan kanan mengikuti guliran |
| Pita tulisan | Berjalan sendiri dan terdorong saat digulir |
| Kalimat tentang komunitas | Kata-katanya menyala satu per satu |
| Daftar acara | Baris merapat saat digulir. Di komputer, foto acara mengikuti kursor |
| Hitung mundur | Angka lama turun, angka baru masuk dari atas |
| Galeri | Foto masuk dari samping, dan membesar dari tempatnya saat diketuk. Foto yang sudah besar mengikuti geseran jari di HP. Di komputer ada tombol panah |
| Halaman acara | Garis rincian tergambar dari kiri, jejak di susunan acara menyala saat terlewati |

Animasinya dibuat ringan supaya tetap halus di HP. Pengunjung yang mengaktifkan "kurangi gerakan" mendapat versi yang lebih tenang.

## Halaman

- `index.html`: beranda (pembuka, tentang, daftar acara, dokumentasi, tanya jawab, jalan Sabtu, gabung)
- `acara.html?id=<id-acara>`: detail acara + formulir pendaftaran
- `acara-<id-acara>.html`: halaman yang sama, dibuat otomatis per acara supaya link yang dibagikan di WhatsApp memuat nama acaranya
- `acara-jalan-sabtu.html`: halaman jalan Sabtu (peta, rute, bawaan)
- `panitia.html`: absen peserta di hari acara, dibuka dengan PIN

---

## Panduan admin

### 1. Sambungkan Spreadsheet (sekali saja, lewat komputer)

Pakai akun Google komunitas, bukan akun pribadi.

1. Unduh [Sheet Admin Sumedang Walkers.xlsx](sheet-template/Sheet%20Admin%20Sumedang%20Walkers.xlsx), unggah ke Google Drive, buka, lalu pilih **File > Simpan sebagai Google Spreadsheet**. Pakai file yang baru itu.
2. Pilih **Ekstensi > Apps Script**. Hapus isinya, tempel seluruh isi [Kode.gs](spreadsheet/Kode.gs) (ada tombol salin di kanan atas), lalu simpan.
3. Pilih fungsi `siapkan`, klik **Jalankan**, dan setujui izinnya.
4. Klik **Terapkan > Deployment baru > Aplikasi web**. Jalankan sebagai **Saya**, akses **Siapa saja**. Salin alamat yang berakhiran `/exec`.
5. Di repo ini buka **[Actions > Sambungkan Spreadsheet](../../actions/workflows/sambung.yml) > Run workflow**, tempel alamat itu, lalu klik **Run workflow**. Link-nya diperiksa dulu. Kalau benar, website dipasang ulang sendiri dalam beberapa menit; kalau salah, alasannya tertulis di hasilnya dan website tidak berubah.
6. Setelah pemasangannya selesai, buka website-nya sekali, lalu lihat [tandanya](#tanda-tersambung): harus 🟢.
7. Coba daftar sekali, lalu hapus baris percobaannya di tab Peserta.

Begitu tersambung, acara contoh hilang dan website hanya menampilkan isi Spreadsheet.

#### Tanda tersambung

Ada di dua tempat: baris paling atas halaman panitia (link "Panitia" di bagian bawah beranda) dan baris pertama tab Rekap. Halaman lain tidak menampilkannya. Kalau `email_panitia` sudah diisi, satu email juga dikirim saat pertama kali tersambung.

| Tanda | Artinya |
|---|---|
| 🟠 Belum tersambung | Website belum pernah membaca Spreadsheet ini. Buka website-nya sekali. Kalau tetap 🟠, ulangi langkah 4 dan 5 |
| 🟢 Tersambung | Website sudah membaca Spreadsheet. Jam di tab Rekap diperbarui paling sering 10 menit sekali, setiap ada yang membuka website |
| 🔴 Spreadsheet tidak bisa dibaca | Di halaman panitia saja. Biasanya sinyal HP hilang, dan tandanya hijau lagi sendiri. Kalau sinyalnya bagus tapi tetap merah, jalankan lagi fungsi `siapkan` di Apps Script, lalu periksa langkah 4: aksesnya harus **Siapa saja** |

Tandanya baru hijau setelah website sendiri yang membaca. Memeriksa link di Actions atau membuka alamat `/exec` langsung tidak dihitung.

**Sebelum link pendaftaran disebarkan**, periksa di Spreadsheet:

- [ ] `wa_admin_utama` dan `email_panitia` di tab Pengaturan
- [ ] link keluar, yang sekarang hanya Instagram: isi `link_grup_wa` untuk menampilkan tombol grup WhatsApp, dan `tombol_maps` = ya untuk tombol Google Maps (tab Pengaturan)
- [ ] nomor rekening dan nama pemiliknya di tab Formulir, baris "Total transfer". Di template sengaja belum diisi
- [ ] `kuota` dan `ketentuan` lain di tab Acara
- [ ] Tiga usulan untuk Jalan Panjang, cocokkan dengan panitia: pendaftaran tutup 30 Desember 2026 (`tutup_daftar` di tab Acara), jersey bisa dipesan sampai 26 Desember 2026 (`sampai` di tab Formulir), dan usia minimal 17 tahun (`syarat` di tab Formulir, `ketentuan` di tab Acara)
- [ ] jam, titik kumpul, dan jarak jalan Sabtu di tab Pengaturan
- [ ] jawaban di tab Tanya
- [ ] foto kegiatan sendiri di tab Dokumentasi, dan logo asli di tab Tampilan

> **Jangan bagikan Spreadsheet ini ke "Siapa saja yang memiliki link".** Tab Peserta berisi nomor HP dan alamat. Undang hanya akun Google panitia. Website tetap bisa membaca isinya, karena skrip hanya mengirim tab Tampilan, Pengaturan, Acara, Formulir, Dokumentasi, dan Tanya. Kolom `google_form` dan `catatan_admin` tidak ikut dikirim.

### 2. Isi tiap tab

| Tab | Isi |
|---|---|
| `Tampilan` | Warna, logo, judul, tulisan, dan bagian beranda yang disembunyikan |
| `Pengaturan` | Nomor admin, link, dan jalan Sabtu |
| `Acara` | Jadwal dan isi halaman tiap acara |
| `Formulir` | Pertanyaan pendaftaran, satu baris per pertanyaan |
| `Dokumentasi` | Foto galeri. Kalau kolom `acara` diisi, fotonya juga tampil di halaman acara itu. Foto yang belum dibagikan ke umum di Drive tidak tampil |
| `Tanya` | Tanya jawab. Kolom `acara` kosong = tampil di beranda, diisi id acara = tampil di halaman acara itu. Yang belum dijawab tidak tampil |
| `Peserta` | Terisi otomatis. Admin mengisi `status_bayar`, dan `hadir` di hari acara. Kolom `finish` berisi jam tiba, terisi dari halaman absen. Kolom `kabari` berisi link WhatsApp siap kirim begitu `status_bayar` menjadi Lunas atau Ditolak |
| `Rekap` | Terisi otomatis: jumlah peserta, uang masuk, yang hadir dan finish, jersey per ukuran, dan berapa kali halaman tiap acara dibuka. Baris pertamanya menunjukkan apakah website sudah tersambung |

Penjelasan tiap kolom dan jenis pertanyaan ada di tab **Petunjuk**. Perubahan tampil di website sekitar satu menit kemudian; menu **Website > Tampilkan perubahan sekarang** mempercepatnya.

### 3. Mengubah formulir

- Urutan baris di tab Formulir = urutan di website. Tambah, hapus, atau pindahkan baris sesukanya.
- Kolom `acara` diisi id acaranya. Baris yang kolom `acara`-nya kosong dipakai semua acara yang tidak punya baris sendiri.
- Kolom `syarat` membatasi jawaban: `Setuju` untuk Pilihan, atau `17-60` untuk Angka. Untuk Jalan Panjang, usia minimal diusulkan 17 tahun (`17-99`).
- Jenis **Langkah** membagi formulir menjadi beberapa langkah. Semua baris di bawahnya masuk ke langkah itu.
- Kolom `sampai` = tanggal terakhir pertanyaan itu dipakai, mis. batas pesan jersey. Setelah itu hilang dari formulir.
- Jenis **Pesanan** menghitung total otomatis: `biaya` acara + jumlah × `harga`.
- Jenis **Unggah berkas** menerima foto atau PDF sampai 5 MB. Foto besar dikecilkan otomatis. Berkasnya masuk ke folder "Berkas pendaftar" di Google Drive pemilik skrip.
- Tulisan di kolom `pertanyaan` menjadi judul kolom di tab Peserta. Kalau diubah setelah ada pendaftar, jawaban berikutnya masuk ke kolom baru.

### 4. Batas waktu, kuota, status, rekap, dan pemberitahuan

- **Kuota**: angka di kolom `kuota` membatasi pendaftaran. Begitu tercapai, website menampilkan "Kuota penuh". Ubah `status_bayar` menjadi `Ditolak` untuk mengosongkan tempatnya. Kolom `id_acara` di tab Peserta dipakai untuk menghitung, jadi jangan diubah.
- **Batas waktu**: isi `tutup_daftar` di tab Acara. Hari itu masih bisa daftar, besoknya tertutup sendiri; acaranya tetap tampil. Kalau kosong, pendaftaran tertutup saat jam acaranya mulai.
- **Status peserta**: di bawah formulir ada "Sudah daftar? Cek statusnya". Peserta mengisi kode dan nomor WhatsApp-nya, lalu melihat isi `status_bayar`.
- **Rekap**: diperbarui setiap ada pendaftar dan setiap tab Peserta diubah. Bisa juga lewat menu Website > Perbarui rekap.
- **Ketentuan**: isi kolom `ketentuan` di tab Acara. Kosong = tidak tampil.
- **Menghapus data**: isi `data_dihapus` di tab Pengaturan, mis. `30 hari setelah acara`. Penghapusannya tidak otomatis: hapus baris acaranya di tab Peserta, lalu berkasnya di folder Drive "Berkas pendaftar" (nama berkas diawali kode peserta).
- **Pendaftar ganda**: nama dan nomor WhatsApp yang sama hanya diterima sekali per acara. Satu nomor boleh mendaftarkan sampai 5 orang.
- **Bukti transfer**: folder "Berkas pendaftar" dibagikan ke semua editor Spreadsheet saat **Website > Siapkan** dijalankan. Jalankan lagi setiap kali panitia bertambah.
- **Absen di hari acara**: buka `panitia.html` (link "Panitia" di bagian bawah beranda), masukkan `pin_panitia` dari tab Pengaturan, cari pesertanya, lalu ketuk **Hadir**. Halaman itu hanya menampilkan nama, kode, 4 angka terakhir nomor, status bayar, dan pesanan. Tanda yang belum terkirim karena sinyal hilang dicoba lagi otomatis selama halamannya terbuka.
- **Finish**: di halaman yang sama, ketuk **Finish** di bagian atas, lalu tandai peserta yang tiba. Jamnya tercatat di kolom `finish`. Saringan **Belum finish** menunjukkan siapa yang masih di jalan.
- **Pasang di layar utama**: di Android ada tombolnya di bawah halaman absen. Di iPhone: tombol Bagikan > Tambah ke Layar Utama.
- **Kontak darurat**: tombol di bawah nama peserta. Dibuka satu per satu dan perlu sinyal. Isinya dari pertanyaan formulir yang memuat kata "darurat".
- **Tanpa sinyal**: buka halaman absen sekali selagi ada sinyal di HP yang akan dipakai. Daftar terakhirnya (nama, kode, 4 angka nomor, status bayar, pesanan) disimpan di HP itu dan berlaku 24 jam. Tombol **Keluar** langsung menghapusnya.
- **Bukti daftar**: setelah mendaftar, peserta bisa menyimpan gambar berisi nama, kode, dan acaranya. Gambar itu bukan bukti lunas.
- **Kunjungan**: kolom `Halaman dibuka` di tab Rekap, dihitung sekali per kunjungan tanpa data pengunjung. Angkanya perkiraan.
- **Spam**: paling banyak 150 pendaftaran per 5 menit dan 1.000 MB unggahan per 6 jam. Unggahan juga berhenti kalau ruang Google Drive tinggal 2 GB, supaya Gmail pemiliknya tetap jalan. Angkanya bisa diubah di bagian atas `Kode.gs`.
- **Email**: isi `email_panitia` di tab Pengaturan. Isinya nama, nomor WhatsApp, kode, dan total; data lain hanya ada di Spreadsheet. Google membatasi jumlah email per hari; kalau habis, pendaftaran tetap tercatat.

### 5. Menyalin pendaftaran ke Google Form panitia (boleh dilewati)

1. Isi kolom `google_form` di tab Acara dengan **link edit** Google Form. Pemilik skrip harus pemilik atau editor formulir itu.
2. Di Google Form, matikan **Wajib diisi** pada pertanyaan unggah berkas. Google tidak mengizinkan skrip mengisinya, jadi selama masih wajib, salinannya ditolak.
3. Di Spreadsheet, pilih menu **Website > Siapkan**. Pertanyaan "Data dari website (kosongkan)" ditambahkan ke Google Form untuk kode, jersey, total, dan link berkas.

Pertanyaan dipasangkan dari judul yang mirip, jadi samakan tulisannya. Kalau Google Form menolak, datanya tetap ada di tab Peserta dan alasannya tertulis di kolom `google_form`.

### 6. Keamanan

- Pasang Spreadsheet di akun Google khusus komunitas, bukan akun pribadi. Editor Spreadsheet juga bisa mengubah skripnya, dan skrip itu berjalan atas nama pemiliknya, jadi undang hanya panitia yang dipercaya.
- Nyalakan verifikasi 2 langkah di akun Google dan GitHub. Orang yang masuk ke salah satunya bisa mengganti nomor rekening di website.
- Isi tab Tampilan, Pengaturan, Acara, Formulir, Dokumentasi, dan Tanya terbaca umum, termasuk kolom yang ditambah sendiri. Pengecualiannya `email_panitia`, `pin_panitia`, `google_form`, dan `catatan_admin`.
- Setelah acara, atau kalau HP panitia hilang: kosongkan `pin_panitia`, lalu pilih **Website > Siapkan** untuk membuat PIN baru.
- Pendaftar palsu tidak bisa dicegah sepenuhnya, karena siapa pun boleh mendaftar. Tandai `Ditolak` supaya tempatnya kosong lagi.
- Jenis berkas yang diunggah diperiksa dari isinya. Tetap jangan membuka link di dalam PDF kiriman peserta.

### Kalau Google sedang lambat atau tidak bisa dibuka

Pengunjung melihat salinan isi terakhir. Kalau belum ada salinan, tampil pesan "belum bisa dimuat" dan tombol ke Instagram. Acara contoh tidak pernah tampil setelah `SCRIPT_URL` diisi. Setelah mengubah isi skrip, buat **versi baru** di Kelola deployment; alamatnya tetap sama.

---

## Yang masih perlu diganti (aset sementara)

- `assets/img/logo.svg`: **logo sementara**, dijiplak dari poster. Ganti lewat baris `logo` di tab Tampilan, atau ganti filenya.
- `assets/demo/*.webp`: **foto demo dari Unsplash**, bukan foto kegiatan Sumedang Walkers (sumbernya di `assets/demo/SUMBER.md`).
- `assets/img/og.jpg`: gambar pratinjau saat link beranda dibagikan di WA/IG (1200×630). Halaman acara punya gambarnya sendiri, dibuat otomatis saat website dipasang (`alat/gambar.mjs`).
- `js/fallback.js`: **data sementara**, hanya dipakai selama `SCRIPT_URL` masih kosong. Jalan Panjang with Eiger berasal dari poster dan formulir panitia; acara lain ditandai contoh.

## Website di GitHub Pages (gratis)

**Sekali saja:** di GitHub buka **Settings > Pages**, lalu pada **Source** pilih **GitHub Actions**. Setelah itu buka tab **Actions > Pasang website > Run workflow**. Alamat websitenya muncul di hasil pemasangan itu.

Setelah itu website dipasang ulang sendiri:

- setiap kali kode di `main` berubah;
- setiap 3 jam, supaya acara baru di Spreadsheet mendapat halaman sendiri dan pratinjau link yang benar di WhatsApp;
- kapan saja lewat **Run workflow**, mis. kalau link acara baru mau dibagikan sekarang juga.

Isi yang dibaca pengunjung tetap langsung dari Spreadsheet, jadi perubahan teks tidak perlu menunggu 3 jam. Kalau Spreadsheet sedang tidak terbaca, pemasangan dibatalkan dan website yang lama tetap tampil.

GitHub mematikan jadwal otomatis kalau tidak ada perubahan kode selama 60 hari. Nyalakan lagi di **Actions > Pasang website > Enable workflow**.

Domain sendiri bisa ditambahkan di **Settings > Pages > Custom domain**.

## Serah terima ke pemilik baru

1. **Google:** pasang Spreadsheet sejak awal di akun Google komunitas, supaya data peserta tidak perlu dipindahkan.
2. **GitHub:** pindahkan repo lewat **Settings > General > Transfer ownership**. Alamat `github.io`-nya ikut berubah mengikuti nama akun baru, jadi lakukan sebelum link disebarkan, atau pakai domain sendiri.
3. Di akun baru, buka **Settings > Pages**, pastikan **Source** = **GitHub Actions**, lalu jalankan **Actions > Pasang website**.
4. Kosongkan `pin_panitia`, lalu pilih **Website > Siapkan** supaya PIN lama tidak berlaku.
5. Hapus akses akun lama dari Spreadsheet, folder "Berkas pendaftar", dan repo.

## Untuk pengembang

- `dokumen/` berisi gambar dan video untuk README ini, dan tidak ikut dipasang ke website.
- Tanpa proses build selain `alat/halaman.mjs`, yang membuat `acara-<id>.html` dari `acara.html` (jangan mengubah hasilnya dengan tangan). Jalankan lokal: `python3 -m http.server` lalu buka `http://localhost:8000` (harus lewat server, bukan klik ganda file, karena memakai ES modules).
- Tes logika: `npm test` (Node 18+). Tes ini juga menolak pola JavaScript dan CSS yang belum dikenal iPhone dengan iOS 15 (`tests/perangkat-lama.test.mjs`), karena satu pola saja bisa membuat formulirnya tidak tampil di sana.
- `js/formulir.js` (aturan formulir) dan `js/form.js` (tampilannya) membaca tab Formulir. Aturan yang sama diperiksa ulang di `spreadsheet/Kode.gs`; kalau menambah jenis pertanyaan, ubah keduanya.
- `alat/template.py` membuat ulang file di `sheet-template/` dari `js/fallback.js` (perlu Python dan openpyxl).
- Animasi: GSAP 3.15 + ScrollTrigger + Lenis 1.3 (di `vendor/`). Pengunjung dengan pengaturan "kurangi gerakan" mendapat versi tanpa animasi besar.
- Warna turunan (tua, terang, samar) dihitung di `warnaTampilan()` di `js/data.js`. Nilai bawaannya di `:root` pada `css/style.css` harus sama; `npm test` memeriksanya.
- `js/fit.js` membuat judul selebar layar, `js/montage.js` mewarnai dan mengganti foto pembuka, `js/anim.js` berisi semua animasi (gerakan yang mengikuti gulir memakai ViewTimeline, dengan cadangan ScrollTrigger untuk browser lama).
- `js/rute.js` mencari rute lewat jalan dari titik-titik di kolom `titik_rute`.
- `js/peta.js` menggambar peta dari `assets/peta/*.js` (jalan, sungai, taman). Berkas `*-luar.js` berisi daerah di sekitarnya supaya peta memenuhi layar lebar; HP tidak mengunduhnya. Data © OpenStreetMap contributors dan Overture Maps Foundation, lisensi ODbL; tulisan sumber di peta wajib dipertahankan.
- Suhu di halaman acara dari Open-Meteo (gratis, tanpa kunci); kalau gagal, kolom suhu disembunyikan.
- Font: Archivo (variable) dan Inter, disimpan lokal di `assets/fonts/` (lisensi OFL).
