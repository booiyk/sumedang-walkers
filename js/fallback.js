// DATA CONTOH / CADANGAN.
// Hanya dipakai selama SCRIPT_URL di js/config.js masih kosong. Setelah Spreadsheet tersambung, tidak pernah tampil.
// Selain acara yang ditandai ASLI, semua tanggal, nomor, teks, rute, dan titik pos di bawah adalah CONTOH.

export const fallbackEvents = [
  // ACARA ASLI, dari poster resmi. Letak toko Sumedang diperkirakan dari nomor rumah (No. 77).
  {
    id: 'jalan-panjang-eiger-2027', nama: 'Jalan Panjang with Eiger', tanggal: '2027-01-02', jam: '05.30',
    jarak: '26K', batas_waktu: '7 jam', titik_kumpul: 'Eiger Store Sumedang Kota', titik_finish: 'Eiger Store Jatinangor',
    koordinat: '-6.84446, 107.92467', link_maps: '', biaya: 'Rp50.000', status: 'Buka',
    tutup_daftar: '2026-12-30', ketentuan: 'Usia minimal 17 tahun', // usulan, menunggu panitia
    foto: 'assets/demo/ransel.webp',
    ajakan: 'Menyiasati elevasi & polusi.',
    deskripsi: 'Jalan kaki 26 km dari Eiger Store Sumedang Kota ke Eiger Store Jatinangor, dengan batas waktu 7 jam. Perjalanan ini tidak untuk semua orang. Tapi mungkin… ini untukmu.',
    titik_rute: 'Start Eiger Store Sumedang Kota: -6.84446, 107.92467 | Cadas Pangeran: -6.87932, 107.86511 | Alun-alun Tanjungsari: -6.9035, 107.80129 | Finish Eiger Store Jatinangor: -6.93556, 107.76611',
    susunan_acara: '05.30 Flag off dari Eiger Store Sumedang Kota | 12.30 Batas waktu tiba di Eiger Store Jatinangor',
    fasilitas: 'Nomor peserta (BIB) | Slayer finisher | Makan | Water station | Refreshment | Medicine',
    info_tambahan: 'Kegiatan ini self-supported: logistik, nutrisi, dan perlengkapan pribadi disiapkan sendiri oleh peserta. | Garis rute di peta adalah perkiraan lewat jalan utama. Ikuti arahan panitia di lapangan. | Didukung oleh Eiger dan Cerita Bakery.',
  },
  {
    id: 'night-walk-fest-2027', contoh: 'ya', nama: 'Sumedang Night Walk Fest', tanggal: '2027-08-21', jam: '18.00',
    jarak: '5K', titik_kumpul: 'Alun-alun Sumedang', link_maps: '', biaya: 'Rp75.000', status: 'Buka',
    foto: 'assets/demo/malam-siluet.webp', ajakan: 'Satu malam. Satu kota. Ribuan langkah.',
    deskripsi: 'Jalan malam keliling pusat kota Sumedang bersama ribuan walkers. Lampu kota, musik, dan langkah yang sama menuju garis akhir.',
    kuota: '2.000 peserta',
    titik_rute: 'Start Alun-alun: -6.8597, 107.92074 | Masjid Al-Furqan: -6.8537, 107.92411 | Tugu 0 KM Sumedang: -6.8474, 107.9238 | -6.84694, 107.92482 | Kelurahan Talun: -6.8518, 107.92528 | SMPN 1 Sumedang: -6.85721, 107.92419 | -6.8634, 107.9222 | Gedung Negara: -6.86122, 107.92016 | Finish Alun-alun: -6.8597, 107.92074',
    susunan_acara: '16.30 Ambil kaos dan registrasi ulang | 17.30 Pemanasan bareng | 18.00 Start dari Alun-alun | 19.30 Musik dan hiburan | 21.00 Selesai',
    fasilitas: 'Kaos peserta | Air minum di rute | Tim medis | Hiburan musik',
    bawaan: 'Sepatu yang nyaman | Lampu kecil atau senter | Jas hujan tipis | Botol minum sendiri',
    info_tambahan: 'Datang paling lambat 30 menit sebelum start.',
  },
  {
    id: 'extreme-walk-2027', contoh: 'ya', nama: 'Extreme Walk', tanggal: '2027-06-12', jam: '05.30',
    jarak: '12K', titik_kumpul: 'Kampus IPDN Jatinangor', link_maps: '', biaya: 'Rp50.000', status: 'Buka',
    foto: 'assets/demo/pendaki.webp', ajakan: 'Tanjakan bukan alasan untuk berhenti.',
    deskripsi: 'Rute menanjak dan menurun melewati perbukitan Sumedang. Untuk walkers yang ingin menantang diri.',
    kuota: '500 peserta',
    titik_rute: 'Start Kampus IPDN: -6.93192, 107.76329 | Rektorat Unpad: -6.92064, 107.77198 | Bumi Perkemahan Kiara Payung: -6.89713, 107.76418 | Kampus ITB: -6.93324, 107.76829 | Finish Kampus IPDN: -6.93192, 107.76329',
    susunan_acara: '04.30 Registrasi ulang | 05.15 Pengarahan rute | 05.30 Start | 07.00 Pos istirahat | 09.00 Finish dan foto bersama',
    fasilitas: 'Kaos peserta | Air minum di pos | Pemandu rute | Tim medis',
    bawaan: 'Sepatu dengan sol tidak licin | Topi | Camilan | Botol minum minimal 1 liter',
    info_tambahan: 'Rute menanjak. Pastikan badan sehat dan sudah biasa berjalan jauh.',
  },
  {
    id: 'ultra-walking-smd-bdg-2027', contoh: 'ya', nama: 'Ultra Walking SMD–BDG', tanggal: '2027-10-09', jam: '00.00',
    jarak: '45K', titik_kumpul: '0 KM Sumedang', link_maps: '', biaya: 'Gratis', status: 'Buka',
    foto: 'assets/demo/jalan-panjang.webp', ajakan: 'From zero to zero. Sumedang ke Bandung.',
    deskripsi: 'Berjalan dari titik 0 KM Sumedang ke titik 0 KM Bandung. Jarak jauh, langkah bersama.',
    titik_rute: 'Start Tugu 0 KM Sumedang: -6.8474, 107.9238 | Alun-alun Sumedang: -6.8597, 107.92074 | Cadas Pangeran: -6.87932, 107.86511 | Alun-alun Tanjungsari: -6.9035, 107.80129 | Jatinangor Town Square: -6.93476, 107.77186 | Masjid Besar Ujungberung: -6.91373, 107.70114 | Pasar Cicaheum: -6.90307, 107.65732 | Finish 0 KM Bandung: -6.92152, 107.61108',
    susunan_acara: '23.00 Kumpul dan registrasi ulang | 23.45 Doa dan pengarahan | 00.00 Start | 04.30 Istirahat subuh | 09.00 Perkiraan tiba di Bandung',
    fasilitas: 'Pendamping rute | Air minum di pos',
    bawaan: 'Sepatu yang sudah biasa dipakai | Senter atau headlamp | Jaket reflektif | Obat pribadi | Uang untuk pulang',
    info_tambahan: 'Start di depan Tugu 0 KM, Jl. Mayor Abdurrachman, sebelah utara jembatan Cipeles.',
  },
  {
    id: 'hut-sumedang-walk-2027', contoh: 'ya', nama: 'Hari Jadi Sumedang Walk', tanggal: '2027-04-24', jam: '06.00',
    jarak: '7K', titik_kumpul: 'Gedung Negara Sumedang', link_maps: '', biaya: 'Gratis', status: 'Penuh',
    foto: 'assets/demo/menyeberang.webp', ajakan: 'Merayakan kota dengan berjalan.',
    deskripsi: 'Jalan sehat memperingati Hari Jadi Sumedang.',
    kuota: '1.000 peserta',
    titik_rute: 'Start Gedung Negara: -6.86122, 107.92016 | Gunung Kunci: -6.85611, 107.91749 | Tugu 0 KM Sumedang: -6.8474, 107.9238 | Griya Plaza: -6.84006, 107.92597 | Stadion Ahmad Yani: -6.84344, 107.92602 | Kecamatan Sumedang Utara: -6.84904, 107.92741 | SMPN 1 Sumedang: -6.85721, 107.92419 | -6.8634, 107.9222 | Finish Gedung Negara: -6.86122, 107.92016',
    susunan_acara: '05.15 Registrasi ulang | 05.45 Pemanasan bareng | 06.00 Start | 07.30 Finish dan sarapan | 08.30 Pembagian hadiah',
    fasilitas: 'Air minum | Sarapan ringan | Tim medis',
    bawaan: 'Sepatu yang nyaman | Topi | Botol minum sendiri',
    info_tambahan: 'Terbuka untuk semua umur. Anak-anak wajib didampingi orang tua.',
  },
];

// Formulir pendaftaran, sama bentuknya dengan tab Formulir di Spreadsheet: satu baris = satu pertanyaan.
// Kolom acara kosong = dipakai semua acara yang tidak punya baris sendiri.
const EIGER = 'jalan-panjang-eiger-2027', NIGHT = 'night-walk-fest-2027', EXTREME = 'extreme-walk-2027';
const soal = (acara, pertanyaan, jenis, wajib = '', x = {}) => ({ acara, pertanyaan, jenis, wajib, ...x });
const KAOS = { pilihan: 'S | M | L | XL | XXL' };
const BAYAR_CONTOH = { pilihan: 'Transfer ke rekening yang diberikan panitia | Unggah bukti transfernya di bawah | Kirim pendaftaran' };
export const fallbackFormulir = [
  // Isi formulir panitia Jalan Panjang.
  soal(EIGER, 'Data diri', 'Langkah'),
  soal(EIGER, 'Nama lengkap sesuai KTP', 'Nama', 'ya'),
  soal(EIGER, 'No WhatsApp', 'Nomor WhatsApp', 'ya'),
  soal(EIGER, 'Usia', 'Angka', 'ya', { syarat: '17-99' }),
  soal(EIGER, 'Kota/Kabupaten', 'Teks singkat', 'ya'),
  soal(EIGER, 'Alamat tinggal lengkap', 'Teks panjang', 'ya'),
  soal(EIGER, 'Kontak darurat: nama lengkap', 'Teks singkat', 'ya'),
  soal(EIGER, 'Kontak darurat: nomor WA', 'Nomor telepon', 'ya'),
  soal(EIGER, 'Kontak darurat: hubungan', 'Teks singkat', 'ya', { keterangan: 'Mis. istri, kakak, teman' }),
  soal(EIGER, 'Kesiapan', 'Langkah'),
  soal(EIGER, 'Pernyataan peserta', 'Penjelasan', '', {
    keterangan: 'Dengan mengisi formulir ini, saya memahami dan menyetujui bahwa:',
    pilihan: 'Kegiatan ini merupakan aktivitas fisik ekstrem yang memiliki risiko tinggi, termasuk namun tidak terbatas pada kelelahan ekstrem, dehidrasi, cedera fisik, dan kondisi darurat lainnya. | Saya dalam kondisi kesehatan yang cukup baik untuk mengikuti kegiatan ini, dan bertanggung jawab penuh atas kondisi fisik saya sebelum, selama, dan setelah kegiatan. | Kegiatan ini diselenggarakan dengan konsep self-supported: peserta bertanggung jawab atas kebutuhan pribadi (logistik, nutrisi, perlengkapan, dll), dan panitia tidak menyediakan dukungan penuh seperti event komersial pada umumnya. | Panitia tidak bertanggung jawab atas cedera, kehilangan, atau risiko lain yang terjadi akibat kelalaian peserta, dan hanya berperan sebagai fasilitator kegiatan, bukan penjamin keselamatan individu. | Saya mengikuti kegiatan ini secara sadar, tanpa paksaan dari pihak mana pun, dengan kesiapan mental dan fisik pribadi.',
  }),
  soal(EIGER, 'Riwayat penyakit kronis selama 1 tahun terakhir (jika ada)', 'Teks singkat'),
  soal(EIGER, 'Apakah Anda pernah mengikuti aktivitas jalan kaki/lari jarak jauh sebelumnya (dengan jarak minimal 20 KM)?', 'Pilihan', 'ya', { pilihan: 'Pernah | Belum Pernah' }),
  soal(EIGER, 'Apakah Anda memahami bahwa ini adalah event self-supported?', 'Pilihan', 'ya', { pilihan: 'Ya | Belum', syarat: 'Ya' }),
  soal(EIGER, 'Jika diminta berhenti oleh panitia karena kondisi tidak memungkinkan, apakah Anda bersedia?', 'Pilihan', 'ya', { pilihan: 'Ya | Tidak', syarat: 'Ya' }),
  soal(EIGER, 'Saya mengikuti kegiatan ini secara sadar, memahami risiko yang ada, dan siap bertanggung jawab atas diri saya sendiri', 'Pilihan', 'ya', { pilihan: 'Setuju | Tidak', syarat: 'Setuju' }),
  soal(EIGER, 'Pembayaran', 'Langkah'),
  soal(EIGER, 'Size jersey official event (khusus yang pesan)', 'Pesanan', '', { pilihan: 'S | M | L | XL | 2XL | 3XL | 4XL', harga: 'Rp120.000', sampai: '2026-12-26' }),
  soal(EIGER, 'Total transfer', 'Pembayaran', '', { pilihan: 'Transfer ke BJB 0108078715100 a/n Mohamad Agus Taofik | Unggah foto bukti transfernya di bawah | Kirim pendaftaran' }),
  soal(EIGER, 'Upload bukti transfer HTM', 'Unggah berkas', 'ya'),
  // Contoh formulir untuk acara contoh.
  soal(NIGHT, 'Nama lengkap', 'Nama', 'ya'),
  soal(NIGHT, 'No. WhatsApp', 'Nomor WhatsApp', 'ya'),
  soal(NIGHT, 'Jenis kelamin', 'Pilihan', 'ya', { pilihan: 'Laki-laki | Perempuan' }),
  soal(NIGHT, 'Ukuran kaos', 'Pilihan', 'ya', KAOS),
  soal(NIGHT, 'Total transfer', 'Pembayaran', '', BAYAR_CONTOH),
  soal(NIGHT, 'Bukti transfer', 'Unggah berkas', 'ya'),
  soal(EXTREME, 'Nama lengkap', 'Nama', 'ya'),
  soal(EXTREME, 'No. WhatsApp', 'Nomor WhatsApp', 'ya'),
  soal(EXTREME, 'Usia', 'Angka', 'ya'),
  soal(EXTREME, 'Ukuran kaos', 'Pilihan', 'ya', KAOS),
  soal(EXTREME, 'Kontak darurat: nama lengkap', 'Teks singkat', 'ya'),
  soal(EXTREME, 'Kontak darurat: nomor WA', 'Nomor telepon', 'ya'),
  soal(EXTREME, 'Kesehatan', 'Centang', 'ya', { pilihan: 'Saya sehat dan siap berjalan 12K' }),
  soal(EXTREME, 'Total transfer', 'Pembayaran', '', BAYAR_CONTOH),
  soal(EXTREME, 'Bukti transfer', 'Unggah berkas', 'ya'),
  soal('', 'Nama lengkap', 'Nama', 'ya'),
  soal('', 'No. WhatsApp', 'Nomor WhatsApp', 'ya'),
  soal('', 'Jenis kelamin', 'Pilihan', 'ya', { pilihan: 'Laki-laki | Perempuan' }),
  soal('', 'Catatan', 'Teks panjang', '', { keterangan: 'Mis. ikut bersama 2 teman' }),
];

// Foto demo dari Unsplash (lihat assets/demo/SUMBER.md), bukan foto kegiatan asli.
export const fallbackGallery = ['sahabat', 'gang', 'pendaki', 'rangkul', 'bertiga', 'siluet', 'jalan-panjang', 'menyeberang'].map((n, i) => ({
  foto: `assets/demo/${n}.webp`, keterangan: 'Foto demo (Unsplash)', acara: '', urutan: String(i + 1),
}));

export const fallbackTanya = [
  { pertanyaan: 'Boleh datang sendirian?', jawaban: 'Boleh. Sapa saja siapa pun di titik kumpul, nanti jalannya bareng.' },
  { pertanyaan: 'Harus daftar dulu?', jawaban: 'Untuk jalan Sabtu tidak perlu, langsung datang. Pendaftaran hanya untuk acara besar, lewat halaman acaranya.' },
  { pertanyaan: 'Boleh bawa anak?', jawaban: 'Boleh, asal didampingi orang tua dan jaraknya disesuaikan dengan kemampuan anak.' },
  { pertanyaan: 'Kalau jalanku pelan?', jawaban: 'Tidak apa-apa, ini bukan lomba. Jalan sesuai kemampuanmu.' },
  { pertanyaan: 'Kalau hujan bagaimana?', jawaban: 'Kabar jadi atau tidaknya diumumkan di grup WhatsApp sebelum berangkat.' },
  { pertanyaan: 'Perlu bawa apa?', jawaban: 'Sepatu yang nyaman dan botol minum sendiri sudah cukup.' },
  // Khusus Jalan Panjang, tampil di halaman acaranya. Yang jawabannya kosong menunggu panitia dan tidak tampil.
  { acara: EIGER, pertanyaan: 'Boleh pesan jersey lebih dari satu?', jawaban: 'Boleh. Isi jumlahnya untuk tiap ukuran di formulir. Totalnya terhitung otomatis.' },
  { acara: EIGER, pertanyaan: 'Bisa mendaftarkan teman atau keluarga?', jawaban: 'Bisa, sampai 5 orang dengan satu nomor WhatsApp. Daftarkan satu per satu.' },
  { acara: EIGER, pertanyaan: 'Bagaimana tahu pembayaranku sudah diterima?', jawaban: 'Simpan kode pendaftaranmu, lalu buka "Sudah daftar? Cek statusnya" di bawah formulir.' },
  { acara: EIGER, pertanyaan: 'Kapan dan di mana mengambil BIB?', jawaban: '' },
  { acara: EIGER, pertanyaan: 'Bagaimana pulang dari Jatinangor?', jawaban: '' },
  { acara: EIGER, pertanyaan: 'Ada penitipan barang?', jawaban: '' },
  { acara: EIGER, pertanyaan: 'Berapa ukuran jersey-nya?', jawaban: '' },
  { acara: EIGER, pertanyaan: 'Kalau batal, uangnya kembali?', jawaban: '' },
];

export const fallbackSettings = {
  wa_admin_utama: '', // belum ada: di mode contoh, WhatsApp meminta pengunjung memilih kontak sendiri
  link_grup_wa: 'https://chat.whatsapp.com/EcKV3Hh0KYqCaxmOG18KD3', // dari bio Instagram
  link_instagram: 'https://www.instagram.com/sumedang_walkers',
  tentang: 'Komunitas jalan kaki dari Sumedang. Kami jalan bareng setiap Sabtu pagi, dan sesekali membuat acara jalan yang lebih besar untuk semua orang.',
  angka: '11,3rb: pengikut Instagram | 52: Sabtu dalam setahun | Gratis: ikut jalan Sabtu',
  pengurus: '',
  sabtu_jam: '06.00',
  sabtu_titik_kumpul: 'Alun-alun Sumedang',
  sabtu_link_maps: '',
  sabtu_jarak: '3K',
  sabtu_libur: '2027-01-02', // bersamaan dengan Jalan Panjang with Eiger
  sabtu_catatan: '',
  sabtu_foto: 'assets/demo/jalan-pagi.webp',
  sabtu_rute: 'Start Alun-alun: -6.8597, 107.92074 | Griya Plaza: -6.85638, 107.92174 | Masjid Al-Furqan: -6.8537, 107.92411 | SMPN 1 Sumedang: -6.85721, 107.92419 | -6.8634, 107.9222 | Gedung Negara: -6.86122, 107.92016 | Finish Alun-alun: -6.8597, 107.92074',
  sabtu_deskripsi: 'Gratis dan terbuka untuk semua, tidak perlu daftar. Rute dan jam di halaman ini masih contoh.',
  sabtu_susunan: '05.45 Kumpul dan kenalan | 06.00 Mulai jalan | 07.00 Kembali ke Alun-alun',
  sabtu_bawaan: 'Sepatu yang nyaman | Botol minum sendiri',
  judul_pembuka: 'Sumedang Walkers',
  foto_pembuka: ['fajar', 'menyeberang', 'siluet', 'jalan-pagi', 'sahabat', 'bertiga'].map(n => `assets/demo/${n}.webp`).join(','),
};
