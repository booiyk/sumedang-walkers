// DATA CONTOH / CADANGAN.
// Dipakai saat Google Sheet belum diatur atau gagal dimuat.
// Ganti dengan data asli (atau salin isi Sheet terbaru ke sini sesekali).
// Semua tanggal, nomor, dan teks di bawah adalah CONTOH.

export const fallbackEvents = [
  {
    id: 'night-walk-fest-2027', nama: 'Sumedang Night Walk Fest', tanggal: '2027-08-21', jam: '18.00',
    jarak: '5K', titik_kumpul: 'Alun-alun Sumedang', link_maps: '', biaya: 'Rp75.000', ada_kaos: 'ya', status: 'Buka',
    foto: 'assets/demo/malam-festival.jpg', ajakan: 'Satu malam. Satu kota. Ribuan langkah.',
    deskripsi: 'Jalan malam keliling pusat kota Sumedang bersama ribuan walkers. Lampu kota, musik, dan langkah yang sama menuju garis akhir.',
    wa_admin: '',
  },
  {
    id: 'extreme-walk-2027', nama: 'Extreme Walk', tanggal: '2027-06-12', jam: '05.30',
    jarak: '12K', titik_kumpul: 'Kampus IPDN Jatinangor', link_maps: '', biaya: 'Rp50.000', ada_kaos: 'ya', status: 'Buka',
    foto: 'assets/demo/pendaki.jpg', ajakan: 'Tanjakan bukan alasan untuk berhenti.',
    deskripsi: 'Rute menanjak dan menurun melewati perbukitan Sumedang. Untuk walkers yang ingin menantang diri.',
    wa_admin: '',
  },
  {
    id: 'ultra-walking-smd-bdg-2027', nama: 'Ultra Walking SMD–BDG', tanggal: '2027-10-09', jam: '00.00',
    jarak: '45K', titik_kumpul: '0 KM Sumedang', link_maps: '', biaya: 'Gratis', ada_kaos: 'tidak', status: 'Buka',
    foto: 'assets/demo/jalan-panjang.jpg', ajakan: 'From zero to zero. Sumedang ke Bandung.',
    deskripsi: 'Berjalan dari titik 0 KM Sumedang ke titik 0 KM Bandung. Jarak jauh, langkah bersama.',
    wa_admin: '',
  },
  {
    id: 'hut-sumedang-walk-2027', nama: 'Hari Jadi Sumedang Walk', tanggal: '2027-04-24', jam: '06.00',
    jarak: '7K', titik_kumpul: 'Gedung Negara Sumedang', link_maps: '', biaya: 'Gratis', ada_kaos: 'tidak', status: 'Penuh',
    foto: 'assets/demo/ramai-jalan.jpg', ajakan: 'Merayakan kota dengan berjalan.',
    deskripsi: 'Jalan sehat memperingati Hari Jadi Sumedang.',
    wa_admin: '',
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
