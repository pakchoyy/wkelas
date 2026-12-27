import { teksKktp } from '../../../../shared/katrol-rapor'
import { amanBerkas, labelKelas } from '../../../../shared/format'
import { bacaExcel, pesanGagalBaca, unduhExcel } from '../../../lib/spreadsheet'
import { useCallback, useEffect, useRef, useState } from 'react'
import EmptyState from '../../../components/EmptyState'
import { useUnsavedChanges } from '../../../hooks/useUnsavedChanges'
import { mayLeave } from '../../../../shared/unsaved-changes'
import { Link, useSearchParams } from 'react-router-dom'
import { BookMarked, Check, CheckCircle2, ChevronDown, Circle, Lock, Plus, RotateCcw, Save, Sparkles, Trash2, Unlock } from 'lucide-react'
import { useAppStore } from '../../../stores/appStore'
import { db } from '../../../../lib/db'
import { ensureIdentitasFields, kokurikulerOtomatis, linkTpColumns, loadRapor, resetRaporNilai, saveMapelRapor, saveRaporNilai, saveRaporSetting, saveRaporSiswa, saveTpList, saveEkskulNilai, saveKokNilai, terapkanUbahan, type Ubahan, IDENTITAS_FIELDS, type RaporData } from '../../../../lib/rapor-storage'
import { DPL, LABEL_KOK, aspekKey, deskripsiAspek, cocokkanImpor, persen, type CapaianKokurikuler, statistikMapel, validKktp, type RaporSetting } from '../../../../shared/rapor'
import { ERAPOR_MAX, TP_SOURCES, mapelOptions, matchMapel, tpList } from '../../../../shared/tp-bank'
import { loadTpBank } from '../../../../lib/tp-bank-loader'
import { EKSKUL_LIST, TEMA_KOKURIKULER, deskripsiEkskul } from '../../../../shared/ekskul-deskripsi'
import { muatPembanding } from '../../../../lib/katrol-storage'
import { usePakaiKatrol } from '../../../components/PakaiKatrol'
import RaporCetak from './RaporCetak'
import ProgressRing from '../../../components/ProgressRing'
import { showUndo } from '../../../components/UndoToast'
import { POS, NEG, chipUntuk, susunCatatan, cariMirip, gayaDariTingkat, metaBaru, adaPilihan, type CatatanMeta, type Gaya } from '../../../../shared/catatan-wali'
import { shrinkImage } from '../../../lib/image'
import SegmentPill from '../../../components/SegmentPill'
import ScrollHint from '../../../components/ScrollHint'
import ConfirmDialog from '../../../components/ConfirmDialog'
import { ListSkeleton } from '../../../components/PageSkeleton'

const TABS = [['siap', 'Persiapan', 'Persiapan'], ['tp', 'TP per mapel', 'TP'], ['nilai', 'Nilai rapor', 'Nilai'], ['hadir', 'Kehadiran & catatan', 'Kehadiran'], ['ekskul', 'Ekstrakurikuler', 'Ekskul'], ['kok', 'Kokurikuler', 'Kokurikuler'], ['cetak', 'Cetak', 'Cetak']] as const
type Tab = typeof TABS[number][0]
const now = () => new Date().toISOString()
const num = (v: string) => v.trim() === '' ? null : Number(v)

type Simpan = (kerja: Promise<Ubahan | null>, text?: string) => Promise<void>

export default function Rapor() {
  const kelasId = useAppStore(s => s.kelasAktifId) || 1
  return <RaporKelas key={kelasId} kelasId={kelasId}/>
}

function RaporKelas({ kelasId }: { kelasId: number }) {
  const [data, setData] = useState<RaporData | null>(null)
  const [error, setError] = useState('')
  const [params, setParams] = useSearchParams()
  const tab: Tab = (TABS.some(([k]) => k === params.get('tab')) ? params.get('tab') : 'siap') as Tab
  const setTab = (t: Tab) => setParams(p => { const n = new URLSearchParams(p); n.set('tab', t); return n }, { replace: true })
  const [msg, setMsg] = useState('')
  const tabsRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = tabsRef.current?.querySelector<HTMLElement>(`#rapor-tab-${tab}`)
    if (!el) return
    el.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [tab, !data])
  // Hanya hasil muat terakhir yang dipakai, supaya data lama tidak menimpa yang baru.
  const muatKe = useRef(0), memuat = useRef(0)
  const reload = useCallback(() => { const n = ++muatKe.current; memuat.current++; return loadRapor(kelasId).finally(() => { memuat.current-- }).then(d => { if (n === muatKe.current) { setData(d); setError('') } }).catch(e => setError(e instanceof Error ? e.message : 'Data rapor belum bisa dimuat.')) }, [kelasId])
  useEffect(() => { void reload() }, [reload])
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(''), 2500); return () => clearTimeout(t) }, [msg])
  const [stamp, setStamp] = useState(0)
  const pesan = (text: string) => { setMsg(text); setStamp(n => n + 1) }
  const done = (text: string) => { pesan(text); void reload() }
  // Simpan satu isian: cukup barisnya yang diperbarui di layar, tanpa memuat ulang seluruh rapor.
  const simpan: Simpan = async (kerja, text = 'Tersimpan.') => {
    try {
      const u = await kerja
      if (u) setData(d => d && terapkanUbahan(d, u))
      if (memuat.current) void reload() // muatan yang sedang jalan mungkin dibaca sebelum simpan ini
      pesan(text)
    } catch { done('Gagal disimpan. Periksa isian terakhir, lalu ulangi.') }
  }

  if (error) return <p role="alert" className="text-sm text-red-700">{error}</p>
  if (!data) return <ListSkeleton label="Memuat rapor…"/>
  const [ta, sem] = data.periode.split(':')
  return <div className="mx-auto max-w-6xl space-y-4 pb-16">
    <div className="flex flex-wrap items-end justify-between gap-2">
      <div><div className="flex items-center gap-2"><BookMarked size={21} className="text-teal-700"/><h1 className="text-xl font-extrabold text-slate-900 [text-wrap:balance]">e-Rapor</h1></div>
        <p className="mt-1 text-sm text-slate-500">{labelKelas(data.kelas.nama_kelas)} · Tahun ajaran {ta} · Semester {sem}. Nilai diambil dari halaman <Link to="/siswa/penilaian" className="font-semibold text-teal-700 underline">Penilaian</Link>, kehadiran dari Presensi.</p></div>
      {msg && <p role="status" aria-live="polite" className="flex items-center gap-2 rounded-lg bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-800"><CheckCircle2 key={msg + stamp} size={17} aria-hidden="true" className="pop-in shrink-0 text-emerald-600"/>{msg}</p>}
    </div>
    <ScrollHint compact className="-mx-1 snap-x snap-mandatory px-1 [scrollbar-width:none]"><div ref={tabsRef} role="tablist" className="relative flex w-max gap-1 rounded-xl bg-slate-200/70 p-1">
      <SegmentPill/>
      {TABS.map(([k, l, short], i) => <button key={k} id={`rapor-tab-${k}`} role="tab" type="button" aria-selected={tab === k} aria-controls="rapor-panel" tabIndex={tab === k ? 0 : -1} onClick={() => setTab(k)} onKeyDown={e => { const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; e.preventDefault(); const nk = TABS[(i + d + TABS.length) % TABS.length][0]; setTab(nk); document.getElementById(`rapor-tab-${nk}`)?.focus() }} className={`relative z-10 min-h-11 snap-start scroll-mx-2 whitespace-nowrap rounded-lg px-3 text-sm font-bold transition-colors ${tab === k ? 'text-teal-700' : 'text-slate-500 hover:text-slate-800'}`}><span className="sm:hidden">{short}</span><span className="hidden sm:inline">{l}</span></button>)}
    </div></ScrollHint>
    <div id="rapor-panel" role="tabpanel" aria-labelledby={`rapor-tab-${tab}`}>
    {tab === 'siap' && <Persiapan data={data} kelasId={kelasId} done={done} go={setTab}/>}
    {tab === 'tp' && <TpMapel data={data} kelasId={kelasId} done={done}/>}
    {tab === 'nilai' && <NilaiRapor data={data} kelasId={kelasId} done={done} simpan={simpan}/>}
    {tab === 'hadir' && <Kehadiran data={data} kelasId={kelasId} done={done} simpan={simpan}/>}
    {tab === 'ekskul' && <Ekstrakurikuler data={data} kelasId={kelasId} done={done} simpan={simpan}/>}
    {tab === 'kok' && <Kokurikuler data={data} kelasId={kelasId} done={done} simpan={simpan}/>}
    {tab === 'cetak' && <RaporCetak data={data}/>}
    </div>
  </div>
}

const card = 'rounded-2xl border border-slate-200 bg-white p-4'
const label = 'text-sm font-bold text-slate-700'
const btn = 'inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold transition-[background-color,transform] duration-150 active:scale-[0.96] disabled:opacity-40 disabled:active:scale-100'
const primary = `${btn} bg-teal-700 text-white hover:bg-teal-800`
const secondary = `${btn} border border-slate-200 text-slate-700 hover:bg-slate-50`

function Persiapan({ data, kelasId, done, go }: { data: RaporData; kelasId: number; done: (m: string) => void; go: (t: Tab) => void }) {
  const [s, setS] = useState<RaporSetting>(data.setting)
  const [err, setErr] = useState('')
  const set = (patch: Partial<RaporSetting>) => setS(v => ({ ...v, ...patch }))
  const tgl = s.tanggal_rapor[data.periode] || ''
  const idFields = new Set(data.fields.map(f => f.slug))
  const missingId = IDENTITAS_FIELDS.filter(f => !idFields.has(f.slug))
  const siswaN = data.rows.length
  // Urutan kerja wali kelas, mengikuti checklist guru di e-Rapor.
  const items = [
    { label: 'Data sekolah, kepala sekolah, tanggal rapor', selesai: (s.sekolah.nama && s.kepala_sekolah.nama ? 1 : 0) + (tgl ? 1 : 0), total: 2, tab: 'siap' as Tab },
    { label: '1. Input tujuan pembelajaran', selesai: data.mapel.filter(m => m.tp.length).length, total: data.mapel.length, tab: 'tp' as Tab },
    { label: '2. Input nilai mata pelajaran', selesai: data.rows.reduce((a, r) => a + r.baris.filter(b => b.nilai !== null).length, 0), total: data.rows.reduce((a, r) => a + r.baris.length, 0), tab: 'nilai' as Tab },
    { label: '3. Kelengkapan data siswa (NISN, agama)', selesai: data.rows.filter(r => r.identitas.nisn?.trim() && r.identitas.agama?.trim()).length, total: siswaN, tab: 'siap' as Tab },
    { label: '4. Nilai ekstrakurikuler', selesai: data.rows.filter(r => data.ekskulNilai.some(n => n.siswa_id === r.siswa.id && n.predikat)).length, total: data.ekskul.length ? siswaN : 0, tab: 'ekskul' as Tab },
    { label: '5. Rekap kehadiran', selesai: data.rows.filter(r => r.presensiTercatat).length, total: siswaN, tab: 'hadir' as Tab },
    { label: '6. Catatan wali kelas', selesai: data.rows.filter(r => r.data?.catatan_wali?.trim()).length, total: siswaN, tab: 'hadir' as Tab },
    { label: 'Kokurikuler', selesai: data.rows.filter(r => data.kokNilai.some(n => n.siswa_id === r.siswa.id)).length, total: data.kegiatan.length ? siswaN : 1, tab: 'kok' as Tab },
  ]
  const [saving, setSaving] = useState<'idle' | 'saving' | 'saved'>('idle')
  const first = useRef(true)
  useEffect(() => {
    if (first.current) { first.current = false; return }
    if (!validKktp(s.kktp)) { setErr('Batas predikat harus urut: A (Sangat baik) > B (Baik) > C (Cukup), antara 0 dan 100.'); return }
    setErr(''); setSaving('saving')
    const t = setTimeout(async () => { await saveRaporSetting(kelasId, s); setSaving('saved'); done('') }, 600)
    return () => clearTimeout(t)
  }, [s])

  const field = (lbl: string, value: string, on: (v: string) => void, type = 'text') => <label className={label}>{lbl}<input type={type} value={value} onChange={e => on(e.target.value)} className="field mt-1.5"/></label>
  return <div className="space-y-4">
      <section className={card}><div className="flex items-center justify-between gap-3"><div><h2 className="font-extrabold text-slate-900">Kelengkapan</h2><p className="text-xs text-slate-500">Ketuk langkah untuk mengisinya.</p></div><ProgressRing value={persen(items)} label="Kelengkapan rapor"/></div>
        <ol className="mt-3 space-y-2">{items.map(i => <li key={i.label}><button type="button" onClick={() => go(i.tab)} className="flex min-h-11 w-full items-center gap-2 rounded-lg px-1.5 text-left text-sm hover:bg-slate-50">{i.selesai >= i.total && i.total > 0 ? <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-600"/> : <Circle size={18} className="mt-0.5 shrink-0 text-slate-300"/>}<span className="text-slate-700">{i.label} <span className="text-slate-400">({i.selesai}/{i.total})</span></span></button></li>)}</ol>
      </section>
      <div className="flex flex-wrap items-center gap-2 text-sm" aria-live="polite">{saving === 'saving' ? <span className="text-slate-500">Menyimpan…</span> : saving === 'saved' ? <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700"><CheckCircle2 size={16} aria-hidden="true" className="pop-in"/>Tersimpan otomatis</span> : <span className="text-slate-500">Perubahan tersimpan otomatis.</span>}{err && <span role="alert" className="font-semibold text-red-700">{err}</span>}</div>
      <details className={`${card} group`} open={!(s.sekolah.nama && s.kepala_sekolah.nama)}><summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 font-extrabold text-slate-900 [&::-webkit-details-marker]:hidden">Sekolah dan kepala sekolah<ChevronDown size={18} aria-hidden="true" className="shrink-0 text-slate-500 transition-transform group-open:rotate-180"/></summary><div className="mt-3 space-y-2"><div className="grid gap-3 sm:grid-cols-2">
        {field('Nama sekolah', s.sekolah.nama, v => set({ sekolah: { ...s.sekolah, nama: v } }))}
        {field('NPSN', s.sekolah.npsn || '', v => set({ sekolah: { ...s.sekolah, npsn: v } }))}
        {field('Alamat', s.sekolah.alamat || '', v => set({ sekolah: { ...s.sekolah, alamat: v } }))}
        {field('Kelurahan/Desa', s.sekolah.desa || '', v => set({ sekolah: { ...s.sekolah, desa: v } }))}
        {field('Kecamatan', s.sekolah.kecamatan || '', v => set({ sekolah: { ...s.sekolah, kecamatan: v } }))}
        {field('Kabupaten/Kota', s.sekolah.kabupaten || '', v => set({ sekolah: { ...s.sekolah, kabupaten: v } }))}
        {field('Provinsi', s.sekolah.provinsi || '', v => set({ sekolah: { ...s.sekolah, provinsi: v } }))}
        {field('Kepala sekolah', s.kepala_sekolah.nama, v => set({ kepala_sekolah: { ...s.kepala_sekolah, nama: v } }))}
        {field('NIP kepala sekolah', s.kepala_sekolah.nip || '', v => set({ kepala_sekolah: { ...s.kepala_sekolah, nip: v } }))}
      </div></div></details>
      <details className={`${card} group`} open={!tgl}><summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 font-extrabold text-slate-900 [&::-webkit-details-marker]:hidden">Rapor semester ini<ChevronDown size={18} aria-hidden="true" className="shrink-0 text-slate-500 transition-transform group-open:rotate-180"/></summary><div className="mt-3 space-y-2"><div className="grid gap-3 sm:grid-cols-2">
        {field('Tempat (kota) penandatanganan', s.tempat_rapor || '', v => set({ tempat_rapor: v }))}
        {field('Tanggal rapor', tgl, v => set({ tanggal_rapor: { ...s.tanggal_rapor, [data.periode]: v } }), 'date')}
        <label className={label}>Rumus nilai rapor<select value={s.rumus} onChange={e => set({ rumus: e.target.value as RaporSetting['rumus'] })} className="field mt-1.5"><option value="rata_semua">Rata-rata semua nilai TP, ASTS, ASAS</option><option value="bobot">Bobot harian/UTS/UAS dari Penilaian</option></select></label>
        <label className={label}>Ukuran kertas<select value={s.kertas} onChange={e => set({ kertas: e.target.value as 'A4' | 'F4' })} className="field mt-1.5"><option value="A4">A4</option><option value="F4">F4 (Folio)</option></select></label>
      </div>
        <fieldset className="mt-4"><legend className={label}>Predikat (nilai minimal)</legend><div className="mt-1.5 grid grid-cols-3 gap-2">
          {([['sangat_baik', 'A · Sangat baik'], ['baik', 'B · Baik'], ['cukup', 'C · Cukup']] as const).map(([k, l]) => <label key={k} className="text-xs font-semibold text-slate-600">{l}<input type="number" min={0} max={100} value={s.kktp[k]} onChange={e => set({ kktp: { ...s.kktp, [k]: Number(e.target.value) } })} className="field tabular mt-1"/></label>)}
        </div><p className="mt-1 text-xs text-slate-500">Di bawah C = D · Perlu bimbingan. Huruf dipakai di leger Katrol, kata dipakai di deskripsi rapor.</p></fieldset>
        <div className="mt-3 max-w-[12rem]"><label className={label}>Batas tuntas (KKTP)<input type="number" min={0} max={100} value={s.kktp_tuntas} onChange={e => set({ kktp_tuntas: Number(e.target.value) })} className="field tabular mt-1.5"/></label></div>
        <p className="mt-1 text-xs text-slate-500">Pengaturan ini sama dengan langkah 1 di Katrol nilai.</p>
      </div></details>
      <details className={`${card} group`} open={false}><summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 font-extrabold text-slate-900 [&::-webkit-details-marker]:hidden">Kop, logo & tanda tangan<ChevronDown size={18} aria-hidden="true" className="shrink-0 text-slate-500 transition-transform group-open:rotate-180"/></summary><div className="mt-3 space-y-2">
        <label className={label}>Baris pemerintah daerah (kop)<input value={s.pemda || ''} placeholder="PEMERINTAH KABUPATEN …" onChange={e => set({ pemda: e.target.value })} className="field mt-1.5"/></label>
        <ImagePick label="Logo sekolah" value={s.logo_sekolah} onChange={v => set({ logo_sekolah: v })} hint="Tampil di kop dan sampul."/>
        <ImagePick label="Logo pemda" value={s.logo_pemda} onChange={v => set({ logo_pemda: v })} hint="Opsional, di sisi kiri kop."/>
        <ImagePick label="Tanda tangan + stempel kepala sekolah" value={s.ttd_kepsek} onChange={v => set({ ttd_kepsek: v })} hint="PNG latar transparan paling rapi. Tampil bila opsi tanda tangan aktif."/>
        <fieldset className="rounded-xl border border-slate-200 p-3"><legend className="px-1 text-sm font-bold text-slate-700">Watermark rapor</legend>
          <div className="grid gap-x-4 sm:grid-cols-2">{([['off', 'Tidak pakai'], ['tutwuri', 'Logo Tut Wuri Handayani'], ['sekolah', 'Logo sekolah'], ['unggah', 'Unggah gambar sendiri']] as const).map(([k, l]) => <label key={k} className="flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-700"><input type="radio" name="wm" checked={(s.watermark || 'off') === k} onChange={() => set({ watermark: k })} className="size-5 accent-teal-700"/>{l}</label>)}</div>
          {s.watermark === 'sekolah' && !s.logo_sekolah && <p className="mt-1 text-xs font-semibold text-amber-800">Logo sekolah belum diunggah. Unggah di atas dulu.</p>}
          {s.watermark === 'unggah' && <div className="mt-2"><ImagePick label="Gambar watermark" value={s.watermark_img} onChange={v => set({ watermark_img: v })} hint="Logo dinas atau gambar dari kebijakan sekolah. PNG latar transparan paling rapi."/></div>}
          {(s.watermark && s.watermark !== 'off' || s.watermark_teks) && <label className={`${label} mt-2`}>Ketebalan: {s.watermark_opacity ?? 10}%<input type="range" min={3} max={25} value={s.watermark_opacity ?? 10} onChange={e => set({ watermark_opacity: Number(e.target.value) })} className="mt-1.5 w-full accent-teal-700"/></label>}
          <label className={`${label} mt-2`}>Pola teks latar (opsional)<input value={s.watermark_teks || ''} placeholder="Mis. Dinas Pendidikan dan Kebudayaan" onChange={e => set({ watermark_teks: e.target.value })} className="field mt-1.5"/></label>
          <p className="mt-1 text-xs text-slate-500">Watermark tampil samar di tengah setiap halaman rapor. Lihat hasilnya di tab Cetak.</p>
        </fieldset>
        <label className="flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-700"><input type="checkbox" checked={s.tampil_ttd} onChange={e => set({ tampil_ttd: e.target.checked })} className="size-5 accent-teal-700"/>Cetak gambar tanda tangan kepala sekolah</label>
      </div></details>
      <details className={`${card} group`} open={false}><summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 font-extrabold text-slate-900 [&::-webkit-details-marker]:hidden">Pengaturan cetak<ChevronDown size={18} aria-hidden="true" className="shrink-0 text-slate-500 transition-transform group-open:rotate-180"/></summary><div className="mt-3 space-y-2"><div className="grid gap-3 sm:grid-cols-3">
        <label className={label}>Margin (mm)<input type="number" min={5} max={30} value={s.margin_mm ?? 12} onChange={e => set({ margin_mm: Number(e.target.value) })} className="field mt-1.5"/></label>
        <label className={label}>Tanda tangan kepala sekolah<select value={s.posisi_ttd_ks || 'bawah'} onChange={e => set({ posisi_ttd_ks: e.target.value as 'bawah' | 'sejajar' })} className="field mt-1.5"><option value="bawah">Di bawah wali kelas</option><option value="sejajar">Sejajar wali kelas</option></select></label>
        <label className="flex min-h-11 items-end gap-2 pb-2 text-sm font-semibold text-slate-700"><input type="checkbox" checked={s.tampil_nama_wali !== false} onChange={e => set({ tampil_nama_wali: e.target.checked })} className="size-5 accent-teal-700"/>Tampilkan nama wali kelas</label>
      </div></div></details>
      <details className={`${card} group`} open={missingId.length > 0}><summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 font-extrabold text-slate-900 [&::-webkit-details-marker]:hidden">Identitas siswa<ChevronDown size={18} aria-hidden="true" className="shrink-0 text-slate-500 transition-transform group-open:rotate-180"/></summary><div className="mt-3 space-y-2">
        <p className="mt-1 text-sm text-slate-500">NISN, tempat/tanggal lahir, agama, dan orang tua diisi di Data Siswa. Agama dipakai untuk memilih mapel agama yang dicetak.</p>
        {missingId.length ? <button type="button" onClick={async () => { const n = await ensureIdentitasFields(kelasId); done(`${n} kolom identitas ditambahkan ke Data Siswa.`) }} className={`${secondary} mt-3`}><Plus size={16}/>Tambah {missingId.length} kolom identitas</button>
          : <Link to="/siswa/data-siswa" className={`${secondary} mt-3`}>Buka Data Siswa</Link>}
      </div></details>
  </div>
}


function ImagePick({ label: lbl, value, onChange, hint }: { label: string; value?: string; onChange: (v?: string) => void; hint: string }) {
  const [err, setErr] = useState('')
  return <div className="rounded-xl border border-slate-200 p-3">
    <p className="text-sm font-bold text-slate-700">{lbl}</p>
    <div className="mt-2 flex items-center gap-3">
      <div className="grid size-16 shrink-0 place-items-center rounded-lg border border-dashed border-slate-300 bg-slate-50">{value ? <img src={value} alt="" width={56} height={56} className="max-h-14 max-w-14 object-contain"/> : <span className="text-xs text-slate-400">Kosong</span>}</div>
      <div className="flex flex-wrap gap-2">
        <label className="inline-flex min-h-11 cursor-pointer items-center rounded-xl border border-slate-200 px-3 text-sm font-bold text-slate-700 hover:bg-slate-50">Pilih gambar<input type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={async e => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; try { setErr(''); onChange(await shrinkImage(f)) } catch (x) { setErr(x instanceof Error ? x.message : 'Gambar tidak bisa dibaca.') } }}/></label>
        {value && <button type="button" onClick={() => onChange(undefined)} className="min-h-11 rounded-xl px-3 text-sm font-bold text-red-700 hover:bg-red-50">Hapus</button>}
      </div>
    </div>
    <p className="mt-1 text-xs text-slate-500">{hint}</p>
    {err && <p role="alert" className="mt-1 text-xs font-bold text-red-700">{err}</p>}
  </div>
}

function TpMapel({ data, kelasId, done }: { data: RaporData; kelasId: number; done: (m: string) => void }) {
  const [mapelId, setMapelId] = useState<number | null>(data.mapel[0]?.mapel.id ?? null)
  const cur = data.mapel.find(m => m.mapel.id === mapelId)
  const [list, setList] = useState<{ id?: number; kode: string; deskripsi: string; sumber: 'bank' | 'manual' }[]>([])
  const [cp, setCp] = useState('cp2025')
  const [info, setInfo] = useState('')
  const [meta, setMeta] = useState({ kelompok: '', agama: '', urutan: '', nama: '' })
  const autoBank = useRef<(() => Promise<void>) | null>(null)
  // Editan yang belum disimpan: pindah mapel, tab, atau halaman meminta konfirmasi dulu.
  const [dirty, setDirty] = useState(false)
  useUnsavedChanges(dirty)
  const ubahList: typeof setList = v => { setDirty(true); setList(v) }
  const ubahMeta = (patch: Partial<typeof meta>) => { setDirty(true); setMeta({ ...meta, ...patch }) }
  const pilihMapel = (id: number) => { if (id !== mapelId && mayLeave(m => window.confirm(m), m => window.alert(m))) setMapelId(id) }
  useEffect(() => {
    setList(cur?.tp.map(t => ({ id: t.id, kode: t.kode, deskripsi: t.deskripsi, sumber: t.sumber })) || []); setInfo(''); setDirty(false)
    // Mapel tanpa TP: langsung isi dari bank TP sebagai draf (bisa diubah/dihapus sebelum disimpan).
    if (cur && !cur.tp.length) setTimeout(() => void autoBank.current?.(), 0)
    setMeta({ kelompok: cur?.mapel.kelompok || '', agama: cur?.mapel.agama || '', urutan: cur?.mapel.urutan_rapor?.toString() || '', nama: cur?.mapel.nama_rapor || '' })
  }, [cur])
  if (!data.mapel.length) return <p className={card}>Belum ada mata pelajaran. Tambahkan dulu di <Link to="/aktivitas/mapel" className="font-semibold text-teal-700 underline">Mata Pelajaran</Link>.</p>
  const tingkat = Number(data.kelas.tingkat) || 1, sem = Number(data.periode.split(':')[1]) || 1
  const fromBank = async () => {
    try {
      const bank = await loadTpBank(); const opts = mapelOptions(bank, cp, tingkat, sem)
      const match = cur && (matchMapel(opts, cur.mapel.nama) || matchMapel(opts, cur.mapel.nama_rapor || ''))
      if (!match) { setInfo(`Mapel "${cur?.mapel.nama}" belum ada di bank TP kelas ${tingkat} semester ${sem}. Ketik TP sendiri.`); return }
      const items = tpList(bank, cp, tingkat, sem, match)
      setList(items.map((d, i) => ({ kode: `TP${i + 1}`, deskripsi: d, sumber: 'bank' as const })))
      setInfo(`${items.length} TP otomatis diambil dari bank (${match}). Ubah atau hapus yang tidak dipakai, lalu tekan Simpan.`)
    } catch { setInfo('Bank TP belum bisa dimuat. Periksa koneksi.') }
  }
  autoBank.current = fromBank

  const save = async (link: boolean) => {
    const clean = list.filter(t => t.deskripsi.trim()).map((t, i) => ({ ...t, kode: `TP${i + 1}` }))
    await saveTpList(kelasId, data.periode, mapelId!, clean)
    await saveMapelRapor(mapelId!, { kelompok: (meta.kelompok || null) as any, agama: meta.agama || null, urutan_rapor: meta.urutan ? Number(meta.urutan) : null, nama_rapor: meta.nama.trim() || null })
    setDirty(false)
    if (link) { const r = await linkTpColumns(mapelId!, data.periode); done(`TP disimpan. ${r.total} TP tertaut ke kolom nilai, ${r.created} kolom baru dibuat di Penilaian.`) }
    else done('TP disimpan.')
  }
  return <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
    <nav aria-label="Mata pelajaran" className={`${card} h-fit p-2`}><ul className="space-y-1">{data.mapel.map(m => <li key={m.mapel.id}><button type="button" onClick={() => pilihMapel(m.mapel.id!)} aria-current={m.mapel.id === mapelId} className={`flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-3 text-left text-sm font-semibold ${m.mapel.id === mapelId ? 'bg-teal-50 text-teal-800' : 'text-slate-600 hover:bg-slate-50'}`}><span>{m.mapel.nama}</span><span className="text-xs text-slate-400">{m.tp.length} TP</span></button></li>)}</ul></nav>
    <section className={`${card} space-y-3`}>
      <div className="grid gap-3 sm:grid-cols-4">
        <label className={`${label} sm:col-span-2`}>Nama di rapor<input value={meta.nama} placeholder={cur?.mapel.nama} onChange={e => ubahMeta({ nama: e.target.value })} className="field mt-1.5"/></label>
        <label className={label}>Kelompok<select value={meta.kelompok} onChange={e => ubahMeta({ kelompok: e.target.value })} className="field mt-1.5"><option value="">Umum</option><option value="agama">Agama</option><option value="mulok">Muatan lokal</option></select></label>
        <label className={label}>Urutan<input type="number" value={meta.urutan} onChange={e => ubahMeta({ urutan: e.target.value })} className="field mt-1.5"/></label>
        {meta.kelompok === 'agama' && <label className={`${label} sm:col-span-2`}>Untuk siswa beragama<select value={meta.agama} onChange={e => ubahMeta({ agama: e.target.value })} className="field mt-1.5"><option value="">Semua</option>{['Islam', 'Kristen', 'Katolik', 'Hindu', 'Buddha', 'Konghucu'].map(a => <option key={a}>{a}</option>)}</select></label>}
      </div>
      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
        <div className="relative flex gap-1 rounded-xl bg-slate-200/70 p-1"><SegmentPill/>{TP_SOURCES.map(s => <button key={s.value} type="button" aria-pressed={cp === s.value} onClick={() => setCp(s.value)} className={`relative z-10 min-h-10 rounded-lg px-3 text-sm font-bold transition-colors ${cp === s.value ? 'text-teal-700' : 'text-slate-500 hover:text-slate-800'}`}>{s.label}</button>)}</div>
        <button type="button" onClick={() => { setDirty(true); void fromBank() }} className={secondary}><Sparkles size={16}/>Ambil dari bank TP</button>
        <button type="button" onClick={() => ubahList(l => [...l, { kode: '', deskripsi: '', sumber: 'manual' }])} className={secondary}><Plus size={16}/>Tambah TP</button>
      </div>
      {info && <p role="status" aria-live="polite" className="rounded-lg bg-teal-50 p-2.5 text-sm text-teal-900">{info}</p>}
      {!list.length ? <EmptyState title="Belum ada TP">Ambil dari bank atau tambah sendiri.</EmptyState>
        : <ol className="space-y-2">{list.map((t, i) => { const long = t.deskripsi.trim().length > ERAPOR_MAX; return <li key={i} className="flex gap-2">
          <span className="mt-2.5 w-10 shrink-0 text-sm font-extrabold text-slate-500">TP{i + 1}</span>
          <div className="flex-1"><textarea value={t.deskripsi} rows={2} aria-label={`Deskripsi TP ${i + 1}`} onChange={e => ubahList(l => l.map((x, j) => j === i ? { ...x, deskripsi: e.target.value } : x))} className={`field ${long ? 'border-amber-400' : ''}`}/>{long && <p className="text-xs font-bold text-amber-700">{t.deskripsi.trim().length}/{ERAPOR_MAX} karakter, perlu diringkas</p>}</div>
          <button type="button" aria-label={`Hapus TP ${i + 1}`} onClick={() => ubahList(l => l.filter((_, j) => j !== i))} className="grid size-11 shrink-0 place-items-center rounded-xl text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={17}/></button>
        </li> })}</ol>}
      <div className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
        <button type="button" onClick={() => void save(true)} className={primary}><Save size={16}/>Simpan & buat kolom nilai</button>
        <button type="button" onClick={() => void save(false)} className={secondary}>Simpan saja</button>
      </div>
      <p className="text-xs text-slate-500">"Buat kolom nilai" menautkan tiap TP ke satu kolom nilai harian di halaman Penilaian (kolom lama dipakai dulu). UTS dibaca sebagai ASTS, UAS sebagai ASAS.</p>
    </section>
  </div>
}

function NilaiRapor({ data, kelasId, done, simpan }: { data: RaporData; kelasId: number; done: (m: string) => void; simpan: Simpan }) {
  const [mapelId, setMapelId] = useState<number | null>(data.mapel[0]?.mapel.id ?? null)
  if (!data.mapel.length) return <p className={card}>Belum ada mata pelajaran.</p>
  const rows = data.rows.map(r => ({ r, b: r.baris.find(b => b.mapel.id === mapelId) })).filter(x => x.b)
  const stat = data.mapel.map(m => { const bs = data.rows.map(r => r.baris.find(b => b.mapel.id === m.mapel.id)).filter(Boolean) as RaporData['rows'][number]['baris']; return { m: m.mapel, st: statistikMapel(bs.map(b => b.nilai), bs.map(b => !!(b.tertinggi || b.terendah)), data.kktpMapel[m.mapel.id!]) } })
  const template = async () => {
    const head = ['No', 'NIS', 'Nama', ...data.mapel.map(m => m.mapel.nama_rapor || m.mapel.nama)]
    const body = data.rows.map((r, i) => [i + 1, r.siswa.nis || '', r.siswa.nama, ...data.mapel.map(m => r.baris.find(b => b.mapel.id === m.mapel.id)?.nilai ?? '')])
    await unduhExcel(`Nilai-Rapor-${amanBerkas(data.kelas.nama_kelas)}.xlsx`, [{ nama: 'Nilai Rapor', isi: [head, ...body] }])
  }
  const impor = async (file: File) => {
    try {
      const { XLSX, sheet } = await bacaExcel(file)
      const aoa = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' })
      const hi = aoa.findIndex(r => r.some(c => /^(nis|nama|nama siswa)$/i.test(String(c).trim())))
      if (hi < 0) { done('Kolom NIS atau Nama tidak ditemukan. Pakai template dari tombol Unduh template.'); return }
      const res = cocokkanImpor(aoa[hi].map(String), aoa.slice(hi + 1), data.rows.map(r => ({ id: r.siswa.id!, nama: r.siswa.nama, nis: r.siswa.nis })), data.mapel.map(m => ({ id: m.mapel.id!, nama: m.mapel.nama, nama_rapor: m.mapel.nama_rapor })))
      if (!res.hasil.length) { done('Tidak ada nilai yang bisa dibaca. Pastikan judul kolom sama dengan nama mapel.'); return }
      let ubah = 0
      for (const h of res.hasil) {
        const cur = data.rows.find(r => r.siswa.id === h.siswa_id)?.baris.find(b => b.mapel.id === h.mapel_id)
        if (cur?.hitung === h.nilai && !cur.override) continue
        await saveRaporNilai(kelasId, data.periode, h.siswa_id, h.mapel_id, { nilai: h.nilai }); ubah++
      }
      done(`${ubah} nilai baru/berubah diimpor (${res.mapelDikenali.length} mapel dikenali).${res.tidakCocok.length ? ` ${res.tidakCocok.length} baris tidak cocok dengan siswa: ${res.tidakCocok.slice(0, 3).join(', ')}.` : ''}`)
    } catch (e) { done(pesanGagalBaca(e)) }
  }
  return <div className="space-y-3">
    <PengingatKatrol data={data} kelasId={kelasId} done={done}/>
    <section className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 p-3"><h2 className="font-extrabold text-slate-900">Status penilaian</h2>
        <div className="flex flex-wrap gap-2"><button type="button" onClick={() => void template()} className={secondary}>Unduh template</button>
          <label className={`${secondary} cursor-pointer`}>Impor nilai Excel<input type="file" accept=".xlsx,.xls" className="sr-only" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void impor(f) }}/></label></div></div>
      <table className="tabular w-full min-w-[560px] text-sm"><thead className="bg-slate-50 text-left text-xs text-slate-600"><tr><th className="px-3 py-2">Mapel</th><th className="px-2 py-2 text-center">Nilai</th><th className="px-2 py-2 text-center">Deskripsi</th><th className="px-2 py-2 text-center">Rata-rata</th><th className="px-2 py-2 text-center">Min-Maks</th><th className="px-2 py-2 text-center">Tuntas</th></tr></thead>
        <tbody>{stat.map(({ m, st }) => <tr key={m.id} onClick={() => setMapelId(m.id!)} className={`cursor-pointer border-t border-slate-100 ${m.id === mapelId ? 'bg-teal-50' : 'hover:bg-slate-50'}`}><td className="px-3 py-1"><button type="button" onClick={() => setMapelId(m.id!)} aria-pressed={m.id === mapelId} className="min-h-10 text-left font-semibold text-slate-800 hover:text-teal-700">{m.nama_rapor || m.nama}</button></td><td className={`px-2 py-2 text-center font-bold ${st.terisi === st.siswa ? 'text-emerald-700' : 'text-amber-700'}`}>{st.terisi}/{st.siswa}</td><td className="px-2 py-2 text-center">{st.deskripsi}/{st.siswa}</td><td className="px-2 py-2 text-center">{st.rata ?? '-'}</td><td className="px-2 py-2 text-center">{st.min ?? '-'}{st.max !== null ? `-${st.max}` : ''}</td><td className="px-2 py-2 text-center">{st.terisi ? `${st.tuntas}/${st.terisi}` : '-'}</td></tr>)}</tbody></table>
      <p className="border-t border-slate-100 p-3 text-xs text-slate-500">Tuntas = nilai minimal KKTP {teksKktp(data.setting.kktp_tuntas, data.mapel.map(m => ({ nama: m.mapel.nama_rapor || m.mapel.nama, kktp: data.kktpMapel[m.mapel.id!] })))}. Impor cocok untuk SMP/SMA: guru mapel mengisi template, wali kelas mengunggahnya. Nilai impor bisa dikembalikan ke hitungan per siswa.</p>
    </section>
    <div className="flex flex-wrap items-end gap-2"><label className={`${label} block min-w-0 flex-1 max-w-sm`}>Mata pelajaran<select value={mapelId ?? ''} onChange={e => setMapelId(Number(e.target.value))} className="field mt-1.5">{data.mapel.map(m => <option key={m.mapel.id} value={m.mapel.id}>{m.mapel.nama_rapor || m.mapel.nama}</option>)}</select></label><button type="button" onClick={async () => { try { await navigator.clipboard.writeText(data.rows.map(r => { const b = r.baris.find(x => x.mapel.id === mapelId); return b?.nilai == null ? '' : String(b.nilai) }).join('\n')); done('Nilai mapel ini disalin, satu baris per siswa. Tempel di kolom nilai e-Rapor.') } catch { done('Gagal menyalin.') } }} className={secondary}>Salin nilai untuk e-Rapor</button></div>
    <p className="text-sm text-slate-500">Nilai dan deskripsi dihitung otomatis. Ubah bila perlu; yang diubah ditandai dan bisa dikembalikan ke hitungan.</p>
    {!rows.length ? <div className={card}><EmptyState jenis="siswa" title="Belum ada siswa">Tambahkan di Data Siswa.</EmptyState></div> : <ul className="space-y-2">{rows.map(({ r, b }) => <NilaiRow key={`${r.siswa.id}-${mapelId}`} nama={r.siswa.nama} b={b!} onSave={patch => simpan(saveRaporNilai(kelasId, data.periode, r.siswa.id!, mapelId!, patch))} onReset={() => simpan(resetRaporNilai(r.siswa.id!, mapelId!, data.periode), 'Dikembalikan ke hitungan.')}/>)}</ul>}
  </div>
}

// Hanya muncul bila guru pernah memakai hasil katrol dan sekarang angkanya berbeda.
function PengingatKatrol({ data, kelasId, done }: { data: RaporData; kelasId: number; done: (m: string) => void }) {
  const [banding, setBanding] = useState<Awaited<ReturnType<typeof muatPembanding>>>(null)
  const muat = useCallback(() => muatPembanding(kelasId, data.periode).then(setBanding).catch(() => setBanding(null)), [kelasId, data.periode])
  useEffect(() => { void muat() }, [muat])
  const { pengingat, dialog } = usePakaiKatrol({ kelasId, rapor: data, target: banding?.target ?? [], jejak: banding?.jejak ?? null, selesai: m => { done(m); void muat() } })
  return <>{pengingat}{dialog}</>
}

function NilaiRow({ nama, b, onSave, onReset }: { nama: string; b: RaporData['rows'][number]['baris'][number]; onSave: (p: any) => Promise<void>; onReset: () => Promise<void> }) {
  const [v, setV] = useState({ nilai: b.override?.nilai?.toString() ?? '', hi: b.override?.deskripsi_tertinggi ?? '', lo: b.override?.deskripsi_terendah ?? '' })
  const o = b.override
  // Impor Excel dan "kembalikan ke hitungan" mengubah data dari luar baris ini. Per kolom, supaya ketikan di kolom lain tidak hilang.
  useEffect(() => setV(x => ({ ...x, nilai: o?.nilai?.toString() ?? '' })), [o?.nilai])
  useEffect(() => setV(x => ({ ...x, hi: o?.deskripsi_tertinggi ?? '' })), [o?.deskripsi_tertinggi])
  useEffect(() => setV(x => ({ ...x, lo: o?.deskripsi_terendah ?? '' })), [o?.deskripsi_terendah])
  return <li className={`${card} grid gap-3 md:grid-cols-[200px_110px_1fr]`}>
    <div><p className="font-bold text-slate-900">{nama}</p><p className="text-xs text-slate-500">{b.tpTotal ? `${b.tpTerisi}/${b.tpTotal} nilai harian terisi` : 'Belum ada kolom nilai harian'}</p>
      {o && <p className="mt-1 inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-xs font-bold text-amber-800">{o.dikunci ? <Lock size={12}/> : null}Diubah manual</p>}</div>
    <label className="text-xs font-bold text-slate-600">Nilai<input type="number" min={0} max={100} value={v.nilai} placeholder={b.hitung?.toString() ?? '-'} onChange={e => setV({ ...v, nilai: e.target.value })} onBlur={() => { if ((o?.nilai?.toString() ?? '') !== v.nilai) void onSave({ nilai: num(v.nilai) }) }} className="field tabular mt-1 text-center text-lg font-extrabold"/><span className="mt-1 block text-slate-500">{b.predikat || '-'}</span></label>
    <div className="space-y-2">
      <textarea rows={2} value={v.hi} placeholder={b.tertinggi || 'Deskripsi capaian tertinggi (otomatis dari TP bernilai tertinggi)'} aria-label={`Capaian tertinggi ${nama}`} onChange={e => setV({ ...v, hi: e.target.value })} onBlur={() => { if ((o?.deskripsi_tertinggi ?? '') !== v.hi) void onSave({ deskripsi_tertinggi: v.hi.trim() || null }) }} className="field text-sm"/>
      <textarea rows={2} value={v.lo} placeholder={b.terendah || 'Deskripsi capaian yang perlu ditingkatkan'} aria-label={`Capaian terendah ${nama}`} onChange={e => setV({ ...v, lo: e.target.value })} onBlur={() => { if ((o?.deskripsi_terendah ?? '') !== v.lo) void onSave({ deskripsi_terendah: v.lo.trim() || null }) }} className="field text-sm"/>
      {o && <div className="flex gap-2"><button type="button" onClick={() => void onSave({ dikunci: o.dikunci ? 0 : 1 })} className={secondary}>{o.dikunci ? <><Unlock size={15}/>Buka kunci</> : <><Lock size={15}/>Kunci</>}</button><button type="button" onClick={() => void onReset()} className={secondary}><RotateCcw size={15}/>Pakai hitungan</button></div>}
    </div>
  </li>
}

function Kehadiran({ data, kelasId, done, simpan }: { data: RaporData; kelasId: number; done: (m: string) => void; simpan: Simpan }) {
  const sem2 = data.periode.endsWith(':2')
  const gaya: Gaya = data.setting.catatan_gaya || gayaDariTingkat(data.kelas.tingkat)
  const panjang = data.setting.catatan_panjang || 'lengkap'
  const opt = { kelas: data.kelas.nama_kelas, gaya, panjang }
  const setOpt = async (patch: Partial<RaporSetting>) => { await saveRaporSetting(kelasId, { ...data.setting, ...patch }); done('') }
  const save = (siswaId: number, p: any) => saveRaporSiswa(kelasId, data.periode, siswaId, p)
  const mirip = cariMirip(data.rows.map(r => ({ nama: r.siswa.nama, teks: r.data?.catatan_wali || '' })))
  const nMirip = Object.keys(mirip).length
  const jadi = data.rows.filter(r => r.data?.catatan_wali?.trim()).length
  // Saran dari nilai rapor dan kehadiran, hanya untuk siswa yang belum punya catatan/pilihan.
  const saran = async () => {
    const rata = data.rows.map(r => { const n = r.baris.map(b => b.nilai).filter((x): x is number => x !== null); return n.length ? n.reduce((a, b) => a + b, 0) / n.length : null })
    const urut = rata.filter((x): x is number => x !== null).sort((a, b) => b - a)
    const batas3 = urut.length >= 6 ? urut[2] : Infinity
    let top = 0, bim = 0, absen = 0, dibuat = 0
    for (const [i, r] of data.rows.entries()) {
      const m0 = r.data?.catatan_meta
      if (r.data?.catatan_wali?.trim() || (m0 && adaPilihan(m0 as CatatanMeta))) continue
      const m: CatatanMeta = { ...metaBaru() }
      if (r.hadir.alpa >= 3) { m.neg.push(12); absen++ }
      if (rata[i] !== null && rata[i]! >= batas3) { m.lv = 'sb'; m.pos.push(24); top++ }
      else if (rata[i] !== null && rata[i]! < data.kktpKatrol) { m.lv = 'pb'; bim++ }
      if (!adaPilihan(m)) { await save(r.siswa.id!, { catatan_meta: m }); continue }
      await save(r.siswa.id!, { catatan_meta: m, catatan_wali: susunCatatan(r.siswa.nama, m, i, opt) }); dibuat++
    }
    done(dibuat ? `${dibuat} draf catatan dibuat: ${top} nilai tertinggi, ${bim} di bawah KKTP ${data.kktpKatrol}, ${absen} alpa 3 kali atau lebih. Siswa lain tinggal dipilih sikapnya.` : 'Tidak ada saran baru. Pilih sikap tiap siswa dengan tombol Bantu susun.')
  }
  const susunSemua = async () => {
    let n = 0
    for (const [i, r] of data.rows.entries()) { const m = r.data?.catatan_meta as CatatanMeta | undefined; if (!m || !adaPilihan(m) || m.edit) continue; await save(r.siswa.id!, { catatan_wali: susunCatatan(r.siswa.nama, m, i, opt) }); n++ }
    done(n ? `${n} catatan disusun ulang.` : 'Belum ada siswa yang dipilih sikapnya.')
  }
  const salinSemua = async () => { try { await navigator.clipboard.writeText(data.rows.map(r => (r.data?.catatan_wali || '').replace(/\s*\n\s*/g, ' ')).join('\n')); done(`${jadi} catatan disalin, satu baris per siswa. Tempel di e-Rapor.`) } catch { done('Gagal menyalin.') } }
  if (!data.rows.length) return <div className={card}><EmptyState jenis="siswa" title="Belum ada siswa">Tambahkan di Data Siswa.</EmptyState></div>
  const seg = (on: boolean) => `relative z-10 min-h-10 rounded-lg px-3 text-sm font-bold transition-colors ${on ? 'text-teal-700' : 'text-slate-500 hover:text-slate-800'}`
  return <div className="space-y-3">
    <section className={`${card} space-y-3`}>
      <div className="flex flex-wrap items-center justify-between gap-2"><h2 className="font-extrabold text-slate-900">Catatan wali kelas</h2><span className="tabular text-sm font-bold text-teal-800">{jadi} dari {data.rows.length} selesai</span></div>
      <p className="text-sm text-slate-600">Ketuk <strong>Bantu susun</strong> pada siswa, pilih sikapnya, kalimat catatan langsung jadi dan tetap bisa diubah.</p>
      <div className="flex flex-wrap gap-2">
        <div className="relative flex gap-1 rounded-xl bg-slate-200/70 p-1" aria-label="Gaya bahasa"><SegmentPill/>{([['rendah', 'SD 1–3'], ['tinggi', 'SD 4–6'], ['smp', 'SMP'], ['sma', 'SMA']] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={gaya === k} onClick={() => void setOpt({ catatan_gaya: k })} className={seg(gaya === k)}>{l}</button>)}</div>
        <div className="relative flex gap-1 rounded-xl bg-slate-200/70 p-1" aria-label="Panjang catatan"><SegmentPill/>{([['lengkap', 'Lengkap'], ['ringkas', 'Ringkas']] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={panjang === k} onClick={() => void setOpt({ catatan_panjang: k })} className={seg(panjang === k)}>{l}</button>)}</div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => void saran()} className={primary}><Sparkles size={16}/>Saran dari nilai & kehadiran</button>
        <button type="button" onClick={() => void susunSemua()} className={secondary}>Susun ulang semua</button>
        <button type="button" disabled={!jadi} onClick={() => void salinSemua()} className={secondary}>Salin semua</button>
      </div>
      {nMirip > 0 && <p role="status" className="rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{nMirip} catatan hampir sama dengan siswa lain (tanda oranye). Buka <strong>Bantu susun</strong> lalu ketuk <strong>Kalimat lain</strong>, atau ubah pilihan sikapnya.</p>}
    </section>
    <p className="text-sm text-slate-500">Sakit, izin, dan alpa terisi dari Presensi semester ini. Ketik angka untuk mengganti; kosongkan untuk kembali ke rekap otomatis.</p>
    <ul className="space-y-2">{data.rows.map((r, i) => <HadirRow key={r.siswa.id} r={r} idx={i} opt={opt} mirip={mirip[i]} sem2={sem2} onSave={p => simpan(save(r.siswa.id!, p))}/>)}</ul>
  </div>
}
function HadirRow({ r, idx, opt, mirip, sem2, onSave }: { r: RaporData['rows'][number]; idx: number; opt: { kelas: string; gaya: Gaya; panjang: 'lengkap' | 'ringkas' }; mirip?: number[]; sem2: boolean; onSave: (p: any) => Promise<void> }) {
  const d = r.data
  const [v, setV] = useState({ sakit: d?.sakit?.toString() ?? '', izin: d?.izin?.toString() ?? '', alpa: d?.alpa?.toString() ?? '', catatan: d?.catatan_wali ?? '', tinggi: d?.tinggi_cm?.toString() ?? '', berat: d?.berat_kg?.toString() ?? '' })
  useEffect(() => { setV(x => ({ ...x, catatan: d?.catatan_wali ?? '' })) }, [d?.catatan_wali])
  const [open, setOpen] = useState(false)
  // Pilihan sikap langsung tampil; ketukan berikutnya memakai pilihan terbaru, bukan yang di database.
  const [meta, setMeta] = useState<CatatanMeta>(() => (d?.catatan_meta as CatatanMeta) || metaBaru())
  const terbaru = useRef(meta), antre = useRef(0)
  useEffect(() => { if (antre.current) return; terbaru.current = (d?.catatan_meta as CatatanMeta) || metaBaru(); setMeta(terbaru.current) }, [d?.catatan_meta])
  const simpanMeta = async (m: CatatanMeta, catatan: string | null) => {
    terbaru.current = m; setMeta(m); antre.current++
    try { await onSave({ catatan_meta: m, catatan_wali: catatan }) } finally { antre.current-- }
  }
  const blurNum = (k: 'sakit' | 'izin' | 'alpa', key: string) => () => { if ((d?.[k]?.toString() ?? '') !== (v as any)[key]) void onSave({ [k]: num((v as any)[key]) }) }
  const ubahMeta: UbahMeta = patch => { const m = { ...terbaru.current, ...(typeof patch === 'function' ? patch(terbaru.current) : patch), edit: false }; void simpanMeta(m, adaPilihan(m) ? susunCatatan(r.siswa.nama, m, idx, opt) : d?.catatan_wali ?? null) }
  return <li className={`${card} grid gap-3 md:grid-cols-[200px_1fr] ${mirip ? 'ring-2 ring-amber-300' : ''}`}>
    <div><p className="font-bold text-slate-900">{r.siswa.nama}</p>{mirip && <p className="mt-1 text-xs font-bold text-amber-800">Mirip no. {mirip.join(', ')}</p>}</div>
    <div className="space-y-2">
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {(['sakit', 'izin', 'alpa'] as const).map(k => <label key={k} className="text-xs font-bold capitalize text-slate-600">{k}<input type="number" min={0} value={v[k]} placeholder={String(r.hadir[k])} onChange={e => setV({ ...v, [k]: e.target.value })} onBlur={blurNum(k, k)} className="field mt-1 text-center"/></label>)}
        <label className="text-xs font-bold text-slate-600">Tinggi (cm)<input type="number" value={v.tinggi} onChange={e => setV({ ...v, tinggi: e.target.value })} onBlur={() => { if ((d?.tinggi_cm?.toString() ?? '') !== v.tinggi) void onSave({ tinggi_cm: num(v.tinggi) }) }} className="field mt-1 text-center"/></label>
        <label className="text-xs font-bold text-slate-600">Berat (kg)<input type="number" value={v.berat} onChange={e => setV({ ...v, berat: e.target.value })} onBlur={() => { if ((d?.berat_kg?.toString() ?? '') !== v.berat) void onSave({ berat_kg: num(v.berat) }) }} className="field mt-1 text-center"/></label>
      </div>
      <textarea rows={3} value={v.catatan} placeholder="Catatan wali kelas…" aria-label={`Catatan wali kelas ${r.siswa.nama}`} onChange={e => setV({ ...v, catatan: e.target.value })} onBlur={() => { if ((d?.catatan_wali ?? '') !== v.catatan) void simpanMeta({ ...terbaru.current, edit: true }, v.catatan.trim() || null) }} className="field text-sm"/>
      <div className="flex flex-wrap items-center gap-2">
        <button type="button" aria-expanded={open} onClick={() => setOpen(o => !o)} className={secondary}><Sparkles size={15}/>{open ? 'Tutup bantuan' : 'Bantu susun'}</button>
        {adaPilihan(meta) && <button type="button" onClick={() => ubahMeta({ seed: (meta.seed || 0) + 1 })} className={secondary}><RotateCcw size={15}/>Kalimat lain</button>}
        <span className="text-xs text-slate-500">{v.catatan.length} karakter{meta.edit ? ' · diubah manual' : ''}</span>
      </div>
      {open && <CatatanBantu meta={meta} gaya={opt.gaya} onChange={ubahMeta}/>}
      {sem2 && <label className="text-xs font-bold text-slate-600">Keputusan<select value={d?.keputusan || ''} onChange={e => void onSave({ keputusan: e.target.value || null })} className="field mt-1 max-w-xs"><option value="">Belum diisi</option><option value="naik">Naik kelas</option><option value="tinggal">Tinggal di kelas</option><option value="lulus">Lulus</option></select></label>}
    </div>
  </li>
}

type UbahMeta = (patch: Partial<CatatanMeta> | ((kini: CatatanMeta) => Partial<CatatanMeta>)) => void
function CatatanBantu({ meta, gaya, onChange }: { meta: CatatanMeta; gaya: Gaya; onChange: UbahMeta }) {
  const [semua, setSemua] = useState({ pos: false, neg: false })
  const [manual, setManual] = useState({ mp: meta.mp, mn: meta.mn })
  const chips = (jenis: 'pos' | 'neg') => {
    const list = jenis === 'pos' ? POS : NEG, sel = meta[jenis]
    const { urut, sembunyi: hid } = chipUntuk(jenis, gaya), ur = urut.filter(i => !hid.includes(i) || sel.includes(i))
    const tampil = ur.filter((i, p) => semua[jenis] || p < 10 || sel.includes(i)), sisa = ur.length - tampil.length
    return <div className="flex flex-wrap gap-1.5">{tampil.map(i => { const on = sel.includes(i); return <button key={i} type="button" aria-pressed={on} onClick={() => onChange(m => ({ [jenis]: m[jenis].includes(i) ? m[jenis].filter(x => x !== i) : [...m[jenis], i] }))} className={`inline-flex min-h-10 items-center gap-1 rounded-full border px-3 text-sm font-semibold ${on ? (jenis === 'pos' ? 'border-emerald-600 bg-emerald-50 text-emerald-800' : 'border-amber-600 bg-amber-50 text-amber-900') : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'}`}>{on && <Check size={14} aria-hidden="true"/>}{list[i][0]}</button> })}
      {(sisa > 0 || semua[jenis]) && <button type="button" onClick={() => setSemua(x => ({ ...x, [jenis]: !x[jenis] }))} className="min-h-10 rounded-full px-3 text-sm font-bold text-teal-800 underline underline-offset-2">{semua[jenis] ? 'Sembunyikan' : `Lihat ${sisa} pilihan lain`}</button>}</div>
  }
  const seg = (on: boolean) => `relative z-10 min-h-10 rounded-lg px-3 text-sm font-bold transition-colors ${on ? 'text-teal-700' : 'text-slate-500 hover:text-slate-800'}`
  return <div className="space-y-3 rounded-xl border border-teal-200 bg-[var(--accent-soft)] p-3">
    <div><p className="mb-1 text-xs font-bold text-slate-700">Secara umum</p><div className="relative inline-flex gap-1 rounded-xl bg-slate-200/70 p-1"><SegmentPill/>{([['sb', 'Sangat baik'], ['b', 'Baik'], ['pb', 'Perlu bimbingan']] as const).map(([k, l]) => <button key={k} type="button" aria-pressed={meta.lv === k} onClick={() => onChange({ lv: k })} className={seg(meta.lv === k)}>{l}</button>)}</div></div>
    <div><p className="mb-1 text-xs font-bold text-emerald-800">Yang sudah baik</p>{chips('pos')}</div>
    <div><p className="mb-1 text-xs font-bold text-amber-900">Yang perlu ditingkatkan</p>{chips('neg')}</div>
    <div className="grid gap-2 sm:grid-cols-2">
      <label className="text-xs font-bold text-slate-700">Kelebihan lain (pisahkan koma)<input value={manual.mp} onChange={e => setManual({ ...manual, mp: e.target.value })} onBlur={() => manual.mp !== meta.mp && onChange({ mp: manual.mp })} placeholder="mis. juara lomba mewarnai…" className="field mt-1"/></label>
      <label className="text-xs font-bold text-slate-700">Perlu ditingkatkan lainnya<input value={manual.mn} onChange={e => setManual({ ...manual, mn: e.target.value })} onBlur={() => manual.mn !== meta.mn && onChange({ mn: manual.mn })} placeholder="mis. hafalan perkalian…" className="field mt-1"/></label>
    </div>
  </div>
}

function Ekstrakurikuler({ data, kelasId, done, simpan }: { data: RaporData; kelasId: number; done: (m: string) => void; simpan: Simpan }) {
  const [nama, setNama] = useState('')
  const [ekskulId, setEkskulId] = useState<number | null>(data.ekskul[0]?.id ?? null)
  const [hapus, setHapus] = useState<RaporData['ekskul'][number] | null>(null)
  useEffect(() => { if (!data.ekskul.some(e => e.id === ekskulId)) setEkskulId(data.ekskul[0]?.id ?? null) }, [data.ekskul, ekskulId])
  const add = async () => { if (!nama.trim()) return; const id = await db.ekskul.add({ kelas_id: kelasId, nama: nama.trim(), urutan: data.ekskul.length + 1, created_at: now() }); setNama(''); setEkskulId(id); done('Ekstrakurikuler ditambahkan.') }
  const remove = async (id: number) => {
    const e = await db.ekskul.get(id); const nilai = await db.ekskul_nilai.where('[kelas_id+periode]').equals([kelasId, data.periode]).filter(n => n.ekskul_id === id).toArray()
    await db.ekskul.delete(id); await db.ekskul_nilai.bulkDelete(nilai.map(n => n.id!)); done('')
    if (e) showUndo(`Ekstrakurikuler ${e.nama} dihapus`, async () => { await db.ekskul.put(e); await db.ekskul_nilai.bulkPut(nilai); done('Dikembalikan.') })
  }
  const tulis = (siswaId: number, patch: { predikat?: string | null; deskripsi?: string | null }) => saveEkskulNilai(kelasId, data.periode, siswaId, ekskulId!, patch)
  const setNilai = (siswaId: number, patch: { predikat?: string | null; deskripsi?: string | null }) => simpan(tulis(siswaId, patch))
  const eks = data.ekskul.find(e => e.id === ekskulId)
  const tingkat = Number(data.kelas.tingkat) || 3
  const auto = (siswaNama: string, idx: number, pred: string) => deskripsiEkskul(eks?.nama || '', pred, siswaNama, idx, tingkat)
  // Pilih predikat: keterangan terisi otomatis bila masih kosong atau masih teks otomatis sebelumnya.
  const pilihPredikat = async (r: RaporData['rows'][number], idx: number, n: any, pred: string) => {
    const lama = n?.deskripsi || '', otomatisLama = n?.predikat ? auto(r.siswa.nama, idx, n.predikat) : ''
    const patch: any = { predikat: pred || null }
    if (pred && (!lama || lama === otomatisLama)) patch.deskripsi = auto(r.siswa.nama, idx, pred)
    await setNilai(r.siswa.id!, patch)
  }
  const isiSemua = async () => {
    let c = 0
    for (const [idx, r] of data.rows.entries()) {
      const n = data.ekskulNilai.find(x => x.siswa_id === r.siswa.id && x.ekskul_id === ekskulId)
      if (n?.predikat && !n.deskripsi) { await tulis(r.siswa.id!, { deskripsi: auto(r.siswa.nama, idx, n.predikat) }); c++ }
    }
    done(c ? `${c} keterangan disusun otomatis.` : 'Semua siswa yang ikut sudah punya keterangan.')
  }
  return <div className="space-y-3">
    <datalist id="daftar-ekskul">{EKSKUL_LIST.map(e => <option key={e.key} value={e.nama}/>)}</datalist>
    <section className={`${card} flex flex-wrap items-end gap-2`}>
      <label className={`${label} min-w-0 flex-1`}>Tambah ekstrakurikuler<input list="daftar-ekskul" value={nama} placeholder="Pramuka" onChange={e => setNama(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') void add() }} className="field mt-1.5"/></label>
      <button type="button" onClick={() => void add()} className={primary}><Plus size={16}/>Tambah</button>
    </section>
    {!!data.ekskul.length && <div className="flex flex-wrap items-center gap-2"><span className="text-sm font-bold text-slate-700">Ekstrakurikuler:</span>{data.ekskul.map(e => <span key={e.id} className="inline-flex items-center gap-1"><button type="button" aria-pressed={e.id === ekskulId} onClick={() => setEkskulId(e.id!)} className={`min-h-11 rounded-xl border px-3 text-left text-sm font-bold ${e.id === ekskulId ? 'border-teal-600 bg-teal-50 text-teal-800' : 'border-slate-200 bg-white text-slate-700'}`}>{e.nama}</button><button type="button" aria-label={`Hapus ${e.nama}`} onClick={() => setHapus(e)} className="grid size-11 place-items-center rounded-xl text-slate-500 hover:bg-red-50 hover:text-red-700"><Trash2 size={16}/></button></span>)}</div>}
    <ConfirmDialog open={!!hapus} title="Hapus ekstrakurikuler?" message={hapus ? `Ekstrakurikuler "${hapus.nama}" beserta nilai ${data.ekskulNilai.filter(n => n.ekskul_id === hapus.id).length} siswa akan dihapus.` : ''} onCancel={() => setHapus(null)} onConfirm={() => { const h = hapus!; setHapus(null); void remove(h.id!) }}/>
    {ekskulId && <div className="flex flex-wrap items-center gap-2"><p className="min-w-0 flex-1 text-sm text-slate-600">Pilih predikat, keterangan tersusun otomatis dan tetap bisa diubah.</p><button type="button" onClick={() => void isiSemua()} className={secondary}><Sparkles size={16}/>Isi keterangan yang kosong</button></div>}
    {ekskulId && <ul className="space-y-2">{data.rows.map((r, idx) => { const n = data.ekskulNilai.find(x => x.siswa_id === r.siswa.id && x.ekskul_id === ekskulId); return <li key={`${r.siswa.id}-${ekskulId}`} className={`${card} grid gap-2 md:grid-cols-[200px_120px_1fr]`}>
      <p className="font-bold text-slate-900">{r.siswa.nama}</p>
      <select aria-label={`Predikat ${r.siswa.nama}`} value={n?.predikat || ''} onChange={e => void pilihPredikat(r, idx, n, e.target.value)} className="field"><option value="">Tidak ikut</option>{['A', 'B', 'C', 'D'].map(p => <option key={p}>{p}</option>)}</select>
      <textarea key={n?.deskripsi || ''} rows={2} aria-label={`Keterangan ${r.siswa.nama}`} defaultValue={n?.deskripsi || ''} placeholder="Pilih predikat untuk mengisi otomatis" onBlur={e => { if ((n?.deskripsi || '') !== e.target.value) void setNilai(r.siswa.id!, { deskripsi: e.target.value.trim() || null }) }} className="field"/>
    </li> })}</ul>}
  </div>
}

const CAPAIAN_URUT: CapaianKokurikuler[] = ['mahir', 'cakap', 'berkembang', 'mulai']
function AspekInput({ label: lb, value, placeholder, onSave }: { label: string; value: string; placeholder: string; onSave: (v: string) => Promise<void> }) {
  const [v, setV] = useState(value)
  useEffect(() => setV(value), [value])
  return <label className="block text-xs font-bold text-slate-600">{lb}<textarea rows={2} value={v} placeholder={placeholder} onChange={e => setV(e.target.value)} onBlur={() => { if (v !== value) void onSave(v) }} className="field mt-1 text-sm font-normal"/></label>
}
function KokParagraf({ data, kelasId, done, simpan }: { data: RaporData; kelasId: number; done: (m: string) => void; simpan: Simpan }) {
  const subjek = data.setting.kok_subjek || 'Siswa'
  const teks = (r: RaporData['rows'][number]) => r.data?.kokurikuler_teks?.trim() || kokurikulerOtomatis(data, r.siswa.id!)
  const salin = async () => { try { await navigator.clipboard.writeText(data.rows.map(teks).join('\n')); done('Deskripsi kokurikuler disalin, satu baris per siswa. Tempel di e-Rapor.') } catch { done('Gagal menyalin.') } }
  const seg = (on: boolean) => `relative z-10 min-h-10 rounded-lg px-3 text-sm font-bold transition-colors ${on ? 'text-teal-700' : 'text-slate-500 hover:text-slate-800'}`
  return <section className={`${card} space-y-3`}>
    <div className="flex flex-wrap items-center justify-between gap-2"><h3 className="font-extrabold text-slate-900">Deskripsi kokurikuler di rapor</h3>
      <div className="flex flex-wrap gap-2"><div className="relative flex gap-1 rounded-xl bg-slate-200/70 p-1" aria-label="Kata pembuka"><SegmentPill/>{(['Siswa', 'Ananda'] as const).map(k => <button key={k} type="button" aria-pressed={subjek === k} onClick={async () => { await saveRaporSetting(kelasId, { ...data.setting, kok_subjek: k }); done('') }} className={seg(subjek === k)}>{k}</button>)}</div>
        <button type="button" onClick={() => void salin()} className={secondary}>Salin semua</button></div></div>
    <p className="text-sm text-slate-600">Tersusun otomatis dari semua kegiatan kokurikuler semester ini. Ubah bila perlu; kosongkan untuk kembali ke otomatis.</p>
    <ul className="space-y-2">{data.rows.map(r => <KokRow key={r.siswa.id} nama={r.siswa.nama} auto={kokurikulerOtomatis(data, r.siswa.id!)} manual={r.data?.kokurikuler_teks || ''} onSave={v => simpan(saveRaporSiswa(kelasId, data.periode, r.siswa.id!, { kokurikuler_teks: v.trim() || null }))}/>)}</ul>
  </section>
}
function KokRow({ nama, auto, manual, onSave }: { nama: string; auto: string; manual: string; onSave: (v: string) => Promise<void> }) {
  const [v, setV] = useState(manual)
  useEffect(() => setV(manual), [manual])
  return <li><label className="block text-sm font-bold text-slate-800">{nama}{manual && <span className="ml-2 text-xs font-semibold text-amber-800">diubah manual</span>}<textarea rows={3} value={v || ''} placeholder={auto || 'Belum ada nilai kokurikuler.'} onChange={e => setV(e.target.value)} onBlur={() => { if (v !== manual) void onSave(v) }} className="field mt-1 text-sm font-normal"/></label></li>
}

function Kokurikuler({ data, kelasId, done, simpan }: { data: RaporData; kelasId: number; done: (m: string) => void; simpan: Simpan }) {
  const empty = { tema: '', nama: '', tujuan: '', dimensi: [] as { kode: string; subdimensi: string[] }[] }
  const [form, setForm] = useState(empty)
  const [kegId, setKegId] = useState<number | null>(data.kegiatan[0]?.id ?? null)
  const [hapus, setHapus] = useState<RaporData['kegiatan'][number] | null>(null)
  const [formOpen, setFormOpen] = useState(false)
  const keg = data.kegiatan.find(k => k.id === kegId)
  const toggleSub = (kode: string, sub: string) => setForm(f => {
    const d = f.dimensi.find(x => x.kode === kode)
    const subs = d ? (d.subdimensi.includes(sub) ? d.subdimensi.filter(s => s !== sub) : [...d.subdimensi, sub]) : [sub]
    const rest = f.dimensi.filter(x => x.kode !== kode)
    return { ...f, dimensi: subs.length ? [...rest, { kode, subdimensi: subs }] : rest }
  })
  const add = async () => {
    if (!form.nama.trim() || !form.dimensi.length) return
    const id = await db.kokurikuler_kegiatan.add({ kelas_id: kelasId, periode: data.periode, tema: form.tema.trim(), nama: form.nama.trim(), tujuan: form.tujuan.trim(), dimensi: form.dimensi, created_at: now(), updated_at: now() })
    setForm(empty); setKegId(id); setFormOpen(false); done('Kegiatan kokurikuler ditambahkan.')
  }
  const remove = async (id: number) => {
    const k = await db.kokurikuler_kegiatan.get(id); const nilai = await db.kokurikuler_nilai.where('kegiatan_id').equals(id).toArray()
    await db.kokurikuler_kegiatan.delete(id); await db.kokurikuler_nilai.bulkDelete(nilai.map(n => n.id!)); setKegId(null); done('')
    if (k) showUndo(`Kegiatan ${k.nama} dihapus`, async () => { await db.kokurikuler_kegiatan.put(k); await db.kokurikuler_nilai.bulkPut(nilai); setKegId(id); done('Dikembalikan.') })
  }
  const tulis = (siswaId: number, kode: string, sub: string, capaian: string) => saveKokNilai(kelasId, data.periode, siswaId, kegId!, kode, sub, capaian)
  const setCapaian = (siswaId: number, kode: string, sub: string, capaian: string) => simpan(tulis(siswaId, kode, sub, capaian))
  const pairs = keg ? keg.dimensi.flatMap(d => d.subdimensi.map(s => ({ kode: d.kode, sub: s }))) : []
  return <div className="space-y-3">
    {!formOpen && data.kegiatan.length > 0 ? <button type="button" onClick={() => setFormOpen(true)} className={secondary}><Plus size={16}/>Tambah kegiatan</button> : <section className={card}><h3 className="font-extrabold text-slate-900">Tambah kegiatan</h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className={label}>Tema<input list="tema-kokurikuler" value={form.tema} placeholder="Pilih atau ketik tema" onChange={e => { const t = TEMA_KOKURIKULER.find(x => x.n === e.target.value); setForm({ ...form, tema: e.target.value, ...(t && !form.tujuan ? { tujuan: t.v.charAt(0).toUpperCase() + t.v.slice(1) } : {}) }) }} className="field mt-1.5"/><datalist id="tema-kokurikuler">{TEMA_KOKURIKULER.map(t => <option key={t.n} value={t.n}/>)}</datalist></label>
        <label className={label}>Nama kegiatan<input value={form.nama} placeholder="Gerakan 7 Kebiasaan Anak Indonesia Hebat" onChange={e => setForm({ ...form, nama: e.target.value })} className="field mt-1.5"/></label>
        <label className={`${label} sm:col-span-2`}>Tujuan singkat (dipakai di deskripsi)<input value={form.tujuan} placeholder="Memahami manfaat berolahraga" onChange={e => setForm({ ...form, tujuan: e.target.value })} className="field mt-1.5"/></label>
      </div>
      <fieldset className="mt-3"><legend className={label}>Dimensi profil lulusan yang dinilai</legend><div className="mt-2 grid gap-2 sm:grid-cols-2">{DPL.map(d => <div key={d.kode} className="rounded-xl border border-slate-200 p-2.5"><p className="text-sm font-bold capitalize text-slate-800">{d.nama}</p>{d.sub.map(s => <label key={s} className="mt-1 flex min-h-9 items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={!!form.dimensi.find(x => x.kode === d.kode)?.subdimensi.includes(s)} onChange={() => toggleSub(d.kode, s)} className="size-5 accent-teal-700"/>{s}</label>)}</div>)}</div></fieldset>
      <button type="button" disabled={!form.nama.trim() || !form.dimensi.length} onClick={() => void add()} className={`${primary} mt-3`}><Plus size={16}/>Tambah kegiatan</button>
    </section>}
    {!!data.kegiatan.length && <div className="flex flex-wrap items-center gap-2"><span className="text-sm font-bold text-slate-700">Kegiatan:</span>{data.kegiatan.map(k => <span key={k.id} className="inline-flex items-center gap-1"><button type="button" aria-pressed={k.id === kegId} onClick={() => setKegId(k.id!)} className={`min-h-11 rounded-xl border px-3 text-left text-sm font-bold ${k.id === kegId ? 'border-teal-600 bg-teal-50 text-teal-800' : 'border-slate-200 bg-white text-slate-700'}`}>{k.nama}</button><button type="button" aria-label={`Hapus ${k.nama}`} onClick={() => setHapus(k)} className="grid size-11 place-items-center rounded-xl text-slate-500 hover:bg-red-50 hover:text-red-700"><Trash2 size={16}/></button></span>)}</div>}
    <ConfirmDialog open={!!hapus} title="Hapus kegiatan kokurikuler?" message={hapus ? `Kegiatan "${hapus.nama}" beserta nilai ${data.kokNilai.filter(n => n.kegiatan_id === hapus.id).length} isian siswa akan dihapus.` : ''} onCancel={() => setHapus(null)} onConfirm={() => { const h = hapus!; setHapus(null); void remove(h.id!) }}/>
    {keg && <section className={`${card} space-y-2`}><h3 className="font-extrabold text-slate-900">Deskripsi tiap aspek</h3>
      <p className="text-sm text-slate-600">Tulis sekali untuk kegiatan ini. Kalimat rapor tiap siswa jadi: "{data.setting.kok_subjek || 'Siswa'} <em>baik</em> dalam [deskripsi aspek], …".</p>
      {pairs.map(p => <AspekInput key={p.kode + p.sub} label={p.sub} value={keg.aspek_deskripsi?.[aspekKey(p.kode, p.sub)] || ''} placeholder={deskripsiAspek(p.sub, keg.tujuan)} onSave={async v => { await db.kokurikuler_kegiatan.update(keg.id!, { aspek_deskripsi: { ...(keg.aspek_deskripsi || {}), [aspekKey(p.kode, p.sub)]: v.trim() }, updated_at: now() }); done('Tersimpan.') }}/>)}
    </section>}
    {keg && <div className="hidden overflow-x-auto rounded-2xl border border-slate-200 bg-white sm:block" tabIndex={0} role="region" aria-label="Penilaian kokurikuler"><table className="w-full min-w-[640px] text-sm"><thead className="bg-slate-50 text-left"><tr><th className="sticky left-0 bg-slate-50 px-3 py-2">Siswa</th>{pairs.map(p => <th key={p.kode + p.sub} className="px-2 py-2 align-top text-xs font-bold text-slate-600"><span className="block">{p.sub}</span><select aria-label={`Isi semua ${p.sub}`} value="" onChange={async e => { const v = e.target.value; if (!v) return; for (const r of data.rows) await tulis(r.siswa.id!, p.kode, p.sub, v); done(`Semua siswa diisi ${LABEL_KOK[v as CapaianKokurikuler].toLowerCase()} untuk ${p.sub}.`) }} className="field mt-1 min-h-10 py-1 text-xs"><option value="">Isi semua…</option>{CAPAIAN_URUT.map(c => <option key={c} value={c}>{LABEL_KOK[c]}</option>)}</select></th>)}</tr></thead>
      <tbody>{data.rows.map(r => <tr key={r.siswa.id} className="border-t border-slate-100"><td className="sticky left-0 bg-white px-3 py-1.5 font-semibold">{r.siswa.nama}</td>{pairs.map(p => { const n = data.kokNilai.find(x => x.siswa_id === r.siswa.id && x.kegiatan_id === kegId && x.dimensi === p.kode && x.subdimensi === p.sub); return <td key={p.kode + p.sub} className="px-2 py-1.5"><select aria-label={`${p.sub} ${r.siswa.nama}`} value={n?.capaian || ''} onChange={e => void setCapaian(r.siswa.id!, p.kode, p.sub, e.target.value)} className="field min-h-11 py-1 text-sm"><option value="">Pilih nilai</option>{CAPAIAN_URUT.map(c => <option key={c} value={c}>{LABEL_KOK[c]}</option>)}</select></td> })}</tr>)}</tbody></table></div>}
    {keg && <div className="space-y-2 sm:hidden">
      <section className={`${card} space-y-2`}><h3 className="text-sm font-extrabold text-slate-900">Isi semua siswa sekaligus</h3>{pairs.map(p => <label key={p.kode + p.sub} className="block text-xs font-bold text-slate-600">{p.sub}<select value="" onChange={async e => { const v = e.target.value; if (!v) return; for (const r of data.rows) await tulis(r.siswa.id!, p.kode, p.sub, v); done(`Semua siswa diisi ${LABEL_KOK[v as CapaianKokurikuler].toLowerCase()} untuk ${p.sub}.`) }} className="field mt-1 min-h-11 text-sm"><option value="">Pilih nilai untuk semua…</option>{CAPAIAN_URUT.map(c => <option key={c} value={c}>{LABEL_KOK[c]}</option>)}</select></label>)}</section>
      {data.rows.map(r => <section key={r.siswa.id} className={`${card} space-y-2`}><h4 className="font-bold text-slate-900">{r.siswa.nama}</h4>{pairs.map(p => { const n = data.kokNilai.find(x => x.siswa_id === r.siswa.id && x.kegiatan_id === kegId && x.dimensi === p.kode && x.subdimensi === p.sub); return <label key={p.kode + p.sub} className="block text-xs font-bold text-slate-600">{p.sub}<select value={n?.capaian || ''} onChange={e => void setCapaian(r.siswa.id!, p.kode, p.sub, e.target.value)} className="field mt-1 min-h-11 text-sm"><option value="">Pilih nilai</option>{CAPAIAN_URUT.map(c => <option key={c} value={c}>{LABEL_KOK[c]}</option>)}</select></label> })}</section>)}
    </div>}
    {!!data.kegiatan.length && <KokParagraf data={data} kelasId={kelasId} done={done} simpan={simpan}/>}
  </div>
}

