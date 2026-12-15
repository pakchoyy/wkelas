import { useMemo, useState, type ReactElement } from 'react'
import { createPortal } from 'react-dom'
import { FileSpreadsheet, Printer } from 'lucide-react'
import { kokurikulerOtomatis, type RaporData } from '../../../../lib/rapor-storage'
import { getPhaseForGrade } from '../../../../shared/mapelRecommendations'

const tanggalIndo = (iso?: string) => {
  if (!iso) return '....................'
  const d = new Date(`${iso}T00:00:00`)
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
}

// Rapor hasil belajar Kurikulum Merdeka (tata letak umum). Satu siswa per halaman cetak.
export default function RaporCetak({ data }: { data: RaporData }) {
  const [pilih, setPilih] = useState<'semua' | number>('semua')
  const [opsi, setOpsi] = useState(data.setting.cetak || { sampul: false, identitas: false, nilai: true })
  const leger = useLegerExport(data)
  const rows = pilih === 'semua' ? data.rows : data.rows.filter(r => r.siswa.id === pilih)
  const kosong = data.rows.filter(r => r.baris.some(b => b.nilai === null)).length
  const size = data.setting.kertas === 'F4' ? '215mm 330mm' : 'A4'
  const margin = Math.min(30, Math.max(5, data.setting.margin_mm ?? 12))
  const halaman = (r: RaporData['rows'][number]) => [opsi.sampul && <Sampul key={`s${r.siswa.id}`} data={data} r={r}/>, opsi.identitas && <Identitas key={`i${r.siswa.id}`} data={data} r={r}/>, opsi.nilai && <RaporHalaman key={`n${r.siswa.id}`} data={data} r={r}/>].filter((x): x is ReactElement => !!x)
  const pages = rows.flatMap(halaman)
  const none = !opsi.sampul && !opsi.identitas && !opsi.nilai
  return <div className="space-y-3">
    <section className="flex flex-wrap items-end gap-2 rounded-2xl border border-slate-200 bg-white p-4">
      <label className="min-w-0 flex-1 text-sm font-bold text-slate-700">Siswa<select value={pilih} onChange={e => setPilih(e.target.value === 'semua' ? 'semua' : Number(e.target.value))} className="field mt-1.5"><option value="semua">Semua siswa ({data.rows.length})</option>{data.rows.map(r => <option key={r.siswa.id} value={r.siswa.id}>{r.siswa.nama}</option>)}</select></label>
      <button type="button" disabled={!rows.length || none} onClick={() => window.print()} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-teal-700 px-3 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-40"><Printer size={16}/>Cetak / simpan PDF</button>
      <button type="button" disabled={!data.rows.length} onClick={() => void leger()} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-slate-200 px-3 text-sm font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40"><FileSpreadsheet size={16}/>Leger Excel</button>
      <fieldset className="w-full"><legend className="sr-only">Halaman yang dicetak</legend><div className="flex flex-wrap gap-x-4">{([['sampul', 'Sampul'], ['identitas', 'Identitas siswa'], ['nilai', 'Nilai rapor']] as const).map(([k, l]) => <label key={k} className="flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-700"><input type="checkbox" checked={opsi[k]} onChange={e => setOpsi({ ...opsi, [k]: e.target.checked })} className="size-5 accent-teal-700"/>{l}</label>)}</div></fieldset>
    </section>
    {kosong > 0 && <p role="status" aria-live="polite" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{kosong} siswa masih punya mapel tanpa nilai. Rapor tetap bisa dicetak, kolom nilainya kosong.</p>}
    <p className="text-xs text-slate-500">Di jendela cetak, pilih "Simpan sebagai PDF" untuk menyimpan file. Ukuran kertas: {data.setting.kertas}.</p>
    <div className="space-y-4 overflow-x-auto">{rows.slice(0, 3).flatMap(halaman).map(el => <div key={el.key} className="rapor-paper relative isolate mx-auto w-[210mm] max-w-none p-[12mm] shadow-[0_1px_2px_rgba(0,0,0,.06),0_8px_24px_rgba(0,0,0,.08)]"><Watermark s={data.setting} mode="absolute"/>{el}</div>)}{rows.length > 3 && <p className="text-center text-sm text-slate-500">Pratinjau menampilkan 3 siswa pertama. Semua {rows.length} siswa ikut tercetak.</p>}</div>
    {createPortal(<div className="rapor-print"><style>{`@page{size:${size};margin:${margin}mm}`}</style><Watermark s={data.setting} mode="fixed"/>{pages}</div>, document.body)}
  </div>
}

function RaporHalaman({ data, r }: { data: RaporData; r: RaporData['rows'][number] }) {
  const s = data.setting, [ta, sem] = data.periode.split(':')
  const kokTeks = r.data?.kokurikuler_teks?.trim() || kokurikulerOtomatis(data, r.siswa.id!)
  const eks = data.ekskul.map(e => ({ e, n: data.ekskulNilai.find(x => x.siswa_id === r.siswa.id && x.ekskul_id === e.id) })).filter(x => x.n?.predikat)
  const td = 'border border-black px-1.5 py-1 align-top'
  const id: [string, string][] = [['Nama Peserta Didik', r.siswa.nama], ['NISN / NIS', `${r.identitas.nisn || '-'} / ${r.siswa.nis || '-'}`], ['Nama Sekolah', s.sekolah.nama || '-'], ['Alamat', s.sekolah.alamat || '-']]
  const id2: [string, string][] = [['Kelas', data.kelas.nama_kelas], ['Fase', getPhaseForGrade(data.kelas.tingkat)], ['Semester', sem], ['Tahun Pelajaran', ta]]
  return <article className="rapor-page tabular text-[11pt] leading-snug">
    <h2 className="mb-3 text-center text-[13pt] font-bold">Laporan hasil belajar</h2>
    <div className="mb-3 grid grid-cols-2 gap-x-6 text-[10pt]">{[id, id2].map((col, i) => <table key={i}><tbody>{col.map(([k, v]) => <tr key={k}><td className="w-36 py-0.5">{k}</td><td className="px-1">:</td><td>{v}</td></tr>)}</tbody></table>)}</div>
    <table className="w-full border-collapse text-[10pt]"><thead><tr className="bg-gray-100"><th className={`${td} w-8`}>No</th><th className={`${td} w-44`}>Mata pelajaran</th><th className={`${td} w-16`}>Nilai akhir</th><th className={td}>Capaian kompetensi</th></tr></thead>
      <tbody>{r.baris.map((b, i) => <tr key={b.mapel.id}><td className={`${td} text-center`}>{i + 1}</td><td className={td}>{b.mapel.nama_rapor || b.mapel.nama}</td><td className={`${td} text-center`}>{b.nilai ?? ''}</td><td className={td}>{b.tertinggi}{b.terendah && <><br/>{b.terendah}</>}</td></tr>)}</tbody></table>
    {kokTeks && <><h3 className="mb-1 mt-3 font-bold">Kokurikuler</h3><p className="border border-black p-1.5 text-[10pt]">{kokTeks}</p></>}
    <h3 className="mb-1 mt-3 font-bold">Ekstrakurikuler</h3>
    <table className="w-full border-collapse text-[10pt]"><thead><tr className="bg-gray-100"><th className={`${td} w-8`}>No</th><th className={`${td} w-44`}>Ekstrakurikuler</th><th className={`${td} w-16`}>Predikat</th><th className={td}>Keterangan</th></tr></thead>
      <tbody>{eks.length ? eks.map(({ e, n }, i) => <tr key={e.id}><td className={`${td} text-center`}>{i + 1}</td><td className={td}>{e.nama}</td><td className={`${td} text-center`}>{n!.predikat}</td><td className={td}>{n!.deskripsi || ''}</td></tr>) : <tr><td className={`${td} text-center`}>-</td><td className={td}>-</td><td className={td}></td><td className={td}></td></tr>}</tbody></table>
    <div className="mt-3 grid grid-cols-[220px_1fr] gap-3 text-[10pt]">
      <table className="border-collapse"><thead><tr className="bg-gray-100"><th colSpan={2} className={td}>Ketidakhadiran</th></tr></thead><tbody>
        <tr><td className={td}>Sakit</td><td className={td}>{r.hadir.sakit} hari</td></tr><tr><td className={td}>Izin</td><td className={td}>{r.hadir.izin} hari</td></tr><tr><td className={td}>Tanpa keterangan</td><td className={td}>{r.hadir.alpa} hari</td></tr></tbody></table>
      <div><p className="font-bold">Catatan Wali Kelas</p><p className="mt-1 min-h-16 border border-black p-1.5">{r.data?.catatan_wali || ''}</p></div>
    </div>
    {sem === '2' && r.data?.keputusan && <p className="mt-3 border border-black p-1.5 text-[10pt]"><b>Keputusan:</b> {r.data.keputusan === 'naik' ? `Naik ke kelas berikutnya` : r.data.keputusan === 'lulus' ? 'Lulus' : 'Tinggal di kelas ' + data.kelas.nama_kelas}</p>}
    {(() => {
      const sejajar = s.posisi_ttd_ks === 'sejajar'
      const wali = <div><p>{s.tempat_rapor || s.sekolah.kabupaten || '..........'}, {tanggalIndo(s.tanggal_rapor[data.periode])}</p><p>Wali Kelas</p><div className="h-14"/><p className="font-bold underline">{s.tampil_nama_wali !== false ? data.guru?.nama || '....................' : '....................'}</p><p>NIP. {s.tampil_nama_wali !== false ? data.guru?.nip || '-' : ''}</p></div>
      const ks = <div><p>Mengetahui,</p><p>Kepala Sekolah</p>{s.tampil_ttd && s.ttd_kepsek ? <img src={s.ttd_kepsek} alt="" width={160} height={56} className="mx-auto h-14 w-auto object-contain"/> : <div className="h-14"/>}<p className="font-bold underline">{s.kepala_sekolah.nama || '....................'}</p><p>NIP. {s.kepala_sekolah.nip || '-'}</p></div>
      const ortu = <div><p>&nbsp;</p><p>Orang Tua/Wali</p><div className="h-14"/><p className="font-bold">....................................</p></div>
      return sejajar
        ? <div className="mt-6 grid grid-cols-3 gap-2 text-center text-[10pt]">{ortu}{ks}{wali}</div>
        : <div className="mt-6 grid grid-cols-2 text-center text-[10pt]">{ortu}{wali}<div className="col-span-2 mt-4">{ks}</div></div>
    })()}
  </article>
}

export function useLegerExport(data: RaporData) {
  return useMemo(() => async () => {
    const XLSX = await import('xlsx')
    const mapel = data.mapel.map(m => m.mapel)
    const head = ['No', 'Nama', 'NIS', ...mapel.map(m => m.nama_rapor || m.nama), 'Jumlah', 'Rata-rata', 'S', 'I', 'A']
    const body = data.rows.map((r, i) => {
      const vals = mapel.map(m => r.baris.find(b => b.mapel.id === m.id)?.nilai ?? '')
      const nums = vals.filter((v): v is number => typeof v === 'number')
      const sum = nums.reduce((a, b) => a + b, 0)
      return [i + 1, r.siswa.nama, r.siswa.nis || '', ...vals, sum || '', nums.length ? Math.round(sum / nums.length * 100) / 100 : '', r.hadir.sakit, r.hadir.izin, r.hadir.alpa]
    })
    const wb = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([[`Leger ${data.kelas.nama_kelas} ${data.periode.replace(':', ' semester ')}`], [], head, ...body]), 'Leger')
    XLSX.writeFile(wb, `Leger-${data.kelas.nama_kelas.replace(/[^\w]+/g, '-')}.xlsx`)
  }, [data])
}

function Kop({ data }: { data: RaporData }) {
  const s = data.setting
  if (!s.logo_sekolah && !s.logo_pemda && !s.pemda) return null
  const alamat = [s.sekolah.alamat, s.sekolah.desa, s.sekolah.kecamatan, s.sekolah.kabupaten, s.sekolah.provinsi].filter(Boolean).join(', ')
  return <header className="mb-4 grid grid-cols-[64px_1fr_64px] items-center gap-2 border-b-[3px] border-double border-black pb-2 text-center">
    <div>{s.logo_pemda && <img src={s.logo_pemda} alt="" width={64} height={64} className="mx-auto max-h-16 w-auto object-contain"/>}</div>
    <div>{s.pemda && <p className="text-[11pt] font-bold uppercase">{s.pemda}</p>}<p className="text-[13pt] font-bold uppercase">{s.sekolah.nama}</p>{alamat && <p className="text-[9pt]">{alamat}{s.sekolah.kode_pos ? ` ${s.sekolah.kode_pos}` : ''}</p>}</div>
    <div>{s.logo_sekolah && <img src={s.logo_sekolah} alt="" width={64} height={64} className="mx-auto max-h-16 w-auto object-contain"/>}</div>
  </header>
}

const jenjangDari = (tingkat: string) => { const t = Number(tingkat) || 1; return t <= 6 ? 'SEKOLAH DASAR (SD)' : t <= 9 ? 'SEKOLAH MENENGAH PERTAMA (SMP)' : 'SEKOLAH MENENGAH ATAS (SMA)' }

function Sampul({ data, r }: { data: RaporData; r: RaporData['rows'][number] }) {
  const s = data.setting
  return <article className="rapor-page flex min-h-[250mm] flex-col items-center justify-between py-10 text-center">
    <div className="space-y-3"><p className="text-[18pt] font-bold">RAPOR PESERTA DIDIK</p><p className="text-[14pt] font-bold">{jenjangDari(data.kelas.tingkat)}</p></div>
    {s.logo_sekolah ? <img src={s.logo_sekolah} alt="" width={160} height={160} className="h-40 w-auto object-contain"/> : <div className="h-40"/>}
    <div className="w-full max-w-[120mm] space-y-2 text-[12pt]">
      <p>Nama Peserta Didik</p><p className="border border-black py-2 font-bold uppercase">{r.siswa.nama}</p>
      <p className="pt-2">NISN / NIS</p><p className="border border-black py-2 font-bold">{r.identitas.nisn || '-'} / {r.siswa.nis || '-'}</p>
    </div>
    <div className="text-[13pt] font-bold uppercase"><p>{s.sekolah.nama}</p>{s.sekolah.kabupaten && <p className="text-[11pt]">{s.sekolah.kabupaten}</p>}</div>
  </article>
}

function Identitas({ data, r }: { data: RaporData; r: RaporData['rows'][number] }) {
  const s = data.setting, id = r.identitas
  const lahir = [id.tempat_lahir, id.tanggal_lahir ? tanggalIndo(id.tanggal_lahir) : ''].filter(Boolean).join(', ')
  const rows: [string, string][] = [
    ['Nama Peserta Didik', r.siswa.nama], ['NISN / NIS', `${id.nisn || '-'} / ${r.siswa.nis || '-'}`], ['Tempat, Tanggal Lahir', lahir || '-'],
    ['Jenis Kelamin', r.siswa.jenis_kelamin === 'L' ? 'Laki-laki' : r.siswa.jenis_kelamin === 'P' ? 'Perempuan' : (r.siswa.jenis_kelamin || '-')],
    ['Agama', id.agama || '-'], ['Alamat Peserta Didik', id.alamat || '-'], ['Nama Ayah', id.nama_ayah || '-'], ['Nama Ibu', id.nama_ibu || '-'], ['Nama Wali', id.nama_wali || '-'],
    ['Nama Sekolah', s.sekolah.nama || '-'], ['NPSN', s.sekolah.npsn || '-'], ['Alamat Sekolah', [s.sekolah.alamat, s.sekolah.desa, s.sekolah.kecamatan, s.sekolah.kabupaten, s.sekolah.provinsi].filter(Boolean).join(', ') || '-'],
  ]
  return <article className="rapor-page text-[11pt]">
    <Kop data={data}/>
    <h2 className="mb-4 text-center text-[13pt] font-bold">Identitas peserta didik</h2>
    <table className="w-full"><tbody>{rows.map(([k, v], i) => <tr key={k}><td className="w-8 py-1 align-top">{i + 1}.</td><td className="w-56 py-1 align-top">{k}</td><td className="px-2 py-1 align-top">:</td><td className="py-1 align-top">{v}</td></tr>)}</tbody></table>
    <div className="mt-10 grid grid-cols-[35mm_1fr] items-end gap-8">
      <div className="grid h-[40mm] w-[30mm] place-items-center border border-black text-[9pt]">Pas foto<br/>3 × 4</div>
      <div className="text-center"><p>{s.tempat_rapor || s.sekolah.kabupaten || '..........'}, {tanggalIndo(s.tanggal_rapor[data.periode])}</p><p>Kepala Sekolah</p>{s.tampil_ttd && s.ttd_kepsek ? <img src={s.ttd_kepsek} alt="" width={180} height={64} className="mx-auto h-16 w-auto object-contain"/> : <div className="h-16"/>}<p className="font-bold underline">{s.kepala_sekolah.nama || '....................'}</p><p>NIP. {s.kepala_sekolah.nip || '-'}</p></div>
    </div>
  </article>
}

// Watermark rapor: logo di tengah (miring tidak, sesuai contoh rapor resmi) + pola teks latar opsional.
// Saat cetak dipakai position:fixed supaya Chrome mengulangnya di setiap halaman.
export function watermarkSrc(s: RaporData['setting']) {
  const m = s.watermark || 'off'
  if (m === 'tutwuri') return '/rapor/tut-wuri-handayani.svg'
  if (m === 'sekolah') return s.logo_sekolah
  if (m === 'unggah') return s.watermark_img
  return undefined
}
function Watermark({ s, mode }: { s: RaporData['setting']; mode: 'absolute' | 'fixed' }) {
  const src = watermarkSrc(s), teks = s.watermark_teks?.trim()
  if (!src && !teks) return null
  const op = Math.min(25, Math.max(3, s.watermark_opacity ?? 10)) / 100
  const baris = teks ? Array.from({ length: 170 }, (_, i) => <div key={i} className="whitespace-nowrap">{(teks + ' · ').repeat(12)}</div>) : null
  return <div aria-hidden="true" className={`rapor-watermark pointer-events-none inset-0 -z-10 overflow-hidden ${mode === 'fixed' ? 'fixed' : 'absolute'}`}>
    {baris && <div className="absolute inset-0 text-[5.5pt] font-semibold uppercase leading-[8pt] tracking-wide text-[#b4456a]" style={{ opacity: Math.min(1, op * 2.2) }}>{baris}</div>}
    {src && <img src={src} alt="" className="absolute left-1/2 top-1/2 w-[110mm] max-w-[70%] -translate-x-1/2 -translate-y-1/2 object-contain" style={{ opacity: op }}/>}
  </div>
}
