# Membuat template Spreadsheet admin dari isi js/fallback.js. Jalankan: python3 alat/template.py (perlu openpyxl).
import json, subprocess
from pathlib import Path
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter as L
from openpyxl.worksheet.datavalidation import DataValidation

R = Path(__file__).resolve().parent.parent
d = json.loads(subprocess.run(['node', '--input-type=module', '-e', "const f=await import('./js/fallback.js');console.log(JSON.stringify({e:f.fallbackEvents,t:f.fallbackTanya,s:f.fallbackSettings,f:f.fallbackFormulir}))"], capture_output=True, text=True, check=True, cwd=R).stdout)
F, OR, INK = 'Arial', 'FE4119', '160503'
judul = Font(name=F, bold=True, color='FFFFFF', size=11); teks = Font(name=F, size=11); abu = Font(name=F, size=11, color='666666')
tipis = Side(style='thin', color='DDDDDD'); wrap = Alignment(wrap_text=True, vertical='top')
kuning = PatternFill('solid', fgColor='FFF3C4'); kepala = PatternFill('solid', fgColor=INK)
br = lambda s: str(s or '').replace(' | ', '\n')
wb = Workbook()


def tab(nama, kolom, baris, lebar, isian, sampai):
    w = wb.create_sheet(nama)
    for i, k in enumerate(kolom, 1):
        c = w.cell(1, i, k); c.font = judul; c.fill = kepala; c.number_format = '@'; c.alignment = Alignment(vertical='center')
        w.column_dimensions[L(i)].width = lebar[i - 1]
    for r in range(2, sampai + 1):
        for i in range(1, len(kolom) + 1):
            v = baris[r - 2][i - 1] if r - 2 < len(baris) else None
            c = w.cell(r, i, v or None); c.font = teks; c.alignment = wrap; c.number_format = '@'; c.border = Border(bottom=tipis, right=tipis)
            if i in isian: c.fill = kuning
    w.freeze_panes = 'B2'; w.row_dimensions[1].height = 24
    return w


def pilihan(w, daerah, isi):
    v = DataValidation(type='list', formula1=isi, allow_blank=True); v.showErrorMessage = isi.startswith('"')
    w.add_data_validation(v); v.add(daerah)
    return v


def kunci_nilai(nama, baris):
    w = tab(nama, ['kunci', 'nilai', 'penjelasan'], baris, [24, 58, 84], [2], len(baris) + 1)
    for r in range(2, len(baris) + 2): w.cell(r, 1).font = Font(name=F, size=11, bold=True); w.cell(r, 3).font = abu


s = d['s']; lokal = lambda k: br(s[k])
kunci_nilai('Tampilan', [
    ('warna_utama', '#fe4119', 'Warna oranye website. Tulis kode warna, mis. #fe4119. Warna yang terlalu gelap diabaikan karena tulisannya tidak terbaca.'),
    ('warna_latar', '#0b0b0c', 'Warna latar gelap. Warna yang terlalu terang diabaikan.'),
    ('logo', '', 'Link gambar logo di Google Drive (PNG transparan). Kosong = logo sementara.'),
    ('judul_pembuka', s['judul_pembuka'], 'Judul besar di layar pembuka.'),
    ('teks_pembuka', 'Every Saturday morning.\nNever stop!', 'Tulisan kecil di bawah layar pembuka.'),
    ('foto_pembuka', '', '1 sampai 6 link foto Google Drive, dipisah koma. Pilih foto yang gelap-terangnya jelas dan ada orangnya. Kosong = foto demo.'),
    ('judul_tentang', 'Berjalan.\nBerdampak.', 'Judul besar bagian tentang. Satu baris di sini = satu baris di HP.'),
    ('tentang', s['tentang'], 'Cerita singkat komunitas, 1 sampai 3 kalimat.'),
    ('angka', lokal('angka'), 'Angka besar di bawah cerita, paling banyak 4. Satu per baris: angka: keterangan.'),
    ('pengurus', '', 'Satu orang per baris: Nama: peran. Kosong = tidak tampil.'),
    ('teks_berjalan', 'Stride for health\nWalk for fun\nNever stop', 'Tulisan pada pita yang berjalan, satu per baris.'),
    ('judul_terdekat', 'Acara terdekat', 'Judul di atas acara yang paling dekat. Acaranya dipilih otomatis dari tanggalnya.'),
    ('judul_acara', 'Acara berikutnya', 'Judul daftar acara lainnya.'),
    ('judul_dokumentasi', 'Dokumentasi', 'Judul galeri foto.'),
    ('judul_tanya', 'Baru\nikutan?', 'Judul bagian tanya jawab.'),
    ('judul_sabtu', 'Setiap\nSabtu', 'Judul bagian jalan Sabtu.'),
    ('teks_sabtu', 'Gratis dan terbuka untuk semua. Datang saja, kenalan, lalu jalan bareng.', 'Kalimat setelah jam dan tempat jalan Sabtu.'),
    ('judul_gabung', 'Never\nstop.', 'Judul bagian paling bawah.'),
    ('teks_gabung', 'Kamu sudah jalan {langkah} langkah di halaman ini. Lanjutkan di jalan sungguhan bareng kami.', '{langkah} diganti otomatis dengan jumlah langkah pengunjung.'),
    ('teks_kaki', 'Stride for health, walk for fun.', 'Tulisan di kaki halaman.'),
    ('judul_daftar', 'Ikut jalan', 'Judul di atas formulir pendaftaran.'),
    ('tombol_daftar', 'Daftar sekarang', 'Tulisan tombol di halaman acara yang menuju formulir.'),
    ('tombol_kirim', 'Kirim pendaftaran', 'Tulisan tombol kirim di bawah formulir.'),
    ('sembunyikan', '', 'Bagian beranda yang tidak ditampilkan, dipisah koma: teks berjalan, acara, dokumentasi, tanya jawab, jalan sabtu, gabung.'),
])
kunci_nilai('Pengaturan', [
    ('wa_admin_utama', '', 'Nomor WhatsApp admin, mis. 081234567890. Dipakai tombol Tanya admin dan Kabari admin. Kosong = tombolnya menuju Instagram.'),
    ('email_panitia', '', 'Email yang diberi tahu setiap ada pendaftar baru, dan sekali saat website pertama kali tersambung. Boleh lebih dari satu, dipisah koma. Tidak pernah tampil di website. Kosong = tanpa email.'),
    ('pin_panitia', '', 'PIN untuk halaman absen (panitia.html). Terisi otomatis saat Siapkan dijalankan. Kalau diganti sendiri: minimal 8, campuran huruf dan angka, dan tidak mudah ditebak. Berikan hanya ke panitia. Tidak pernah tampil di website.'),
    ('data_dihapus', '', 'Kapan data peserta dihapus, mis. 30 hari setelah acara. Tampil di bawah formulir. Menghapusnya tetap dilakukan panitia, tidak otomatis. Kosong = tidak ditampilkan.'),
    ('link_grup_wa', '', 'Link undangan grup WhatsApp, sama dengan yang di bio Instagram. Kosong = tombol grup tidak tampil, dan pengunjung diarahkan ke Instagram.'),
    ('link_instagram', s['link_instagram'], 'Link Instagram.'),
    ('sabtu_jam', s['sabtu_jam'], 'Jam mulai jalan Sabtu.'),
    ('sabtu_titik_kumpul', s['sabtu_titik_kumpul'], 'Titik kumpul jalan Sabtu.'),
    ('sabtu_jarak', '', 'Mis. 3K. Lama jalan dihitung otomatis. Kosong = tidak ditampilkan.'),
    ('sabtu_rute', '', 'Titik rute dari start sampai finish, ditulis seperti titik_rute di tab Acara. Kosong = peta hanya menampilkan titik kumpul.'),
    ('sabtu_susunan', '', 'Satu kegiatan per baris, diawali jam, mis. 05.45 Kumpul dan kenalan.'),
    ('sabtu_bawaan', lokal('sabtu_bawaan'), 'Yang perlu dibawa, satu per baris.'),
    ('sabtu_deskripsi', '', 'Penjelasan di halaman jalan Sabtu.'),
    ('sabtu_foto', '', 'Link foto Google Drive untuk halaman jalan Sabtu.'),
    ('sabtu_libur', s['sabtu_libur'], 'Tanggal libur dipisah koma, mis. 2027-03-20, 2027-03-27. Isi ya kalau libur sampai ada kabar. Hitung mundur ikut menyesuaikan.'),
    ('sabtu_catatan', '', 'Pengumuman singkat untuk Sabtu ini. Kosongkan lagi kalau sudah lewat.'),
    ('sabtu_link_maps', '', 'Link Google Maps titik kumpul.'),
    ('tombol_maps', '', 'Isi ya untuk menampilkan tombol yang membuka Google Maps (Arah ke sini dan rute lengkap). Kosong = tombolnya tidak tampil; peta di website tetap ada.'),
])

KA = [('id', 24, 'Kode acara: huruf kecil, angka, dan tanda hubung. Jadi alamat halamannya; jangan diubah setelah link-nya dibagikan.'),
      ('nama', 27, 'Nama acara.'), ('tanggal', 13, 'Mis. 2027-08-21 atau 21/08/2027.'), ('jam', 9, 'Mis. 05.30.'), ('jarak', 9, 'Mis. 5K. Perkiraan langkah dan waktu dihitung otomatis.'),
      ('batas_waktu', 13, 'Mis. 7 jam.'), ('tutup_daftar', 14, 'Tanggal terakhir pendaftaran, mis. 28/12/2026. Hari itu masih bisa daftar, besoknya tertutup sendiri. Kosong = dibuka sampai acaranya mulai.'), ('titik_kumpul', 26, 'Nama tempat start.'), ('titik_finish', 24, 'Kalau berbeda dari titik kumpul.'),
      ('biaya', 13, 'Gratis atau mis. Rp50.000. Menjadi dasar hitungan total transfer di formulir.'), ('status', 11, 'Buka = bisa daftar. Penuh = tampil, tidak bisa daftar. Tutup = tidak tampil di daftar acara.'),
      ('kuota', 16, 'Mis. 500 peserta. Pendaftaran otomatis tertutup begitu jumlahnya tercapai. Peserta dengan status_bayar Ditolak tidak dihitung. Kosong = tidak dibatasi.'), ('foto', 34, 'Link foto Google Drive.'), ('posisi_foto', 13, 'Bagian foto yang tetap terlihat di layar HP.'),
      ('poster', 34, 'Link gambar poster. Kalau diisi, muncul tombol Lihat poster.'), ('ajakan', 32, 'Kalimat besar di halaman acara.'), ('deskripsi', 44, 'Penjelasan acara.'),
      ('susunan_acara', 36, 'Satu kegiatan per baris, diawali jam.'), ('fasilitas', 28, 'Yang didapat peserta, satu per baris.'), ('bawaan', 30, 'Yang perlu dibawa, satu per baris.'), ('info_tambahan', 34, 'Catatan lain, satu per baris.'),
      ('ketentuan', 44, 'Aturan acara, satu per baris: uang kembali atau tidak kalau batal, kalau acara diundur, cara mengambil jersey. Kosong = tidak tampil.'),
      ('koordinat', 24, 'Letak titik kumpul, mis. -6.8597, 107.92074. Di Google Maps: tekan lama lokasinya, lalu salin angkanya.'),
      ('titik_rute', 44, 'Titik rute dari start sampai finish, satu per baris: Nama titik: lintang, bujur. Baris berisi angka saja hanya membelokkan garis.'),
      ('link_maps', 26, 'Link Google Maps.'), ('wa_admin', 17, 'Nomor admin khusus acara ini.'), ('link_daftar', 30, 'Kalau pendaftaran memakai situs lain, isi link-nya di sini. Formulir di website tidak dipakai.'),
      ('google_form', 34, 'Boleh kosong. Link EDIT Google Form panitia, kalau pendaftaran juga ingin disalin ke sana. Tidak pernah tampil di website.'), ('catatan_admin', 34, 'Catatan panitia. Tidak pernah tampil di website.')]
ev = {e['id']: e for e in d['e']}


def acara(id, contoh):
    e = dict(ev[id]); e['foto'] = '' if contoh else e['foto']
    if contoh: e['status'] = 'Tutup'
    else: e['catatan_admin'] = 'Usulan, belum dari panitia: pendaftaran tutup 30 Desember 2026, jersey bisa dipesan sampai 26 Desember 2026 (kolom sampai di tab Formulir), usia minimal 17 tahun (kolom syarat di tab Formulir). Nomor rekening diisi di tab Formulir, baris Total transfer.'
    return [br(e.get(k)) for k, _, _ in KA]


TIGA = ['jalan-panjang-eiger-2027', 'night-walk-fest-2027', 'extreme-walk-2027']
w = tab('Acara', [k for k, _, _ in KA], [acara(i, i != TIGA[0]) for i in TIGA], [x for _, x, _ in KA], range(1, len(KA) + 1), 40)
huruf = lambda k: L([x for x, _, _ in KA].index(k) + 1)
pilihan(w, f"{huruf('status')}2:{huruf('status')}200", '"Buka,Penuh,Tutup"'); pilihan(w, f"{huruf('posisi_foto')}2:{huruf('posisi_foto')}200", '"kiri,tengah,kanan"')

JENIS = [('Nama', 'Nama peserta. Dipakai sebagai nama di tab Peserta, jadi sebaiknya selalu ada satu.'), ('Nomor WhatsApp', 'Nomor peserta. Nomor yang salah tulis ditolak.'), ('Nomor telepon', 'Nomor orang lain, mis. kontak darurat. Harus berbeda dari nomor peserta.'),
         ('Teks singkat', 'Jawaban satu baris.'), ('Teks panjang', 'Jawaban beberapa baris, mis. alamat.'), ('Angka', 'Hanya menerima angka, mis. usia.'), ('Email', 'Alamat email.'), ('Tanggal', 'Peserta memilih tanggal.'),
         ('Pilihan', 'Pilih satu. Isi kolom pilihan, satu per baris.'), ('Daftar turun', 'Pilih satu dari daftar yang panjang.'), ('Centang', 'Boleh pilih lebih dari satu. Dengan satu pilihan saja, menjadi kotak persetujuan.'),
         ('Pesanan', 'Peserta mengisi jumlah untuk tiap pilihan, mis. ukuran jersey. Kolom harga = harga satu barang, otomatis masuk ke total.'),
         ('Unggah berkas', 'Foto atau PDF, mis. bukti transfer. Tersimpan di Google Drive, link-nya masuk ke tab Peserta.'),
         ('Penjelasan', 'Bukan pertanyaan. Judul dari kolom pertanyaan, poin-poinnya dari kolom pilihan, mis. pernyataan peserta.'), ('Pembayaran', 'Bukan pertanyaan. Menampilkan total otomatis dan langkah bayar dari kolom pilihan.'),
         ('Langkah', 'Bukan pertanyaan. Membagi formulir: semua baris di bawahnya masuk ke langkah ini, mis. Data diri. Tanpa baris ini, formulir tampil sekaligus.')]
KF = ['acara', 'pertanyaan', 'jenis', 'wajib', 'pilihan', 'harga', 'keterangan', 'foto', 'syarat', 'sampai']
w = tab('Formulir', KF, [[br(x.get(k)) for k in KF] for x in d['f']], [28, 56, 18, 9, 50, 13, 40, 34, 22, 14], range(1, 11), 120)
pilihan(w, 'A2:A300', 'Acara!$A$2:$A$200')
validasi_jenis = pilihan(w, 'C2:C300', 'Petunjuk!$A$1') # barisnya diisi setelah daftar jenis tertulis di tab Petunjuk
pilihan(w, 'D2:D300', '"ya,tidak"')
w = tab('Dokumentasi', ['foto', 'keterangan', 'acara', 'urutan'], [], [60, 40, 28, 10], range(1, 5), 60)
pilihan(w, 'C2:C300', 'Acara!$A$2:$A$200')
w = tab('Tanya', ['pertanyaan', 'jawaban', 'acara'], [[x['pertanyaan'], x['jawaban'], x.get('acara')] for x in d['t']], [46, 90, 28], [1, 2, 3], 40)
pilihan(w, 'C2:C300', 'Acara!$A$2:$A$200')

KP = ['kode', 'waktu', 'acara', 'nama', 'wa', 'total', 'status_bayar', 'hadir', 'finish', 'kabari', 'google_form', 'id_acara']
w = wb.create_sheet('Peserta')
for i, k in enumerate(KP, 1):
    c = w.cell(1, i, k); c.font = judul; c.fill = kepala; w.column_dimensions[L(i)].width = [12, 20, 28, 28, 18, 14, 15, 9, 9, 17, 18, 26][i - 1]
w.freeze_panes = 'E2'; w.row_dimensions[1].height = 24
pilihan(w, 'G2:G5000', '"Belum dicek,Lunas,Ditolak"'); pilihan(w, 'H2:H5000', '"ya"')
w = wb.create_sheet('Rekap'); w.cell(1, 1, 'Terisi otomatis setelah skrip dipasang. Jangan diubah di sini.').font = abu
for i, x in enumerate([32, 40, 20, 14, 14, 16, 18, 10, 10, 16], 1): w.column_dimensions[L(i)].width = x

p = wb['Sheet']; p.title = 'Petunjuk'; p.column_dimensions['A'].width = 24; p.column_dimensions['B'].width = 112; p.sheet_view.showGridLines = False
r = 1; sub = Font(name=F, size=13, bold=True, color='C22E0C')


def tulis(a, b=None, gaya=None):
    global r
    x = p.cell(r, 1, a); x.font = gaya or Font(name=F, size=11, bold=True); x.alignment = Alignment(vertical='top', wrap_text=gaya is None)
    if b is not None: y = p.cell(r, 2, b); y.font = teks; y.alignment = wrap
    r += 1


tulis('Spreadsheet admin Sumedang Walkers', gaya=Font(name=F, size=18, bold=True)); r += 1
tulis('Isi tiap tab', gaya=sub)
for a, b in [('Tampilan', 'Warna, logo, judul, tulisan, dan bagian yang disembunyikan.'), ('Pengaturan', 'Nomor admin, link, dan jalan Sabtu.'), ('Acara', 'Jadwal dan isi halaman tiap acara. Satu baris = satu acara.'),
             ('Formulir', 'Pertanyaan pendaftaran. Satu baris = satu pertanyaan, urutannya sama dengan di website.'), ('Dokumentasi', 'Foto di galeri beranda. Kalau kolom acara diisi, fotonya juga tampil di halaman acara itu, mis. foto peserta setelah acaranya selesai.'), ('Tanya', 'Tanya jawab. Isinya masih draf; sesuaikan dulu. Kolom acara kosong = tampil di beranda, diisi id acara = tampil di halaman acara itu. Yang belum dijawab tidak tampil di website.'),
             ('Peserta', 'Terisi otomatis dari pendaftaran di website. Yang diisi admin hanya status_bayar, dan hadir di hari acara. Kolom finish berisi jam tiba, terisi dari halaman absen. Setelah status_bayar diubah, kolom kabari berisi link WhatsApp yang pesannya sudah tertulis; ketuk untuk mengabari peserta. Kolom baru muncul sendiri kalau ada pertanyaan baru.'),
             ('Rekap', 'Terisi otomatis. Baris pertama menunjukkan apakah website sudah tersambung ke Spreadsheet ini. Di bawahnya: jumlah peserta, uang masuk, yang belum dicek, yang hadir, yang sudah finish, jumlah tiap ukuran jersey, dan berapa kali halaman tiap acara dibuka. Jumlah dibuka itu perkiraan, dan diperbarui lewat menu Website > Perbarui rekap.')]: tulis(a, b)
r += 1; tulis('Cara mengisi', gaya=sub)
tulis('Sel kuning', 'Hanya sel kuning yang diisi. Nama tab dan baris judul jangan diubah. Baris boleh ditambah.')
tulis('Lebih dari satu isi', 'Tulis satu per baris di dalam sel yang sama: Alt+Enter di komputer (Option+Enter di Mac).')
tulis('Baris contoh', 'Baris pertama tab Acara adalah Jalan Panjang with Eiger. Dua baris di bawahnya contoh berstatus Tutup, jadi tidak tampil. Ganti isinya, lalu ubah statusnya menjadi Buka.')
tulis('Foto', 'Unggah ke folder Google Drive yang dibagikan ke "Siapa saja yang memiliki link", lalu tempel link fotonya.')
tulis('Kapan berubah', 'Perubahan tampil di website sekitar satu menit kemudian. Pengunjung yang halamannya sudah terbuka perlu memuat ulang.')
tulis('Data peserta', 'JANGAN bagikan Spreadsheet ini ke "Siapa saja yang memiliki link", karena tab Peserta berisi nomor HP dan alamat. Undang hanya akun Google panitia. Website tetap bisa membaca isinya lewat skrip.')
tulis('Yang terbaca umum', 'Semua isi tab Tampilan, Pengaturan, Acara, Formulir, Dokumentasi, dan Tanya bisa dibaca siapa saja, termasuk kolom yang ditambah sendiri. Pengecualiannya: email_panitia, pin_panitia, google_form, dan catatan_admin. Catatan rahasia ditulis di catatan_admin atau di tab baru.')
tulis('Akun Google', 'Pasang di akun Google khusus komunitas, bukan akun pribadi, dan nyalakan verifikasi 2 langkah. Editor Spreadsheet ini juga bisa mengubah skripnya, jadi undang hanya panitia yang dipercaya.')
r += 1; tulis('Memasang skrip (sekali saja, lewat komputer)', gaya=sub)
for i, b in enumerate(['Buka file ini di Google Drive, lalu pilih File > Simpan sebagai Google Spreadsheet. Pakai file yang baru.', 'Pilih Ekstensi > Apps Script. Hapus isinya, tempel seluruh isi Kode.gs, lalu simpan.',
                       'Pilih fungsi siapkan, klik Jalankan, dan setujui izinnya.', 'Klik Terapkan > Deployment baru > Aplikasi web. Jalankan sebagai: Saya. Yang memiliki akses: Siapa saja.', 'Salin alamat yang berakhiran /exec, lalu buka repo website di GitHub: Actions > Sambungkan Spreadsheet > Run workflow, dan tempel di sana. Link-nya diperiksa dulu, lalu website dipasang ulang sendiri.',
                       'Beberapa menit kemudian, buka website-nya sekali. Baris pertama tab Rekap berubah menjadi hijau: Tersambung ke website. Kalau email_panitia diisi, satu email juga dikirim ke sana.'], 1): tulis(f'Langkah {i}', b)
r += 1; tulis('Panitia dan absen di hari acara', gaya=sub)
tulis('Menambah panitia', 'Bagikan Spreadsheet ini ke akun Google panitia sebagai Editor, lalu pilih menu Website > Siapkan sekali lagi. Folder bukti transfer ikut dibagikan, jadi mereka bisa membuka buktinya.')
tulis('Absen lewat HP', 'Buka website, ketuk Panitia di bagian paling bawah beranda, lalu masukkan pin_panitia dari tab Pengaturan. Cari nama atau kode peserta, lalu ketuk Hadir. Kolom hadir di tab Peserta terisi sendiri. Kalau sinyal hilang, tandanya dikirim begitu sinyal kembali selama halamannya terbuka.')
tulis('Mencatat finish', 'Di halaman absen, ketuk Finish di bagian atas. Yang tampil hanya peserta yang berangkat; ketuk Finish saat orangnya tiba, jamnya tercatat sendiri. Pilih Belum finish untuk melihat siapa yang masih di jalan.')
tulis('Pasang di layar utama', 'Buka halaman absen, lalu ketuk Pasang di layar utama HP di bagian bawah. Di iPhone: tombol Bagikan, lalu Tambah ke Layar Utama.')
tulis('Kontak darurat', 'Di halaman absen, ketuk Kontak darurat di bawah nama peserta. Perlu sinyal. Riwayat penyakit hanya ada di tab Peserta.')
tulis('Tanpa sinyal', 'Buka halaman absen sekali selagi ada sinyal, di HP yang akan dipakai. Setelah itu daftarnya tetap bisa dibuka dan ditandai tanpa sinyal selama 24 jam.')
tulis('Setelah acara', 'Kosongkan pin_panitia, lalu pilih menu Website > Siapkan. PIN-nya diganti baru, dan HP yang masih memakai PIN lama tidak bisa masuk lagi. Lakukan juga kalau HP panitia hilang.')
r += 1; tulis('Jenis pertanyaan di tab Formulir', gaya=sub)
awal = r
for a, b in JENIS: tulis(a, b)
validasi_jenis.formula1 = f'Petunjuk!$A${awal}:$A${r - 1}'
r += 1; tulis('Kolom di tab Formulir', gaya=sub)
for a, b in [('acara', 'id acaranya, sama dengan di tab Acara. Kosong = dipakai semua acara yang tidak punya baris sendiri.'), ('pertanyaan', 'Tulisan pertanyaannya. Jadi judul kolom di tab Peserta; kalau diubah, jawaban berikutnya masuk ke kolom baru.'), ('jenis', 'Pilih dari daftar di atas.'),
             ('wajib', 'ya = harus diisi.'), ('pilihan', 'Untuk Pilihan, Daftar turun, Centang, dan Pesanan. Satu per baris.'), ('harga', 'Khusus Pesanan, mis. Rp120.000.'), ('keterangan', 'Bantuan kecil di dekat pertanyaan.'), ('foto', 'Link foto Google Drive, mis. gambar jersey.'),
             ('syarat', 'Boleh kosong. Untuk Pilihan: jawaban yang boleh lanjut, mis. Setuju. Untuk Angka: rentangnya, mis. 17-60. Peserta yang tidak memenuhi tidak bisa mendaftar.'),
             ('sampai', 'Boleh kosong. Tanggal terakhir pertanyaan ini dipakai, mis. 25/12/2026 untuk pesanan jersey. Setelah itu hilang dari formulir.')]: tulis(a, b)
r += 1; tulis('Kolom di tab Acara', gaya=sub)
for k, _, b in KA: tulis(k, b)
for w in wb: w.sheet_properties.tabColor = {'Petunjuk': INK, 'Peserta': '2E7D32', 'Rekap': '2E7D32'}.get(w.title, OR)
out = R / 'sheet-template/Sheet Admin Sumedang Walkers.xlsx'; wb.save(out); print(wb.sheetnames, 'jenis', validasi_jenis.formula1)
