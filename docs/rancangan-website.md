# Rancangan Website Sumedang Walkers

Tanggal: 21 Desember 2026

## 1. Untuk apa website ini

Sumedang Walkers adalah komunitas jalan kaki di Sumedang ("Berjalan. Berdampak." — jalan rutin setiap Sabtu pagi, plus acara besar seperti Sumedang Night Walk Fest, Extreme Walk, Ultra Walking SMD–BDG). Pengunjung kebanyakan datang dari Instagram (@sumedang_walkers, ±11 ribu pengikut).

Setelah membuka website, pengunjung harus bisa:
1. **Daftar acara** — isi form di web, lalu pendaftaran terkirim ke WhatsApp admin.
2. **Gabung komunitas** — masuk ke grup WhatsApp yang sudah ada.
3. **Melihat dokumentasi** kegiatan (galeri foto).

Gaya visual mengikuti suasana Nike After Dark Tour (afterdarktour.nike.com): gelap, huruf besar tebal satu warna, foto diberi efek warna, banyak animasi saat digulir — tetapi dengan warna, logo, foto, dan teks milik Sumedang Walkers.

## 2. Sasaran, bukan sasaran, dan yang harus dihindari

**Sasaran**
- Pengunjung dari HP langsung tahu kapan jalan berikutnya dan bagaimana ikut.
- Admin bisa mengubah jadwal acara, foto dokumentasi, dan nomor WA lewat Google Sheet, tanpa menyentuh kode.
- Terasa "wah" dan modern seperti referensi; animasi halus di HP kelas menengah.
- Biaya hosting nol.

**Bukan sasaran (tidak dibuat sekarang)**
- Database peserta, login admin, pembayaran, atau tiket.
- Blog/berita, multi-bahasa.

**Harus dihindari**
- Memakai logo Nike, tulisan "After Dark Tour", foto, atau kode dari situs Nike. Situs ini harus jelas milik Sumedang Walkers, bukan tiruan situs Nike.
- Website yang lambat atau macet di HP karena animasi berlebihan.
- Website yang rusak/kosong kalau Google Sheet gagal dimuat.

## 3. Batasan

- Website statis (HTML, CSS, JavaScript), tanpa server sendiri.
- Data dibaca dari Google Sheet yang di-"Publish to web" (format CSV), langsung oleh browser.
- Pendaftaran dikirim lewat tautan WhatsApp (`wa.me/<nomor>?text=...`) — tidak ada data yang disimpan di website.
- Foto dokumentasi disimpan di Google Drive, link-nya ditempel di Sheet.

## 4. Pilihan cara membangun

| Pilihan | Kelebihan | Kekurangan |
|---|---|---|
| **A. Website statis + GSAP (dipilih)** | Hosting gratis, animasi bebas, Sheet tersambung tanpa server | Ubah tampilan perlu sedikit coding |
| B. Astro / Next.js | Rapi kalau web tumbuh besar | Berlebihan untuk kebutuhan ini, perlu proses build |
| C. Framer / Webflow | Ubah tampilan tanpa coding | Biaya bulanan, sambungan Sheet terbatas, animasi sulit dibuat persis |

Dipilih **A**, karena isi rutin sudah ditangani Google Sheet, dan cara ini paling murah serta paling bebas untuk animasi.

## 5. Gaya visual

- **Warna:** latar hampir hitam (#0B0B0C), warna utama oranye Sumedang Walkers (±#FF4A1C, disesuaikan dengan file logo), teks sekunder abu-abu. Cahaya gradasi oranye→merah muda di bagian bawah layar, seperti referensi.
- **Huruf:** judul dengan huruf sans-serif tebal dan rapat (mis. "Inter Tight" Black / "Archivo" ExtraBold, gratis dari Google Fonts), huruf besar semua, sangat besar. Teks biasa sans-serif sederhana.
- **Foto:** di pembuka diberi efek duotone oranye; di halaman detail hitam-putih.
- **Komponen khas:** tombol menu berbentuk pil di pojok kanan atas, angka kecil (superscript) di samping nama acara (mis. "5K"), bar info yang menempel di bawah layar pada halaman acara.

## 6. Halaman dan isinya

### 6.1 Halaman utama (`/`)

Urutan dari atas ke bawah:

1. **Loading** — layar hitam, logo Sumedang Walkers, garis progres tipis. Selesai saat data Sheet dan foto pembuka siap (maksimal ±2 detik, lalu tetap lanjut).
2. **Pembuka layar penuh** — foto/video kegiatan dengan efek oranye, judul besar "SUMEDANG WALKERS ©2027" dan logo. Saat digulir, judul membesar/bergeser dan foto berganti (2–3 foto).
3. **Pernyataan** — "BERJALAN. BERDAMPAK." muncul kata per kata saat digulir.
4. **Bola/peta yang menyala** — pengganti bola dunia di referensi: siluet peta Kabupaten Sumedang (atau Gunung Tampomas) yang menyala oranye, berputar/berdenyut pelan saat digulir.
5. **Daftar acara besar** — nama acara bertumpuk dengan huruf sangat besar, jarak sebagai superscript (mis. "NIGHT WALK FEST ⁵ᴷ"). Diambil dari Sheet, hanya acara yang belum lewat. Setiap baris bisa diklik → halaman detail acara. Ditutup dengan slogan "STRIDE FOR HEALTH, WALK FOR FUN".
6. **Jalan rutin Sabtu pagi** — "SETIAP SABTU · 06.00 · [titik kumpul]" dengan tombol "Ikut Sabtu Ini" (ke grup WA). Isi dari Sheet (tab Pengaturan).
7. **Dokumentasi** — galeri foto dari Sheet, foto muncul bertahap saat digulir; diklik → foto diperbesar.
8. **Gabung komunitas** — judul besar "NEVER STOP." + tombol ke grup WhatsApp dan ke Instagram.
9. **Kaki halaman** — logo, link Instagram, WhatsApp, © Sumedang Walkers.

**Menu (tombol pil):** membuka panel layar penuh berisi daftar acara (nama + jarak), lalu link: Beranda, Jalan Rutin, Dokumentasi, Gabung. Tombol berubah menjadi "TUTUP ✕".

### 6.2 Halaman detail acara (`/acara.html?id=<id>`)

1. Nama acara + jarak (superscript) + tanggal dengan huruf oranye besar; di bawahnya status: **BUKA** / **PENUH** / **SELESAI**.
2. Foto acara (hitam-putih).
3. Kalimat ajakan dan deskripsi (dari Sheet).
4. Detail: jam, titik kumpul (link ke Google Maps), jarak, biaya (kalau ada).
5. **Form daftar** (hanya kalau status BUKA): Nama lengkap, No. WhatsApp, Jenis kelamin, Ukuran kaos (muncul hanya jika acara punya kaos), Catatan (opsional). Tombol "Daftar via WhatsApp".
6. **Bar info menempel di bawah:** ACARA · TANGGAL · SUHU SEKARANG (suhu Sumedang dari Open-Meteo, layanan cuaca gratis tanpa kunci; kalau gagal, kolom suhu disembunyikan).

**Cara kerja form:** semua kolom wajib dicek dulu (nama tidak kosong, nomor WA berupa angka 10–15 digit). Setelah tombol ditekan, browser membuka:

```
https://wa.me/<nomor admin>?text=Halo Sumedang Walkers! Saya mau daftar.
Acara: <nama acara> (<tanggal>)
Nama: <nama>
No WA: <nomor>
Jenis kelamin: <...>
Ukuran kaos: <...>
Catatan: <...>
```

Di layar muncul pesan: "WhatsApp sudah terbuka — tekan Kirim di WhatsApp agar pendaftaran masuk."

Nomor admin bisa per acara (kolom `wa_admin` di Sheet); jika kosong, pakai nomor utama di tab Pengaturan.

## 7. Google Sheet (diurus admin)

Satu file Google Sheet dengan tiga tab. Admin cukup mengubah isinya; website ikut berubah dalam beberapa menit (cache Google).

**Tab `Acara`**

| Kolom | Contoh | Keterangan |
|---|---|---|
| id | snwf-2027 | huruf kecil tanpa spasi, unik |
| nama | Sumedang Night Walk Fest | |
| tanggal | 2027-08-21 | format TAHUN-BULAN-TANGGAL |
| jam | 18.00 | |
| jarak | 5K | |
| titik_kumpul | Alun-alun Sumedang | |
| link_maps | https://maps.app.goo.gl/... | opsional |
| biaya | Gratis / Rp50.000 | opsional |
| ada_kaos | ya / tidak | memunculkan pilihan ukuran kaos |
| status | Buka / Penuh / Tutup | Tutup = tidak ditampilkan |
| foto | link Google Drive | |
| ajakan | Satu malam, satu kota, ribuan langkah. | kalimat besar |
| deskripsi | ... | paragraf |
| wa_admin | 62812xxxx | opsional |

Acara yang tanggalnya sudah lewat otomatis tidak muncul di daftar (halaman detailnya tetap bisa dibuka dengan status SELESAI).

**Tab `Dokumentasi`**: `foto` (link Google Drive), `keterangan`, `acara` (opsional), `urutan`.

**Tab `Pengaturan`** (kolom `kunci`, `nilai`): `wa_admin_utama`, `link_grup_wa`, `link_instagram`, `sabtu_jam`, `sabtu_titik_kumpul`, `sabtu_link_maps`, `judul_pembuka`, `foto_pembuka` (1–3 link, dipisah koma).

**Foto Google Drive:** folder dibagikan "Siapa saja yang memiliki link". Website mengubah link berbagi Drive menjadi link gambar (`https://drive.google.com/thumbnail?id=<ID>&sz=w1600`). Akan dibuatkan panduan singkat untuk admin.

**Kalau Sheet gagal dimuat:** website menampilkan isi cadangan yang ikut disimpan di kode (data terakhir yang diketahui), sehingga halaman tidak pernah kosong.

## 8. Animasi

Pustaka: **GSAP + ScrollTrigger** (gratis) dan **Lenis** untuk gulir halus.

- Loading dengan garis progres, lalu transisi ke pembuka.
- Judul pembuka bergeser/membesar mengikuti gulir; foto pembuka berganti saat digulir.
- Teks muncul kata per kata/baris per baris saat masuk layar.
- Peta/siluet menyala: denyut dan putar pelan.
- Daftar acara: tiap baris masuk dari bawah berurutan; saat disentuh/hover, baris lain meredup.
- Galeri: foto muncul bertahap dengan sedikit efek parallax.
- Menu: panel turun dengan daftar yang muncul berurutan.
- Pengunjung yang mengaktifkan "kurangi gerakan" di HP-nya mendapat versi tanpa animasi besar.
- Target: tetap lancar di HP Android kelas menengah; gambar dimuat bertahap (lazy load).

## 9. Teknis lainnya

- Struktur: `index.html`, `acara.html`, `css/`, `js/`, `assets/` (logo, font, peta SVG, foto cadangan).
- Tanpa proses build; pustaka dimuat dari CDN (jsDelivr) atau disalin ke `assets/`.
- Hosting: **Netlify** (gratis, cukup seret-lepas folder atau sambung ke GitHub). Domain sendiri (mis. sumedangwalkers.id) opsional, keputusan pengurus.
- SEO dasar dan pratinjau saat dibagikan di WA/IG (judul, deskripsi, gambar).
- Bahasa Indonesia; beberapa slogan berbahasa Inggris sesuai IG.

## 10. Aset yang diperlukan dari komunitas

- File logo (sebaiknya PNG transparan atau SVG resolusi tinggi).
- 3–10 foto kegiatan terbaik (untuk pembuka dan cadangan).
- Nomor WA admin, link grup WA, jadwal dan titik kumpul Sabtu pagi.
- Data acara besar yang akan datang.

Selama aset belum ada, dipakai placeholder; website tetap bisa dibangun dan diuji.

## 11. Keputusan yang diserahkan ke pembuat

- Huruf persis yang dipakai (dalam batas gaya di bagian 5).
- Bentuk persis peta/siluet yang menyala.
- Detail waktu dan kurva animasi.
- Teks tombol dan pesan kecil (dalam gaya bahasa komunitas).
