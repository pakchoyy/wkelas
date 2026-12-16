import { useMemo, useState } from 'react'
import { Cake, FileSpreadsheet } from 'lucide-react'
import Modal from '../../../components/Modal'
import DateInput from '../../../components/DateInput'
import { db } from '../../../../lib/db'
import { hitungUmur, normalTanggal, teksUmur } from '../../../../shared/umur'

// Umur siswa per tanggal acuan (hari ini, 1 Juli untuk PPDB/kelas 1, dll.) dari kolom Tanggal lahir di Data Siswa.
export const cariKolomLahir = (fields: any[]) => fields.find(f => f.slug === 'tanggal_lahir') || fields.find(f => /tanggal\s*lahir|tgl\.?\s*lahir/i.test(f.nama_field || ''))
const hariIni = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

export default function UmurSiswa({ kelasId, siswa, fields, fieldValues, onClose, onFieldAdded }: { kelasId: number; siswa: any[]; fields: any[]; fieldValues: Record<number, Record<number, string>>; onClose: () => void; onFieldAdded: () => void }) {
  const [per, setPer] = useState(hariIni())
  const kolom = cariKolomLahir(fields)
  const rows = useMemo(() => siswa.map(s => {
    const lahir = kolom ? normalTanggal(fieldValues[s.id]?.[kolom.id] || '') : ''
    return { s, lahir, u: lahir ? hitungUmur(lahir, per) : null }
  }), [siswa, kolom, fieldValues, per])
  const terisi = rows.filter(r => r.u)
  const rata = terisi.length ? terisi.reduce((a, r) => a + r.u!.tahun * 12 + r.u!.bulan, 0) / terisi.length : 0
  const tambahKolom = async () => {
    const urutan = await db.siswa_field_definitions.where({ kelas_id: kelasId }).count()
    const now = new Date().toISOString()
    await db.siswa_field_definitions.add({ kelas_id: kelasId, nama_field: 'Tanggal Lahir', slug: 'tanggal_lahir', tipe: 'tanggal', pilihan: null, wajib: 0, urutan, created_at: now, updated_at: now } as any)
    onFieldAdded()
  }
  const excel = async () => {
    const XLSX = await import('xlsx')
    const data = rows.map((r, i) => ({ No: i + 1, Nama: r.s.nama, NIS: r.s.nis || '', 'Tanggal lahir': r.lahir, Tahun: r.u?.tahun ?? '', Bulan: r.u?.bulan ?? '', Hari: r.u?.hari ?? '', Umur: teksUmur(r.u) }))
    const wb = XLSX.utils.book_new(); XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data), 'Umur'); XLSX.writeFile(wb, `umur-siswa-per-${per}.xlsx`)
  }
  const fmt = (iso: string) => iso ? new Date(`${iso}T12:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric' }) : '-'
  return <Modal title="Umur siswa" onClose={onClose} maxWidth="max-w-2xl" footer={<><button onClick={onClose} className="min-h-11 rounded-xl border border-slate-200 px-4 text-sm font-semibold">Tutup</button>{kolom && <button onClick={() => void excel()} disabled={!terisi.length} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-bold text-white disabled:opacity-40"><FileSpreadsheet size={16}/>Unduh Excel</button>}</>}>
    {!kolom ? <div className="space-y-3 text-sm text-slate-700">
      <p>Umur dihitung dari kolom <strong>Tanggal lahir</strong> di Data Siswa. Kolom itu belum ada di kelas ini.</p>
      <button onClick={() => void tambahKolom()} className="min-h-11 rounded-xl bg-teal-700 px-4 font-bold text-white">Tambah kolom tanggal lahir</button>
      <p className="text-xs text-slate-500">Setelah ditambah, isi tanggal lahir lewat Edit siswa atau impor Excel (format hh/bb/tttt).</p>
    </div> : <div className="space-y-3">
      <label className="block max-w-xs text-sm font-semibold text-slate-700">Umur per tanggal<DateInput value={per} onChange={e => e.target.value && setPer(e.target.value)} className="field mt-1"/></label>
      <div className="flex flex-wrap gap-2 text-xs">{[['Hari ini', hariIni()], ['1 Juli', `${new Date().getFullYear()}-07-01`]].map(([l, v]) => <button key={l} type="button" onClick={() => setPer(v)} className={`min-h-11 rounded-full border px-3 font-semibold ${per === v ? 'border-teal-600 bg-teal-50 text-teal-800' : 'border-slate-200 text-slate-600'}`}>{l}</button>)}</div>
      <p className="text-xs text-slate-600">{terisi.length} dari {siswa.length} siswa punya tanggal lahir{terisi.length ? ` · rata-rata ${Math.floor(rata / 12)} tahun ${Math.round(rata % 12)} bulan` : ''}.</p>
      <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">{rows.map(r => <li key={r.s.id} className="flex items-center gap-3 px-3 py-2.5">
        <Cake size={16} className="shrink-0 text-teal-600" aria-hidden="true"/>
        <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold text-slate-900">{r.s.nama}</p><p className="text-xs text-slate-500">Lahir {fmt(r.lahir)}</p></div>
        <p className={`shrink-0 text-right text-sm tabular-nums ${r.u ? 'font-bold text-slate-900' : 'italic text-slate-400'}`}>{r.u ? <>{r.u.tahun} th {r.u.bulan} bl<span className="block text-xs font-normal text-slate-500">{r.u.hari} hari</span></> : 'Belum diisi'}</p>
      </li>)}</ul>
    </div>}
  </Modal>
}
