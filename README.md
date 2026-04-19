# MBG POS

Dokumentasi ringkas repo `mbg` untuk menjelaskan fungsi tiap menu, fitur utama, manfaat bagi user, dan pembagian role dalam sistem.

## Gambaran Umum

MBG POS adalah aplikasi kasir dan operasional outlet yang terdiri dari:

| Komponen | Lokasi | Fungsi |
| --- | --- | --- |
| Frontend | `Kasirpos-Frontend` | Antarmuka kasir, dashboard, pengaturan, laporan, dan arsip |
| Backend | `Kasirpos-Backend` | API, logika transaksi, kas, laporan, arsip, dan penyimpanan data |

Tujuan utama sistem ini:

- Mempercepat transaksi kasir.
- Menjaga kontrol kas harian dan kas bulanan.
- Menyediakan audit trail aktivitas user.
- Menjaga data operasional tetap rapi lewat laporan, backup, dan pusat arsip.
- Memisahkan hak akses antara admin dan kasir.

## Role User

### 1. Admin

Admin adalah pengelola utama sistem.

Hak dan manfaat utama:

- Mengakses seluruh menu operasional, keuangan, stok, laporan, arsip, backup, dan pengaturan.
- Mengelola data master seperti produk, kategori, pelanggan, outlet, user, voucher, dan diskon.
- Memantau performa bisnis dari dashboard, laporan penjualan, kas, dan log aktivitas.
- Melakukan audit dan penelusuran data historis melalui pusat arsip.
- Mengubah identitas toko, metode pembayaran, printer, dan konfigurasi sistem.

### 2. Kasir

Kasir adalah user operasional harian untuk transaksi dan pelayanan pelanggan.

Hak dan manfaat utama:

- Mengakses transaksi kasir.
- Mengakses data produk, kategori, pelanggan, dan kas harian.
- Membuka shift lewat `Kas Harian` sebelum transaksi dimulai.
- Menutup shift dan mencocokkan uang fisik di akhir operasional.

Catatan penting:

- User non-admin tidak bisa bertransaksi sebelum membuka shift di `Kas Harian`.
- Setelah modal awal dimasukkan dan sesi kas aktif, halaman transaksi otomatis bisa digunakan.

## Akses Menu per Role

| Menu | Admin | Kasir |
| --- | --- | --- |
| Dashboard | Ya | Tidak |
| Kasir & Transaksi | Ya | Ya |
| Data Produk | Ya | Ya |
| Kategori Produk | Ya | Ya |
| Pelanggan | Ya | Ya |
| Kas Harian | Ya | Ya |
| Mutasi Kas | Ya | Tidak |
| Kas Bulanan | Ya | Tidak |
| Stok Outlet | Ya | Tidak |
| Mutasi Stok | Ya | Tidak |
| Laporan Penjualan | Ya | Tidak |
| Riwayat Cetak | Ya | Tidak |
| Cabang Outlet | Ya | Tidak |
| Log Aktivitas | Ya | Tidak |
| Dashboard Arsip | Ya | Tidak |
| Arsip Transaksi | Ya | Tidak |
| Log Arsip | Ya | Tidak |
| Backup Database | Ya | Tidak |
| Manajemen User | Ya | Tidak |
| Voucher Promo | Ya | Tidak |
| Diskon Otomatis | Ya | Tidak |
| Payment & Sistem | Ya | Tidak |
| Printer Struk | Ya | Tidak |

## Fungsi Tiap Menu

### Ringkasan

| Menu | Role | Fungsi | Manfaat |
| --- | --- | --- | --- |
| Dashboard | Admin | Melihat ringkasan performa bisnis, omzet, dan kondisi operasional | Membantu admin mengambil keputusan lebih cepat |
| Kasir & Transaksi | Admin, Kasir | Membuat transaksi baru, memilih produk, menghitung total, promo, pajak, pembayaran, dan cetak struk | Mempercepat checkout dan mengurangi kesalahan kasir |
| Data Produk | Admin, Kasir | Mengelola daftar produk yang dijual | Produk selalu siap dipakai saat transaksi |
| Kategori Produk | Admin, Kasir | Mengelompokkan produk berdasarkan jenis | Memudahkan pencarian produk dan analisis |
| Pelanggan | Admin, Kasir | Menyimpan data pelanggan | Membantu pelayanan, histori transaksi, dan relasi pelanggan |

### Keuangan dan Kas

| Menu | Role | Fungsi | Manfaat |
| --- | --- | --- | --- |
| Kas Harian | Admin, Kasir | Membuka shift dengan modal awal, melihat estimasi uang laci, lalu menutup shift dengan uang fisik aktual | Menjaga disiplin kasir dan kontrol uang per shift |
| Mutasi Kas | Admin | Mencatat kas masuk dan kas keluar di luar penjualan | Membuat arus kas lebih akurat dan tidak bercampur dengan transaksi penjualan |
| Kas Bulanan | Admin | Rekap kas berdasarkan transaksi tunai, mutasi masuk, mutasi keluar, dan sesi kas harian | Memudahkan kontrol saldo operasional bulanan |

### Persediaan

| Menu | Role | Fungsi | Manfaat |
| --- | --- | --- | --- |
| Stok Outlet | Admin | Mengatur stok tiap outlet dan melakukan penyesuaian | Menjaga stok outlet tetap sesuai kondisi lapangan |
| Mutasi Stok | Admin | Melihat histori perpindahan atau perubahan stok | Memudahkan audit pergerakan barang |

### Laporan dan Riwayat

| Menu | Role | Fungsi | Manfaat |
| --- | --- | --- | --- |
| Laporan Penjualan | Admin | Menampilkan rekap penjualan, tunai vs non-tunai, diskon, dan breakdown metode pembayaran | Memberi insight bisnis yang langsung bisa dipakai |
| Riwayat Cetak | Admin | Mencari nota dan melakukan cetak ulang struk | Membantu saat pelanggan minta struk ulang atau audit nota |

### Jaringan Outlet

| Menu | Role | Fungsi | Manfaat |
| --- | --- | --- | --- |
| Cabang Outlet | Admin | Mengelola data outlet/cabang | Menjaga struktur bisnis multi-outlet tetap rapi |

### Kontrol Sistem

| Menu | Role | Fungsi | Manfaat |
| --- | --- | --- | --- |
| Log Aktivitas | Admin | Menampilkan jejak tindakan user dan sistem secara cepat | Memudahkan monitoring operasional harian dan audit perubahan |
| Dashboard Arsip | Admin | Pusat ringkasan data historis seperti backup, log, dan riwayat cetak | Menjadi hub untuk audit dan data historis |
| Arsip Transaksi | Admin | Menelusuri transaksi lama berdasarkan periode dan pencarian | Mempermudah investigasi nota lama tanpa mengganggu operasional aktif |
| Log Arsip | Admin | Menampilkan log aktivitas dalam format audit/filter periode/cetak | Cocok untuk pelacakan formal, audit, dan dokumentasi |
| Backup Database | Admin | Membuat, melihat, mengunduh, dan menghapus file backup database | Menjaga keamanan data dan mitigasi risiko kehilangan data |

### Pengaturan

| Menu | Role | Fungsi | Manfaat |
| --- | --- | --- | --- |
| Manajemen User | Admin | Menambah, mengubah, dan menghapus user sistem | Mengatur siapa yang boleh mengakses sistem |
| Voucher Promo | Admin | Membuat promo berbasis kode voucher | Mendorong transaksi dan kampanye promosi |
| Diskon Otomatis | Admin | Membuat aturan diskon otomatis berdasarkan kondisi tertentu | Mengurangi input manual saat promo berjalan |
| Payment & Sistem | Admin | Mengatur identitas toko, logo, footer struk, pajak, dan metode pembayaran | Menjaga sinkronisasi branding dan konfigurasi bisnis |
| Printer Struk | Admin | Mengatur preferensi printer seperti ukuran kertas dan tampilan identitas teks struk | Membuat proses cetak lebih stabil dan sesuai perangkat |

## Fitur Utama Sistem

### 1. Transaksi Kasir

Fitur:

- Tambah produk ke keranjang.
- Ubah qty dan hapus item.
- Hitung subtotal, diskon, pajak, grand total.
- Dukungan metode pembayaran yang diatur dari sistem.
- Cetak struk setelah transaksi berhasil.

Manfaat:

- Mempercepat proses kasir.
- Mengurangi salah hitung.
- Menjaga alur pembayaran tetap konsisten.

### 2. Penguncian Shift Kasir

Fitur:

- Kasir non-admin wajib membuka shift di `Kas Harian`.
- Backend juga menolak checkout jika shift belum dibuka.
- Setelah shift aktif, transaksi otomatis tersedia.

Manfaat:

- Disiplin operasional lebih kuat.
- Kas per shift lebih mudah diaudit.
- Mengurangi transaksi liar di luar sesi kerja.

### 3. Sinkronisasi Kas

Fitur:

- Kas harian terhubung dengan transaksi tunai dan mutasi kas.
- Kas bulanan memakai basis data yang sama dengan kas harian.
- Estimasi uang laci dihitung dari modal awal + transaksi tunai + mutasi masuk - mutasi keluar.

Manfaat:

- Angka kas lebih akurat.
- Selisih kas lebih mudah dilacak.
- Laporan kas lebih bisa dipercaya.

### 4. Laporan Penjualan

Fitur:

- Rekap total revenue.
- Pemisahan penjualan tunai dan non-tunai.
- Breakdown metode pembayaran.
- Ringkasan diskon dan transaksi.

Manfaat:

- Admin bisa membaca pola bisnis dengan cepat.
- Membantu evaluasi metode bayar yang paling sering dipakai.
- Cocok untuk keputusan promo dan operasional.

### 5. Mutasi Kas

Fitur:

- Catat pengeluaran atau pemasukan kas di luar transaksi produk.
- Data ikut masuk ke perhitungan kas.

Manfaat:

- Kas operasional lebih bersih.
- Tidak semua perubahan uang dianggap sebagai penjualan.

### 6. Manajemen Produk dan Stok

Fitur:

- CRUD produk dan kategori.
- Monitoring stok outlet.
- Histori mutasi stok.

Manfaat:

- Mencegah stok kosong tidak terpantau.
- Memudahkan kontrol ketersediaan barang per outlet.

### 7. Identitas Toko dan Branding

Fitur:

- Nama toko, logo toko, alamat, telepon, footer struk, dan metode pembayaran dikelola terpusat.
- Logo toko dipakai untuk branding aplikasi.
- Header printer/struk tetap memakai identitas teks agar stabil saat cetak.

Manfaat:

- Branding toko konsisten.
- Perubahan identitas langsung terasa di area penting aplikasi.
- Printer tetap ringan dan aman untuk perangkat thermal.

### 8. Printer dan Riwayat Cetak

Fitur:

- Atur ukuran kertas.
- Atur apakah nama toko tampil pada header struk.
- Lihat histori nota dan lakukan cetak ulang.

Manfaat:

- Mengurangi masalah saat reprint.
- Memudahkan layanan pelanggan saat butuh struk ulang.

### 9. Backup dan Arsip

Fitur:

- Backup database.
- Dashboard arsip.
- Arsip transaksi.
- Arsip log.

Manfaat:

- Menjaga data historis tetap aman.
- Membantu audit, review, dan investigasi data lama.

## Perbedaan Log Aktivitas dan Log Arsip

Ini bagian penting karena dua menu ini terlihat mirip.

### Log Aktivitas

Tujuan:

- Monitoring operasional harian.
- Melihat jejak aksi terbaru user dan sistem.

Ciri:

- Tampilan timeline.
- Fokus pada pembacaan cepat.
- Cocok untuk melihat apa yang baru saja terjadi.
- Dipakai seperti CCTV sistem.

Contoh penggunaan:

- Siapa yang login.
- Siapa yang membuat transaksi.
- Siapa yang mengubah pengaturan.
- Siapa yang menghapus atau menambah data.

### Log Arsip

Tujuan:

- Audit formal.
- Pencarian log berdasarkan periode.
- Dokumentasi yang bisa dicetak.

Ciri:

- Tampilan tabel audit.
- Ada filter tanggal.
- Ada fitur cetak.
- Cocok untuk pemeriksaan historis dan pelaporan.

Contoh penggunaan:

- Audit log bulanan.
- Investigasi aktivitas dalam rentang tanggal tertentu.
- Mencetak laporan log untuk dokumentasi internal.

### Fakta Implementasi Saat Ini

Berdasarkan kode yang ada saat ini:

- `Log Aktivitas` dan `Log Arsip` memakai sumber data yang sama, yaitu tabel/API `activity_logs`.
- Perbedaannya ada pada konteks penggunaan dan tampilan.
- `Log Aktivitas` = view cepat untuk monitoring.
- `Log Arsip` = view audit untuk filter periode dan cetak.

Artinya:

- Datanya sama.
- Cara pakainya berbeda.
- Keduanya tetap berguna karena kebutuhan user-nya berbeda.

## Alur Kerja yang Disarankan

### Alur Admin

1. Login sebagai admin.
2. Atur identitas toko, metode pembayaran, dan printer.
3. Kelola user, produk, kategori, pelanggan, outlet, voucher, dan diskon.
4. Pantau transaksi, kas, laporan, log, dan backup.
5. Gunakan pusat arsip saat perlu audit atau menelusuri data lama.

### Alur Kasir

1. Login sebagai kasir.
2. Buka `Kas Harian`.
3. Masukkan modal awal shift.
4. Sistem transaksi terbuka.
5. Lakukan transaksi sepanjang shift.
6. Tutup shift di `Kas Harian` dengan nominal uang fisik.

## Catatan Teknis Penting

- Kasir non-admin wajib membuka shift sebelum transaksi.
- Identitas toko sudah tersinkron antar modul penting.
- Logo toko dipakai untuk branding UI, bukan untuk printer thermal.
- Data `Log Aktivitas` dan `Log Arsip` saat ini berasal dari sumber log yang sama.
- Modul AI sudah tidak dipakai pada UI utama saat ini.

## Ringkasan Manfaat Sistem

- Cepat untuk kasir.
- Terkontrol untuk admin.
- Jelas untuk audit.
- Sinkron untuk kas, laporan, dan identitas toko.
- Aman untuk data historis melalui backup dan pusat arsip.

