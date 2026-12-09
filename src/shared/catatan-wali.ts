// @ts-nocheck
// Penyusun catatan wali kelas: bank kalimat dan rangkaian sama dengan alat Catatan Wali Kelas BGY.
// Sumber: bantuguruyuk.web.id (catatan-walas). Dipakai di e-Rapor tab Kehadiran & catatan.

export type Gaya = 'rendah' | 'tinggi' | 'smp' | 'sma'
export type Level = 'sb' | 'b' | 'pb'
export type CatatanMeta = { lv: Level; pos: number[]; neg: number[]; mp: string; mn: string; seed: number; edit?: boolean }
let D: { kelas: string; panjang: 'lengkap' | 'ringkas'; gaya: Gaya } = { kelas: '', panjang: 'lengkap', gaya: 'tinggi' }

const POS=[
 ['sopan','bersikap sopan'],['santun','bertutur kata santun'],['disiplin','disiplin mengikuti kegiatan sekolah'],
 ['rajin','rajin mengerjakan tugas'],['aktif di kelas','aktif selama pembelajaran'],['patuh pada guru','patuh pada arahan guru'],
 ['bertanggung jawab','bertanggung jawab atas tugasnya'],['jujur','bersikap jujur'],['peduli','peduli kepada teman dan lingkungan'],
 ['kreatif','kreatif dalam menuangkan ide'],['mandiri','mandiri dalam menyelesaikan tugas'],['percaya diri','percaya diri saat tampil di depan kelas'],
 ['suka membantu','suka membantu teman'],['hormat','hormat kepada guru dan orang yang lebih tua'],['rapi','menjaga kerapian diri dan barang miliknya'],
 ['tekun','tekun dalam belajar'],['semangat belajar','memiliki semangat belajar yang tinggi'],['kerja sama baik','mampu bekerja sama dengan baik'],
 ['inisiatif tinggi','memiliki inisiatif yang tinggi'],['komunikatif','komunikatif saat berdiskusi'],
 ['lancar membaca','sudah lancar membaca'],['terampil berhitung','terampil berhitung'],['tulisan rapi','menulis dengan rapi'],['gemar membaca','gemar membaca buku'],
 ['berprestasi','meraih prestasi yang membanggakan di kelas'],['bertanya saat belajar','berani bertanya saat belajar'],
 ['bernalar kritis','mampu bernalar kritis saat berdiskusi'],['jiwa pemimpin','menunjukkan jiwa kepemimpinan'],['aktif organisasi','aktif dalam kegiatan OSIS dan ekstrakurikuler'],
 ['bijak bergawai','bijak menggunakan gawai dan media sosial'],['menghargai perbedaan','menghargai perbedaan pendapat dan latar belakang teman'],['berani berpendapat','berani menyampaikan pendapat dengan santun'],
 ['religius','taat menjalankan ibadah'],['punya cita-cita jelas','memiliki cita-cita dan tujuan belajar yang jelas'],
 ['rendah hati','rendah hati atas prestasinya'],['suka berbagi','suka berbagi dengan teman'],['berbakat seni/olahraga','berbakat dalam kegiatan seni dan olahraga'],['sabar','sabar dalam menghadapi perbedaan'],
 ['ramah','bersikap ramah'],['empati','mudah berempati kepada teman'],
 ['berdoa sebelum kegiatan','terbiasa berdoa sebelum dan sesudah kegiatan'],['mengenal huruf','sudah mengenal huruf dan mulai membaca suku kata'],['mengenal angka','sudah mengenal angka dan mampu membilang benda'],
 ['mewarnai rapi','mewarnai dengan rapi'],['terampil menggunting & menempel','terampil menggunting dan menempel'],['mau berbagi mainan','mau berbagi mainan dengan teman'],
 ['sabar antre','sabar menunggu giliran'],['mandiri makan & ke toilet','mandiri saat makan dan ke toilet'],['senang bernyanyi','senang bernyanyi dan bergerak'],['berani bercerita','berani bercerita di depan teman'],
 ['banyak kemajuan','menunjukkan banyak kemajuan selama semester ini'],['rasa ingin tahu tinggi','memiliki rasa ingin tahu yang tinggi'],['salam, tolong, maaf, terima kasih','terbiasa mengucapkan salam, tolong, maaf, dan terima kasih']
];
const NEG=[
 ['kedisiplinan','kedisiplinan','lebih disiplin menaati aturan kelas'],['manajemen waktu','pengaturan waktu','mengatur waktu belajar dan bermain dengan lebih baik'],
 ['konsentrasi','konsentrasi saat belajar','lebih fokus saat mengikuti pelajaran'],['ketelitian','ketelitian','lebih teliti saat mengerjakan tugas'],
 ['kepercayaan diri','kepercayaan diri','lebih berani dan percaya diri'],['kemandirian','kemandirian','lebih mandiri menyelesaikan tugas'],
 ['inisiatif','inisiatif','lebih berinisiatif di kelas'],['tanggung jawab','tanggung jawab','lebih bertanggung jawab atas tugasnya'],
 ['kerapian','kerapian','menjaga kerapian buku dan tulisan'],['komunikasi','kemampuan berkomunikasi','lebih berani menyampaikan pendapat'],
 ['kerja sama','kerja sama dengan teman','lebih aktif bekerja sama dengan teman'],['menyelesaikan tugas','ketuntasan mengerjakan tugas','menyelesaikan tugas tepat waktu'],
 ['kehadiran','kehadiran di sekolah','lebih rajin hadir ke sekolah'],['partisipasi di kelas','keaktifan di kelas','lebih aktif mengikuti kegiatan di kelas'],
 ['mengatur emosi','pengendalian emosi','belajar mengelola emosi dengan baik'],['mendengarkan instruksi','kemampuan menyimak instruksi','lebih memperhatikan penjelasan guru'],
 ['kecepatan mengerjakan','kecepatan mengerjakan tugas','mengerjakan tugas dengan lebih cepat'],['bertanya saat tidak paham','keberanian bertanya','berani bertanya saat belum paham'],
 ['menyayangi teman','kepedulian kepada teman','lebih menyayangi dan menghargai teman'],['menjaga kebersihan','kebersihan','menjaga kebersihan diri dan kelas'],
 ['membaca','kemampuan membaca','berlatih membaca agar lebih lancar'],['berhitung','kemampuan berhitung','lebih giat berlatih berhitung'],['menulis','kerapian tulisan','menulis dengan lebih rapi'],['mengerjakan PR','kerajinan mengerjakan PR','mengerjakan PR dengan rutin'],
 ['penggunaan gawai','pengendalian penggunaan gawai','lebih bijak membatasi penggunaan gawai'],['datang tepat waktu','ketepatan waktu datang ke sekolah','datang ke sekolah tepat waktu'],['persiapan ujian','kesiapan menghadapi ujian','mempersiapkan diri lebih matang menghadapi ujian'],
 ['memilih pergaulan','kebijakan memilih pergaulan','lebih bijak memilih pergaulan'],['merencanakan masa depan','perencanaan studi lanjut dan karier','mulai merencanakan studi lanjut dan cita-citanya'],['aturan berseragam','kerapian berseragam','menaati aturan berseragam dengan rapi'],
 ['berbicara saat pelajaran','ketenangan saat pelajaran berlangsung','mengurangi kebiasaan berbicara saat guru menjelaskan'],['mudah menyerah','ketekunan saat menghadapi kesulitan','lebih sabar dan tidak mudah menyerah saat menemui soal sulit'],['mengulang pelajaran','kebiasaan mengulang pelajaran di rumah','membiasakan mengulang pelajaran di rumah'],
 ['perkalian','penguasaan perkalian','menghafal perkalian secara bertahap setiap hari'],['memahami bacaan','pemahaman bacaan','lebih memahami isi bacaan dan soal cerita'],
 ['menunda pekerjaan','kebiasaan menyelesaikan pekerjaan tanpa menunda','menyelesaikan pekerjaan tanpa menunda-nunda'],['persiapan belajar','kesiapan perlengkapan belajar','menyiapkan perlengkapan belajar tanpa harus diingatkan'],['berani berinteraksi','keberanian berinteraksi','lebih berani berinteraksi dengan teman'],
 ['berpisah dengan orang tua','keberanian berpisah dengan orang tua','lebih berani ditinggal orang tua di sekolah'],['menunggu giliran','kesabaran menunggu giliran','belajar sabar menunggu giliran'],
 ['memegang pensil','cara memegang pensil','berlatih memegang pensil dengan benar'],['menyelesaikan kegiatan','ketuntasan kegiatan','menyelesaikan kegiatan sampai selesai'],
 ['mengenal huruf','pengenalan huruf','lebih mengenal huruf melalui bermain'],['mengenal angka','pengenalan angka','lebih mengenal angka melalui bermain'],
 ['merapikan mainan','kebiasaan merapikan mainan','membereskan mainan setelah bermain'],['bermain bersama teman','kemampuan bermain bersama','lebih mau bermain bersama teman'],['mengikuti aturan main','kepatuhan pada aturan main','mengikuti aturan saat bermain'],
 ['mengganggu teman','sikap menghargai kenyamanan teman','menjaga sikap agar tidak mengganggu teman saat belajar'],['kesungguhan belajar','kesungguhan belajar','lebih bersungguh-sungguh agar kemampuannya berkembang maksimal'],
 ['sopan santun','sikap santun kepada guru dan teman','lebih santun dalam bertutur kata dan bersikap'],['menyelesaikan masalah dengan baik','cara menyelesaikan masalah dengan teman','menyelesaikan masalah dengan teman secara baik tanpa bertengkar']
];
/* Urutan chip per jenjang: SD menyembunyikan butir remaja, SMP/SMA menyembunyikan butir khas SD (kecuali sudah dipilih) */
const SD_POS=[20,21,22],SD_NEG=[20,21,22,23,33,34],R_POS=[26,27,28,29,30,31,32,33],R_NEG=[24,26,27,28,29];
const TK_POS=[40,41,42,43,44,45,46,47,48,49],TK_NEG=[38,39,40,41,42,43,44,45,46];
const NONTK_POS=[18,19,24],NONTK_NEG=[1,3,11,16,23,25,30,32,33,34,35,36,48];
const remaja=()=>D.gaya==='smp'||D.gaya==='sma';
const tk=()=>D.gaya==='tk';
function urutChip(jenis){const n=(jenis==='pos'?POS:NEG).length,sd=jenis==='pos'?SD_POS:SD_NEG,rj=jenis==='pos'?R_POS:R_NEG,kk=jenis==='pos'?TK_POS:TK_NEG,umum=[...Array(n).keys()].filter(i=>!sd.includes(i)&&!rj.includes(i)&&!kk.includes(i));
  if(tk())return [...kk,...umum,...sd,...rj];
  return remaja()?[...umum.slice(0,6),...rj,...umum.slice(6)]:[...umum.slice(0,20),...sd,...umum.slice(20)];}
const tersembunyi=jenis=>{const p=jenis==='pos';if(tk())return [...(p?SD_POS:SD_NEG),...(p?R_POS:R_NEG),...(p?NONTK_POS:NONTK_NEG)];return [...(remaja()?(p?SD_POS:SD_NEG):(p?R_POS:R_NEG)),...(p?TK_POS:TK_NEG)];};
const BUKA_K={
 sb:['Ananda {N} tumbuh dan berkembang dengan sangat baik selama semester ini.','Ananda {N} sangat ceria dan bersemangat mengikuti kegiatan di sekolah.','Bunda guru bangga dengan perkembangan Ananda {N} semester ini.'],
 b:['Ananda {N} berkembang dengan baik selama semester ini.','Ananda {N} mengikuti kegiatan bermain dan belajar dengan senang.','Ananda {N} sudah banyak belajar hal baru semester ini.'],
 pb:['Ananda {N} sedang berproses dan terus berkembang sesuai tahapannya.','Ananda {N} sudah mulai menyesuaikan diri dengan kegiatan di sekolah.','Ananda {N} terus belajar sedikit demi sedikit.']
};
const KUAT_K=['Di sekolah, Ananda {L}.','Saat bermain dan belajar, Ananda {L}.','Selama kegiatan, Ananda {L}.'];
const SARAN_K={
 n:['Ananda masih perlu didampingi dalam hal {L}.','Hal yang masih perlu distimulasi adalah {L}.'],
 v:['Di rumah, Ayah/Bunda dapat mendampingi Ananda agar {L}.','Ananda masih perlu didampingi agar {L}.']
};
const TUTUP_K={
 sb:['Terima kasih atas dukungan Ayah/Bunda di rumah.','Teruslah ceria dan semangat belajar ya, Nak!'],
 b:['Terima kasih atas kerja sama Ayah/Bunda selama ini.','Mari terus dampingi Ananda bermain sambil belajar.'],
 pb:['Setiap anak punya waktunya sendiri. Mari bersama terus mendampingi Ananda.','Dukungan Ayah/Bunda di rumah sangat berarti untuk perkembangan Ananda.']
};
const BUKA={
 sb:['Ananda {N} menunjukkan perkembangan yang sangat baik selama semester ini.','Selama semester ini, Ananda {N} menunjukkan sikap dan semangat belajar yang sangat membanggakan.','Ananda {N} menjadi teladan yang baik bagi teman-temannya selama semester ini.','Bapak/Ibu guru bangga dengan perkembangan Ananda {N} selama semester ini.'],
 b:['Ananda {N} menunjukkan perkembangan yang baik selama semester ini.','Selama semester ini, Ananda {N} mengikuti kegiatan belajar dengan baik.','Ananda {N} telah berusaha dengan baik selama semester ini.','Secara umum, Ananda {N} menjalani semester ini dengan baik.'],
 pb:['Ananda {N} sudah menunjukkan usahanya selama semester ini.','Selama semester ini, Ananda {N} terus belajar dan berkembang.','Ananda {N} memiliki potensi yang masih dapat terus dikembangkan.','Ananda {N} sudah mulai menunjukkan kemajuan selama semester ini.']
};
const KUAT=['Di kelas, Ananda {L}.','Ananda dikenal {L}.','Hal yang patut dibanggakan, Ananda {L}.','Sehari-hari, Ananda {L}.','Selama di sekolah, Ananda {L}.'];
const SARAN={
 n:['Ananda masih perlu meningkatkan {L}.','Hal yang perlu ditingkatkan adalah {L}.','Ke depan, Ananda perlu lebih memperhatikan {L}.'],
 v:['Ke depan, Ananda diharapkan dapat {L}.','Ananda masih perlu belajar untuk {L}.','Akan lebih baik lagi jika Ananda dapat {L}.']
};
const BUKA_R={
 sb:['Ananda {N} hebat sekali semester ini.','Ananda {N} sudah belajar dengan sangat baik semester ini.','Ananda {N} anak yang rajin dan membanggakan.'],
 b:['Ananda {N} sudah belajar dengan baik semester ini.','Ananda {N} anak yang baik dan mau belajar.','Ananda {N} sudah banyak belajar semester ini.'],
 pb:['Ananda {N} sudah mau berusaha semester ini.','Ananda {N} terus belajar sedikit demi sedikit.','Ananda {N} sudah mulai belajar dengan baik.']
};
const TUTUP_R={
 sb:['Terus semangat ya, Nak!','Pertahankan, Ananda hebat!','Terus jadi anak yang baik ya!'],
 b:['Ayo terus semangat belajar ya!','Semester depan pasti lebih hebat lagi!','Terus rajin belajar ya, Nak!'],
 pb:['Ayo terus belajar, Ananda pasti bisa!','Guru dan orang tua selalu mendukungmu.','Pelan-pelan saja, yang penting terus belajar ya!']
};
const BANTU={sb:'',b:'',pb:' dengan bimbingan guru dan orang tua'};
const BUKA_M={
 sb:['{N} menunjukkan perkembangan akademik dan karakter yang sangat baik selama semester ini.','Selama semester ini, {N} menunjukkan kedewasaan dan semangat belajar yang membanggakan.','{N} menjadi teladan yang baik bagi teman-temannya, baik dalam belajar maupun bersikap.'],
 b:['{N} mengikuti kegiatan pembelajaran dengan baik selama semester ini.','Secara umum, {N} menunjukkan sikap dan hasil belajar yang baik.','Selama semester ini, {N} telah berusaha dengan baik dalam belajar.'],
 pb:['{N} memiliki potensi yang masih dapat dikembangkan lebih optimal.','Selama semester ini, {N} sudah menunjukkan usahanya dan masih dapat terus berkembang.','{N} mulai menunjukkan kemajuan yang perlu terus dijaga.']
};
const KUAT_M=['Dalam keseharian, {S} {L}.','Hal yang patut diapresiasi, {S} {L}.','Di lingkungan sekolah, {S} {L}.','Selama pembelajaran, {S} {L}.'];
const SARAN_M={
 n:['{S} masih perlu meningkatkan {L}.','Hal yang perlu ditingkatkan adalah {L}.','Ke depan, {S} perlu lebih memperhatikan {L}.'],
 v:['Ke depan, {S} diharapkan dapat {L}.','{S} perlu berupaya untuk {L}.','Akan lebih baik jika {S} dapat {L}.']
};
const TUTUP_M={
 sb:['Pertahankan prestasi dan terus kembangkan potensimu.','Teruslah menjadi inspirasi bagi teman-temanmu.','Semoga prestasi ini terus terjaga hingga jenjang berikutnya.'],
 b:['Terus tingkatkan semangat belajar agar hasilnya semakin optimal.','Semoga semester depan semakin baik.','Tetap konsisten, kamu mampu meraih hasil yang lebih baik.','Ingat, keberhasilan bukan hanya nilai, tetapi juga karakter.'],
 pb:['Dengan kemauan yang kuat, kamu pasti mampu berkembang lebih baik.','Jangan menyerah, terus berusaha dan buktikan kemampuanmu.','Manfaatkan semester depan untuk berkembang lebih baik.','Hargai prosesnya, masa depanmu masih panjang.']
};
const PESAN_KELAS={1:'Terus berlatih membaca suku kata, menulis, dan berhitung sederhana.',2:'Perbanyak latihan membaca agar makin lancar dan memahami isi bacaan.',3:'Perkuat perkalian dan pembagian serta latihan soal cerita.',4:'Biasakan membaca buku dan bekerja sama dengan baik dalam kelompok.',5:'Perkuat literasi dan numerasi sebagai persiapan kelas 6.',6:'Tingkatkan kesungguhan belajar sebagai persiapan melanjutkan ke SMP.',9:'Persiapkan diri sebaik mungkin untuk melanjutkan ke SMA/SMK.',12:'Semoga sukses meraih cita-cita di jenjang berikutnya.'};
function nomorKelas(){const m=String(D.kelas||'').match(/\d+/);if(!m)return 0;let n=+m[0];if(D.gaya==='smp'&&n<=3)n+=6;if(D.gaya==='sma'&&n<=3)n+=9;const okSD=(D.gaya==='rendah'||D.gaya==='tinggi')&&n>=1&&n<=6,okSMP=D.gaya==='smp'&&n>=7&&n<=9,okSMA=D.gaya==='sma'&&n>=10&&n<=12;return okSD||okSMP||okSMA?n:0;}
const TUTUP_A={sb:'Semoga sukses meraih cita-cita dan studi lanjut yang diinginkan.',b:'Persiapkan diri dengan baik untuk meraih cita-citamu.',pb:'Masa depanmu ditentukan oleh usahamu mulai sekarang.'};
const TUTUP={
 sb:['Pertahankan prestasimu dan terus semangat belajar!','Teruslah menjadi teladan yang baik.','Semoga prestasi ini terus dipertahankan.','Jangan cepat puas dan teruslah berusaha menjadi lebih baik.','Tetap rendah hati dan jadilah pribadi yang suka membantu sesama.'],
 b:['Terus semangat belajar dan tingkatkan prestasimu!','Semoga semester depan semakin baik lagi.','Tetap semangat, Ananda pasti bisa lebih baik!','Jangan ragu bertanya jika belum memahami materi.','Kesuksesan bukan hanya soal nilai, tetapi juga karakter dan tanggung jawab.','Biasakan mengulang pelajaran di rumah agar hasilnya semakin baik.'],
 pb:['Dengan dukungan guru dan orang tua, Ananda pasti bisa berkembang lebih baik.','Jangan menyerah, terus belajar dengan semangat!','Mari bersama berusaha agar semester depan lebih baik.','Jangan membandingkan diri dengan teman, tetapi berusahalah menjadi lebih baik dari hari kemarin.','Setiap anak punya proses belajar yang berbeda. Teruslah berusaha.','Jangan takut gagal, setiap pengalaman adalah pelajaran.']
};
const gabung=a=>a.length<2?(a[0]||''):a.length===2?a[0]+(/ dan /.test(a[0])?', serta ':' dan ')+a[1]:a.slice(0,-1).join(', ')+', dan '+a[a.length-1];
const pilih=(arr,k)=>arr[((k%arr.length)+arr.length)%arr.length];
const pecah=s=>String(s||'').split(',').map(x=>x.trim().replace(/\.+$/,'')).filter(Boolean).slice(0,6);
const sapa=n=>{const p=n.trim().split(/\s+/);return p.length>2?p.slice(0,2).join(' '):n.trim();};
function rangkai(s,idx){
  const lv=s.lv||'b',k=idx+(s.seed||0)*7,ringkas=D.panjang==='ringkas',rendah=D.gaya==='rendah';
  const nama=sapa(s.nama)||'Ananda';
  let pos=s.pos.map(i=>POS[i][1]).concat(pecah(s.mp));
  let neg=s.neg.map(i=>({n:NEG[i][1],v:NEG[i][2]})).concat(pecah(s.mn).map(x=>({n:x,v:'meningkatkan '+x})));
  {const b=pos.filter(x=>/^bersikap /.test(x));if(b.length>1){const i=pos.indexOf(b[0]);pos=pos.filter(x=>!/^bersikap /.test(x));pos.splice(i,0,'bersikap '+gabung(b.map(x=>x.slice(9))));}}
  if(ringkas){pos=pos.slice(0,3);neg=neg.slice(0,2);}
  const rj=remaja(),S=rj?(s.nama.trim().split(/\s+/)[0]||'Ia'):'Ananda';
  const tkk=tk();
  const out=[pilih((tkk?BUKA_K:rj?BUKA_M:rendah?BUKA_R:BUKA)[lv],k).replace('{N}',rj?(sapa(s.nama)||'Peserta didik'):nama)];
  if(pos.length)out.push(pilih(tkk?KUAT_K:rj?KUAT_M:KUAT,k+s.seed).replace('{L}',gabung(pos)));
  const SR=tkk?SARAN_K:rj?SARAN_M:SARAN;
  const BT=tkk?{sb:'',b:'',pb:''}:BANTU;
  if(neg.length){const pakaiN=(k+(s.seed||0))%2===0&&s.mn.trim()==='';
    out.push(pakaiN?pilih(SR.n,k).replace('{L}',gabung(neg.map(x=>x.n))).replace(/\.$/,BT[lv]+'.'):pilih(SR.v,k).replace('{L}',gabung(neg.map(x=>x.v))).replace(/\.$/,BT[lv]+'.'));}
  if(!ringkas){out.push(pilih((tkk?TUTUP_K:rj?TUTUP_M:rendah?TUTUP_R:TUTUP)[lv],k+1));const nk=nomorKelas();if(PESAN_KELAS[nk])out.push(PESAN_KELAS[nk]);else if(D.gaya==='sma'&&nk!==12&&lv!=='pb'&&k%2===0)out.push(TUTUP_A[lv]);}
  let t=out.join(' ').replace(/\{S\}/g,S);t=t.replace(/^(.)/,c=>c.toUpperCase()).replace(/\.\s+(\w)/g,(m,c)=>'. '+c.toUpperCase());
  return t;
}

export { POS, NEG, urutChip, tersembunyi, pecah }
export const gayaDariTingkat = (tingkat: string | number): Gaya => { const t = Number(tingkat) || 1; return t <= 3 ? 'rendah' : t <= 6 ? 'tinggi' : t <= 9 ? 'smp' : 'sma' }
export const metaBaru = (): CatatanMeta => ({ lv: 'b', pos: [], neg: [], mp: '', mn: '', seed: Math.floor(Math.random() * 12) })
export const adaPilihan = (m: CatatanMeta) => !!(m.pos.length || m.neg.length || m.mp.trim() || m.mn.trim())
export function susunCatatan(nama: string, m: CatatanMeta, idx: number, opt: { kelas: string; gaya: Gaya; panjang: 'lengkap' | 'ringkas' }) {
  D = { kelas: opt.kelas, gaya: opt.gaya, panjang: opt.panjang }
  return rangkai({ nama, ...m }, idx)
}
const kataSet = (t: string, nama: string) => { const n = new Set(nama.toLowerCase().split(/\s+/)); return new Set(t.toLowerCase().replace(/[^a-z\s]/g, ' ').split(/\s+/).filter(w => w.length > 2 && !n.has(w))) }
// Catatan yang hampir sama (≥80% kata sama) antar siswa: { indeks: [nomor siswa lain] }.
export function cariMirip(list: { nama: string; teks: string }[]) {
  const S = list.map(s => s.teks ? kataSet(s.teks, s.nama) : null), m: Record<number, number[]> = {}
  for (let i = 0; i < S.length; i++) for (let j = i + 1; j < S.length; j++) {
    const a = S[i], b = S[j]; if (!a || !b) continue
    let same = 0; a.forEach(w => { if (b.has(w)) same++ })
    if (same / (a.size + b.size - same) >= 0.8) { (m[i] ||= []).push(j + 1); (m[j] ||= []).push(i + 1) }
  }
  return m
}
// Urutan dan butir yang disembunyikan untuk satu jenjang.
export function chipUntuk(jenis: 'pos' | 'neg', gaya: Gaya): { urut: number[]; sembunyi: number[] } {
  D = { ...D, gaya }
  return { urut: urutChip(jenis), sembunyi: tersembunyi(jenis) }
}
