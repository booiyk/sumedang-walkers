// DATA CONTOH / CADANGAN.
// Dipakai saat Google Sheet belum diatur atau gagal dimuat.
// Ganti dengan data asli (atau salin isi Sheet terbaru ke sini sesekali).
// Semua tanggal, nomor, teks, rute, dan titik pos di bawah adalah CONTOH.

export const fallbackEvents = [
  {
    id: 'night-walk-fest-2027', nama: 'Sumedang Night Walk Fest', tanggal: '2027-08-21', jam: '18.00',
    jarak: '5K', titik_kumpul: 'Alun-alun Sumedang', link_maps: '', biaya: 'Rp75.000', ada_kaos: 'ya', status: 'Buka',
    foto: 'assets/demo/malam-festival.jpg', ajakan: 'Satu malam. Satu kota. Ribuan langkah.',
    deskripsi: 'Jalan malam keliling pusat kota Sumedang bersama ribuan walkers. Lampu kota, musik, dan langkah yang sama menuju garis akhir.',
    wa_admin: '',
    kuota: '2.000 peserta',
    titik_rute: 'Start Alun-alun: -6.8597, 107.92074 | Masjid Al-Furqan: -6.8537, 107.92411 | Tugu 0 KM Sumedang: -6.8474, 107.9238 | -6.84694, 107.92482 | Kelurahan Talun: -6.8518, 107.92528 | SMPN 1 Sumedang: -6.85721, 107.92419 | -6.8634, 107.9222 | Gedung Negara: -6.86122, 107.92016 | Finish Alun-alun: -6.8597, 107.92074',
    susunan_acara: '16.30 Ambil kaos dan registrasi ulang | 17.30 Pemanasan bareng | 18.00 Start dari Alun-alun | 19.30 Musik dan hiburan | 21.00 Selesai',
    fasilitas: 'Kaos peserta | Air minum di rute | Tim medis | Hiburan musik',
    bawaan: 'Sepatu yang nyaman | Lampu kecil atau senter | Jas hujan tipis | Botol minum sendiri',
    info_tambahan: 'Datang paling lambat 30 menit sebelum start.',
  },
  {
    id: 'extreme-walk-2027', nama: 'Extreme Walk', tanggal: '2027-06-12', jam: '05.30',
    jarak: '12K', titik_kumpul: 'Kampus IPDN Jatinangor', link_maps: '', biaya: 'Rp50.000', ada_kaos: 'ya', status: 'Buka',
    foto: 'assets/demo/pendaki.jpg', ajakan: 'Tanjakan bukan alasan untuk berhenti.',
    deskripsi: 'Rute menanjak dan menurun melewati perbukitan Sumedang. Untuk walkers yang ingin menantang diri.',
    wa_admin: '',
    kuota: '500 peserta',
    titik_rute: 'Start Kampus IPDN: -6.93192, 107.76329 | Rektorat Unpad: -6.92064, 107.77198 | Bumi Perkemahan Kiara Payung: -6.89713, 107.76418 | Kampus ITB: -6.93324, 107.76829 | Finish Kampus IPDN: -6.93192, 107.76329',
    susunan_acara: '04.30 Registrasi ulang | 05.15 Pengarahan rute | 05.30 Start | 07.00 Pos istirahat | 09.00 Finish dan foto bersama',
    fasilitas: 'Kaos peserta | Air minum di pos | Pemandu rute | Tim medis',
    bawaan: 'Sepatu dengan sol tidak licin | Topi | Camilan | Botol minum minimal 1 liter',
    info_tambahan: 'Rute menanjak. Pastikan badan sehat dan sudah biasa berjalan jauh.',
  },
  {
    id: 'ultra-walking-smd-bdg-2027', nama: 'Ultra Walking SMD–BDG', tanggal: '2027-10-09', jam: '00.00',
    jarak: '45K', titik_kumpul: '0 KM Sumedang', link_maps: '', biaya: 'Gratis', ada_kaos: 'tidak', status: 'Buka',
    foto: 'assets/demo/jalan-panjang.jpg', ajakan: 'From zero to zero. Sumedang ke Bandung.',
    deskripsi: 'Berjalan dari titik 0 KM Sumedang ke titik 0 KM Bandung. Jarak jauh, langkah bersama.',
    wa_admin: '',
    titik_rute: 'Start Tugu 0 KM Sumedang: -6.8474, 107.9238 | Alun-alun Sumedang: -6.8597, 107.92074 | Cadas Pangeran: -6.87932, 107.86511 | Alun-alun Tanjungsari: -6.9035, 107.80129 | Jatinangor Town Square: -6.93476, 107.77186 | Masjid Besar Ujungberung: -6.91373, 107.70114 | Pasar Cicaheum: -6.90307, 107.65732 | Finish 0 KM Bandung: -6.92152, 107.61108',
    susunan_acara: '23.00 Kumpul dan registrasi ulang | 23.45 Doa dan pengarahan | 00.00 Start | 04.30 Istirahat subuh | 09.00 Perkiraan tiba di Bandung',
    fasilitas: 'Pendamping rute | Air minum di pos',
    bawaan: 'Sepatu yang sudah biasa dipakai | Senter atau headlamp | Jaket reflektif | Obat pribadi | Uang untuk pulang',
    info_tambahan: 'Start di depan Tugu 0 KM, Jl. Mayor Abdurrachman, sebelah utara jembatan Cipeles.',
  },
  {
    id: 'hut-sumedang-walk-2027', nama: 'Hari Jadi Sumedang Walk', tanggal: '2027-04-24', jam: '06.00',
    jarak: '7K', titik_kumpul: 'Gedung Negara Sumedang', link_maps: '', biaya: 'Gratis', ada_kaos: 'tidak', status: 'Penuh',
    foto: 'assets/demo/ramai-jalan.jpg', ajakan: 'Merayakan kota dengan berjalan.',
    deskripsi: 'Jalan sehat memperingati Hari Jadi Sumedang.',
    wa_admin: '',
    kuota: '1.000 peserta',
    titik_rute: 'Start Gedung Negara: -6.86122, 107.92016 | Gunung Kunci: -6.85611, 107.91749 | Tugu 0 KM Sumedang: -6.8474, 107.9238 | Griya Plaza: -6.84006, 107.92597 | Stadion Ahmad Yani: -6.84344, 107.92602 | Kecamatan Sumedang Utara: -6.84904, 107.92741 | SMPN 1 Sumedang: -6.85721, 107.92419 | -6.8634, 107.9222 | Finish Gedung Negara: -6.86122, 107.92016',
    susunan_acara: '05.15 Registrasi ulang | 05.45 Pemanasan bareng | 06.00 Start | 07.30 Finish dan sarapan | 08.30 Pembagian hadiah',
    fasilitas: 'Air minum | Sarapan ringan | Tim medis',
    bawaan: 'Sepatu yang nyaman | Topi | Botol minum sendiri',
    info_tambahan: 'Terbuka untuk semua umur. Anak-anak wajib didampingi orang tua.',
  },
];

// Foto demo dari Unsplash (lihat assets/demo/SUMBER.md), bukan foto kegiatan asli.
export const fallbackGallery = ['fajar', 'ramai-jalan', 'sahabat', 'konfeti', 'gang', 'rangkul', 'ransel', 'pendaki'].map((n, i) => ({
  foto: `assets/demo/${n}.jpg`, keterangan: 'Foto demo (Unsplash)', acara: '', urutan: String(i + 1),
}));

export const fallbackSettings = {
  wa_admin_utama: '6281200000000', // CONTOH — ganti dengan nomor admin
  link_grup_wa: 'https://chat.whatsapp.com/',
  link_instagram: 'https://www.instagram.com/sumedang_walkers',
  sabtu_jam: '06.00',
  sabtu_titik_kumpul: 'Alun-alun Sumedang',
  sabtu_link_maps: '',
  judul_pembuka: 'Sumedang Walkers',
  foto_pembuka: 'assets/demo/malam-ramai.jpg,assets/demo/ramai-jalan.jpg,assets/demo/sahabat.jpg,assets/demo/gang.jpg,assets/demo/malam-festival.jpg,assets/demo/rangkul.jpg',
};
