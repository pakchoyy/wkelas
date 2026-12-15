import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { FileSpreadsheet, Printer } from 'lucide-react'
import { db } from '../../../../lib/db'
import { loadRaporSetting } from '../../../../lib/rapor-storage'
import { schoolDayStatus } from '../../../../shared/school-day'
import { barisAbsen, hariBulan, keteranganLibur, type Ev } from '../../../../shared/absen-bulanan'

// Absen harian satu bulan, siap cetak untuk laporan ke sekolah (gaya buku absen).
const tgl = (iso: string) => new Date(`${iso}T12:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' })
const pct = (n: number, d: number) => d ? `${(n / d * 100).toLocaleString('id-ID', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%` : '0,00%'

export default function AbsenBulanan({ kelasId, bulan, judulBulan, siswa, records, hariSekolah, semester }: { kelasId: number; bulan: string; judulBulan: string; siswa: any[]; records: any[]; hariSekolah: number; semester: number }) {
  const [events, setEvents] = useState<Ev[]>([])
  const [info, setInfo] = useState({ sekolah: '', kelas: '', tahun: '', guru: '', nipGuru: '', kepsek: '', nipKepsek: '', tempat: '', logo: '', ttd: '' })
  const [nisn, setNisn] = useState<Record<number, string>>({})
  useEffect(() => {
    let off = false
    ;(async () => {
      const [ev, kelas, rs] = await Promise.all([window.electronAPI.kalender.list(kelasId), db.kelas.get(kelasId), loadRaporSetting(kelasId)])
      const guru = kelas ? await db.guru.get(kelas.guru_id) : undefined
      if (off) return
      setEvents(ev as Ev[])
      setInfo({ sekolah: rs.sekolah.nama || guru?.nama_sekolah || '', kelas: kelas?.nama_kelas || '', tahun: kelas?.tahun_ajaran || '', guru: guru?.nama || '', nipGuru: (guru as any)?.nip || '',
        kepsek: rs.kepala_sekolah.nama || '', nipKepsek: rs.kepala_sekolah.nip || '', tempat: rs.tempat_rapor || '', logo: rs.logo_sekolah || '', ttd: rs.tampil_ttd && rs.ttd_kepsek ? rs.ttd_kepsek : '' })
      const f = await db.siswa_field_definitions.where({ kelas_id: kelasId }).filter(x => x.slug === 'nisn').first()
      if (f?.id && !off) { const vals = await db.siswa_field_values.where('field_id').equals(f.id).toArray().catch(() => [] as any[]); setNisn(Object.fromEntries(vals.map((v: any) => [v.siswa_id, v.nilai || '']))) }
    })().catch(() => {})
    return () => { off = true }
  }, [kelasId])
  const hari = useMemo(() => hariBulan(bulan, iso => schoolDayStatus(iso, hariSekolah, events)), [bulan, hariSekolah, events])
  const rows = useMemo(() => barisAbsen(siswa.map(s => s.id), hari, records), [siswa, hari, records])
  const efektif = hari.filter(h => h.aktif).length
  const libur = keteranganLibur(bulan, events)
  const tot = rows.reduce((a, r) => ({ S: a.S + r.S, I: a.I + r.I, A: a.A + r.A }), { S: 0, I: 0, A: 0 })
  const kapasitas = efektif * siswa.length
  const akhir = hari[hari.length - 1]?.iso || `${bulan}-28`
  const namaKelas = /^kelas\s/i.test(info.kelas) ? info.kelas : `Kelas ${info.kelas}`

  const excel = async () => {
    const XLSX = await import('xlsx')
    const head = ['No', 'NIS', 'NISN', 'Nama', 'L/P', ...hari.map(h => h.tgl), 'S', 'I', 'A', 'Jumlah']
    const aoa: (string | number)[][] = [[`ABSEN HARIAN ${namaKelas.toUpperCase()} ${info.sekolah.toUpperCase()}`], [`BULAN ${judulBulan.toUpperCase()}`], [`Semester ${semester === 1 ? 'Ganjil' : 'Genap'}`, '', '', '', '', `Tahun pelajaran ${info.tahun}`], [], head]
    rows.forEach((r, i) => { const s = siswa[i]; aoa.push([i + 1, s.nis || '', nisn[s.id] || '', s.nama, (/^p/i.test(s.jenis_kelamin || '') ? 'P' : 'L'), ...hari.map((h, j) => h.aktif ? r.sel[j] : 'L'), r.S, r.I, r.A, r.jumlah]) })
    aoa.push(['', '', '', 'Jumlah', '', ...hari.map(() => ''), tot.S, tot.I, tot.A, tot.S + tot.I + tot.A], [], ['Hari efektif', efektif], ['Persentase S', pct(tot.S, kapasitas)], ['Persentase I', pct(tot.I, kapasitas)], ['Persentase A', pct(tot.A, kapasitas)], ['Persentase jumlah', pct(tot.S + tot.I + tot.A, kapasitas)], [], ['Keterangan: • hadir, S sakit, I izin, A alpa, T terlambat, L libur'])
    libur.forEach(e => aoa.push([`${tgl(e.tanggal_mulai)}${e.tanggal_selesai && e.tanggal_selesai !== e.tanggal_mulai ? ' – ' + tgl(e.tanggal_selesai) : ''}`, e.judul]))
    const ws = XLSX.utils.aoa_to_sheet(aoa)
    ws['!cols'] = [{ wch: 4 }, { wch: 8 }, { wch: 11 }, { wch: 28 }, { wch: 4 }, ...hari.map(() => ({ wch: 3 })), { wch: 4 }, { wch: 4 }, { wch: 4 }, { wch: 7 }]
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, ws, judulBulan.slice(0, 31)); XLSX.writeFile(wb, `absen-harian-${bulan}.xlsx`)
  }

  const td = 'border border-black px-0.5 text-center'
  const lembar = <article className="absen-page text-[8pt] leading-tight text-black">
    <div className="mb-2 flex items-center gap-3">
      {info.logo && <img src={info.logo} alt="" width={48} height={48} className="size-12 object-contain"/>}
      <div className="flex-1 text-center"><p className="bg-rose-200 py-0.5 text-[11pt] font-bold uppercase">Absen harian {namaKelas} {info.sekolah}</p><p className="text-[10pt] font-bold uppercase">Bulan {judulBulan}</p></div>
      {info.logo && <div className="size-12"/>}
    </div>
    <div className="mb-1 flex justify-between"><span>Semester: {semester === 1 ? 'Ganjil' : 'Genap'}</span><span>Tahun pelajaran: {info.tahun}</span></div>
    <table className="w-full border-collapse"><thead>
      <tr className="bg-emerald-300"><th rowSpan={2} className={td}>No</th><th rowSpan={2} className={td}>NIS</th><th rowSpan={2} className={td}>NISN</th><th rowSpan={2} className={`${td} text-left`}>Nama</th><th rowSpan={2} className={td}>L/P</th><th colSpan={hari.length} className={td}>Tanggal</th><th colSpan={4} className={td}>Jumlah</th></tr>
      <tr className="bg-emerald-300">{hari.map(h => <th key={h.tgl} className={`${td} w-[3.2%] ${h.aktif ? '' : 'bg-red-300'}`}>{h.tgl}</th>)}<th className={td}>S</th><th className={td}>I</th><th className={td}>A</th><th className={td}>Jml</th></tr>
    </thead><tbody>{rows.map((r, i) => <tr key={r.siswa_id}>
      <td className={td}>{i + 1}</td><td className={td}>{siswa[i].nis || ''}</td><td className={td}>{nisn[siswa[i].id] || ''}</td><td className="border border-black px-1 text-left whitespace-nowrap">{siswa[i].nama}</td><td className={td}>{/^p/i.test(siswa[i].jenis_kelamin || '') ? 'P' : 'L'}</td>
      {hari.map((h, j) => <td key={h.tgl} className={`${td} ${h.aktif ? '' : 'bg-red-300'} ${r.sel[j] === 'A' ? 'font-bold text-red-700' : ''}`}>{h.aktif ? r.sel[j] : ''}</td>)}
      <td className={`${td} bg-yellow-200`}>{r.S}</td><td className={`${td} bg-yellow-200`}>{r.I}</td><td className={`${td} bg-yellow-200`}>{r.A}</td><td className={`${td} bg-yellow-200 font-bold`}>{r.jumlah}</td></tr>)}
      <tr className="bg-rose-200"><td colSpan={5 + hari.length} className={`${td} font-bold`}>Jumlah</td><td className={td}>{tot.S}</td><td className={td}>{tot.I}</td><td className={td}>{tot.A}</td><td className={`${td} font-bold`}>{tot.S + tot.I + tot.A}</td></tr>
    </tbody></table>
    <div className="mt-2 grid grid-cols-3 gap-4 break-inside-avoid">
      <div><p className="font-bold">Keterangan</p><p>Hari efektif: {efektif} hari</p><p>• hadir · S sakit · I izin · A alpa · T terlambat · merah: libur</p>{libur.map(e => <p key={e.tanggal_mulai + e.judul}>{tgl(e.tanggal_mulai)}{e.tanggal_selesai && e.tanggal_selesai !== e.tanggal_mulai ? ` – ${tgl(e.tanggal_selesai)}` : ''}: {e.judul}</p>)}</div>
      <table className="h-fit w-auto border-collapse self-start justify-self-center"><tbody>{([['S', tot.S], ['I', tot.I], ['A', tot.A], ['Jumlah', tot.S + tot.I + tot.A]] as const).map(([k, v]) => <tr key={k}><td className="border border-black px-2">{k}</td><td className="border border-black px-2 text-right">{pct(v, kapasitas)}</td></tr>)}</tbody></table>
      <div className="grid grid-cols-2 gap-2 text-center"><div><p>Mengetahui,</p><p>Kepala Sekolah</p>{info.ttd ? <img src={info.ttd} alt="" className="mx-auto h-12 w-auto object-contain"/> : <div className="h-12"/>}<p className="font-bold underline">{info.kepsek || '……………………'}</p><p>NIP. {info.nipKepsek || '-'}</p></div><div><p>{info.tempat ? `${info.tempat}, ` : ''}{tgl(akhir)}</p><p>Wali Kelas</p><div className="h-12"/><p className="font-bold underline">{info.guru || '……………………'}</p><p>NIP. {info.nipGuru || '-'}</p></div></div>
    </div>
  </article>

  return <section className="mb-4 min-w-0 max-w-full overflow-hidden rounded-2xl border border-slate-200 bg-white p-4">
    <div className="flex flex-wrap items-center gap-2">
      <div className="w-full min-w-0 sm:w-auto sm:flex-1"><h3 className="font-extrabold">Absen harian {judulBulan}</h3><p className="text-xs text-slate-500">Per tanggal, siap dicetak untuk laporan bulanan ke sekolah. Kepala sekolah diambil dari e-Rapor → Persiapan.</p></div>
      <button type="button" onClick={() => window.print()} disabled={!siswa.length} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-teal-600 bg-white px-3 text-sm font-bold text-teal-800 hover:bg-teal-50 disabled:opacity-40"><Printer size={16}/>Cetak / PDF</button>
      <button type="button" onClick={() => void excel()} disabled={!siswa.length} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-teal-700 px-3 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-40"><FileSpreadsheet size={16}/>Excel</button>
    </div>
    <div className="mt-3 max-w-full overflow-x-auto rounded-xl border border-slate-200 bg-white p-3"><div className="absen-paper min-w-[900px] bg-white">{lembar}</div></div>
    {createPortal(<div className="absen-print">{lembar}</div>, document.body)}
  </section>
}
