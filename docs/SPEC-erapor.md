# Skema Fitur e-Rapor Wkelas

Status: versi pertama sudah dibuat (menu Siswa > Rapor, route `/siswa/rapor`).
Referensi: `SPEC-erapor-wkelas.md` (pengamatan e-Rapor SD v2025.1 sisi admin) dan file `Aplikasi_Rapor_2026-2027_SD_Kelas_II.xlsm` (rapor Excel KMPM, sisi wali kelas).

## 1. Prinsip

- **Sudut pandang wali kelas, bukan admin sekolah.** Wkelas dipakai satu guru untuk satu kelas, data tersimpan di perangkat (Dexie), Pro sinkron ke cloud. Fitur admin e-Rapor (generate user, koneksi Dapodik, buka/tutup input nilai, multi-rombel) tidak dibawa.
- **Tidak input dua kali.** Rapor mengambil data yang sudah dicatat sehari-hari:

| Bagian rapor | Sumber di Wkelas (sudah ada) | Yang ditambah |
|---|---|---|
| Identitas siswa | `siswa` + kolom tambahan (`siswa_field_definitions`) | slug baku: nisn, tempat/tanggal lahir, agama, orang tua |
| Daftar mapel | `mata_pelajaran` | kelompok, urutan cetak, khusus agama |
| Tujuan Pembelajaran | halaman Tujuan Pembelajaran (bank TP) | tabel `rapor_tp` per mapel per semester |
| Nilai per TP, ASTS, ASAS | `penilaian_kolom` + `nilai` | kolom ditautkan ke TP (`tp_id`) |
| Nilai akhir + deskripsi | dihitung dari nilai | rumus di `src/shared/rapor.ts`, bisa ditimpa manual |
| Kehadiran S/I/A | `presensi` harian | rekap otomatis per semester, bisa ditimpa |
| Catatan wali kelas | `perilaku` (sebagai bahan) | `rapor_siswa.catatan_wali` |
| Kokurikuler | Program Kokurikuler (Ref Dokumen) | kegiatan + capaian per dimensi |
| Ekstrakurikuler | belum ada | `ekskul` + `ekskul_nilai` |
| Tanggal rapor, kepala sekolah | `kalender_akademik`, `guru` | `pengaturan` key `rapor_<kelasId>` |

## 2. Perubahan tabel lama (tanpa memecah data lama)

`penilaian_kolom` ditambah field opsional:

```ts
tp_id?: number | null        // kolom nilai harian yang mewakili satu TP
jenis?: 'harian' | 'asts' | 'asas' | null  // null = deteksi dari label (UTS = ASTS, UAS = ASAS)
```

Kolom lama tetap jalan seperti sekarang. Saat mode rapor aktif, kolom harian bisa ditautkan ke TP, sehingga satu baris nilai di halaman Penilaian = satu TP di rapor. Katrol Nilai tetap bekerja di kolom-kolom yang sama.

`mata_pelajaran` ditambah:

```ts
kelompok?: 'umum' | 'agama' | 'mulok' | null
agama?: string | null        // untuk mapel agama: Islam, Kristen, Katolik, Hindu, Buddha, Konghucu
urutan_rapor?: number | null
nama_rapor?: string | null   // nama resmi di rapor bila beda dengan nama singkat
```

Mapel agama: siswa hanya dicetak di mapel yang `agama`-nya sama dengan agama siswa (seperti sheet PAI/Kristen/Katolik/Hindu/Budha di Excel).

## 3. Tabel baru (Dexie versi 3)

```ts
// TP yang dipakai di rapor. Diisi dari bank TP (halaman Tujuan Pembelajaran) atau ketik sendiri.
rapor_tp: '++id, [kelas_id+periode], mata_pelajaran_id'
interface RaporTp {
  id?: number; kelas_id: number; mata_pelajaran_id: number
  periode: string            // sama dengan gradePeriod(): "2026/2027:1"
  kode: string               // TP1, TP2, ...
  deskripsi: string          // ≤100 karakter, dicek seperti di halaman TP
  urutan: number; sumber: 'bank' | 'manual'
  created_at: string; updated_at: string
}

// Hasil akhir per siswa per mapel. Hanya terisi bila guru menimpa hasil hitungan atau mengunci.
rapor_nilai: '++id, &[siswa_id+mata_pelajaran_id+periode], [kelas_id+periode]'
interface RaporNilai {
  id?: number; kelas_id: number; siswa_id: number; mata_pelajaran_id: number; periode: string
  nilai?: number | null                  // null = pakai hitungan
  deskripsi_tertinggi?: string | null    // null = pakai kalimat otomatis
  deskripsi_terendah?: string | null
  dikunci: number                        // 1 = tidak dihitung ulang saat nilai harian berubah
  updated_at: string
}

// Data per siswa per semester yang hanya ada di rapor.
rapor_siswa: '++id, &[siswa_id+periode], [kelas_id+periode]'
interface RaporSiswa {
  id?: number; kelas_id: number; siswa_id: number; periode: string
  sakit?: number | null; izin?: number | null; alpa?: number | null   // null = rekap dari presensi
  catatan_wali?: string | null
  tinggi_cm?: number | null; berat_kg?: number | null
  keputusan?: 'naik' | 'tinggal' | 'lulus' | null    // semester 2 saja
  updated_at: string
}

ekskul: '++id, kelas_id'
interface Ekskul { id?: number; kelas_id: number; nama: string; urutan: number; created_at: string }

ekskul_nilai: '++id, &[siswa_id+ekskul_id+periode], [kelas_id+periode]'
interface EkskulNilai {
  id?: number; kelas_id: number; siswa_id: number; ekskul_id: number; periode: string
  predikat?: 'A' | 'B' | 'C' | 'D' | null; deskripsi?: string | null; updated_at: string
}

// Kokurikuler: satu kegiatan per tema, menilai beberapa dimensi profil lulusan.
kokurikuler_kegiatan: '++id, [kelas_id+periode]'
interface KokurikulerKegiatan {
  id?: number; kelas_id: number; periode: string
  tema: string; nama: string; bentuk?: string | null
  tujuan: string                         // dipakai di kalimat deskripsi
  dimensi: { kode: DplKode; subdimensi: string[] }[]
  created_at: string; updated_at: string
}

kokurikuler_nilai: '++id, &[siswa_id+kegiatan_id+dimensi], [kelas_id+periode]'
interface KokurikulerNilai {
  id?: number; kelas_id: number; siswa_id: number; kegiatan_id: number; periode: string
  dimensi: DplKode; subdimensi: string
  capaian: 'mulai' | 'berkembang' | 'cakap' | 'mahir'
  deskripsi_manual?: string | null; updated_at: string
}

type DplKode = 'dpl_1' | 'dpl_2' | 'dpl_3' | 'dpl_4' | 'dpl_5' | 'dpl_6' | 'dpl_7' | 'dpl_8'
// 1 keimanan dan ketakwaan, 2 kewargaan, 3 penalaran kritis, 4 kreativitas,
// 5 kolaborasi, 6 kemandirian, 7 kesehatan, 8 komunikasi.
// Daftar subdimensi disimpan sebagai data referensi di src/shared/dpl.ts.
```

Semua tabel baru masuk `BACKUP_TABLES` dan ikut sinkron cloud per tabel. Tidak perlu perubahan SQL Supabase, karena sinkron menyimpan isi tabel di `user_data`.

## 4. Pengaturan rapor (`pengaturan` key `rapor_<kelasId>`)

```ts
interface RaporSetting {
  sekolah: { npsn?: string; nama: string; alamat?: string; desa?: string; kecamatan?: string; kabupaten?: string; provinsi?: string; kode_pos?: string; telepon?: string }
  kepala_sekolah: { nama: string; nip?: string }
  tanggal_rapor: Record<string, string>   // per periode, contoh { "2026/2027:1": "2026-12-19" }
  tempat_rapor?: string
  kktp: { sangat_baik: number; baik: number; cukup: number }   // batas bawah; bawaan 91, 76, 61
  rumus: 'rata_semua' | 'bobot'   // rata_semua = rata TP + ASTS + ASAS (seperti Excel); bobot = pakai bobot nilai yang ada
  kertas: 'A4' | 'F4'; margin_mm: [number, number, number, number]
  tampil_ttd: boolean
  logo_sekolah?: string; logo_pemda?: string; ttd_kepsek?: string   // data URL, maks 1 MB, simpan lokal
}
```

## 5. Rumus (src/shared/rapor.ts, murni dan dites)

Diambil dari rumus di file Excel referensi:

- **Nilai rapor (NR)** = `ROUND(rata-rata semua nilai yang terisi dari TP1..TPn, ASTS, ASAS)`. Nilai kosong tidak dihitung sebagai 0. Pilihan `bobot` memakai `calculateGrade()` yang sudah ada.
- **Predikat** dari KKTP: ≥91 Sangat baik, ≥76 Baik, ≥61 Cukup, selain itu Perlu bimbingan. Batasnya bisa diubah.
- **Deskripsi capaian:**
  - Tertinggi: predikat dari nilai TP tertinggi, ditambah " dalam ", ditambah deskripsi TP itu. Contoh: "Sangat baik dalam memahami nilai tempat bilangan."
  - Terendah: sama, dari nilai TP terendah. Contoh: "Perlu bimbingan dalam menyelesaikan masalah penjumlahan."
  - Bila hanya satu TP terisi, cukup satu kalimat.
- **Kehadiran:** hitung `presensi` dengan status S/I/A pada rentang tanggal semester. Rentangnya diambil dari kalender akademik, atau Juli–Desember dan Januari–Juni bila kalender belum ada.
- **Kokurikuler:** kalimat per dimensi: "Pada dimensi <dimensi>, ananda <capaian> dalam <subdimensi> melalui <tujuan>."
- **Status kelengkapan per siswa:** mapel tanpa nilai, TP belum ada, kehadiran, catatan wali, ekskul. Ditampilkan sebagai checklist sebelum cetak, meniru checklist admin e-Rapor.

## 6. Halaman dan alur

Menu baru **Rapor** (di bawah Penilaian):

1. **Persiapan:** identitas sekolah, kepala sekolah, tanggal rapor, KKTP, kelompok dan urutan mapel. Ada progress persen.
2. **TP per mapel:** pilih dari bank TP (halaman Tujuan Pembelajaran sudah punya datanya kelas 1–12) atau ketik sendiri. Tombol "Buat kolom nilai dari TP" menambah kolom harian di Penilaian yang tertaut ke TP.
3. **Nilai:** tetap di halaman Penilaian. Rapor hanya membaca.
4. **Rekap rapor:** tabel NR + deskripsi tertinggi/terendah per mapel (seperti sheet Rekap Nilai). Bisa disunting dan dikunci.
5. **Kokurikuler, Ekstrakurikuler, Kehadiran & Catatan:** input per siswa. Kehadiran sudah terisi otomatis.
6. **Cetak:** sampul, identitas siswa, nilai rapor semester, leger kelas. Pakai CSS print A4/F4, satu siswa per halaman, unduh PDF lewat cetak browser. Leger juga bisa ke Excel.

## 7. Urutan pengerjaan

1. `src/shared/rapor.ts` + tes (NR, predikat, deskripsi, rekap kehadiran, kokurikuler).
2. Dexie versi 3 + field baru + masuk backup/sinkron + data demo.
3. Halaman Persiapan dan TP per mapel (tersambung bank TP).
4. Rekap rapor + kunci/timpa.
5. Kehadiran & catatan, ekskul, kokurikuler.
6. Cetak rapor + leger.

## 8. Keputusan

1. Rumus bawaan: rata-rata semua nilai terisi (TP, ASTS, ASAS). Bisa diganti ke bobot di Persiapan.
2. Untuk semua pengguna (tidak khusus Pro). Pro tetap mendapat sinkron cloud.
3. Semua jenjang. Untuk SMP/SMA, mapel tanpa TP tetap bisa diisi nilai rapor langsung di tab Nilai Rapor.
4. Cetak memakai tata letak rapor Kurikulum Merdeka umum (bukan salinan desain Excel referensi).

Sudah ada: sampul, identitas peserta didik, kop dengan logo sekolah/pemda, tanda tangan kepala sekolah (gambar). Belum: impor Dapodik (tidak ada API publik; pakai impor Excel Data Siswa).

## 8b. Tambahan dari pengamatan sisi guru/wali e-Rapor

- Checklist kerja wali kelas di Persiapan mengikuti 6 langkah e-Rapor: TP, nilai mapel, kelengkapan data siswa, nilai ekskul, rekap kehadiran, catatan wali.
- Status penilaian per mapel: jumlah nilai dan deskripsi terisi, rata-rata, min-maks, jumlah tuntas.
- Impor nilai rapor dari Excel (template per kelas, cocok lewat NIS atau nama). Untuk SMP/SMA: guru mapel mengisi template, wali kelas mengunggah.
- Pengaturan cetak: margin, posisi tanda tangan kepala sekolah (di bawah atau sejajar wali), tampil nama wali kelas.
- Di menu, e-Rapor ditandai bintang sebagai fitur unggulan.

## 9. Catatan

- File Excel referensi dibuat oleh pihak lain (tertulis "By: www.tasadmin.id"). Yang diambil hanya struktur data dan rumus umum, bukan tampilan, teks, atau kode makronya.
- Data identitas siswa, foto, dan tanda tangan tetap lokal di perangkat. Untuk Pro ikut sinkron cloud seperti data lain. Pertimbangkan tidak menyinkronkan gambar tanda tangan dan logo bila ukuran kuota jadi masalah.
