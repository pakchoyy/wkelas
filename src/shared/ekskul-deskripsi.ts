// @ts-nocheck
// Bank kalimat deskripsi ekstrakurikuler & tema kokurikuler, diambil dari Catatan Walas BGY (bantuguruyuk.web.id).
const EK_G={mula:['Siaga Mula','mengenal Dwi Satya dan Dwi Darma, salam Pramuka, serta tepuk Pramuka','melakukan baris-berbaris sederhana dan menyanyikan lagu Pramuka'],
 bantu:['Siaga Bantu','mengamalkan Dwi Darma, memakai seragam dan atribut Pramuka dengan rapi','membuat simpul dasar tali-temali dan bermain bersama dalam barung'],
 tata:['Siaga Tata','memahami lambang Pramuka, arah mata angin, dan simpul tali-temali','bekerja sama dalam barung serta menolong teman'],
 ramu:['Penggalang Ramu','memahami Dasa Darma, sandi sederhana, dan simpul serta ikatan','melakukan baris-berbaris dan bekerja sama dalam regu'],
 rakit:['Penggalang Rakit','mengamalkan Dasa Darma, membaca kompas, serta membuat tali-temali','memimpin dan bekerja sama dalam kegiatan regu'],
 tegak:['Penegak','mengamalkan Trisatya dan Dasa Darma, merencanakan kegiatan, dan memimpin rapat ambalan','berkemah, melakukan bakti masyarakat, dan membina adik tingkat'],
 terap:['Penggalang Terap','menerapkan Dasa Darma, pionering, semaphore, dan P3K sederhana','berkemah, memimpin regu, dan menjadi teladan bagi adik tingkat']};
const EK_X={pramuka:['Pramuka'],
 tari:['Tari','menguasai gerak dasar dan ragam tari daerah','menampilkan tarian dengan luwes, kompak, dan ekspresif'],
 futsal:['Futsal','menguasai teknik dasar menggiring, mengoper, dan menendang bola','bermain dalam tim dengan sportif'],
 sepakbola:['Sepak Bola','menguasai teknik dasar sepak bola','bermain dalam tim dengan sportif dan kompak'],
 voli:['Bola Voli','menguasai teknik dasar servis, passing, dan smash','bermain dalam tim dengan sportif'],
 bulutangkis:['Bulu Tangkis','menguasai teknik dasar pukulan dan servis','bermain dengan sportif dan penuh semangat'],
 silat:['Pencak Silat','menguasai jurus dan teknik dasar pencak silat','berlatih dengan disiplin dan menjunjung sportivitas'],
 karate:['Karate','menguasai kihon, kata, dan kumite dasar','berlatih dengan disiplin dan sikap hormat'],
 drumband:['Drumband','memainkan alat musik sesuai ketukan dan aba-aba','tampil kompak dalam barisan'],
 musik:['Seni Musik','memainkan alat musik dan bernyanyi dengan nada yang tepat','tampil percaya diri bersama kelompok'],
 hadroh:['Hadroh','memainkan rebana dengan irama yang tepat','melantunkan sholawat secara kompak'],
 btq:['BTQ','membaca Al-Qur\'an dengan tajwid yang benar','menulis huruf hijaiyah dengan rapi'],
 tilawah:['Tilawah','melantunkan ayat Al-Qur\'an dengan tajwid dan lagu yang baik','mengatur napas dan suara saat membaca'],
 tahfidz:['Tahfidz','menghafal surat-surat pendek dengan lancar','melafalkan hafalan dengan tajwid yang benar'],
 kaligrafi:['Kaligrafi','menulis huruf Arab dengan kaidah khat yang tepat','menghias karya kaligrafi dengan rapi'],
 komputer:['Komputer','mengoperasikan komputer dan aplikasi dasar','membuat dokumen dan karya digital sederhana'],
 robotik:['Robotik','merakit dan memprogram robot sederhana','memecahkan masalah dan bekerja sama dalam tim'],
 english:['English Club','berkomunikasi dalam bahasa Inggris sederhana','menambah kosakata dan berani berbicara di depan teman'],
 sains:['Sains Club','melakukan percobaan sains sederhana','mengamati dan melaporkan hasil percobaan'],
 melukis:['Melukis','menggambar dan mewarnai dengan teknik yang tepat','menghasilkan karya yang kreatif dan rapi'],
 pmr:['PMR','memahami pertolongan pertama sederhana','menolong dan peduli kepada sesama'],
 paskibra:['Paskibra','melakukan baris-berbaris dengan tegap dan kompak','mengikuti aba-aba dengan disiplin'],
 catur:['Catur','memahami langkah buah catur dan strategi dasar','berpikir teliti dan sportif saat bertanding'],
 basket:['Bola Basket','menguasai teknik dasar dribel, passing, dan menembak','bermain dalam tim dengan sportif'],
 renang:['Renang','menguasai teknik dasar gaya renang','berlatih dengan disiplin dan menjaga keselamatan'],
 taekwondo:['Taekwondo','menguasai teknik dasar pukulan, tendangan, dan poomsae','berlatih dengan disiplin dan sikap hormat'],
 tenismeja:['Tenis Meja','menguasai teknik dasar servis dan pukulan','bermain dengan sportif dan penuh konsentrasi'],
 atletik:['Atletik','menguasai teknik dasar lari, lompat, dan lempar','berlatih dengan disiplin dan pantang menyerah'],
 senam:['Senam','melakukan gerakan senam dengan benar dan lentur','tampil kompak mengikuti irama'],
 panahan:['Panahan','menguasai teknik dasar memanah dengan aman','berlatih dengan fokus dan sabar'],
 paduansuara:['Paduan Suara','bernyanyi dengan nada dan pernapasan yang tepat','tampil kompak bersama kelompok'],
 marching:['Marching Band','memainkan alat musik sesuai ketukan dan aba-aba','tampil kompak dalam formasi'],
 angklung:['Angklung','memainkan angklung sesuai nada dan aba-aba','tampil kompak bersama kelompok'],
 karawitan:['Karawitan','memainkan gamelan dengan irama yang tepat','tampil kompak bersama kelompok'],
 teater:['Teater','memerankan tokoh dengan ekspresi dan vokal yang jelas','bekerja sama dalam pementasan'],
 puisi:['Baca Puisi','membaca puisi dengan lafal, intonasi, dan ekspresi yang tepat','tampil percaya diri di depan umum'],
 dongeng:['Mendongeng','menyampaikan cerita dengan suara dan ekspresi yang menarik','tampil percaya diri di depan teman'],
 pidato:['Pidato/MC','menyampaikan pidato dengan bahasa yang runtut dan jelas','tampil percaya diri di depan umum'],
 pildacil:['Dai Cilik','menyampaikan ceramah singkat dengan lancar','tampil percaya diri dan santun'],
 sholawat:['Sholawat','melantunkan sholawat dengan nada yang tepat','tampil kompak bersama kelompok'],
 arab:['Bahasa Arab','berkomunikasi dalam bahasa Arab sederhana','menambah kosakata dan berani berbicara'],
 jawa:['Bahasa Jawa','menggunakan bahasa Jawa sesuai unggah-ungguh','membaca dan menulis aksara Jawa sederhana'],
 jurnalistik:['Jurnalistik','menulis berita dan laporan sederhana','mengumpulkan informasi dengan teliti'],
 literasi:['Literasi','membaca buku secara rutin dan menceritakan kembali isinya','menulis karya sederhana dengan runtut'],
 olimpiade:['Olimpiade Matematika','menyelesaikan soal matematika penalaran','berpikir kritis dan teliti'],
 kir:['Karya Ilmiah Remaja','melakukan penelitian sederhana','menyusun dan mempresentasikan laporan'],
 coding:['Coding','membuat program sederhana dengan logika yang runtut','memecahkan masalah secara kreatif'],
 desain:['Desain Grafis','membuat desain digital sederhana','menghasilkan karya yang kreatif dan rapi'],
 fotografi:['Fotografi','mengambil foto dengan komposisi yang baik','menghasilkan karya foto yang kreatif'],
 prakarya:['Prakarya','membuat kerajinan tangan dari berbagai bahan','menghasilkan karya yang kreatif dan rapi'],
 batik:['Membatik','membuat motif batik dengan teknik yang tepat','menghasilkan karya yang rapi dan kreatif'],
 memasak:['Tata Boga','mengolah makanan sederhana dengan bersih','bekerja sama dan menjaga kebersihan dapur'],
 wirausaha:['Kewirausahaan','membuat dan memasarkan produk sederhana','bekerja sama dan bertanggung jawab'],
 dokcil:['Dokter Kecil','memahami perilaku hidup bersih dan sehat','membantu teman yang sakit di UKS'],
 rohis:['Rohis','memahami dan mengamalkan ajaran agama','mengikuti kajian dengan tertib'],
 pecintaalam:['Pecinta Alam','memahami cara menjaga lingkungan','berkegiatan di alam dengan aman'],
 lain:['Lainnya','menguasai materi latihan','menerapkan keterampilan yang dipelajari']};
const EK_A={SB:['sangat aktif','sangat bersemangat','sangat antusias'],B:['aktif','bersemangat','rajin'],C:['cukup aktif','cukup bersemangat','cukup rajin'],K:['kurang aktif','kurang rutin','belum aktif']};
const EK_K={SB:['dan sangat mampu {a}','serta terampil {a}'],B:['dan mampu {a} dengan baik','serta sudah dapat {a}'],C:['dan cukup mampu {a}, tetapi masih perlu bimbingan','serta mulai dapat {a} dengan bimbingan'],K:['dan belum mampu {a} sehingga perlu bimbingan','dan masih perlu bimbingan untuk {a}']};
const EK_S={SB:['Menunjukkan sikap disiplin, mandiri, dan bertanggung jawab.','Menjadi teladan dalam kedisiplinan dan kerja sama.','Percaya diri, peduli, dan suka menolong teman.'],B:['Menunjukkan sikap disiplin dan bertanggung jawab.','Mampu bekerja sama dengan teman.','Bersikap sopan dan peduli kepada teman.'],C:['Perlu meningkatkan kedisiplinan dan keberanian tampil.','Perlu lebih percaya diri saat kegiatan.','Perlu meningkatkan kerja sama dalam kelompok.'],K:['Perlu meningkatkan kehadiran dan kedisiplinan.','Perlu dorongan agar lebih percaya diri dan bertanggung jawab.','Diharapkan lebih rutin mengikuti latihan.']};
const KK_TEMA=[
 {k:'gh',n:'Gaya Hidup Berkelanjutan',v:'menjaga lingkungan, memilah sampah, dan mengolah bahan bekas menjadi karya',s:'peduli lingkungan',r:'menjaga lingkungan dan mengolah bahan bekas',c:'Cinta Lingkungan'},
 {k:'kl',n:'Kearifan Lokal',v:'mengenal dan melestarikan budaya daerah melalui karya dan kegiatan',s:'cinta budaya daerah',r:'mengenal dan melestarikan budaya daerah',c:'Cinta Tanah Air'},
 {k:'bti',n:'Bhinneka Tunggal Ika',v:'menghargai perbedaan dan ikut mencegah perundungan',s:'toleran dan berempati',r:'menghargai perbedaan dan mencegah perundungan',c:'Cinta Diri dan Sesama'},
 {k:'jr',n:'Bangunlah Jiwa dan Raga',v:'menjaga kesehatan, aktif bergerak, dan menerapkan pola hidup sehat',s:'disiplin hidup sehat',r:'menjaga kesehatan dan aktif bergerak',c:'Cinta Diri dan Sesama'},
 {k:'sd',n:'Suara Demokrasi',v:'menyampaikan pendapat dengan santun dan menghargai keputusan bersama',s:'demokratis dan santun',r:'berpendapat santun dan menghargai keputusan bersama',c:'Cinta Tanah Air',nk:1},
 {k:'rt',n:'Rekayasa dan Teknologi',v:'merancang dan membuat karya sederhana untuk memecahkan masalah',s:'kreatif dan bernalar kritis',r:'merancang karya untuk memecahkan masalah',c:'Cinta Ilmu',nk:1},
 {k:'kw',n:'Kewirausahaan',v:'merencanakan, membuat, dan memasarkan produk sederhana dengan jujur',s:'jujur dan mandiri',r:'membuat dan memasarkan produk dengan jujur',c:'Cinta Ilmu',nk:1},
 {k:'kb',n:'Kebekerjaan',v:'mengenal dunia kerja dan menerapkan sikap kerja yang baik',s:'disiplin dan bertanggung jawab',r:'mengenal dunia kerja dan disiplin bekerja',c:'Cinta Ilmu',sma:1}];

export const EKSKUL_LIST: { key: string; nama: string }[] = Object.keys(EK_X).filter(k => k !== 'lain').map(k => ({ key: k, nama: EK_X[k][0] }))
export const TEMA_KOKURIKULER: { n: string; v: string; c: string }[] = KK_TEMA.map(t => ({ n: t.n, v: t.v, c: t.c }))
const PRED = { A: 'SB', B: 'B', C: 'C', D: 'K' }
const norm = s => String(s || '').toLowerCase().replace(/[^a-z0-9]/g, '')
/** Cocokkan nama ekskul bebas ("Pramuka Siaga", "Futsal Putra") ke bank. */
export function kunciEkskul(nama) {
  const n = norm(nama)
  if (!n) return 'lain'
  for (const k of Object.keys(EK_X)) if (k !== 'lain' && (n.includes(norm(EK_X[k][0])) || n.includes(k))) return k
  return 'lain'
}
const golDariTingkat = t => ['', 'mula', 'bantu', 'tata', 'ramu', 'rakit', 'terap', 'terap', 'terap', 'terap', 'tegak', 'tegak', 'tegak'][Number(t) || 0] || 'tata'
/** Susun keterangan ekskul satu siswa. predikat A/B/C/D, seed = urutan siswa. */
export function deskripsiEkskul(namaEkskul, predikat, namaSiswa = '', seed = 0, tingkat = 3) {
  const v = PRED[predikat] || 'B', j = kunciEkskul(namaEkskul)
  const h = (seed * 7 + String(namaSiswa).length + j.length) % 6
  const g = j === 'pramuka' ? ['Pramuka ' + EK_G[golDariTingkat(tingkat)][0], EK_G[golDariTingkat(tingkat)][1], EK_G[golDariTingkat(tingkat)][2]]
    : j === 'lain' ? [namaEkskul, 'menguasai materi latihan', 'menerapkan keterampilan yang dipelajari'] : [namaEkskul || EK_X[j][0], EK_X[j][1], EK_X[j][2]]
  return 'Ananda ' + EK_A[v][h % 3] + ' mengikuti kegiatan ' + g[0] + ' ' + EK_K[v][h % 2].replace('{a}', h % 2 ? g[2] : g[1]) + '. ' + EK_S[v][(h + 1) % 3]
}
