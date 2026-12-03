import { editSubject, addRecommendedSubjects } from '../../../../lib/subject-storage'
import {useUnsavedChanges} from '../../../hooks/useUnsavedChanges'
import { classWeightKey, saveGradeWeights, ensureDefaultGradeColumns } from '../../../../lib/grade-periods'
import { calculateGrade, DEFAULT_WEIGHTS, readGradeWeights, validateGradeWeights, orderedGradeColumns, nextDailyLabel } from '../../../../shared/grades'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { AlertCircle, BookOpen, CheckCircle2, CircleHelp, ChevronDown, ChevronLeft, ChevronRight, Pencil, Plus, Save, ScrollText, Search, Settings2, Sparkles, TrendingUp, Trash2, X } from 'lucide-react'
import { useSiswaList } from '../../../hooks/useSiswa'
import { useAppStore } from '../../../stores/appStore'
import { db } from '../../../../lib/db'
import type { MataPelajaran, PenilaianKolom } from '../../../../shared/types'
import Modal from '../../../components/Modal'
import KatrolDialog from './KatrolDialog'
import ConfirmDialog from '../../../components/ConfirmDialog'
import { getPhaseForGrade, getRecommendedMapel } from '../../../../shared/mapelRecommendations'

type Toast = { type: 'success' | 'error'; text: string }
type DeleteTarget = { type: 'mapel' | 'komponen'; id: number; name: string } | null

export default function Penilaian() {
  const kelasId = useAppStore((s) => s.kelasAktifId) || 1
  return <PenilaianKelas key={kelasId} kelasId={kelasId}/>
}
function PenilaianKelas({kelasId}:{kelasId:number}) {
  const { data: rawSiswa, loading: loadingSiswa } = useSiswaList(kelasId)
  const [kelasLabel, setKelasLabel] = useState('Kelas aktif')
  const [tingkat, setTingkat] = useState('1')
  const [mapelList, setMapelList] = useState<MataPelajaran[]>([])
  const [mapelId, setMapelId] = useState<number | null>(null)
  const [komponen, setKomponen] = useState<PenilaianKolom[]>([])
  const [nilaiMap, setNilaiMap] = useState<Record<string, number | null>>({})
  const draftRef = useRef<Record<string,number|null>>({})
  const revisions = useRef<Record<string,number>>({})
  const saveQueue = useRef(Promise.resolve())
  const [saveError,setSaveError] = useState('')
  const [pending,setPending] = useState(0)
  const viewRef = useRef('')
  viewRef.current = `${kelasId}:${mapelId}`
  const [dirty, setDirty] = useState<Set<string>>(new Set())
  const [savingKey, setSavingKey] = useState('')
  const [search, setSearch] = useState('')
  const [showKomponen, setShowKomponen] = useState(false)
  const [showMapel, setShowMapel] = useState(false)
  const [showHelp, setShowHelp] = useState(false)
  const [showKatrol, setShowKatrol] = useState(false)
  const [showChooseMapel, setShowChooseMapel] = useState(false)
  const [komponenForm, setKomponenForm] = useState({ label: '', bobot: '1', tanggal: '', catatan: '' })
  const [editMapelId, setEditMapelId] = useState<number | null>(null)
  const [mapelBusy, setMapelBusy] = useState(false)
  const mapelLock = useRef(false)
  const [mapelError, setMapelError] = useState('')
  const [mapelForm, setMapelForm] = useState({ nama: '', kode: '' })
  const [editKomponen, setEditKomponen] = useState<PenilaianKolom | null>(null)
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null)
  const [toast, setToast] = useState<Toast | null>(null)
  const [showBobot, setShowBobot] = useState(false)
  const [bobot, setBobot] = useState({ harian: 40, uts: 25, uas: 35 })
  const [bobotDraft, setBobotDraft] = useState({...DEFAULT_WEIGHTS})
  const [bobotError, setBobotError] = useState('')
  const [bobotSaving, setBobotSaving] = useState(false)
  const bobotLock = useRef(false)
  const [weightKey, setWeightKey] = useState('')
  const bobotDirty = showBobot && JSON.stringify(bobotDraft) !== JSON.stringify(bobot)
  const bobotValid = (() => { try { validateGradeWeights(bobotDraft); return true } catch { return false } })()
  const [confirmCloseBobot, setConfirmCloseBobot] = useState(false)
  const closeBobot = () => { if (bobotLock.current) return; if (!bobotDirty) setShowBobot(false); else setConfirmCloseBobot(true) }
  const [columnPage, setColumnPage] = useState(0)
  useUnsavedChanges(dirty.size > 0 || bobotDirty,pending > 0 || bobotSaving)

  const siswa = useMemo(() => rawSiswa.filter((s) => s.nama.toLowerCase().includes(search.toLowerCase())).sort((a, b) => a.nama.localeCompare(b.nama, 'id')), [rawSiswa, search])
  useEffect(() => { db.kelas.get(kelasId).then((k) => { if (!k) return; setTingkat(k.tingkat); setKelasLabel(`${/^kelas\s/i.test(k.nama_kelas) ? k.nama_kelas : `Kelas ${k.nama_kelas}`} · ${k.tahun_ajaran} · Semester ${k.semester}`) }) }, [kelasId])
  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const key = await classWeightKey(db,kelasId)
      const setting = await db.pengaturan.get(key)
      const weights = readGradeWeights(setting?.value)
      if (!cancelled) { setBobot(weights); setWeightKey(key) }
    })().catch(() => { if (!cancelled) setSaveError('Bobot nilai gagal dimuat atau tidak valid. Muat ulang halaman sebelum melanjutkan.') })
    return () => { cancelled = true }
  }, [kelasId])
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 3500); return () => clearTimeout(t) }, [toast])

  const loadMapel = useCallback(async () => {
    const list = await window.electronAPI.mapel.list(kelasId)
    const active=list.filter((item:any)=>item.is_aktif!==0)
    setMapelList(active)
    setMapelId((current) => current && active.some((m) => m.id === current) ? current : active[0]?.id || null)
  }, [kelasId])
  const loadKomponen = useCallback(async () => { const view=kelasId + ':' + mapelId; if (!mapelId) { setKomponen([]); return }; const rows=await window.electronAPI.kolom.list(mapelId); if(viewRef.current===view)setKomponen(rows) }, [mapelId, kelasId])
  const ensureFixedScores = useCallback(async () => {
    if (!mapelId) return
    await ensureDefaultGradeColumns(db,mapelId)
    await loadKomponen()
  }, [mapelId, loadKomponen])
  const loadNilai = useCallback(async () => {
    const view=viewRef.current
    if (!mapelId || rawSiswa.length === 0) { setNilaiMap({...draftRef.current}); return }
    const values = await window.electronAPI.nilai.getAll(mapelId, rawSiswa.map((s) => s.id))
    if(viewRef.current!==view)return
    setNilaiMap({...values,...draftRef.current})
    setDirty(new Set(Object.keys(draftRef.current)))
  }, [mapelId, rawSiswa])
  useEffect(() => { loadMapel() }, [loadMapel])
  useEffect(() => { const view=viewRef.current; const fail=()=>{if(viewRef.current===view)setSaveError('Nilai gagal dimuat. Muat ulang halaman untuk mencoba lagi.')}; void loadKomponen().then(ensureFixedScores).catch(fail); void loadNilai().catch(fail) }, [loadKomponen, loadNilai, ensureFixedScores])

  const switchMapel = (id:number) => {
    if (id === mapelId) return
    if(Object.keys(draftRef.current).length) {setSaveError('Masih ada nilai belum tersimpan. Klik Simpan Perubahan sebelum berganti mata pelajaran.');return}
    setSaveError('');setKomponen([]);setNilaiMap({});setMapelId(id)
  }
  const changeNilai = (key:string,raw:string) => {
    const parsed=raw==='' ? null : Math.min(100,Math.max(0,Number(raw)))
    const value=Number.isNaN(parsed) ? null : parsed
    draftRef.current[key]=value;revisions.current[key]=(revisions.current[key] || 0)+1
    setNilaiMap(m=>({...m,[key]:value}));setDirty(new Set(Object.keys(draftRef.current)))
  }
  const saveCell = (siswaId:number,komponenId:number) => {
    const key=`${siswaId}-${komponenId}`
    if(!(key in draftRef.current))return Promise.resolve()
    const value=draftRef.current[key];const revision=revisions.current[key]
    setPending(n=>n+1)
    const task=saveQueue.current.then(async()=>{
      setSavingKey(key)
      try {
        await window.electronAPI.nilai.save(siswaId,komponenId,value)
        if(revisions.current[key]===revision)delete draftRef.current[key]
        setDirty(new Set(Object.keys(draftRef.current)))
      } catch {setSaveError('Nilai gagal disimpan. Isian tetap tersedia. Klik Simpan Perubahan untuk mencoba lagi.')}
      finally {setSavingKey('');setPending(n=>n-1)}
    })
    saveQueue.current=task
    return task
  }
  const saveAll = async () => {
    setSaveError('')
    const keys=Object.keys(draftRef.current)
    await Promise.all(keys.map(key=>{const [sid,kid]=key.split('-').map(Number);return saveCell(sid,kid)}))
    if(!Object.keys(draftRef.current).length)setToast({type:'success',text:'Semua perubahan nilai berhasil disimpan.'})
  }
  // Katrol langsung tersimpan; nilai lama disimpan sebentar agar bisa dibatalkan.
  const [katrolUndo, setKatrolUndo] = useState<{ siswaId: number; kolomId: number; old: number | null }[] | null>(null)
  useEffect(() => { if (!katrolUndo) return; const t = setTimeout(() => setKatrolUndo(null), 10000); return () => clearTimeout(t) }, [katrolUndo])
  const writeScores = async (items: { siswaId: number; kolomId: number; value: number | null }[]) => {
    for (const it of items) {
      const key = `${it.siswaId}-${it.kolomId}`
      await window.electronAPI.nilai.save(it.siswaId, it.kolomId, it.value)
      delete draftRef.current[key]
    }
    setNilaiMap(m => { const next = { ...m }; for (const it of items) next[`${it.siswaId}-${it.kolomId}`] = it.value; return next })
    setDirty(new Set(Object.keys(draftRef.current)))
  }
  const applyKatrol = async (columnId: number, rows: { id: number; katrol: number }[]) => {
    const undo = rows.map(r => ({ siswaId: r.id, kolomId: columnId, old: nilaiMap[`${r.id}-${columnId}`] ?? null }))
    try { await writeScores(rows.map(r => ({ siswaId: r.id, kolomId: columnId, value: r.katrol }))); setKatrolUndo(undo) }
    catch { setSaveError('Katrol belum tersimpan. Periksa lalu coba lagi.') }
  }
  const undoKatrol = async () => {
    const undo = katrolUndo; if (!undo) return
    setKatrolUndo(null)
    try { await writeScores(undo.map(u => ({ siswaId: u.siswaId, kolomId: u.kolomId, value: u.old }))); setToast({ type: 'success', text: 'Katrol dibatalkan. Nilai kembali seperti semula.' }) }
    catch { setSaveError('Pembatalan katrol gagal. Muat ulang halaman lalu periksa nilai.') }
  }
  const isFixed = (k: PenilaianKolom) => ['UTS', 'UAS'].includes(k.label.toUpperCase())
  const orderedKomponen = orderedGradeColumns(komponen)
  const dailyKomponen = orderedKomponen.filter((item) => !isFixed(item))
  const fixedKomponen = orderedKomponen.filter(isFixed)
  const pageSize = 5
  const totalColumnPages = Math.max(1, Math.ceil(dailyKomponen.length / pageSize))
  const visibleKomponen = [...dailyKomponen.slice(columnPage * pageSize, (columnPage + 1) * pageSize), ...fixedKomponen]
  useEffect(() => { setColumnPage(0) }, [mapelId])
  useEffect(() => { if (columnPage >= totalColumnPages) setColumnPage(totalColumnPages - 1) }, [columnPage, totalColumnPages])
  const average = (sid: number) => { if (!weightKey) return '—'; const result = calculateGrade(komponen,nilaiMap,sid,bobot); return result.akhir === null ? '—' : `${result.akhir.toFixed(1)}${result.lengkap ? '' : ' *'}` }

  // Mapel baru otomatis dapat Harian 1–4 agar tidak mulai dari kosong.
  const ensureDefaultHarian = async (id: number) => {
    const existing = (await window.electronAPI.kolom.list(id)).filter((k: PenilaianKolom) => !isFixed(k))
    if (existing.length) return
    for (let n = 1; n <= 4; n++) await window.electronAPI.kolom.create({ mata_pelajaran_id: id, label: `Harian ${n}`, bobot: 1, tanggal: null, catatan: null, urutan: n })
  }
  const submitMapel = async (e: React.FormEvent) => {
    e.preventDefault(); if(mapelLock.current)return
    mapelLock.current=true;setMapelBusy(true);setMapelError('')
    try {
      if(editMapelId) await editSubject(db,kelasId,editMapelId,mapelForm)
      else {
        if(!mapelForm.nama.trim()) throw new Error('Nama wajib diisi.')
        const created:any = await window.electronAPI.mapel.create({kelas_id:kelasId,...mapelForm,nama:mapelForm.nama.trim(),urutan:mapelList.length+1})
        await loadMapel()
        let newId = created?.id
        if (!newId) { const list = await window.electronAPI.mapel.list(kelasId); newId = list.filter((m:any)=>m.nama===mapelForm.nama.trim()).sort((a:any,b:any)=>b.id-a.id)[0]?.id }
        if (newId) { await ensureDefaultHarian(newId); setMapelId(newId) }
      }
      setEditMapelId(null);setMapelForm({nama:'',kode:''});await loadMapel()
      setToast({type:'success',text:'Mata pelajaran tersimpan.'})
    } catch(error) {setMapelError(error instanceof Error ? error.message : 'Mapel gagal disimpan.')}
    finally {mapelLock.current=false;setMapelBusy(false)}
  }
  const addRecommendations = async () => {
    if(mapelLock.current)return
    mapelLock.current=true;setMapelBusy(true);setMapelError('')
    try {const count=await addRecommendedSubjects(db,kelasId,tingkat);await loadMapel();const list=await window.electronAPI.mapel.list(kelasId);for (const m of list) await ensureDefaultHarian(m.id).catch(()=>{});setToast({type:'success',text:`${count} mapel ditambahkan.`})}
    catch {setMapelError('Rekomendasi gagal ditambahkan.')}
    finally {mapelLock.current=false;setMapelBusy(false)}
  }
  const [jumlahKolom, setJumlahKolom] = useState(4)
  const submitKomponen = async (e: React.FormEvent) => {
    e.preventDefault(); if (!mapelId) return
    const dailyCount = komponen.filter((k) => !isFixed(k)).length
    try {
      if (editKomponen) {
        await window.electronAPI.kolom.update(editKomponen.id, { mata_pelajaran_id: mapelId, label: komponenForm.label || nextDailyLabel(komponen), bobot: 1, tanggal: komponenForm.tanggal || null, catatan: komponenForm.catatan || null, urutan: editKomponen.urutan })
      } else {
        // Tambah sekaligus, bawaan 4 kolom: Harian 1–4. Label mengikuti nomor
        // (mis. Tugas 2 → Tugas 3, 4, 5) agar tidak mengetik satu per satu.
        const total = Math.min(12, Math.max(1, Math.floor(Number(jumlahKolom) || 1)))
        const used = [...komponen]
        const base = komponenForm.label.trim() || nextDailyLabel(komponen)
        const numbered = base.match(/^(.*?)(\d+)$/)
        for (let i = 0; i < total; i++) {
          let label = i === 0 ? base : numbered ? `${numbered[1]}${Number(numbered[2]) + i}` : `${base} ${i + 1}`
          if (used.some((k) => k.label === label)) label = nextDailyLabel(used)
          used.push({ label } as PenilaianKolom)
          await window.electronAPI.kolom.create({ mata_pelajaran_id: mapelId, label, bobot: 1, tanggal: komponenForm.tanggal || null, catatan: komponenForm.catatan || null, urutan: dailyCount + i + 1 })
        }
      }
      setShowKomponen(false); setEditKomponen(null); setKomponenForm({ label: '', bobot: '1', tanggal: '', catatan: '' }); setJumlahKolom(4); await loadKomponen(); setToast({ type: 'success', text: `Komponen penilaian berhasil ${editKomponen ? 'diperbarui' : 'ditambahkan'}.` })
    }
    catch { setToast({ type: 'error', text: 'Komponen penilaian gagal disimpan.' }) }
  }
  const confirmDelete = async () => {
    if (!deleteTarget) return
    if(Object.keys(draftRef.current).length) {setToast({ type: 'error', text: 'Simpan perubahan nilai sebelum menghapus mapel atau komponen.' });return}
    try {
      if (deleteTarget.type === 'mapel') await window.electronAPI.mapel.delete(deleteTarget.id); else await window.electronAPI.kolom.delete(deleteTarget.id)
      setDeleteTarget(null); await (deleteTarget.type === 'mapel' ? loadMapel() : loadKomponen()); setToast({ type: 'success', text: `${deleteTarget.name} berhasil dihapus.` })
    } catch(error) { setToast({ type: 'error', text: error instanceof Error ? error.message : 'Data gagal dihapus.' }) }
  }
  const openKomponen = (item?: PenilaianKolom) => { setEditKomponen(item || null); setJumlahKolom(4); setKomponenForm(item ? { label: item.label, bobot: '1', tanggal: item.tanggal || '', catatan: item.catatan || '' } : { label: nextDailyLabel(komponen), bobot: '1', tanggal: '', catatan: '' }); setShowKomponen(true) }
  const selectedMapel = mapelList.find((m) => m.id === mapelId)
  const saveBobot = async () => {
    if (bobotLock.current || !weightKey) return
    bobotLock.current = true; setBobotSaving(true); setBobotError('')
    try {
      const saved = await saveGradeWeights(db,kelasId,weightKey,bobotDraft)
      setBobot(saved); setShowBobot(false)
      setToast({type:'success',text:'Persentase nilai berhasil disimpan untuk semua mapel pada semester aktif.'})
    } catch(error) { setBobotError(error instanceof Error ? error.message : 'Bobot gagal disimpan. Isian tetap tersedia; coba lagi.') }
    finally { bobotLock.current = false; setBobotSaving(false) }
  }

  return <div className="max-w-[1440px] mx-auto pb-4">{saveError && <p role="alert" className="mb-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">{saveError}</p>}{pending > 0 && <p role="status" className="mb-3 text-sm">Menyimpan perubahan nilai...</p>}
      <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-3 mb-3"><div><div className="flex items-center gap-2"><ScrollText size={21} className="text-emerald-600"/><h1 className="text-xl font-extrabold text-slate-900">Penilaian</h1><button onClick={() => setShowHelp(true)} aria-label="Bantuan penilaian" className="action-teal grid size-11 place-items-center rounded-lg text-slate-500 hover:bg-white"><CircleHelp size={18}/></button></div><p className="text-sm text-slate-500 mt-1">{kelasLabel}</p></div><div className="grid grid-cols-[1.2fr_1fr_1fr_1fr] gap-1.5 sm:gap-2 sm:flex sm:flex-wrap"><button aria-label="Tambah Ulangan Harian" onClick={() => openKomponen()} disabled={!mapelId} className="action-primary rounded-xl bg-teal-700 min-h-11 px-2 sm:px-4 py-2 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-40 flex justify-center gap-1.5 items-center"><Plus size={16} className="shrink-0"/><span className="sm:hidden">Harian</span><span className="hidden sm:inline">Tambah Ulangan Harian</span></button><button aria-label="Pengaturan Nilai" disabled={!weightKey} onClick={() => { setBobotDraft({...bobot}); setBobotError(''); setShowBobot(true) }} className="action-mint rounded-xl border border-slate-200 bg-white min-h-11 px-2 sm:px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 flex justify-center gap-1.5 items-center"><Settings2 size={16} className="shrink-0"/><span className="sm:hidden">Bobot</span><span className="hidden sm:inline">Pengaturan Nilai</span></button><button aria-label="Katrol Nilai" onClick={() => setShowKatrol(true)} disabled={!mapelId || !rawSiswa.length} className="action-teal rounded-xl border border-slate-200 bg-white min-h-11 px-2 sm:px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-40 flex justify-center gap-1.5 items-center"><TrendingUp size={16} className="shrink-0"/><span className="sm:hidden">Katrol</span><span className="hidden sm:inline">Katrol Nilai</span></button><button aria-label="Kelola Mata Pelajaran" onClick={() => setShowMapel(true)} className="action-teal rounded-xl border border-slate-200 bg-white min-h-11 px-2 sm:px-4 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50 flex justify-center gap-1.5 items-center"><BookOpen size={16} className="shrink-0"/><span className="sm:hidden">Mapel</span><span className="hidden sm:inline">Mata Pelajaran</span></button></div></div>

    {mapelList.length === 0 ? <Empty title="Belum ada mata pelajaran" text="Tambahkan mata pelajaran sebelum mulai mengisi nilai." action="Tambah Mata Pelajaran" onAction={() => setShowMapel(true)}/> : <>
      <div className="rounded-xl bg-white border border-slate-200 p-2 sm:p-3 mb-3 flex flex-col md:flex-row gap-2 md:items-center">
        <label className="relative min-w-0 md:w-80"><span className="sr-only">Pilih mata pelajaran</span><BookOpen size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-emerald-700"/><select value={mapelId || ''} onChange={(event) => switchMapel(Number(event.target.value))} disabled={mapelList.length === 0} className="min-h-11 w-full appearance-none rounded-xl border border-emerald-200 bg-emerald-50 py-2 pl-9 pr-10 text-sm font-extrabold text-emerald-900 outline-none focus:border-emerald-500 focus:bg-white focus:ring-2 focus:ring-emerald-500/20">{mapelList.map((item) => <option key={item.id} value={item.id}>{item.nama}</option>)}</select><ChevronDown size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-emerald-700"/></label>
        <div className="relative flex-1 max-w-md"><Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"/><input aria-label="Cari nama siswa" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Cari nama siswa..." className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-9 pr-11 py-2.5 text-base lg:text-sm outline-none focus:bg-white focus:border-emerald-500"/>{search && <button onClick={() => setSearch('')} aria-label="Hapus pencarian" className="absolute right-0 top-1/2 -translate-y-1/2 size-11 grid place-items-center text-slate-400"><X size={14}/></button>}</div>
        {totalColumnPages > 1 && <div className="md:ml-auto hidden lg:flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 p-1"><button disabled={columnPage === 0} onClick={() => setColumnPage((page) => page - 1)} className="rounded-lg p-1.5 hover:bg-white disabled:opacity-30" title="Kolom sebelumnya"><ChevronLeft size={16}/></button><span className="min-w-20 text-center text-xs font-bold text-slate-500">Bagian {columnPage + 1}/{totalColumnPages}</span><button disabled={columnPage === totalColumnPages - 1} onClick={() => setColumnPage((page) => page + 1)} className="rounded-lg p-1.5 hover:bg-white disabled:opacity-30" title="Kolom berikutnya"><ChevronRight size={16}/></button></div>}
      </div>

      <section className="lg:hidden mb-3 rounded-xl border border-slate-200 bg-white" aria-label="Tabel nilai siswa">
        <div className="flex items-center justify-between gap-2 border-b border-slate-200 px-3 py-2 text-xs"><strong className="text-slate-700">Nilai harian & semester</strong><span className="flex items-center text-slate-500">Geser <ChevronRight size={14}/></span></div>
        <div tabIndex={0} role="region" aria-label="Geser untuk melihat semua kolom nilai" className="overflow-x-auto overscroll-x-contain rounded-b-xl">
          <table className="w-max min-w-full table-fixed text-sm"><thead className="border-b border-slate-200 bg-slate-50 text-xs text-slate-500"><tr><th scope="col" className="sticky left-0 z-20 w-28 min-w-28 max-w-28 bg-slate-50 px-3 py-2 text-left">Siswa</th>{orderedKomponen.map(k => <th key={k.id} scope="col" className="w-24 min-w-24 px-2 py-2 text-center"><span className="block max-w-28 break-words">{k.label}</span>{!isFixed(k) && <div className="flex justify-center"><button aria-label={'Edit ' + k.label} onClick={() => openKomponen(k)} className="grid size-11 place-items-center rounded-lg text-teal-700"><Pencil size={14}/></button><button aria-label={'Hapus ' + k.label} onClick={() => setDeleteTarget({type:'komponen',id:k.id,name:k.label})} className="grid size-11 place-items-center rounded-lg text-red-700"><Trash2 size={14}/></button></div>}</th>)}<th scope="col" className="w-20 min-w-20 bg-teal-50 px-2 py-2 text-teal-800">Akhir</th></tr></thead><tbody>{siswa.map(student => <tr key={student.id} className="border-b last:border-0 border-slate-100"> <th scope="row" className="sticky left-0 z-10 w-28 min-w-28 max-w-28 bg-white px-3 py-2 text-left font-semibold shadow-[2px_0_3px_-2px_#94a3b8]"><span className="block break-words">{student.nama}</span></th>{orderedKomponen.map(k => {const key = student.id + '-' + k.id;return <td key={k.id} className="px-2 py-2"><input aria-label={k.label + ' untuk ' + student.nama} placeholder="—" type="number" inputMode="decimal" min="0" max="100" step=".5" value={nilaiMap[key] ?? ''} onChange={e => changeNilai(key,e.target.value)} onBlur={() => saveCell(student.id,k.id)} onKeyDown={e => {if(e.key === 'Enter'){e.preventDefault();e.currentTarget.blur()}}} className={'min-h-11 w-20 rounded-lg border p-1 text-center text-base ' + (dirty.has(key) ? 'border-amber-400 bg-amber-50' : 'border-slate-200 bg-white')}/>{savingKey === key && <span role="status" className="block text-xs text-slate-500">Menyimpan…</span>}</td>})}<td className="bg-teal-50/50 px-2 py-2 text-center font-semibold text-teal-700">{average(student.id)}</td></tr>)}</tbody></table>
        </div>
        {!siswa.length && <p className="p-6 text-center text-sm text-slate-500">{loadingSiswa ? 'Memuat siswa...' : rawSiswa.length ? 'Tidak ada siswa yang cocok.' : 'Tambahkan siswa melalui menu Data Siswa.'}</p>}
      </section>
      <div className="lg:rounded-2xl lg:border lg:border-slate-200 lg:bg-white overflow-hidden"><div className="hidden lg:block overflow-auto max-h-[65vh]"><table className="w-full table-fixed text-xs"><thead className="sticky top-0 z-20"><tr className="bg-slate-50 border-b border-slate-200 text-xs uppercase tracking-wide text-slate-500"><th className="w-8 px-1 py-3 text-center">No.</th><th className="w-36 px-2 py-3 text-left sticky left-0 bg-slate-50 z-30">Nama Siswa</th>{visibleKomponen.map((k) => <th key={k.id} className={`w-[10%] px-1 py-2 text-center ${isFixed(k) ? 'bg-blue-50/70' : ''}`}><div className="text-xs tracking-wider mb-1 text-slate-400">{isFixed(k) ? 'NILAI SEMESTER' : 'NILAI HARIAN'}</div><div className="flex justify-center gap-1 items-center"><span title={k.label} className="normal-case text-slate-700 font-bold">{isFixed(k) ? k.label : `H${dailyKomponen.findIndex((item) => item.id === k.id) + 1}`}</span>{!isFixed(k) && <><button aria-label={'Edit ' + k.label} onClick={() => openKomponen(k)} className="-my-2 grid size-10 place-items-center rounded-lg text-slate-400 hover:bg-emerald-50 hover:text-emerald-700"><Pencil size={14}/></button><button aria-label={'Hapus ' + k.label} onClick={() => setDeleteTarget({ type: 'komponen', id: k.id, name: k.label })} className="-my-2 grid size-10 place-items-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 size={14}/></button></>}</div>{k.tanggal && <div className="normal-case text-xs text-slate-400 font-normal mt-1">{k.tanggal}</div>}</th>)}<th className="w-[10%] px-1 py-2 text-center bg-emerald-50">Nilai Akhir</th></tr></thead><tbody>{siswa.map((s, index) => <tr key={s.id} className={`${index % 2 ? 'bg-slate-50/60' : 'bg-white'} border-b border-slate-100 hover:bg-emerald-50/40`}><td className="px-3 py-2.5 text-center font-semibold text-slate-400">{index + 1}</td><td className={`px-2 py-2.5 sticky left-0 z-10 font-semibold text-slate-800 ${index % 2 ? 'bg-slate-50' : 'bg-white'}`}>{s.nama}</td>{visibleKomponen.map((k) => { const key = `${s.id}-${k.id}`; return <td key={k.id} className={`px-1.5 py-2 text-center ${isFixed(k) ? 'bg-blue-50/30' : ''}`}><div className="relative inline-block"><input aria-label={k.label + ' untuk ' + s.nama} type="number" min="0" max="100" step=".5" value={nilaiMap[key] ?? ''} onChange={(e) => changeNilai(key, e.target.value)} onBlur={() => saveCell(s.id, k.id)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur() } }} className={`w-14 rounded-lg border px-2 py-1.5 text-center font-mono outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 ${dirty.has(key) ? 'border-amber-300 bg-amber-50' : 'border-slate-200 bg-white'}`}/>{savingKey === key && <span className="absolute -right-1 -top-1 w-2 h-2 rounded-full bg-blue-500 animate-pulse"/>}</div></td>})}<td className="px-3 py-2.5 text-center font-extrabold text-emerald-700 bg-emerald-50/40">{average(s.id)}</td></tr>)}</tbody></table>{siswa.length === 0 && !loadingSiswa && <div className="py-14 text-center text-sm text-slate-400">Tidak ada siswa yang cocok dengan pencarian.</div>}</div><div className="px-1 lg:px-4 py-2 lg:py-3 lg:bg-slate-50 lg:border-t border-slate-200 flex flex-wrap gap-2 items-center"><span className="text-xs text-slate-600">Masukkan nilai 0–100 pada kolom Harian, UTS, dan UAS.</span>{dirty.size > 0 && <button disabled={pending > 0} onClick={saveAll} className="min-h-11 rounded-lg bg-teal-700 text-white px-3 py-2 text-xs font-bold flex items-center gap-2"><Save size={14}/>Simpan {dirty.size} Perubahan</button>}</div></div>
    </>}

    {showHelp && <Modal title="Cara Mengisi Nilai" onClose={() => setShowHelp(false)} maxWidth="max-w-md"><ul className="list-disc space-y-2 pl-5 text-sm text-slate-700"><li>Isi nilai <strong>0–100</strong>. Otomatis tersimpan saat pindah isian.</li><li>Klik <strong>+ Harian</strong> untuk menambah ulangan (sekaligus 4 kolom, bisa diubah).</li><li>Geser tabel untuk melihat kolom lain.</li><li>Kosong = belum dinilai. Angka 0 tetap dihitung.</li></ul><p className="mt-3 text-xs text-slate-500">Tanda * pada nilai akhir berarti ada komponen yang belum diisi.</p></Modal>}
    {showKatrol && <KatrolDialog columns={orderedKomponen.map(k => ({ id: k.id as number, label: k.label }))} students={siswa.map(x => ({ id: x.id, nama: x.nama }))} nilaiMap={nilaiMap} onClose={() => setShowKatrol(false)} onApply={applyKatrol}/>}
    {katrolUndo && createPortal(<div role="status" className="fixed inset-x-0 bottom-24 z-[500] flex justify-center px-4 lg:bottom-6"><div className="flex items-center gap-3 rounded-2xl bg-slate-900 px-4 py-3 text-sm font-semibold text-white shadow-xl"><CheckCircle2 size={18} className="shrink-0 text-emerald-400"/><span>Katrol tersimpan untuk {katrolUndo.length} siswa.</span><button type="button" onClick={() => void undoKatrol()} className="min-h-11 rounded-xl bg-white/15 px-3 font-bold hover:bg-white/25">Batalkan</button></div></div>, document.body)}
    {showChooseMapel && <Modal title="Pilih Mata Pelajaran" onClose={() => setShowChooseMapel(false)} maxWidth="max-w-lg"><div className="space-y-1">{dirty.size > 0 && <p role="status" className="mb-3 text-sm text-amber-800">Simpan perubahan nilai sebelum berganti mata pelajaran.</p>}{mapelList.map(m => <button key={m.id} disabled={dirty.size > 0} aria-pressed={m.id === mapelId} onClick={() => { switchMapel(m.id); setShowChooseMapel(false) }} className={'flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 py-3 text-left text-sm disabled:opacity-50 ' + (m.id === mapelId ? 'bg-teal-50 font-semibold text-teal-800' : 'text-slate-700 hover:bg-slate-50')}><span className="break-words">{m.nama}</span>{m.id === mapelId && <CheckCircle2 size={18} className="shrink-0"/>}</button>)}</div></Modal>}
    {showMapel && <Modal title="Mata Pelajaran" onClose={() => {if(!mapelLock.current)setShowMapel(false)}} maxWidth="max-w-lg">
      {mapelError && <p role="alert" className="mb-2 text-sm text-red-700">{mapelError}</p>}
      <fieldset disabled={mapelBusy} className="min-w-0">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 text-xs"><span>Kelas {tingkat} · Fase {getPhaseForGrade(tingkat)}</span><button onClick={addRecommendations} className="min-h-11 rounded-lg bg-emerald-50 px-3 font-semibold text-emerald-700">+ Mapel rekomendasi</button></div>
      <form onSubmit={submitMapel} className="mb-3 flex flex-wrap gap-2">
        <input aria-label="Nama mata pelajaran" required value={mapelForm.nama} onChange={e=>setMapelForm({...mapelForm,nama:e.target.value})} placeholder="Nama mapel" className="field !py-2 flex-1 !w-auto min-w-32"/>
        <input aria-label="Kode mapel" value={mapelForm.kode} onChange={e=>setMapelForm({...mapelForm,kode:e.target.value})} placeholder="Kode" className="field !w-20 !py-2"/>
        <button className="min-h-11 rounded-lg bg-teal-700 px-3 text-sm font-bold text-white">{editMapelId ? 'Simpan' : 'Tambah'}</button>
        {editMapelId && <button type="button" onClick={()=>{setEditMapelId(null);setMapelForm({nama:'',kode:''})}} className="min-h-11 px-2 text-sm">Batal</button>}
      </form>
      <div className="divide-y rounded-lg border border-slate-200">{mapelList.map(m=><div key={m.id} className="flex items-center gap-2 px-3 py-1"><div className="min-w-0 flex-1"><div className="break-words text-sm font-semibold">{m.nama}</div>{m.kode && <div className="text-xs text-slate-400">{m.kode}</div>}</div><button aria-label={`Edit ${m.nama}`} onClick={()=>{setEditMapelId(m.id);setMapelForm({nama:m.nama,kode:m.kode||''});setMapelError('')}} className="size-11 shrink-0 grid place-items-center text-emerald-700"><Pencil size={16}/></button><button aria-label={`Hapus ${m.nama}`} onClick={()=>setDeleteTarget({type:'mapel',id:m.id,name:m.nama})} className="size-11 shrink-0 grid place-items-center text-red-500"><Trash2 size={16}/></button></div>)}</div>
      </fieldset>
    </Modal>}
    {showKomponen && <Modal title={editKomponen ? 'Edit Nilai Harian' : 'Tambah Nilai Harian'} onClose={() => { setShowKomponen(false); setEditKomponen(null) }} footer={<><button onClick={() => setShowKomponen(false)} className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold">Batal</button><button form="komponen-form" className="rounded-xl bg-teal-700 text-white px-5 py-2.5 text-sm font-bold">Simpan</button></>}><form id="komponen-form" onSubmit={submitKomponen} className="space-y-4"><div className={`grid gap-3 ${editKomponen ? '' : 'grid-cols-2'}`}><label className="text-sm font-semibold text-slate-700 block">Nama nilai harian <span className="text-red-500">*</span><input required value={komponenForm.label} onChange={(e) => setKomponenForm({ ...komponenForm, label: e.target.value })} placeholder="Contoh: Harian 1" className="field mt-1.5"/></label>{!editKomponen && <label className="text-sm font-semibold text-slate-700 block">Jumlah kolom<input type="number" min={1} max={12} value={jumlahKolom} onChange={(e) => setJumlahKolom(Number(e.target.value))} className="field mt-1.5"/></label>}</div><div><div className="text-xs font-bold text-slate-500 mb-2">Pilihan nama</div><div className="flex flex-wrap gap-2">{['Harian', 'Tugas', 'Praktik', 'Projek'].map((x) => <button type="button" key={x} onClick={() => setKomponenForm({ ...komponenForm, label: `${x} ${komponen.filter((k) => !isFixed(k)).length + 1}` })} className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-semibold hover:border-emerald-300">{x}</button>)}</div></div><label className="text-sm font-semibold text-slate-700 block">Tanggal <span className="text-slate-400 font-normal">(Opsional)</span><input type="date" value={komponenForm.tanggal} onChange={(e) => setKomponenForm({ ...komponenForm, tanggal: e.target.value })} className="field mt-1.5"/></label><label className="text-sm font-semibold text-slate-700 block">Catatan <span className="text-slate-400 font-normal">(Opsional)</span><input value={komponenForm.catatan} onChange={(e) => setKomponenForm({ ...komponenForm, catatan: e.target.value })} className="field mt-1.5"/></label></form></Modal>}
    {showBobot && <Modal title="Pengaturan Persentase Nilai" onClose={closeBobot} footer={<button disabled={!bobotValid || bobotSaving} onClick={saveBobot} className="rounded-xl bg-teal-700 text-white px-5 py-2.5 text-sm font-bold disabled:opacity-40">{bobotSaving ? 'Menyimpan...' : 'Simpan'}</button>}>
      {bobotError && <p role="alert" className="mb-3 rounded-xl bg-red-50 p-3 text-sm text-red-700">{bobotError}</p>}
      <fieldset disabled={bobotSaving} className="min-w-0 space-y-4">
        <p className="text-sm text-slate-500">Berlaku untuk semua mata pelajaran pada semester aktif. Nilai akhir baru berubah setelah bobot berhasil disimpan.</p>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">{([['harian','Harian'],['uts','UTS'],['uas','UAS']] as const).map(([key,label]) => <label key={key} className="text-sm font-bold">{label}<input type="number" min="0" max="100" step="any" value={bobotDraft[key]} onChange={e => setBobotDraft({...bobotDraft,[key]:Number(e.target.value)})} className="field mt-2"/></label>)}</div>
        <div className={`rounded-xl px-4 py-3 font-bold ${bobotValid ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>Total: {Number((bobotDraft.harian + bobotDraft.uts + bobotDraft.uas).toFixed(4))}%{!bobotValid && <p className="mt-1 text-sm font-normal">Setiap bobot harus 0–100% dan totalnya 100%.</p>}</div>
        <p className="text-xs text-slate-500">Harian dihitung dari rata-rata nilai yang sudah diisi. Nilai 0 tetap dihitung; kolom kosong berarti belum dinilai. Tanda * menunjukkan nilai sementara, memakai perbandingan bobot komponen yang tersedia.</p>
      </fieldset>
    </Modal>}
    <ConfirmDialog open={!!deleteTarget} title={deleteTarget?.type === 'mapel' ? 'Hapus Mata Pelajaran' : 'Hapus Komponen Penilaian'} message={deleteTarget?.type === 'mapel' ? `Hapus ${deleteTarget?.name}? Semua komponen dan nilai semua periode ikut terhapus. Mapel yang masih dipakai jadwal/rencana tidak dapat dihapus.` : `Hapus ${deleteTarget?.name}? Semua nilai siswa pada komponen ini akan ikut terhapus.`} onCancel={() => setDeleteTarget(null)} onConfirm={confirmDelete}/>
    <ConfirmDialog open={confirmCloseBobot} title="Tutup tanpa simpan?" message="Perubahan bobot belum disimpan dan akan hilang." confirmText="Tutup" cancelText="Batal" danger={false} onCancel={() => setConfirmCloseBobot(false)} onConfirm={() => { setConfirmCloseBobot(false); setShowBobot(false) }} />
    {toast && <div className="fixed inset-x-0 top-6 z-[500] flex justify-center pointer-events-none px-4"><div className={`pointer-events-auto flex items-center gap-3 rounded-2xl border bg-white px-5 py-3.5 shadow-xl text-sm font-semibold ${toast.type === 'success' ? 'border-emerald-200 text-emerald-800' : 'border-red-200 text-red-800'}`}>{toast.type === 'success' ? <span className="w-8 h-8 rounded-full bg-emerald-100 grid place-items-center"><CheckCircle2 size={18}/></span> : <span className="w-8 h-8 rounded-full bg-red-100 grid place-items-center"><AlertCircle size={18}/></span>}<span>{toast.text}</span><button aria-label="Tutup pemberitahuan" onClick={() => setToast(null)} className="ml-3 opacity-50"><X size={15}/></button></div></div>}
  </div>
}

function Empty({ title, text, action, onAction }: { title: string; text: string; action: string; onAction: () => void }) { return <div className="rounded-2xl border border-dashed border-slate-300 bg-white py-16 text-center"><ScrollText size={36} className="mx-auto text-slate-300 mb-3"/><h2 className="font-bold text-slate-700">{title}</h2><p className="text-sm text-slate-400 mt-1 mb-4">{text}</p><button onClick={onAction} className="rounded-xl bg-teal-700 text-white px-4 py-2.5 text-sm font-bold"><Plus size={15} className="inline mr-1"/>{action}</button></div> }
