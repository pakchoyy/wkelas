import { amanBerkas, labelKelas } from '../../../../shared/format'
import { unduhBlob } from '../../../../lib/unduh'
import { bacaExcel, pesanGagalBaca, unduhExcel, type LembarExcel } from '../../../lib/spreadsheet'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import EmptyState from '../../../components/EmptyState'
import { Link } from 'react-router-dom'
import { createPortal } from 'react-dom'
import Modal from '../../../components/Modal'
import { ArrowLeft, ArrowRight, Check, ChevronDown, ClipboardCopy, Download, FileSpreadsheet, Plus, Sparkles, TrendingUp, Upload } from 'lucide-react'
import { useAppStore } from '../../../stores/appStore'
import { loadKatrol, saveKatrolState, simpanPredikat, saveNilai, tambahKolomHarian, pastikanUjian, pakaiSebagaiNilaiRapor, type KatrolData, type KatrolState } from '../../../../lib/katrol-storage'
import { KOMPONEN, analisis, bulatkanBobot, cfgMapel, hitungMapel, totalBobot, angka, type KatrolCfg, type Komponen, type Metode, type ModeKatrol, type SiswaInput } from '../../../../shared/katrol-rapor'
import { ListSkeleton } from '../../../components/PageSkeleton'
import ScrollHint from '../../../components/ScrollHint'

const LANGKAH = [
  { judul: 'Kelas', petunjuk: 'Atur batas tuntas (KKTP) dan batas predikat. Kelas dan semester mengikuti kelas aktif.' },
  { judul: 'Bobot', petunjuk: 'Pilih nilai apa saja yang dihitung untuk rapor dan berapa persen masing-masing.' },
  { judul: 'Katrol', petunjuk: 'Tentukan apakah nilai perlu dinaikkan, dan dengan cara apa.' },
  { judul: 'Isi nilai', petunjuk: 'Nilai harian, ASTS, dan ASAS diambil dari Penilaian. Ubah di sini juga tersimpan ke Penilaian. Isi sikap dan keaktifan bila dipakai.' },
  { judul: 'Hasil', petunjuk: 'Periksa leger, peringkat, dan siswa yang perlu pendampingan. Pakai hasilnya untuk e-Rapor atau unduh Excel.' },
]
const fmt = (x: number | null | undefined) => x === null || x === undefined ? '-' : String(Math.round(x * 10) / 10).replace('.', ',')
const card = 'rounded-2xl border border-slate-200 bg-white p-4'
const lbl = 'text-sm font-bold text-slate-700'

export default function Katrol() {
  const kelasId = useAppStore(s => s.kelasAktifId) || 1
  return <KatrolKelas key={kelasId} kelasId={kelasId}/>
}

function KatrolKelas({ kelasId }: { kelasId: number }) {
  const [data, setData] = useState<KatrolData | null>(null)
  const [st, setSt] = useState<KatrolState | null>(null)
  const [error, setError] = useState('')
  const [savedAt, setSavedAt] = useState('')
  const [info, setInfo] = useState('')
  // Bar tombol menempel tepat di atas navigasi bawah (tingginya beda per HP).
  const [navH, setNavH] = useState(0)
  useEffect(() => {
    const nav = document.querySelector<HTMLElement>('.mobile-navigation')
    const measure = () => setNavH(nav && nav.offsetParent !== null ? nav.offsetHeight : 0)
    measure(); window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [])
  const reload = useCallback(async (keepState = true) => {
    try { const d = await loadKatrol(kelasId); setData(d); if (!keepState) setSt(d.state) } catch (e) { setError(e instanceof Error ? e.message : 'Data belum bisa dimuat.') }
  }, [kelasId])
  useEffect(() => { void reload(false) }, [reload])
  // Simpan otomatis setiap ada perubahan pengaturan, sikap, atau keaktifan.
  const first = useRef(true)
  useEffect(() => {
    if (!st || !data) return
    if (first.current) { first.current = false; return }
    const t = setTimeout(() => { void saveKatrolState(kelasId, data.periode, st).then(at => setSavedAt(at)); void simpanPredikat(kelasId, st.cfg.kktp, st.cfg.predikat) }, 500)
    return () => clearTimeout(t)
  }, [st])
  useEffect(() => { if (!info) return; const t = setTimeout(() => setInfo(''), 4000); return () => clearTimeout(t) }, [info])

  const cfg = st?.cfg
  const setCfg = (patch: Partial<KatrolCfg>) => setSt(s => s && ({ ...s, cfg: { ...s.cfg, ...patch } }))
  const go = (n: number) => { setSt(s => s && ({ ...s, step: n })); document.getElementById('main-content')?.scrollTo({ top: 0 }) }

  const inputs = useMemo(() => {
    if (!data || !st) return new Map<number, SiswaInput[]>()
    const m = new Map<number, SiswaInput[]>()
    for (const mk of data.mapel) {
      const v = (sid: number, kid?: number) => kid ? data.values[`${sid}-${kid}`] ?? null : null
      m.set(mk.mapel.id!, data.siswa.map(s => ({
        harian: mk.harian.map(k => v(s.id!, k.id)), formatif: mk.formatif.map(k => v(s.id!, k.id)),
        asts: v(s.id!, mk.uts?.id), asas: v(s.id!, mk.uas?.id),
        s: data.hadir[s.id!]?.s ?? null, i: data.hadir[s.id!]?.i ?? null, a: data.hadir[s.id!]?.a ?? null,
        sikap: st.sikap[s.id!] || null, aktif: st.aktif[`${s.id}-${mk.mapel.id}`] || null,
      })))
    }
    return m
  }, [data, st])
  const hasil = useMemo(() => {
    const m = new Map<number, ReturnType<typeof hitungMapel>>()
    if (!cfg) return m
    for (const [id, rows] of inputs) m.set(id, hitungMapel(rows, cfgMapel(cfg, id)))
    return m
  }, [inputs, cfg])
  const adaNilai = [...hasil.values()].some(h => h.rows.some(r => r.final !== null))

  if (error) return <p role="alert" className="text-sm text-red-700">{error}</p>
  if (!data || !st || !cfg) return <ListSkeleton label="Memuat katrol nilai…"/>
  const step = Math.min(5, Math.max(1, st.step || 1))
  const L = LANGKAH[step - 1]
  const lanjutLabel = step === 4 ? 'Lanjut: lihat hasil' : step < 5 ? `Lanjut: ${LANGKAH[step].judul.toLowerCase()}` : 'Unduh Excel'
  const [ta, sem] = data.periode.split(':')

  return <div className="mx-auto max-w-6xl space-y-4 pb-40 lg:pb-24">
    <div><div className="flex items-center gap-2"><TrendingUp size={21} className="text-teal-700"/><h1 className="text-xl font-extrabold text-slate-900">Katrol nilai rapor</h1></div>
      <p className="mt-1 text-sm text-slate-500">{labelKelas(data.kelas.nama_kelas)} · {ta} · Semester {sem}. {savedAt ? `Tersimpan otomatis di perangkat ini, ${new Date(savedAt).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' }).replace(':', '.')}.` : 'Perubahan tersimpan otomatis.'}</p></div>

    <ol aria-label="Langkah" className="flex items-center">{LANGKAH.map((x, i) => { const n = i + 1, done = n < step, cur = n === step; return <li key={x.judul} className="flex flex-1 items-center last:flex-none">
      <button type="button" onClick={() => (n < 5 || adaNilai) && go(n)} aria-current={cur ? 'step' : undefined} aria-label={`Langkah ${n}: ${x.judul}${done ? ' (selesai)' : ''}`} className="flex min-h-11 flex-col items-center gap-0.5">
        <span className={`grid size-8 place-items-center rounded-full text-sm font-extrabold ${done ? 'bg-emerald-600 text-white' : cur ? 'bg-teal-700 text-white ring-4 ring-teal-100' : 'bg-slate-200 text-slate-600'}`}>{done ? <Check size={16}/> : n}</span>
        <span className={`text-xs font-semibold ${cur ? 'text-teal-800' : 'text-slate-500'}`}>{x.judul}</span>
      </button>
      {n < 5 && <span aria-hidden="true" className={`mx-1 mb-4 h-0.5 flex-1 rounded ${done ? 'bg-emerald-500' : 'bg-slate-200'}`}/>}
    </li> })}</ol>

    <div className="rounded-2xl border border-teal-200 bg-[var(--accent-soft)] p-3.5"><p className="text-xs font-bold text-teal-800">Langkah {step} dari 5</p><h2 className="font-extrabold text-slate-900">{L.judul}</h2><p className="mt-0.5 text-sm text-slate-700">{L.petunjuk}</p></div>
    {info && <p role="status" className="rounded-xl bg-emerald-50 p-3 text-sm font-semibold text-emerald-800">{info}</p>}

    {step === 1 && <Langkah1 cfg={cfg} setCfg={setCfg}/>}
    {step === 2 && <Langkah2 cfg={cfg} setCfg={setCfg} set={c => setSt(s => s && ({ ...s, cfg: c }))}/>}
    {step === 3 && <Langkah3 cfg={cfg} setCfg={setCfg} hari={data.hari}/>}
    {step === 4 && <Langkah4 data={data} st={st} setSt={setSt} hasil={hasil} cfg={cfg} reload={reload} info={setInfo}/>}
    {step === 5 && <Langkah5 data={data} hasil={hasil} cfg={cfg} kelasId={kelasId} info={setInfo}/>}

    {createPortal(
    <div style={{ bottom: navH }} className="katrol-footer fixed inset-x-0 z-40 border-t border-slate-200 bg-[var(--card-bg,#fff)] px-3 py-2.5 lg:left-64">
      <div className="mx-auto flex max-w-6xl gap-2">
        <button type="button" disabled={step === 1} onClick={() => go(step - 1)} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-200 px-4 text-sm font-bold text-slate-700 disabled:opacity-40"><ArrowLeft size={16}/>Kembali</button>
        <button type="button" onClick={() => { if (step === 5) { void exportExcel(data, hasil, cfg); return } if (step === 4 && !adaNilai) { setInfo('Belum ada nilai. Isi minimal satu nilai dulu.'); return } go(step + 1) }} className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 rounded-xl bg-teal-700 px-4 text-sm font-bold text-white hover:bg-teal-800">{step === 5 ? <Download size={16}/> : null}{lanjutLabel}{step < 5 ? <ArrowRight size={16}/> : null}</button>
      </div>
    </div>
    , document.body)}
  </div>
}

function Num({ label, value, onChange, min = 0, max = 100, suffix }: { label: string; value: number; onChange: (n: number) => void; min?: number; max?: number; suffix?: string }) {
  return <label className={lbl}>{label}<span className="mt-1.5 flex items-center gap-1.5"><input type="number" inputMode="decimal" min={min} max={max} value={Number.isFinite(value) ? value : ''} onChange={e => onChange(Number(e.target.value))} className="field tabular"/>{suffix && <span className="text-sm text-slate-500">{suffix}</span>}</span></label>
}

function Langkah1({ cfg, setCfg }: { cfg: KatrolCfg; setCfg: (p: Partial<KatrolCfg>) => void }) {
  return <section className={`${card} space-y-4`}>
    <div className="max-w-xs"><Num label="Batas tuntas (KKTP)" value={cfg.kktp} onChange={kktp => setCfg({ kktp })}/><p className="mt-1 text-xs text-slate-500">Nilai di bawah ini ditandai "Perlu bimbingan".</p></div>
    <fieldset><legend className={lbl}>Batas predikat (nilai minimal)</legend><div className="mt-1.5 grid grid-cols-3 gap-2">
      {(['A', 'B', 'C'] as const).map(k => <Num key={k} label={`${k} · ${({ A: 'Sangat baik', B: 'Baik', C: 'Cukup' } as const)[k]}`} value={cfg.predikat[k]} onChange={n => setCfg({ predikat: { ...cfg.predikat, [k]: n } })}/>)}
    </div><p className="mt-1 text-xs text-slate-500">Di bawah C = D · Perlu bimbingan. Sama dengan pengaturan di e-Rapor → Persiapan.</p>{!(cfg.predikat.A > cfg.predikat.B && cfg.predikat.B > cfg.predikat.C) && <p role="alert" className="mt-1 text-xs font-bold text-red-700">Batas harus urut: A lebih besar dari B, B lebih besar dari C.</p>}</fieldset>
  </section>
}

function Langkah2({ cfg, setCfg, set }: { cfg: KatrolCfg; setCfg: (p: Partial<KatrolCfg>) => void; set: (c: KatrolCfg) => void }) {
  const tot = totalBobot(cfg), ok = Math.abs(tot - 100) < 0.001
  return <section className={`${card} space-y-3`}>
    <h3 className="font-extrabold text-slate-900">Nilai apa saja yang dipakai?</h3>
    <ul className="divide-y divide-slate-100">{KOMPONEN.map(([k, n]) => <li key={k} className={`flex items-center gap-3 py-1.5 ${cfg.pakai[k] ? "" : "opacity-80"}`}>
      <label className="flex min-h-11 flex-1 items-center gap-3 text-sm font-semibold text-slate-800"><input type="checkbox" checked={cfg.pakai[k]} onChange={e => setCfg({ pakai: { ...cfg.pakai, [k]: e.target.checked } })} className="size-5 accent-teal-700"/>{n}</label>
      <span className="flex items-center gap-1"><input type="number" min={0} max={100} aria-label={`Bobot ${n}`} disabled={!cfg.pakai[k]} value={cfg.bobotPersen[k]} onChange={e => setCfg({ bobotPersen: { ...cfg.bobotPersen, [k as Komponen]: Number(e.target.value) } })} className="field tabular w-20 text-center"/><span className="text-sm text-slate-500">%</span></span>
    </li>)}</ul>
    <div className={`flex flex-wrap items-center justify-between gap-2 rounded-xl p-3 text-sm font-semibold ${ok ? 'bg-emerald-50 text-emerald-800' : 'bg-amber-50 text-amber-900'}`}><span className="tabular">{ok ? 'Total bobot 100%. Pas.' : `Total bobot ${tot}% (${tot > 100 ? `lebih ${tot - 100}` : `kurang ${100 - tot}`}%).`}</span>{!ok && <button type="button" onClick={() => set(bulatkanBobot(cfg))} className="min-h-11 rounded-xl bg-white px-3 font-bold text-teal-800 ring-1 ring-teal-200">Bulatkan total jadi 100%</button>}</div>
    <label className="flex min-h-11 items-start gap-3 text-sm text-slate-700"><input type="checkbox" checked={cfg.normal} onChange={e => setCfg({ normal: e.target.checked })} className="mt-0.5 size-5 accent-teal-700"/>Kalau ada nilai kosong, bobotnya dibagi ke nilai lain supaya tidak anjlok.</label>
  </section>
}

const MODES: { v: ModeKatrol; judul: string; isi: string }[] = [
  { v: 'A', judul: 'Tidak dikatrol', isi: 'Nilai rapor dihitung apa adanya dari bobot.' },
  { v: 'B', judul: 'Katrol nilai ujian saja', isi: 'ASTS dan ASAS dinaikkan dulu, lalu digabung dengan nilai lain.' },
  { v: 'C', judul: 'Katrol nilai rapor', isi: 'Nilai akhir yang dinaikkan. Paling sering dipakai.' },
]
const METODE: { v: Metode; judul: string; isi: string; contoh: string }[] = [
  { v: 'minmax', judul: 'Atur terendah & tertinggi', isi: 'Nilai terendah dan tertinggi di kelas dipetakan ke rentang yang Anda pilih.', contoh: 'Contoh 50, 70, 90 → 75, 85, 95' },
  { v: 'tambah', judul: 'Tambah poin', isi: 'Semua nilai ditambah angka yang sama, maksimal 100.', contoh: 'Tambah 5: 50, 70, 90 → 55, 75, 95' },
  { v: 'kktp', judul: 'Naikkan ke KKTP', isi: 'Hanya nilai di bawah KKTP yang dinaikkan tepat ke KKTP.', contoh: 'KKTP 75: 50, 70, 90 → 75, 75, 90' },
  { v: 'akar', judul: 'Rumus akar', isi: 'Akar nilai dikali 10. Nilai rendah naik lebih banyak.', contoh: '50, 70, 90 → 70,7, 83,7, 94,9' },
]
function Langkah3({ cfg, setCfg, hari }: { cfg: KatrolCfg; setCfg: (p: Partial<KatrolCfg>) => void; hari: number }) {
  return <div className="space-y-3">
    <section className={card}><h3 className="mb-2 font-extrabold text-slate-900">Mau dikatrol?</h3>
      <div role="radiogroup" aria-label="Pilihan katrol" className="grid gap-2 sm:grid-cols-3">{MODES.map(m => <button key={m.v} type="button" role="radio" aria-checked={cfg.mode === m.v} onClick={() => setCfg({ mode: m.v })} className={`rounded-xl border-2 p-3 text-left ${cfg.mode === m.v ? 'border-teal-600 bg-[var(--accent-soft)]' : 'border-slate-200 hover:border-slate-300'}`}><span className="font-bold text-slate-900">{m.v}. {m.judul}</span><span className="mt-0.5 block text-sm text-slate-600">{m.isi}</span></button>)}</div>
    </section>
    {cfg.mode !== 'A' && <section className={`${card} space-y-3`}><h3 className="font-extrabold text-slate-900">Cara menaikkan nilai</h3>
      <div role="radiogroup" aria-label="Cara menaikkan nilai" className="grid gap-2 sm:grid-cols-2">{METODE.map(m => <button key={m.v} type="button" role="radio" aria-checked={cfg.metode === m.v} onClick={() => setCfg({ metode: m.v })} className={`rounded-xl border-2 p-3 text-left ${cfg.metode === m.v ? 'border-teal-600 bg-[var(--accent-soft)]' : 'border-slate-200 hover:border-slate-300'}`}><span className="font-bold text-slate-900">{m.judul}</span><span className="mt-0.5 block text-sm text-slate-600">{m.isi}</span><span className="mt-1 block text-xs font-semibold text-teal-800">{m.contoh}</span></button>)}</div>
      {cfg.metode === 'minmax' && <div className="grid max-w-sm grid-cols-2 gap-2"><Num label="Terendah jadi" value={cfg.hmin} onChange={hmin => setCfg({ hmin })}/><Num label="Tertinggi jadi" value={cfg.hmax} onChange={hmax => setCfg({ hmax })}/></div>}
      {cfg.metode === 'tambah' && <div className="max-w-[10rem]"><Num label="Tambah berapa poin" value={cfg.poin} onChange={poin => setCfg({ poin })}/></div>}
      {cfg.metode === 'kktp' && <p className="text-sm text-slate-600">KKTP saat ini: <strong className="tabular">{cfg.kktp}</strong> (ubah di langkah 1).</p>}
      <label className="flex min-h-11 items-center gap-3 text-sm font-semibold text-slate-700"><input type="checkbox" checked={cfg.jagaTurun} onChange={e => setCfg({ jagaTurun: e.target.checked })} className="size-5 accent-teal-700"/>Nilai siswa tidak boleh turun</label>
    </section>}
    <details className={`${card} group`}><summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden"><Sparkles size={18} aria-hidden="true" className="shrink-0 text-teal-700"/><span className="flex-1"><span className="block font-extrabold text-slate-900">Pengaturan lanjutan</span><span className="block text-xs text-slate-500">Kehadiran, sikap, keaktifan, pembulatan, peringkat</span></span><ChevronDown size={18} aria-hidden="true" className="text-slate-500 transition-transform group-open:rotate-180"/></summary>
      <div className="mt-3 space-y-4">
        <div className="grid gap-3 sm:grid-cols-2"><label className={lbl}>Cara hitung kehadiran<select value={cfg.hadirMode} onChange={e => setCfg({ hadirMode: e.target.value as 'pertemuan' | 'poin' })} className="field mt-1.5"><option value="pertemuan">Dari jumlah pertemuan</option><option value="poin">Potong poin per hari tidak hadir</option></select></label>
          {cfg.hadirMode === 'pertemuan' ? <div><Num label="Jumlah pertemuan" value={cfg.pertemuan} max={400} onChange={pertemuan => setCfg({ pertemuan })}/><p className="mt-1 text-xs text-slate-500">{hari ? `${hari} hari presensi tercatat semester ini.` : 'Belum ada presensi semester ini.'} Kehadiran = (pertemuan − S − I − A) ÷ pertemuan × 100.</p></div>
            : <div className="grid grid-cols-3 gap-2"><Num label="Sakit" value={cfg.pS} onChange={pS => setCfg({ pS })}/><Num label="Izin" value={cfg.pI} onChange={pI => setCfg({ pI })}/><Num label="Alpa" value={cfg.pA} onChange={pA => setCfg({ pA })}/></div>}</div>
        <fieldset><legend className={lbl}>Sikap huruf jadi angka</legend><div className="mt-1.5 grid grid-cols-4 gap-2">{(['A', 'B', 'C', 'D'] as const).map(k => <Num key={k} label={k} value={cfg.sikap[k]} onChange={n => setCfg({ sikap: { ...cfg.sikap, [k]: n } })}/>)}</div></fieldset>
        <fieldset><legend className={lbl}>Keaktifan skala 1–4 jadi angka</legend><div className="mt-1.5 grid grid-cols-4 gap-2">{([1, 2, 3, 4] as const).map(k => <Num key={k} label={String(k)} value={cfg.lvl[k]} onChange={n => setCfg({ lvl: { ...cfg.lvl, [k]: n } })}/>)}</div></fieldset>
        <div className="grid gap-3 sm:grid-cols-2"><label className={lbl}>Pembulatan<select value={cfg.desimal} onChange={e => setCfg({ desimal: Number(e.target.value) as 0 | 1 })} className="field mt-1.5"><option value={0}>Bilangan bulat</option><option value={1}>1 angka di belakang koma</option></select></label>
          <label className={lbl}>Cara peringkat<select value={cfg.rankMode} onChange={e => setCfg({ rankMode: e.target.value as 'sama' | 'urut' })} className="field mt-1.5"><option value="sama">Nilai sama = peringkat sama</option><option value="urut">Diurutkan ASAS lalu nilai harian</option></select></label></div>
      </div>
    </details>
  </div>
}

type Col = { key: string; label: string; edit: 'nilai' | 'sikap' | 'aktif' | null; kolomId?: number; ujian?: 'UTS' | 'UAS' }

function Langkah4({ data, st, setSt, hasil, cfg, reload, info }: { data: KatrolData; st: KatrolState; setSt: React.Dispatch<React.SetStateAction<KatrolState | null>>; hasil: Map<number, ReturnType<typeof hitungMapel>>; cfg: KatrolCfg; reload: (keep?: boolean) => Promise<void>; info: (m: string) => void }) {
  const mapelId = data.mapel.some(m => m.mapel.id === st.mapelAktif) ? st.mapelAktif! : data.mapel[0]?.mapel.id
  const mk = data.mapel.find(m => m.mapel.id === mapelId)
  const [local, setLocal] = useState<Record<string, string>>({})
  useEffect(() => setLocal({}), [mapelId, data])
  if (!mk) return <div className={card}><EmptyState title="Belum ada mata pelajaran">Tambahkan di <Link to="/aktivitas/mapel" className="font-semibold text-teal-700 underline">Mata Pelajaran</Link>.</EmptyState></div>
  if (!data.siswa.length) return <div className={card}><EmptyState jenis="siswa" title="Belum ada siswa">Tambahkan di <Link to="/siswa/data-siswa" className="font-semibold text-teal-700 underline">Data Siswa</Link>.</EmptyState></div>
  const cols: Col[] = [
    ...(cfg.pakai.harian ? mk.harian.map((k, i) => ({ key: `k${k.id}`, label: `NH ${i + 1}`, edit: 'nilai' as const, kolomId: k.id })) : []),
    ...(cfg.pakai.formatif ? mk.formatif.map((k, i) => ({ key: `k${k.id}`, label: `F${i + 1}`, edit: 'nilai' as const, kolomId: k.id })) : []),
    ...(cfg.pakai.asts ? [{ key: 'asts', label: 'ASTS', edit: 'nilai' as const, kolomId: mk.uts?.id, ujian: 'UTS' as const }] : []),
    ...(cfg.pakai.asas ? [{ key: 'asas', label: 'ASAS', edit: 'nilai' as const, kolomId: mk.uas?.id, ujian: 'UAS' as const }] : []),
    ...(cfg.pakai.hadir ? [{ key: 's', label: 'S', edit: null }, { key: 'i', label: 'I', edit: null }, { key: 'a', label: 'A', edit: null }] as Col[] : []),
    ...(cfg.pakai.sikap ? [{ key: 'sikap', label: 'Sikap', edit: 'sikap' as const }] : []),
    ...(cfg.pakai.aktif ? [{ key: 'aktif', label: 'Aktif', edit: 'aktif' as const }] : []),
  ]
  const editCols = cols.filter(c => c.edit)
  const h = hasil.get(mk.mapel.id!)!
  const cell = (sid: number, c: Col) => {
    const lk = `${sid}-${c.key}`
    if (lk in local) return local[lk]
    if (c.edit === 'nilai') { const v = c.kolomId ? data.values[`${sid}-${c.kolomId}`] : null; return v == null ? '' : String(v) }
    if (c.edit === 'sikap') return st.sikap[sid] || ''
    if (c.edit === 'aktif') return st.aktif[`${sid}-${mk.mapel.id}`] || ''
    const hd = data.hadir[sid]; return hd ? String(hd[c.key as 's' | 'i' | 'a']) : ''
  }
  const commit = async (sid: number, c: Col, raw: string) => {
    if (c.edit === 'sikap') { setSt(s => s && ({ ...s, sikap: { ...s.sikap, [sid]: raw.trim().toUpperCase() } })); return }
    if (c.edit === 'aktif') { setSt(s => s && ({ ...s, aktif: { ...s.aktif, [`${sid}-${mk.mapel.id}`]: raw.trim() } })); return }
    const v = angka(raw)
    if (v !== null && (v < 0 || v > 100)) { info('Nilai harus 0–100.'); return }
    let kolomId = c.kolomId
    if (!kolomId && c.ujian) kolomId = (await pastikanUjian(mk.mapel.id!, c.ujian) as any)?.id
    if (!kolomId) return
    if ((data.values[`${sid}-${kolomId}`] ?? null) === v) return
    await saveNilai(sid, kolomId, v)
    data.values[`${sid}-${kolomId}`] = v
  }
  const flush = async () => { await reload(); setLocal({}) }
  const onKey = (e: React.KeyboardEvent<HTMLInputElement>, r: number, ci: number) => {
    const move = e.key === 'Enter' || e.key === 'ArrowDown' ? [1, 0] : e.key === 'ArrowUp' ? [-1, 0] : e.key === 'ArrowRight' && e.currentTarget.selectionStart === e.currentTarget.value.length ? [0, 1] : e.key === 'ArrowLeft' && e.currentTarget.selectionStart === 0 ? [0, -1] : null
    if (!move) return
    e.preventDefault()
    document.querySelector<HTMLInputElement>(`[data-cell="${r + move[0]}-${ci + move[1]}"]`)?.focus()
  }
  const onPaste = async (e: React.ClipboardEvent<HTMLInputElement>, r: number, ci: number) => {
    const text = e.clipboardData.getData('text')
    if (!/[\t\n]/.test(text)) return
    e.preventDefault()
    const grid = text.replace(/\r/g, '').split('\n').filter((l, i, a) => l !== '' || i < a.length - 1).map(l => l.split('\t'))
    for (const [dr, row] of grid.entries()) for (const [dc, val] of row.entries()) {
      const s = data.siswa[r + dr], c = editCols[ci + dc]
      if (s && c) await commit(s.id!, c, val)
    }
    await flush(); info(`${grid.length} baris ditempel.`)
  }
  const addNh = async () => { await tambahKolomHarian(mk.mapel.id!, [...mk.harian, ...mk.formatif]); await reload(); info('Kolom nilai harian ditambahkan (juga di Penilaian).') }
  const upload = async (file: File) => {
    try {
      const { XLSX, sheet } = await bacaExcel(file)
      const aoa = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1, defval: '' })
      const hi = aoa.findIndex(r => r.some(c => /^nama/i.test(String(c).trim())))
      if (hi < 0) { info('Baris judul (Nama, NH 1, ASTS, ASAS …) tidak ditemukan. Pakai template.'); return }
      const head = aoa[hi].map(c => String(c).trim().toLowerCase())
      const iNama = head.findIndex(c => /^nama/.test(c))
      const nhIdx = head.map((c, i) => /^(nh|nilai|ph|sh|harian|sumatif)\s*[-_.]?\s*\d+$/.test(c) ? i : -1).filter(i => i >= 0)
      const find = (re: RegExp) => head.findIndex(c => re.test(c))
      const iUts = find(/^(asts|sts|uts|pts)/), iUas = find(/^(asas|sas|uas|pas)/), iSikap = find(/^sikap/), iAktif = find(/^(keaktifan|aktif)/)
      let nh = [...mk.harian]
      while (nh.length < nhIdx.length) { await tambahKolomHarian(mk.mapel.id!, nh); const d = await loadKatrol(data.kelas.id!); nh = d.mapel.find(m => m.mapel.id === mk.mapel.id)!.harian }
      const uts = iUts >= 0 ? (mk.uts?.id ?? (await pastikanUjian(mk.mapel.id!, 'UTS') as any)?.id) : undefined
      const uas = iUas >= 0 ? (mk.uas?.id ?? (await pastikanUjian(mk.mapel.id!, 'UAS') as any)?.id) : undefined
      const norm = (s: unknown) => String(s ?? '').trim().toLowerCase().replace(/\s+/g, ' ')
      let cocok = 0; const gagal: string[] = []
      const sikap = { ...st.sikap }, aktif = { ...st.aktif }
      for (const r of aoa.slice(hi + 1)) {
        const nama = norm(r[iNama]); if (!nama) continue
        const s = data.siswa.find(x => norm(x.nama) === nama)
        if (!s) { gagal.push(String(r[iNama])); continue }
        cocok++
        for (const [j, ci] of nhIdx.entries()) { const v = angka(r[ci]); if (v !== null) await saveNilai(s.id!, nh[j].id!, v) }
        if (uts) { const v = angka(r[iUts]); if (v !== null) await saveNilai(s.id!, uts, v) }
        if (uas) { const v = angka(r[iUas]); if (v !== null) await saveNilai(s.id!, uas, v) }
        if (iSikap >= 0 && String(r[iSikap]).trim()) sikap[s.id!] = String(r[iSikap]).trim().toUpperCase()
        if (iAktif >= 0 && String(r[iAktif]).trim()) aktif[`${s.id}-${mk.mapel.id}`] = String(r[iAktif]).trim()
      }
      setSt(x => x && ({ ...x, sikap, aktif })); await reload()
      info(`${cocok} siswa diimpor ke ${mk.mapel.nama}.${gagal.length ? ` ${gagal.length} nama tidak cocok: ${gagal.slice(0, 3).join(', ')}.` : ''}`)
    } catch (e) { info(pesanGagalBaca(e)) }
  }
  const template = async () => {
    const head = ['No', 'Nama', ...mk.harian.map((_, i) => `NH ${i + 1}`), 'ASTS', 'ASAS', 'Sikap', 'Keaktifan']
    const body = data.siswa.map((s, i) => [i + 1, s.nama, ...mk.harian.map(k => data.values[`${s.id}-${k.id}`] ?? ''), mk.uts ? data.values[`${s.id}-${mk.uts.id}`] ?? '' : '', mk.uas ? data.values[`${s.id}-${mk.uas.id}`] ?? '' : '', st.sikap[s.id!] || '', st.aktif[`${s.id}-${mk.mapel.id}`] || ''])
    await unduhExcel(`Template-${amanBerkas(mk.mapel.nama)}.xlsx`, [{ nama: mk.mapel.nama.slice(0, 31), isi: [head, ...body] }])
  }
  const a = analisis(h.rows)
  const resCols = ['Rata NH', ...(cfg.pakai.hadir ? ['Hadir'] : []), 'Sblm katrol', 'Nilai rapor', 'Predikat', 'Peringkat', 'Ket']
  return <div className="space-y-3">
    <ScrollHint className="-mx-1 px-1 pb-1 [scrollbar-width:none]"><div className="flex w-max gap-2">{data.mapel.map(m => <button key={m.mapel.id} type="button" aria-pressed={m.mapel.id === mapelId} onClick={() => setSt(s => s && ({ ...s, mapelAktif: m.mapel.id }))} className={`min-h-11 shrink-0 whitespace-nowrap rounded-full border px-4 text-sm font-bold ${m.mapel.id === mapelId ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'}`}>{m.mapel.nama}</button>)}
      <Link to="/aktivitas/mapel" className="inline-flex min-h-11 shrink-0 items-center gap-1 rounded-full border border-dashed border-slate-300 px-4 text-sm font-bold text-teal-800"><Plus size={15}/>Mapel</Link></div></ScrollHint>
    <KhususMapel cfg={cfg} mapelId={mk.mapel.id!} nama={mk.mapel.nama} setSt={setSt}/>
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {[['Siswa', String(data.siswa.length)], ['Rata-rata', `${fmt(a.rataAsli)} → ${fmt(a.rataRapor)}`], ['Tuntas', `${a.tuntas}/${h.rows.filter(r => r.final !== null).length}`], ['Tertinggi/terendah', `${fmt(a.tertinggi)} / ${fmt(a.terendah)}`]].map(([k, v]) => <div key={k} className="rounded-xl border border-slate-200 bg-white p-2.5"><p className="text-xs text-slate-500">{k}</p><p className="tabular font-extrabold text-slate-900">{v}</p></div>)}
    </div>
    <div className="flex flex-wrap gap-2">
      {cfg.pakai.harian && <button type="button" onClick={() => void addNh()} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700"><Plus size={15}/>Kolom NH</button>}
      <label className="inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700"><Upload size={15}/>Upload Excel/CSV<input type="file" accept=".xlsx,.xls,.csv" className="sr-only" onChange={e => { const f = e.target.files?.[0]; e.target.value = ''; if (f) void upload(f) }}/></label>
      <button type="button" onClick={() => void template()} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700"><FileSpreadsheet size={15}/>Unduh template</button>
    </div>
    <p className="text-xs text-slate-500">Sel kuning bisa diisi. Enter atau panah untuk pindah sel, tempel blok dari Excel langsung ke sel. Sikap: A–D. Keaktifan: 1–4 atau 0–100.</p>
    <div className="max-h-[60vh] overflow-auto rounded-2xl border border-slate-200 bg-white" tabIndex={0} role="region" aria-label={`Tabel nilai ${mk.mapel.nama}`}>
      <table className="tabular w-max min-w-full border-separate border-spacing-0 text-sm">
        <thead className="sticky top-0 z-20"><tr className="bg-slate-100 text-xs text-slate-600">
          <th className="sticky left-0 z-30 bg-slate-100 px-2 py-2 text-left">No</th><th className="sticky left-8 z-30 min-w-36 bg-slate-100 px-2 py-2 text-left">Nama</th>
          {cols.map(c => <th key={c.key} className="px-1 py-2 text-center">{c.label}</th>)}{resCols.map(c => <th key={c} className="bg-slate-200/70 px-2 py-2 text-center">{c}</th>)}
        </tr></thead>
        <tbody>{data.siswa.map((s, r) => { const row = h.rows[r]; const mentah = row.mentah; return <tr key={s.id} className="border-t border-slate-100">
          <td className="sticky left-0 z-10 w-8 bg-white px-2 py-1 text-xs text-slate-500">{r + 1}</td>
          <td className="sticky left-8 z-10 min-w-36 max-w-44 truncate bg-white px-2 py-1 font-semibold text-slate-900">{s.nama}</td>
          {cols.map(c => { const ci = editCols.indexOf(c); return <td key={c.key} className="p-0.5">{c.edit
            ? <input data-cell={`${r}-${ci}`} aria-label={`${c.label} ${s.nama}`} inputMode={c.edit === 'sikap' ? 'text' : 'decimal'} value={cell(s.id!, c)} onChange={e => setLocal(l => ({ ...l, [`${s.id}-${c.key}`]: e.target.value }))} onBlur={async e => { if (`${s.id}-${c.key}` in local) { await commit(s.id!, c, e.target.value); if (c.edit === 'nilai') await flush(); else setLocal(l => { const n = { ...l }; delete n[`${s.id}-${c.key}`]; return n }) } }} onKeyDown={e => onKey(e, r, ci)} onPaste={e => void onPaste(e, r, ci)} className="h-10 w-14 rounded-md border border-amber-200 bg-amber-50 text-center text-slate-900 focus:border-teal-600 focus:bg-white"/>
            : <span className="block w-9 text-center text-slate-600">{cell(s.id!, c) || '-'}</span>}</td> })}
          <td className="bg-slate-50 px-2 text-center">{fmt(mentah.harian)}</td>
          {cfg.pakai.hadir && <td className="bg-slate-50 px-2 text-center">{fmt(mentah.hadir)}</td>}
          <td className="bg-slate-50 px-2 text-center">{fmt(row.asli)}</td>
          <td className="bg-slate-50 px-2 text-center font-extrabold text-slate-900">{fmt(row.final)}</td>
          <td className="bg-slate-50 px-2 text-center">{row.predikat || '-'}</td>
          <td className="bg-slate-50 px-2 text-center">{row.rank ?? '-'}</td>
          <td className={`bg-slate-50 px-2 text-center text-xs font-bold ${row.tuntas === false ? 'text-red-700' : 'text-emerald-700'}`}>{row.tuntas === null ? '-' : row.tuntas ? 'Tuntas' : 'Perlu bimbingan'}</td>
        </tr> })}</tbody>
      </table>
    </div>
  </div>
}

function leger(data: KatrolData, hasil: Map<number, ReturnType<typeof hitungMapel>>) {
  const rows = data.siswa.map((s, i) => {
    const nilai = data.mapel.map(m => hasil.get(m.mapel.id!)?.rows[i]?.final ?? null)
    const ada = nilai.filter((x): x is number => x !== null)
    const jumlah = ada.reduce((a, b) => a + b, 0)
    return { siswa: s, nilai, jumlah, rata: ada.length ? jumlah / ada.length : null }
  })
  const urut = rows.map((r, i) => ({ r, i })).filter(x => x.r.rata !== null).sort((a, b) => b.r.rata! - a.r.rata!)
  const rank = new Map<number, number>()
  urut.forEach(x => rank.set(x.i, 1 + urut.filter(y => y.r.rata! > x.r.rata!).length))
  return rows.map((r, i) => ({ ...r, rank: rank.get(i) ?? null }))
}

function Langkah5({ data, hasil, cfg, kelasId, info }: { data: KatrolData; hasil: Map<number, ReturnType<typeof hitungMapel>>; cfg: KatrolCfg; kelasId: number; info: (m: string) => void }) {
  const lg = leger(data, hasil)
  const per = data.mapel.map(m => ({ m: m.mapel, a: analisis(hasil.get(m.mapel.id!)?.rows || []) }))
  const sebaran = { A: 0, B: 0, C: 0, D: 0 } as Record<string, number>
  for (const h of hasil.values()) for (const r of h.rows) if (r.predikat) sebaran[r.predikat]++
  const totalPred = Object.values(sebaran).reduce((a, b) => a + b, 0)
  const pendamping = data.siswa.map((s, i) => ({ s, mapel: data.mapel.filter(m => hasil.get(m.mapel.id!)?.rows[i]?.tuntas === false).map(m => m.mapel.nama) })).filter(x => x.mapel.length)
  // Mapel yang batas tuntasnya beda dari umum, untuk keterangan di bawah leger.
  const khusus = data.mapel.map(m => ({ nama: m.mapel.nama, kktp: cfgMapel(cfg, m.mapel.id!).kktp })).filter(x => x.kktp !== cfg.kktp)
  const teksKktp = khusus.length ? `${cfg.kktp} (${khusus.map(x => `${x.nama} ${x.kktp}`).join(', ')})` : String(cfg.kktp)
  const [busy, setBusy] = useState(false)
  const pakai = async () => {
    setBusy(true)
    try {
      const rows = data.siswa.flatMap((s, i) => data.mapel.map(m => ({ siswaId: s.id!, mapelId: m.mapel.id!, nilai: hasil.get(m.mapel.id!)?.rows[i]?.final ?? null }))).filter((r): r is { siswaId: number; mapelId: number; nilai: number } => r.nilai !== null)
      const n = await pakaiSebagaiNilaiRapor(kelasId, data.periode, rows)
      info(`${n} nilai dipakai sebagai nilai rapor di e-Rapor.`)
    } finally { setBusy(false) }
  }
  // Satu kolom nilai rapor urut daftar siswa, siap ditempel ke kolom nilai e-Rapor resmi.
  const salinMapel = async (mid: number, nama: string) => {
    const rows = hasil.get(mid)?.rows || []
    try { await navigator.clipboard.writeText(data.siswa.map((_, i) => rows[i]?.final == null ? '' : String(rows[i].final).replace('.', ',')).join('\n')); info(`Nilai ${nama} (${data.siswa.length} siswa) disalin. Tempel di kolom nilai e-Rapor.`) } catch { info('Gagal menyalin. Coba unduh Excel.') }
  }
  const [kartu, setKartu] = useState<number | null>(null)
  const tsv = () => [['No', 'Nama', ...data.mapel.map(m => m.mapel.nama), 'Jumlah', 'Rata-rata', 'Peringkat'], ...lg.map((r, i) => [i + 1, r.siswa.nama, ...r.nilai.map(v => v ?? ''), r.jumlah || '', r.rata === null ? '' : fmt(r.rata), r.rank ?? ''])]
  const max = Math.max(100, ...per.map(p => p.a.rataRapor || 0))
  const predColor: Record<string, string> = { A: 'bg-emerald-600', B: 'bg-teal-500', C: 'bg-amber-500', D: 'bg-red-500' }
  return <div className="space-y-3">
    <div className="flex flex-wrap gap-2">
      <button type="button" disabled={busy} onClick={() => void pakai()} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl bg-teal-700 px-4 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-50"><Check size={16}/>Pakai sebagai nilai rapor</button>
      <button type="button" onClick={() => void exportExcel(data, hasil, cfg)} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700"><FileSpreadsheet size={15}/>Excel</button>
      <button type="button" onClick={() => { const csv = tsv().map(r => r.map(c => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n'); unduhBlob(new Blob(['﻿' + csv], { type: 'text/csv' }), 'Leger-katrol.csv') }} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700"><Download size={15}/>CSV</button>
      <button type="button" onClick={async () => { try { await navigator.clipboard.writeText(tsv().map(r => r.join('\t')).join('\n')); info('Leger disalin. Tempel di Excel.') } catch { info('Gagal menyalin.') } }} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700"><ClipboardCopy size={15}/>Salin</button>
    </div>
    <p className="text-xs text-slate-500">"Pakai sebagai nilai rapor" mengisi kolom nilai di e-Rapor. Deskripsi capaian tetap dari TP, dan tiap nilai bisa dikembalikan ke hitungan di tab Nilai rapor.</p>

    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><h3 className="border-b border-slate-100 p-3 font-extrabold text-slate-900">Leger</h3>
      <ScrollHint region label="Leger nilai"><table className="tabular w-max min-w-full text-sm"><thead className="bg-slate-50 text-xs text-slate-600"><tr><th className="sticky left-0 bg-slate-50 px-2 py-2 text-left">Nama</th>{data.mapel.map(m => <th key={m.mapel.id} className="px-2 py-2">{m.mapel.nama}</th>)}<th className="px-2">Jumlah</th><th className="px-2">Rata</th><th className="px-2">Peringkat</th></tr></thead>
        <tbody>{lg.map((r, i) => <tr key={r.siswa.id} className="border-t border-slate-100"><td className="sticky left-0 max-w-44 bg-white px-1 py-0.5"><button type="button" onClick={() => setKartu(i)} className="min-h-10 w-full truncate rounded-lg px-1 text-left font-semibold text-teal-800 underline-offset-2 hover:underline">{r.siswa.nama}</button></td>{r.nilai.map((v, j) => <td key={j} className={`px-2 text-center ${hasil.get(data.mapel[j].mapel.id!)?.rows[i]?.tuntas === false ? 'bg-rose-100 font-bold text-rose-800' : ''}`}>{fmt(v)}</td>)}<td className="px-2 text-center">{r.jumlah ? fmt(r.jumlah) : '-'}</td><td className="px-2 text-center font-bold">{fmt(r.rata)}</td><td className="px-2 text-center">{r.rank ?? '-'}</td></tr>)}</tbody></table></ScrollHint>
      <p className="border-t border-slate-100 p-3 text-xs text-slate-500">Kotak merah muda: di bawah KKTP {teksKktp}.</p></section>

    <div className="grid gap-3 lg:grid-cols-2">
      <section className={card}><h3 className="mb-2 font-extrabold text-slate-900">Peringkat kelas</h3><ol className="space-y-1">{[...lg].filter(r => r.rank).sort((a, b) => a.rank! - b.rank!).slice(0, 10).map(r => <li key={r.siswa.id} className="flex items-center gap-2 text-sm"><span className={`grid size-7 shrink-0 place-items-center rounded-full text-xs font-extrabold ${r.rank === 1 ? 'bg-amber-400 text-amber-950' : r.rank === 2 ? 'bg-slate-300 text-slate-900' : r.rank === 3 ? 'bg-amber-200 text-amber-950' : 'bg-slate-100 text-slate-600'}`}>{r.rank}</span><span className="flex-1 truncate">{r.siswa.nama}</span><span className="tabular font-bold">{fmt(r.rata)}</span></li>)}</ol></section>
      <section className={card}><h3 className="mb-2 font-extrabold text-slate-900">Sebaran predikat</h3>
        {totalPred ? <><div className="flex h-8 overflow-hidden rounded-lg" role="img" aria-label={Object.entries(sebaran).map(([k, v]) => `${k}: ${v}`).join(', ')}>{Object.entries(sebaran).map(([k, v]) => v ? <div key={k} className={`${predColor[k]} grid place-items-center text-xs font-bold text-white`} style={{ width: `${v / totalPred * 100}%` }}>{v / totalPred > .08 ? k : ''}</div> : null)}</div>
          <ul className="mt-2 grid grid-cols-4 gap-1 text-center text-xs">{Object.entries(sebaran).map(([k, v]) => <li key={k}><span className={`mx-auto mb-1 block size-2.5 rounded-full ${predColor[k]}`}/>{k}: <strong className="tabular">{v}</strong></li>)}</ul></> : <p className="text-sm text-slate-500">Belum ada nilai.</p>}
        <p className="mt-2 text-xs text-slate-500">A ≥ {cfg.predikat.A}, B ≥ {cfg.predikat.B}, C ≥ {cfg.predikat.C}, D di bawahnya.</p></section>
    </div>

    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white"><h3 className="border-b border-slate-100 p-3 font-extrabold text-slate-900">Analisis per mapel</h3>
      <ScrollHint region label="Analisis per mapel"><table className="tabular w-full min-w-[620px] text-sm"><thead className="bg-slate-50 text-xs text-slate-600"><tr><th className="px-3 py-2 text-left">Mapel (salin untuk e-Rapor)</th><th>Rata asli</th><th>Rata rapor</th><th>Tertinggi</th><th>Terendah</th><th>Tuntas</th><th>Belum</th><th>% tuntas</th></tr></thead>
        <tbody>{per.map(({ m, a }) => <tr key={m.id} className="border-t border-slate-100 text-center"><td className="px-3 py-1.5 text-left font-semibold">{m.nama}<button type="button" onClick={() => void salinMapel(m.id!, m.nama)} className="ml-2 inline-flex min-h-10 items-center gap-1 rounded-lg px-2 text-xs font-bold text-teal-800 hover:bg-teal-50"><ClipboardCopy size={13}/>Salin</button></td><td>{fmt(a.rataAsli)}</td><td className="font-bold">{fmt(a.rataRapor)}</td><td>{fmt(a.tertinggi)}</td><td>{fmt(a.terendah)}</td><td>{a.tuntas}</td><td>{a.belum}</td><td>{a.persen === null ? '-' : `${a.persen}%`}</td></tr>)}</tbody></table></ScrollHint>
      <div className="space-y-2 border-t border-slate-100 p-3" role="img" aria-label="Grafik rata-rata asli dan rapor per mapel">
        {per.map(({ m, a }) => <div key={m.id} className="grid grid-cols-[minmax(0,7rem)_1fr] items-center gap-2 text-xs"><span className="truncate font-semibold text-slate-700">{m.nama}</span><div className="space-y-0.5"><div className="h-2.5 rounded bg-slate-400" style={{ width: `${(a.rataAsli || 0) / max * 100}%` }}/><div className="h-2.5 rounded bg-teal-600" style={{ width: `${(a.rataRapor || 0) / max * 100}%` }}/></div></div>)}
        <p className="flex gap-4 pt-1 text-xs text-slate-600"><span className="inline-flex items-center gap-1"><span className="size-2.5 rounded bg-slate-400"/>Rata asli</span><span className="inline-flex items-center gap-1"><span className="size-2.5 rounded bg-teal-600"/>Rata rapor</span></p>
      </div></section>

    {kartu !== null && lg[kartu] && <Modal title={lg[kartu].siswa.nama} onClose={() => setKartu(null)} maxWidth="max-w-md" footer={<button type="button" onClick={() => setKartu(null)} className="min-h-11 rounded-xl bg-teal-700 px-5 text-sm font-bold text-white">Tutup</button>}>
      <div className="grid grid-cols-3 gap-2 text-center">{[['Rata-rata', fmt(lg[kartu].rata)], ['Peringkat', String(lg[kartu].rank ?? '-')], ['Di bawah KKTP', String(data.mapel.filter(m => hasil.get(m.mapel.id!)?.rows[kartu]?.tuntas === false).length)]].map(([k, v]) => <div key={k} className="rounded-xl bg-slate-50 p-2"><p className="tabular text-lg font-extrabold text-slate-900">{v}</p><p className="text-xs text-slate-500">{k}</p></div>)}</div>
      {data.hadir[lg[kartu].siswa.id!] && <p className="mt-2 text-sm text-slate-600">Absen: sakit {data.hadir[lg[kartu].siswa.id!]!.s}, izin {data.hadir[lg[kartu].siswa.id!]!.i}, alpa {data.hadir[lg[kartu].siswa.id!]!.a}</p>}
      <table className="tabular mt-3 w-full text-sm"><thead className="text-xs text-slate-500"><tr><th className="py-1 text-left">Mapel</th><th>Nilai</th><th>Predikat</th><th>Ket</th></tr></thead>
        <tbody>{data.mapel.map((m, j) => { const row = hasil.get(m.mapel.id!)?.rows[kartu]; return <tr key={m.mapel.id} className="border-t border-slate-100 text-center"><td className="py-1.5 text-left">{m.mapel.nama}</td><td className="font-bold">{fmt(lg[kartu].nilai[j])}</td><td>{row?.predikat || '-'}</td><td className={`text-xs font-bold ${row?.tuntas === false ? 'text-red-700' : 'text-emerald-700'}`}>{row?.tuntas == null ? '-' : row.tuntas ? 'Tuntas' : 'Perlu bimbingan'}</td></tr> })}</tbody></table>
    </Modal>}
    <section className={card}><h3 className="mb-2 font-extrabold text-slate-900">Siswa perlu pendampingan</h3>
      {pendamping.length ? <ul className="divide-y divide-slate-100">{pendamping.map(x => <li key={x.s.id} className="py-2 text-sm"><strong>{x.s.nama}</strong><span className="block text-slate-600">{x.mapel.join(', ')}</span></li>)}</ul> : <p className="text-sm text-slate-600">Semua siswa sudah mencapai KKTP {teksKktp}.</p>}</section>
  </div>
}

async function exportExcel(data: KatrolData, hasil: Map<number, ReturnType<typeof hitungMapel>>, cfg: KatrolCfg) {
  const lembar: LembarExcel[] = []
  const lg = leger(data, hasil)
  lembar.push({ nama: 'Ringkasan', isi: [[`Ringkasan nilai rapor ${data.kelas.nama_kelas} ${data.periode.replace(':', ' semester ')}`], [], ['No', 'Nama', ...data.mapel.map(m => m.mapel.nama), 'Jumlah', 'Rata-rata', 'Peringkat'], ...lg.map((r, i) => [i + 1, r.siswa.nama, ...r.nilai.map(v => v ?? ''), r.jumlah || '', r.rata === null ? '' : Math.round(r.rata * 100) / 100, r.rank ?? ''])] })
  const used = new Set<string>(['Ringkasan', 'Pengaturan'])
  for (const m of data.mapel) {
    const h = hasil.get(m.mapel.id!); if (!h) continue
    let name = m.mapel.nama.replace(/[\\/?*[\]:]/g, ' ').slice(0, 31); let n = 2
    while (used.has(name)) name = `${name.slice(0, 28)} ${n++}`
    used.add(name)
    const rows = h.rows.map((r, i) => [i + 1, data.siswa[i].nama, r.mentah.harian ?? '', r.nilai.asts ?? '', r.nilai.asas ?? '', r.mentah.hadir ?? '', r.mentah.sikap ?? '', r.mentah.aktif ?? '', r.asli === null ? '' : Math.round(r.asli * 100) / 100, r.final ?? '', r.predikat ?? '', r.rank ?? '', r.tuntas === null ? '' : r.tuntas ? 'Tuntas' : 'Perlu bimbingan'])
    lembar.push({ nama: name, isi: [['No', 'Nama', 'Rata NH', 'ASTS', 'ASAS', 'Kehadiran', 'Sikap', 'Keaktifan', 'Sebelum katrol', 'Nilai rapor', 'Predikat', 'Peringkat', 'Keterangan'], ...rows] })
  }
  const modeLabel = { A: 'Tidak dikatrol', B: 'Katrol nilai ujian saja', C: 'Katrol nilai rapor' }[cfg.mode]
  const metodeLabel = { minmax: `Atur terendah & tertinggi (${cfg.hmin}–${cfg.hmax})`, tambah: `Tambah ${cfg.poin} poin`, kktp: 'Naikkan ke KKTP', akar: 'Rumus akar' }[cfg.metode]
  const khusus = data.mapel.flatMap(({ mapel }) => {
    const c = cfgMapel(cfg, mapel.id!)
    return [
      ...(c.kktp !== cfg.kktp ? [[`KKTP ${mapel.nama}`, c.kktp]] : []),
      ...(cfg.mode !== 'A' && cfg.metode === 'minmax' && (c.hmin !== cfg.hmin || c.hmax !== cfg.hmax) ? [[`Rentang ${mapel.nama}`, `${c.hmin}–${c.hmax}`]] : []),
    ]
  })
  lembar.push({ nama: 'Pengaturan', isi: [['Pengaturan', 'Nilai'], ['KKTP', cfg.kktp], ...khusus, ['Predikat A/B/C', `${cfg.predikat.A}/${cfg.predikat.B}/${cfg.predikat.C}`], ...KOMPONEN.filter(([k]) => cfg.pakai[k]).map(([k, n]) => [`Bobot ${n}`, `${cfg.bobotPersen[k]}%`]), ['Nilai kosong dibagi ke nilai lain', cfg.normal ? 'Ya' : 'Tidak'], ['Katrol', modeLabel], ...(cfg.mode !== 'A' ? [['Cara menaikkan', metodeLabel], ['Nilai tidak boleh turun', cfg.jagaTurun ? 'Ya' : 'Tidak']] : []), ['Kehadiran', cfg.hadirMode === 'pertemuan' ? `Dari ${cfg.pertemuan} pertemuan` : `Potong poin S${cfg.pS}/I${cfg.pI}/A${cfg.pA}`], ['Pembulatan', cfg.desimal ? '1 desimal' : 'Bulat'], ['Peringkat', cfg.rankMode === 'sama' ? 'Nilai sama = peringkat sama' : 'Diurutkan ASAS lalu harian']] })
  await unduhExcel(`Katrol-${amanBerkas(data.kelas.nama_kelas)}.xlsx`, lembar)
}

// KKTP dan rentang nilai yang berbeda untuk satu mapel (seperti Katrol Nilai BGY v26.2x).
function KhususMapel({ cfg, mapelId, nama, setSt }: { cfg: KatrolCfg; mapelId: number; nama: string; setSt: React.Dispatch<React.SetStateAction<KatrolState | null>> }) {
  const o = cfg.perMapel?.[String(mapelId)] || {}
  const aktif = o.kktp != null || o.hmin != null || o.hmax != null
  const ubah = (patch: { kktp?: number | null; hmin?: number | null; hmax?: number | null } | null) => setSt(s => {
    if (!s) return s
    const per = { ...(s.cfg.perMapel || {}) }
    if (patch === null) delete per[String(mapelId)]; else per[String(mapelId)] = { ...per[String(mapelId)], ...patch }
    return { ...s, cfg: { ...s.cfg, perMapel: per } }
  })
  const num = (v: string) => { const n = angka(v); return n === null ? null : Math.max(0, Math.min(100, n)) }
  return <details className="rounded-xl border border-slate-200 bg-white p-3" open={aktif}>
    <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-2 text-sm font-bold text-slate-800 [&::-webkit-details-marker]:hidden">
      <span>Pengaturan khusus {nama}{aktif && <span className="ml-2 rounded-full bg-amber-200 px-2 py-0.5 text-xs text-amber-950">Aktif</span>}</span><ChevronDown size={16} aria-hidden="true"/>
    </summary>
    <p className="mt-1 text-xs text-slate-600">Isi bila KKTP atau rentang nilai mapel ini beda dari pengaturan umum (KKTP {cfg.kktp}, rentang {cfg.hmin}–{cfg.hmax}). Kosongkan untuk ikut umum.</p>
    <div className="mt-2 grid grid-cols-3 gap-2">
      <label className="text-xs font-semibold text-slate-700">KKTP mapel ini<input inputMode="numeric" defaultValue={o.kktp ?? ''} key={`k${mapelId}${o.kktp}`} placeholder={String(cfg.kktp)} onBlur={e => ubah({ kktp: num(e.target.value) })} className="field tabular mt-1"/></label>
      <label className="text-xs font-semibold text-slate-700">Nilai terendah<input inputMode="numeric" defaultValue={o.hmin ?? ''} key={`a${mapelId}${o.hmin}`} placeholder={String(cfg.hmin)} disabled={cfg.metode !== 'minmax'} onBlur={e => ubah({ hmin: num(e.target.value) })} className="field tabular mt-1"/></label>
      <label className="text-xs font-semibold text-slate-700">Nilai tertinggi<input inputMode="numeric" defaultValue={o.hmax ?? ''} key={`b${mapelId}${o.hmax}`} placeholder={String(cfg.hmax)} disabled={cfg.metode !== 'minmax'} onBlur={e => ubah({ hmax: num(e.target.value) })} className="field tabular mt-1"/></label>
    </div>
    {cfg.metode !== 'minmax' && <p className="mt-1 text-xs text-slate-500">Rentang khusus hanya dipakai pada cara katrol "rentang terendah–tertinggi".</p>}
    {aktif && <button type="button" onClick={() => ubah(null)} className="mt-2 min-h-11 rounded-xl border border-slate-200 px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50">Kembali ke pengaturan umum</button>}
  </details>
}
