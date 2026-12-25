// Halaman fitur statis untuk SEO: node scripts/fitur-pages.mjs → public/fitur/**
// Teks ada di FITUR di bawah. Setelah mengubah, jalankan ulang lalu commit hasilnya.
import { mkdirSync, writeFileSync } from 'node:fs'

const SITE = 'https://wkelas.web.id'
const APP = `${SITE}/`

const FITUR = [
  {
    slug: 'e-rapor', nav: 'e-Rapor', icon: '★',
    title: 'e-Rapor Kurikulum Merdeka untuk Wali Kelas',
    desc: 'Rapor tersusun dari nilai, TP, dan presensi yang sudah dicatat. Deskripsi capaian otomatis, kokurikuler, ekskul, cetak PDF A4/F4, dan leger Excel.',
    h1: 'e-Rapor Kurikulum Merdeka yang terisi dari data harian Anda',
    lead: 'Nilai dari Penilaian, TP dari bank Tujuan Pembelajaran, dan kehadiran dari Presensi langsung masuk ke rapor. Tinggal periksa, lengkapi catatan, lalu cetak.',
    points: [
      ['Deskripsi capaian otomatis', 'Kalimat "Sangat baik dalam ..." dan "Perlu bimbingan dalam ..." disusun dari TP bernilai tertinggi dan terendah. Bisa disunting dan dikunci.'],
      ['Nilai tanpa input ulang', 'Nilai rapor dihitung dari nilai TP, ASTS, dan ASAS di <a href="/fitur/penilaian-dan-katrol-nilai/">Penilaian</a>. Untuk SMP dan SMA, nilai dari guru mapel bisa diimpor lewat template Excel.'],
      ['Kehadiran ikut terisi', 'Sakit, izin, dan alpa direkap dari <a href="/fitur/presensi-siswa/">presensi harian</a> semester itu.'],
      ['Kokurikuler dan ekstrakurikuler', 'Capaian per dimensi profil lulusan dengan kalimat deskripsi otomatis, plus predikat dan keterangan ekskul.'],
      ['Status penilaian', 'Satu tabel menunjukkan mapel mana yang nilainya belum lengkap, rata-rata kelas, dan jumlah siswa tuntas.'],
      ['Siap cetak', 'Sampul, identitas peserta didik, dan laporan hasil belajar. Kop dengan logo, tanda tangan kepala sekolah, kertas A4 atau F4, plus leger Excel.'],
    ],
    steps: ['Isi data sekolah dan tanggal rapor di tab Persiapan.', 'Ambil TP dari bank untuk tiap mapel, lalu isi nilai seperti biasa.', 'Lengkapi catatan wali kelas, ekskul, dan kokurikuler, lalu cetak atau simpan PDF.'],
  },
  {
    slug: 'presensi-siswa', nav: 'Presensi', icon: '✓',
    title: 'Presensi Siswa di HP untuk Wali Kelas',
    desc: 'Isi presensi kelas dari HP: hadir, sakit, izin, alpa, dan terlambat. Rekap per siswa dan persentase kehadiran tersusun otomatis untuk laporan.',
    h1: 'Presensi siswa di HP, satu kelas selesai sebelum bel masuk',
    lead: 'Buka daftar siswa, tandai yang tidak hadir, simpan. Rekap bulanan dan persentase kehadiran sudah terhitung saat Anda membutuhkannya.',
    img: '/screenshots/presensi-hp.png', imgAlt: 'Halaman presensi BGY Wali Kelas di HP',
    points: [
      ['Lima status kehadiran', 'Hadir, sakit, izin, alpa, dan terlambat, sesuai yang biasa dicatat di buku presensi.'],
      ['Ikut kalender sekolah', 'Hari libur dan hari sekolah 5 atau 6 hari dibaca dari kalender, jadi hari tercatat tidak meleset.'],
      ['Rekap per siswa', 'Jumlah tiap status dan persentase kehadiran tampil per siswa, siap dipindah ke rapor.'],
      ['Unduh atau cetak', 'Rekap presensi bisa diunduh ke Excel atau dicetak dari menu <a href="/fitur/laporan-wali-kelas/">Laporan wali kelas</a>.'],
    ],
    steps: ['Masukkan data siswa sekali, bisa impor dari Excel.', 'Tiap pagi, buka Presensi dan tandai siswa yang tidak hadir.', 'Akhir bulan atau semester, ambil rekapnya di Laporan.'],
  },
  {
    slug: 'penilaian-dan-katrol-nilai', nav: 'Penilaian', icon: '★',
    title: 'Olah Nilai dan Katrol Nilai Siswa',
    desc: 'Catat nilai harian, UTS, dan UAS per mapel. Katrol nilai dengan empat metode: tambah poin, naik ke KKM, rumus akar, atau skala proporsional.',
    h1: 'Olah nilai siswa dan katrol nilai tanpa rumus Excel',
    lead: 'Nilai harian, UTS, dan UAS tersimpan per mata pelajaran. Saat perlu katrol, pilih metodenya, lihat hasilnya dulu, baru simpan.',
    points: [
      ['Nilai per mata pelajaran', 'Rata-rata harian, UTS, UAS, dan nilai akhir tersusun per siswa.'],
      ['Empat metode katrol', 'Tambah poin, naik ke KKM, rumus akar (√nilai × 10), atau skala proporsional dengan nilai tertinggi jadi 100.'],
      ['Pratinjau sebelum simpan', 'Nilai lama dan nilai baru tampil berdampingan, jadi Anda tahu siswa mana yang berubah.'],
      ['Bisa dibatalkan', 'Salah pilih metode? Tekan Batalkan dan nilai kembali seperti semula.'],
    ],
    steps: ['Buat daftar mata pelajaran kelas Anda.', 'Isi nilai di Penilaian, per mapel.', 'Gunakan Katrol bila ada yang di bawah KKM, lalu unduh rekap nilainya.'],
  },
  {
    slug: 'jurnal-mengajar', nav: 'Jurnal', icon: '✎',
    title: 'Jurnal Mengajar Guru, Siap Diunduh',
    desc: 'Catat materi, kegiatan pembelajaran, kendala, dan refleksi tiap jam pelajaran. Jurnal mengajar bisa diunduh ke Excel atau PDF.',
    h1: 'Jurnal mengajar guru terisi tiap hari, bukan dikebut akhir bulan',
    lead: 'Jadwal hari ini sudah tampil. Tinggal isi materi dan kegiatan untuk tiap jam, lalu jurnal tersusun sendiri per tanggal.',
    points: [
      ['Mengikuti jadwal', 'Jam ke berapa dan mata pelajarannya terisi dari <a href="/fitur/jadwal-pelajaran/">jadwal pelajaran</a>, Anda cukup menulis materinya.'],
      ['Kolom yang biasa diminta', 'Materi, kegiatan pembelajaran, kendala, dan refleksi.'],
      ['Excel dan PDF', 'Unduh jurnal per periode untuk diserahkan ke kepala sekolah atau supervisi.'],
    ],
    steps: ['Atur jadwal pelajaran sekali di awal semester.', 'Setelah mengajar, isi jurnal untuk jam tersebut.', 'Unduh jurnal per bulan atau per semester.'],
  },
  {
    slug: 'jadwal-pelajaran', nav: 'Jadwal', icon: '◷',
    title: 'Jadwal Pelajaran dan Pengingat Ganti Jam',
    desc: 'Susun jadwal pelajaran kelas lengkap dengan jam istirahat. Pengingat pergantian jam pelajaran muncul di HP saat jam berganti.',
    h1: 'Jadwal pelajaran dengan pengingat ganti jam di HP',
    lead: 'Susun jadwal sekali, lalu aktifkan pengingat. Tiap awal jam pelajaran dan istirahat, HP memberi tahu mapel yang sedang berjalan dan yang berikutnya.',
    points: [
      ['Jadwal per hari', 'Jam pelajaran, jam istirahat, dan lama tiap JP bisa diatur sesuai sekolah Anda.'],
      ['Pengingat ganti jam', 'Notifikasi di awal tiap blok pelajaran, misalnya "JP 3-4: IPA, selanjutnya istirahat pukul 09.40".'],
      ['Libur tidak berbunyi', 'Hari libur di kalender akademik otomatis dilewati.'],
    ],
    steps: ['Isi jadwal pelajaran di menu Jadwal.', 'Tekan Aktifkan pada kartu Pengingat pergantian jam pelajaran.', 'Biarkan aplikasi terbuka di HP selama jam sekolah.'],
  },
  {
    slug: 'prota-prosem', nav: 'Prota & Prosem', icon: '▦',
    title: 'Prota dan Prosem dari Kalender Sekolah',
    desc: 'Hitung minggu efektif dari kalender akademik dan jadwal, lalu susun Program Tahunan (Prota) dan Program Semester (Prosem). Unduh ke Excel.',
    h1: 'Prota dan Prosem dari minggu efektif yang terhitung sendiri',
    lead: 'Libur, ujian, dan kegiatan sekolah dibaca dari kalender. Jumlah JP per minggu dibaca dari jadwal. Hasilnya: minggu efektif, Prota, dan Prosem.',
    points: [
      ['Minggu efektif otomatis', 'Satu minggu dihitung efektif bila separuh hari sekolahnya bukan libur.'],
      ['Rincian per bulan', 'Jumlah minggu dan minggu efektif tiap bulan tampil per semester.'],
      ['Prota dan Prosem', 'Alokasi JP per mapel tersusun untuk satu tahun dan per semester.'],
      ['Excel', 'Unduh untuk dilengkapi atau dicetak sebagai perangkat ajar, bersama <a href="/fitur/tujuan-pembelajaran/">Tujuan Pembelajaran</a> mapel yang sama.'],
    ],
    steps: ['Pastikan kalender akademik dan jadwal sudah terisi.', 'Buka Prota & Prosem dan pilih mata pelajaran.', 'Periksa minggu efektifnya, lalu unduh Excel.'],
  },
  {
    slug: 'tujuan-pembelajaran', nav: 'Tujuan Pembelajaran', icon: '◎',
    title: 'Tujuan Pembelajaran untuk e-Rapor, Kelas 1-12',
    desc: 'Pilih Tujuan Pembelajaran (TP) dari Capaian Pembelajaran kelas 1 sampai 12. Panjang TP dicek agar maksimal 100 karakter untuk e-Rapor.',
    h1: 'Tujuan Pembelajaran Kurikulum Merdeka, siap tempel ke e-Rapor',
    lead: 'Pilih kelas, semester, dan mata pelajaran. Daftar TP dari Capaian Pembelajaran langsung tampil, bisa disunting, lalu disalin atau diunduh.',
    points: [
      ['Kelas 1 sampai 12', 'Fase A sampai F, untuk SD, SMP, dan SMA.'],
      ['Batas 100 karakter', 'TP yang terlalu panjang untuk e-Rapor diberi tanda supaya bisa diringkas dulu.'],
      ['Mapel kelas Anda didahulukan', 'Mata pelajaran yang sudah ada di kelas Anda tampil paling atas.'],
      ['Salin atau Excel', 'Salin semua TP terpilih sekaligus, atau unduh sebagai Excel.'],
    ],
    steps: ['Buka Tujuan Pembelajaran.', 'Pilih kelas, semester, dan mata pelajaran.', 'Centang TP yang dipakai, sunting bila perlu, lalu salin ke e-Rapor.'],
  },
  {
    slug: 'laporan-wali-kelas', nav: 'Laporan', icon: '▤',
    title: 'Laporan Wali Kelas: Presensi, Nilai, Perilaku',
    desc: 'Satu menu untuk rekap presensi, nilai, catatan perilaku siswa, jurnal mengajar, dan kegiatan kalender. Unduh ke Excel atau cetak.',
    h1: 'Laporan wali kelas: semua rekap di satu menu',
    lead: 'Pilih jenis laporan dan periodenya. Datanya diambil dari yang sudah Anda catat sehari-hari, jadi tidak perlu menyalin ulang.',
    points: [
      ['Lima jenis laporan', 'Rekap <a href="/fitur/presensi-siswa/">presensi</a>, <a href="/fitur/penilaian-dan-katrol-nilai/">nilai</a>, perilaku siswa, <a href="/fitur/jurnal-mengajar/">jurnal mengajar</a>, dan kegiatan kalender.'],
      ['Catatan perilaku', 'Catatan positif dan yang perlu perhatian per siswa, lengkap dengan tindak lanjutnya.'],
      ['Pilih periode', 'Ambil rekap untuk rentang tanggal yang Anda butuhkan.'],
      ['Excel atau cetak', 'Unduh untuk diolah lagi, atau cetak langsung.'],
    ],
    steps: ['Catat presensi, nilai, dan perilaku seperti biasa.', 'Buka Laporan, pilih jenis dan periode.', 'Unduh Excel atau cetak.'],
  },
]


const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

// Pertanyaan umum, tampil di semua halaman fitur. Jawaban harus sesuai kondisi aplikasi.
const FAQ = [
  ['Perlu install aplikasi?', 'Tidak wajib. BGY Wali Kelas dibuka lewat browser di HP atau laptop. Di HP Android dan iPhone, aplikasi bisa dipasang ke layar utama supaya terbuka seperti aplikasi biasa.'],
  ['Data kelas disimpan di mana?', 'Data tersimpan di perangkat yang Anda pakai. Pengguna Pro mendapat sinkron cloud, jadi data yang sama terbuka di HP dan laptop.'],
  ['Bisa untuk SMP dan SMA?', 'Bisa. Tingkat kelas 1 sampai 12 didukung, termasuk fase D, E, dan F Kurikulum Merdeka.'],
  ['Bisa dicoba tanpa memasukkan data sendiri?', 'Bisa. Pilih Mode Demo di halaman masuk untuk membuka kelas contoh lengkap dengan siswa dan jadwal.'],
]
const faqHtml = `<section class="wrap"><h2>Pertanyaan yang sering diajukan</h2><div class="faq">${FAQ.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('')}</div></section>`
const faqLd = { '@type': 'FAQPage', mainEntity: FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })) }
const UPDATED = new Date().toISOString().slice(0, 10)


const head = ({ title, desc, path, img = '/screenshots/beranda-laptop.png', ld }) => `<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} | BGY Wali Kelas</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${path}">
<meta name="theme-color" content="#0b5394">
<meta property="og:type" content="website">
<meta property="og:site_name" content="BGY Wali Kelas">
<meta property="og:locale" content="id_ID">
<meta property="og:url" content="${SITE}${path}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE}${img}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/png" href="/icons/icon-192.png?v=biru">
<link rel="stylesheet" href="/fitur/fitur.css">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
</head>
<body>
<header class="top"><div class="wrap bar">
  <a class="brand" href="/fitur/"><img src="/icons/icon-192.png?v=biru" alt="" width="32" height="32">BGY Wali Kelas</a>
  <a class="btn btn-light" href="${APP}">Buka aplikasi</a>
</div></header>
`

const foot = `<footer class="foot"><div class="wrap">
  <nav aria-label="Fitur lain">${FITUR.map(f => `<a href="/fitur/${f.slug}/">${esc(f.nav)}</a>`).join('')}</nav>
  <p>BGY Wali Kelas dibuat dan dirawat oleh <a href="https://www.bantuguruyuk.web.id/">Bantu Guru Yuk</a>. Diperbarui ${UPDATED.split('-').reverse().join('/')}.</p>
</div></footer>
</body>
</html>
`

const cta = `<section class="cta"><div class="wrap">
  <h2>Coba dengan data contoh dulu</h2>
  <p>Mode Demo berisi kelas, siswa, dan jadwal contoh. Lihat cara kerjanya sebelum memasukkan data kelas Anda.</p>
  <a class="btn btn-accent" href="${APP}">Buka BGY Wali Kelas</a>
</div></section>`

const crumbs = items => ({ '@type': 'BreadcrumbList', itemListElement: items.map(([name, path], i) => ({ '@type': 'ListItem', position: i + 1, name, item: SITE + path })) })

for (const f of FITUR) {
  const path = `/fitur/${f.slug}/`
  const others = FITUR.filter(o => o !== f)
  const html = head({ title: f.title, desc: f.desc, path, img: f.img, ld: { '@context': 'https://schema.org', '@graph': [crumbs([['Fitur', '/fitur/'], [f.nav, path]]), faqLd, { '@type': 'WebPage', name: f.title, description: f.desc, url: SITE + path, dateModified: UPDATED, publisher: { '@type': 'Organization', name: 'Bantu Guru Yuk', url: 'https://www.bantuguruyuk.web.id/' }, isPartOf: { '@type': 'WebSite', name: 'BGY Wali Kelas', url: APP } }] } }) + `<main>
<section class="hero"><div class="wrap ${f.img ? 'hero-grid' : ''}">
  <div>
    <p class="crumb"><a href="/fitur/">Fitur</a> / ${esc(f.nav)}</p>
    <h1>${esc(f.h1)}</h1>
    <p class="lead">${esc(f.lead)}</p>
    <a class="btn btn-accent" href="${APP}">Buka aplikasi</a>
  </div>
  ${f.img ? `<img class="shot" src="${f.img}" alt="${esc(f.imgAlt)}" width="390" height="844" loading="eager">` : ''}
</div></section>
<section class="wrap"><h2>Yang bisa Anda lakukan</h2>
  <div class="grid">${f.points.map(([t, d]) => `<article class="card"><h3>${esc(t)}</h3><p>${d}</p></article>`).join('')}</div>
</section>
<section class="wrap"><h2>Cara memakainya</h2>
  <ol class="steps">${f.steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>
</section>
<section class="wrap"><h2>Fitur yang terhubung</h2>
  <div class="links">${others.map(o => `<a class="chip" href="/fitur/${o.slug}/"><span aria-hidden="true">${o.icon}</span>${esc(o.nav)}</a>`).join('')}</div>
</section>
${faqHtml}
${cta}
</main>
` + foot
  mkdirSync(`public/fitur/${f.slug}`, { recursive: true })
  writeFileSync(`public/fitur/${f.slug}/index.html`, html)
}

const hubTitle = 'Fitur Aplikasi Wali Kelas SD, SMP, SMA'
const hubDesc = 'Presensi siswa, penilaian dan katrol nilai, jurnal mengajar, jadwal dengan pengingat ganti jam, Prota & Prosem, Tujuan Pembelajaran, dan laporan wali kelas.'
const hub = head({ title: hubTitle, desc: hubDesc, path: '/fitur/', ld: { '@context': 'https://schema.org', '@type': 'SoftwareApplication', name: 'BGY Wali Kelas', url: APP, applicationCategory: 'EducationalApplication', operatingSystem: 'Web, Android, iOS, Windows', inLanguage: 'id', description: hubDesc, publisher: { '@type': 'Organization', name: 'Bantu Guru Yuk', url: 'https://www.bantuguruyuk.web.id/' } } }) + `<main>
<section class="hero"><div class="wrap hero-grid">
  <div>
    <h1>Pekerjaan wali kelas, dari presensi pagi sampai laporan semester</h1>
    <p class="lead">BGY Wali Kelas menyimpan data kelas Anda di satu tempat: siswa, presensi, nilai, jadwal, jurnal, dan perangkat ajar. Dibuka lewat browser di HP atau laptop, untuk SD, SMP, dan SMA.</p>
    <a class="btn btn-accent" href="${APP}">Buka aplikasi</a>
  </div>
  <img class="shot" src="/screenshots/beranda-hp.png" alt="Beranda BGY Wali Kelas di HP" width="390" height="844" loading="eager">
</div></section>
<section class="wrap"><h2>Pilih fitur</h2>
  <div class="grid">${FITUR.map(f => `<a class="card card-link" href="/fitur/${f.slug}/"><span class="ico" aria-hidden="true">${f.icon}</span><h3>${esc(f.nav)}</h3><p>${esc(f.desc)}</p><span class="more">Lihat fitur →</span></a>`).join('')}</div>
</section>
${faqHtml}
${cta}
</main>
` + foot
writeFileSync('public/fitur/index.html', hub)

writeFileSync('public/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${['/', '/fitur/', ...FITUR.map(f => `/fitur/${f.slug}/`)].map((p, i) => `  <url><loc>${SITE}${p}</loc><changefreq>monthly</changefreq><priority>${i === 0 ? '1.0' : i === 1 ? '0.9' : '0.8'}</priority></url>`).join('\n')}
</urlset>
`)
console.log('ok', FITUR.length + 1, 'halaman')
