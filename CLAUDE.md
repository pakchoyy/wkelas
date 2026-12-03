# Wkelas (BGY Wali Kelas)

## UI text casing
Aturan ada di `ui-casing.json`. Singkatnya: **kapital awal saja (Sentence case)** untuk semua teks UI berbahasa Indonesia: tombol, judul halaman, judul bagian, tab, menu, label, placeholder, header tabel, pilihan. Contoh: "Simpan data", "Tambah siswa", "Mata pelajaran", "Kembali ke beranda".

- Nama produk/fitur dan istilah di `names` tetap seperti aslinya: BGY Wali Kelas, Wali Kelas, e-Rapor, Pro, Pak Choy, Prota & Prosem, Auto Hadir, status presensi (Hadir/Sakit/Izin/Alpa), singkatan (TP, JP, KKM, NISN, PDF). Nama halaman yang dirujuk dalam kalimat (Penilaian, Presensi, Jadwal) juga tetap kapital.
- Kalimat penuh (toast, pesan error, penjelasan) memakai ejaan biasa dengan titik.
- Huruf besar semua hanya untuk dokumen cetak resmi (mis. judul jurnal cetak, kop rapor) atau lewat CSS `uppercase`, bukan diketik di string.
- Sebelum menambah atau mengubah teks UI, ikuti aturan ini. Cek dengan scanner skill ui-casing: `node <skill>/scripts/scan-casing.mjs src`.
