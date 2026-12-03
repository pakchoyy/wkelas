import GradeOptions from '../../components/GradeOptions'
import AvatarPicker from '../../components/AvatarPicker'
import { saveClassPeriod } from '../../../lib/grade-periods'
import { BACKUP_HISTORY_KEY, readBackupHistory, type BackupHistory } from '../../../lib/backup-history'
import { useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { AlertCircle, BookOpen, CheckCircle, CheckCircle2, Database, Download, Image as ImageIcon, Save, School, Upload, X } from 'lucide-react'
import { db } from '../../../lib/db'
import { documentClient } from '../../../lib/document-client'
import { useAppStore } from '../../stores/appStore'
import CloudSyncCard from '../../components/CloudSyncCard'
import Modal from '../../components/Modal'
import ProfileThresholdSettings from '../../components/ProfileThresholdSettings'
import ClassManager from '../../components/ClassManager'
import ThemePicker from '../../components/ThemePicker'
import InstallAppCard from '../../components/InstallAppCard'
import { QUICK_NAV_DEFAULTS, QUICK_NAV_OPTIONS } from '../../components/quick-nav-options'
import { readQuickNav, saveQuickNav } from '../../../lib/quick-nav'
import { useUnsavedChanges } from '../../hooks/useUnsavedChanges'
import SegmentPill from '../../components/SegmentPill'

type Tab = 'profil' | 'kelas' | 'personalisasi' | 'backup'

export default function Pengaturan() {
  const kelasId = useAppStore((s) => s.kelasAktifId) || 1
  return <PengaturanKelas key={kelasId} kelasId={kelasId}/>
}
function PengaturanKelas({kelasId}:{kelasId:number}) {
  const [busy,setBusy] = useState(false)
  const lock = useRef(false)
  const [error,setError] = useState('')
  const [loading,setLoading] = useState(true)
  const [tab, setTab] = useState<Tab>('profil')
  const location = useLocation()
  useEffect(() => {
    const requested = (location.state as { tab?: Tab } | null)?.tab
    setTab(requested === 'backup' || requested === 'kelas' || requested === 'personalisasi' ? requested : 'profil')
  }, [location.key, location.state])
  const [kelas, setKelas] = useState<any>(null)
  const [guru, setGuru] = useState<any>(null)
  const [toast, setToast] = useState('')
  const [savedClass, setSavedClass] = useState('null')
  const [savedTeacher, setSavedTeacher] = useState('null')
  const [account, setAccount] = useState<{email:string;name:string}|null>(null)
  const logoInputRef = useRef<HTMLInputElement | null>(null)
  const classDirty = !loading && JSON.stringify(kelas) !== savedClass
  const teacherDirty = !loading && JSON.stringify(guru) !== savedTeacher
  useUnsavedChanges(classDirty || teacherDirty, busy)
  const load = async () => {
    const k = await db.kelas.get(kelasId) || null
    const g = k?.guru_id ? await db.guru.get(k.guru_id) || null : null
    setKelas(k); setGuru(g)
    setSavedClass(JSON.stringify(k)); setSavedTeacher(JSON.stringify(g))
  }
  useEffect(()=>{load().catch(()=>setError('Pengaturan gagal dimuat. Muat ulang halaman.')).finally(()=>setLoading(false)); const client=documentClient(); if(client) void client.auth.getUser().then(async ({data})=>{ if(!data.user) return; const name=data.user.user_metadata?.full_name || data.user.user_metadata?.name || ''; setAccount({email:data.user.email||'',name}); await client.from('profiles').upsert({id:data.user.id,email:data.user.email||null,full_name:name||null,avatar_url:data.user.user_metadata?.avatar_url||null},{onConflict:'id'}) }).catch(()=>{})},[kelasId])
  useEffect(()=>{if(!toast)return;const timer=setTimeout(()=>setToast(''),2800);return()=>clearTimeout(timer)},[toast])
  // Identitas & personalisasi tersimpan otomatis (tanpa mengunci isian saat mengetik).
  const [autoState,setAutoState] = useState<'idle'|'saving'|'saved'>('idle')
  useEffect(()=>{
    if(!teacherDirty || !guru?.id) return
    setAutoState('saving')
    const timer=setTimeout(async()=>{
      try {
        await db.guru.update(guru.id,{nama:guru.nama,nip:guru.nip,nama_sekolah:guru.nama_sekolah,foto_url:guru.foto_url||'',updated_at:new Date().toISOString()})
        setSavedTeacher(JSON.stringify(guru)); setAutoState('saved')
        const client=documentClient(); const {data}=client ? await client.auth.getUser() : {data:{user:null}}; if(client && data.user) await client.from('profiles').upsert({id:data.user.id,email:data.user.email||null,full_name:guru.nama,avatar_url:data.user.user_metadata?.avatar_url||null},{onConflict:'id'})
      } catch { setAutoState('idle'); setError('Perubahan belum tersimpan. Periksa isian lalu coba lagi.') }
    },800)
    return()=>clearTimeout(timer)
  },[guru,teacherDirty])
  const saveSettings = async (event:React.FormEvent,profile:boolean) => {
    event.preventDefault();if(lock.current || loading)return
    lock.current=true;setBusy(true);setError('')
    try {
      if(profile) {
        if(!guru?.id)throw new Error('Data guru belum tersedia. Muat ulang halaman.')
        const count=await db.guru.update(guru.id,{nama:guru.nama,nip:guru.nip,nama_sekolah:guru.nama_sekolah,foto_url:guru.foto_url||'',updated_at:new Date().toISOString()})
        if(!count)throw new Error('Data guru tidak ditemukan.')
        setSavedTeacher(JSON.stringify(guru))
        const client=documentClient(); const {data}=client ? await client.auth.getUser() : {data:{user:null}}; if(client && data.user) await client.from('profiles').upsert({id:data.user.id,email:data.user.email||null,full_name:guru.nama,avatar_url:data.user.user_metadata?.avatar_url||null},{onConflict:'id'})
        setToast(tab === 'personalisasi' ? 'Personalisasi laporan berhasil disimpan' : 'Identitas sekolah dan guru berhasil disimpan')
      } else {
        if(!kelas?.id)throw new Error('Data kelas belum tersedia. Muat ulang halaman.')
        await saveClassPeriod(db,kelas);setToast('Periode aktif disimpan. Nilai periode lain tetap tersimpan.')
        setSavedClass(JSON.stringify(kelas))
      }
    } catch(error) {setError(error instanceof Error ? error.message : 'Pengaturan gagal disimpan. Isian tetap tersedia; silakan coba lagi.')}
    finally {lock.current=false;setBusy(false)}
  }

  const pickLogo = async (file?: File) => {
    if (!file) return
    setError('')
    if (!file.type.startsWith('image/')) { setError('Logo harus berupa file gambar.'); return }
    if (file.size > 512 * 1024) { setError('Ukuran logo maksimal 512 KB agar laporan tetap ringan.'); return }
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader()
        reader.onload = () => resolve(String(reader.result || ''))
        reader.onerror = reject
        reader.readAsDataURL(file)
      })
      setGuru({...guru,foto_url:dataUrl})
      setToast('Logo dipilih. Klik Simpan Personalisasi agar tersimpan.')
    } catch { setError('Logo belum berhasil dibaca. Coba pilih gambar lain.') }
  }


  const clearLogo = () => {
    setGuru({...guru,foto_url:''})
    setToast('Logo dihapus. Klik Simpan Personalisasi agar tersimpan.')
  }

  const tabs=[{id:'profil' as Tab,label:'Sekolah & Guru',icon:School},{id:'kelas' as Tab,label:'Kelas & Semester',icon:BookOpen},{id:'personalisasi' as Tab,label:'Personalisasi',icon:ImageIcon},{id:'backup' as Tab,label:'Data & Cadangan',icon:Database}]
  return <div className="mx-auto max-w-4xl space-y-4">
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}{loading && <p role="status">Memuat pengaturan...</p>}
    {toast&&<div className="fixed left-1/2 top-20 w-[calc(100%_-_2rem)] max-w-md z-[100] -translate-x-1/2 rounded-xl bg-teal-700 px-5 py-3 text-sm font-bold text-white shadow-xl">{toast}</div>}
    <div><h1 className="text-xl font-extrabold">Pengaturan</h1><p className="mt-1 text-sm text-slate-500">Data di sini digunakan pada dashboard, jurnal, dan laporan.</p></div>
    {(classDirty || teacherDirty) && <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">Belum disimpan: {[teacherDirty && 'Sekolah & Guru', classDirty && 'Kelas & Semester'].filter(Boolean).join(', ')}. Isian tetap ada saat berpindah tab. Simpan pada masing-masing tab sebelum meninggalkan halaman.</p>}
    <div className="grid grid-cols-2 gap-1 rounded-xl relative bg-slate-200/70 p-1 sm:flex sm:w-fit sm:max-w-full"><SegmentPill/>{tabs.map((item)=><button disabled={busy} aria-pressed={tab===item.id} key={item.id} onClick={()=>setTab(item.id)} className={`relative z-10 flex min-h-11 items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-center text-sm sm:justify-start sm:whitespace-nowrap sm:px-4 font-bold transition-colors ${tab===item.id?'text-emerald-700':'text-slate-500 hover:text-slate-800'}`}><item.icon size={16}/>{item.label}</button>)}</div>
    {tab==='profil'&&account&&<div className="rounded-2xl border border-teal-100 bg-teal-50 p-4 text-sm text-teal-900"><strong>Akun masuk</strong><p className="mt-1">{account.name||'Pengguna'} · {account.email}</p><p className="mt-1 text-xs text-teal-700">Profil akun tersimpan otomatis saat tersambung ke cloud.</p></div>}
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      {tab==='profil'&&<form onSubmit={e=>saveSettings(e,true)}><fieldset disabled={busy || loading} className="min-w-0 space-y-4"><div><h3 className="font-extrabold">Identitas sekolah dan guru</h3><p className="mt-1 text-xs text-slate-400">Akan ditampilkan pada kop jurnal dan laporan.</p></div><label className="block text-sm font-bold">Nama sekolah<input required value={guru?.nama_sekolah||''} onChange={(e)=>setGuru({...guru,nama_sekolah:e.target.value})} className="field mt-1.5"/></label><div className="grid gap-3 md:grid-cols-2"><label className="text-sm font-bold">Nama wali kelas<input required value={guru?.nama||''} onChange={(e)=>setGuru({...guru,nama:e.target.value})} className="field mt-1.5"/></label><label className="text-sm font-bold">NIP <span className="font-normal text-slate-400">(opsional)</span><input value={guru?.nip||''} onChange={(e)=>setGuru({...guru,nip:e.target.value})} className="field mt-1.5"/></label></div><p aria-live="polite" className="flex min-h-11 items-center gap-1.5 text-sm">{autoState === 'saving' ? <span className="text-slate-500">Menyimpan…</span> : autoState === 'saved' ? <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700"><CheckCircle2 size={16} aria-hidden="true" className="pop-in"/>Tersimpan otomatis</span> : <span className="text-slate-500">Perubahan tersimpan otomatis.</span>}</p></fieldset></form>}
      {tab==='profil'&&<AvatarPicker name={guru?.nama||''}/>}
      {tab==='personalisasi'&&<div className="mb-6 border-b border-slate-100 pb-5"><ThemePicker/></div>}
      {tab==='personalisasi'&&<div className="mb-6 border-b border-slate-100 pb-5"><InstallAppCard/></div>}
      {tab==='personalisasi'&&<div className="mb-2"><QuickNavPicker notify={setToast}/></div>}
      {tab==='personalisasi'&&<form onSubmit={e=>saveSettings(e,true)}><fieldset disabled={busy || loading} className="min-w-0 space-y-5"><div><h3 className="font-extrabold">Personalisasi laporan</h3><p className="mt-1 text-sm text-slate-500">Atur logo yang muncul di kop laporan, jurnal, dan hasil cetak/PDF.</p></div><section className="rounded-3xl border border-slate-200 bg-slate-50 p-4 sm:p-5"><div className="flex flex-col gap-5 sm:flex-row sm:items-center"><span className="grid size-24 shrink-0 place-items-center overflow-hidden rounded-2xl border border-slate-200 bg-white text-emerald-700 shadow-sm">{guru?.foto_url?<img src={guru.foto_url} alt="" className="size-full object-contain p-2"/>:<ImageIcon size={30}/>}</span><div className="min-w-0 flex-1"><h4 className="font-extrabold text-slate-800">Logo sekolah / aplikasi</h4><p className="mt-1 text-sm leading-6 text-slate-500">Gunakan logo persegi atau PNG transparan. Batas 512 KB agar cepat dibuka di HP.</p><div className="mt-4 flex flex-wrap gap-2"><button type="button" onClick={()=>logoInputRef.current?.click()} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-teal-700 px-4 text-sm font-bold text-white shadow-sm hover:bg-teal-800"><Upload size={16}/>Pilih logo</button>{guru?.foto_url&&<button type="button" onClick={clearLogo} className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap rounded-xl border border-red-200 bg-white px-3 text-sm font-bold text-red-600 hover:bg-red-50"><X size={16}/>Hapus</button>}</div></div></div><input ref={logoInputRef} type="file" accept="image/*" className="hidden" onChange={event=>void pickLogo(event.target.files?.[0])}/></section><p aria-live="polite" className="flex min-h-11 items-center gap-1.5 text-sm">{autoState === 'saving' ? <span className="text-slate-500">Menyimpan…</span> : autoState === 'saved' ? <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700"><CheckCircle2 size={16} aria-hidden="true" className="pop-in"/>Tersimpan otomatis</span> : <span className="text-slate-500">Perubahan tersimpan otomatis.</span>}</p></fieldset></form>}
      {tab==='kelas'&&<form onSubmit={e=>saveSettings(e,false)}><fieldset disabled={busy || loading} className="min-w-0 space-y-4"><div><h3 className="font-extrabold">Kelas dan periode akademik</h3><p className="mt-1 text-xs text-slate-400">Nilai dan bobot dipisahkan menurut tahun ajaran dan semester. Untuk membuka nilai lama, pilih kembali periode sebelumnya. Data siswa dan jadwal tetap digunakan. Nilai lama yang belum memiliki periode mengikuti periode kelas sebelum perubahan pertama.</p></div><div className="grid gap-3 md:grid-cols-2"><label className="text-sm font-bold">Nama kelas<input required value={kelas?.nama_kelas||''} onChange={(e)=>setKelas({...kelas,nama_kelas:e.target.value})} className="field mt-1.5"/></label><label className="text-sm font-bold">Tingkat kelas<select value={kelas?.tingkat||'1'} onChange={(e)=>setKelas({...kelas,tingkat:e.target.value})} className="field mt-1.5"><GradeOptions/></select></label><label className="text-sm font-bold">Tahun ajaran<input required value={kelas?.tahun_ajaran||''} onChange={(e)=>setKelas({...kelas,tahun_ajaran:e.target.value})} className="field mt-1.5" placeholder="2026/2027"/></label><label className="text-sm font-bold">Semester<select value={kelas?.semester||1} onChange={(e)=>setKelas({...kelas,semester:Number(e.target.value)})} className="field mt-1.5"><option value={1}>Semester 1 (Ganjil)</option><option value={2}>Semester 2 (Genap)</option></select></label></div><button className="flex min-h-11 items-center gap-2 rounded-xl bg-teal-700 px-5 py-2.5 text-sm font-bold text-white"><Save size={16}/>Simpan kelas</button></fieldset></form>}
      {tab==='kelas'&&<ClassManager/>}
      {tab==='kelas'&&<ProfileThresholdSettings kelasId={kelasId}/>}
      {tab==='backup'&&<Backup/>}
    </div>
  </div>
}

function QuickNavPicker({ notify }: { notify: (text: string) => void }) {
  const [paths, setPaths] = useState<string[]>(QUICK_NAV_DEFAULTS)
  const [saving, setSaving] = useState(false)
  useEffect(() => { void readQuickNav().then(setPaths).catch(() => {}) }, [])
  const save = async () => {
    setSaving(true)
    try {
      const resolved = await saveQuickNav(paths)
      setPaths(resolved)
      window.dispatchEvent(new Event('bgy-quick-nav'))
      notify('Menu cepat disimpan. Berlaku di navigasi bawah HP.')
    } finally { setSaving(false) }
  }
  return <div className="space-y-2">
    <h4 className="font-extrabold">Menu cepat</h4>
    <p className="text-sm text-slate-500">Beranda dan Menu dikunci. Pilih 3 jalan pintas untuk navigasi bawah HP (maksimal 5 menu).</p>
    <div className="grid gap-2 sm:grid-cols-3">
      {[0, 1, 2].map((i) => <label key={i} className="text-xs font-bold text-slate-600">Slot {i + 1}<select value={paths[i] || ''} onChange={(e) => setPaths((cur) => { const next = [...cur]; next[i] = e.target.value; return next })} className="field mt-1.5">{QUICK_NAV_OPTIONS.map((o) => <option key={o.to} value={o.to}>{o.label}</option>)}</select></label>)}
    </div>
    <button disabled={saving} onClick={() => void save()} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-teal-700 px-5 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-50"><Save size={16}/>{saving ? 'Menyimpan…' : 'Simpan Menu Cepat'}</button>
  </div>
}

function Backup() {
  const [msg, setMsg] = useState<{ok:boolean;text:string}|null>(null)
  const [busy, setBusy] = useState(false)
  const lock = useRef(false)
  const [history, setHistory] = useState<BackupHistory | null>(null)
  useUnsavedChanges(false, busy)
  const checkHistory = () => {
    try { setHistory(readBackupHistory(localStorage.getItem(BACKUP_HISTORY_KEY))) } catch { setHistory(null) }
  }
  useEffect(() => { checkHistory() }, [])
  const [protect, setProtect] = useState(false)
  const [pw, setPw] = useState({ a: '', b: '' })
  const [ask, setAsk] = useState<{ value: string; resolve: (v: string | null) => void } | null>(null)
  const askPassword = () => new Promise<string | null>(resolve => setAsk({ value: '', resolve }))
  const run = async (action: 'create' | 'restore') => {
    if (lock.current) return
    if (action === 'create' && protect) {
      if (pw.a.length < 8) { setMsg({ok:false,text:'Kata sandi cadangan minimal 8 karakter.'}); return }
      if (pw.a !== pw.b) { setMsg({ok:false,text:'Ulangi kata sandi belum sama.'}); return }
    }
    lock.current = true
    setBusy(true)
    setMsg(null)
    try {
      const result = action === 'create' ? await window.electronAPI.backup.create(protect ? pw.a : undefined) : await window.electronAPI.backup.restore(askPassword)
      if (!result.success) {
        setMsg({ok:false,text:result.error || 'Pemilihan file dibatalkan. Data tidak diubah.'})
        return
      }
      if (action === 'create') { setMsg({ok:true,text:`Cadangan tersimpan: ${result.path}.${protect ? ' File dilindungi kata sandi — simpan kata sandinya, tanpa itu file tidak bisa dibuka.' : ''}`}); checkHistory() }
      else {
        setMsg({ok:true,text:'Data berhasil dipulihkan. Aplikasi akan dimuat ulang.'})
        setTimeout(() => window.location.reload(), 1300)
      }
    } catch {
      setMsg({ok:false,text:action === 'create' ? 'Cadangan gagal dibuat. Coba lagi; data Anda tetap tersimpan di browser ini.' : 'Pemulihan gagal. Data sebelumnya tetap tersimpan. Periksa file cadangan dan coba lagi.'})
    } finally { lock.current = false; setBusy(false) }
  }
  return <div className="space-y-4">
    <div><h3 className="font-extrabold">Data & cadangan</h3><p className="mt-1 text-sm text-slate-500">Data tersimpan di browser ini. Buat cadangan sebelum pindah perangkat.</p></div>
    <p className="text-sm text-slate-600">Terakhir: {history ? new Intl.DateTimeFormat('id-ID',{dateStyle:'medium',timeStyle:'short'}).format(new Date(history.startedAt)) : 'belum ada'}</p>
    <div className="grid gap-3 md:grid-cols-2">
      <button disabled={busy} onClick={() => run('create')} className="flex items-center gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-left text-emerald-800 disabled:opacity-50"><Download size={20}/><span><strong className="block">Buat cadangan</strong><small>Simpan ke file .bgy</small></span></button>
      <button disabled={busy} onClick={() => run('restore')} className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 text-left text-slate-700 disabled:opacity-50"><Upload size={20}/><span><strong className="block">Pulihkan data</strong><small>Dari file .bgy</small></span></button>
    </div>
    <div className="rounded-xl border border-slate-200 p-3">
      <label className="flex min-h-11 items-center gap-2 text-sm font-bold text-slate-700"><input type="checkbox" checked={protect} onChange={e => setProtect(e.target.checked)} className="size-4 accent-teal-700"/>Lindungi cadangan dengan kata sandi</label>
      <p className="text-xs text-slate-500">File berisi data siswa. Dengan kata sandi, isi file tidak bisa dibaca orang lain bila file tersebar.</p>
      {protect && <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-bold">Kata sandi<input type="password" autoComplete="new-password" value={pw.a} onChange={e => setPw({ ...pw, a: e.target.value })} className="field mt-1.5" placeholder="Minimal 8 karakter"/></label>
        <label className="text-sm font-bold">Ulangi kata sandi<input type="password" autoComplete="new-password" value={pw.b} onChange={e => setPw({ ...pw, b: e.target.value })} className="field mt-1.5"/></label>
      </div>}
    </div>
    {busy && <p role="status" className="text-sm text-slate-500">Memproses…</p>}
    {ask && <Modal title="Buka cadangan terlindungi" onClose={() => { ask.resolve(null); setAsk(null) }} footer={<button type="submit" form="backup-pw-form" className="min-h-11 w-full rounded-xl bg-teal-700 px-4 font-bold text-white">Buka file</button>}>
      <form id="backup-pw-form" onSubmit={e => { e.preventDefault(); ask.resolve(ask.value); setAsk(null) }}>
        <label className="block text-sm font-bold">Kata sandi cadangan<input type="password" autoFocus value={ask.value} onChange={e => setAsk({ ...ask, value: e.target.value })} className="field mt-1.5"/></label>
      </form>
    </Modal>}
    <CloudSyncCard/>
    {msg && <div role={msg.ok ? 'status' : 'alert'} className={`flex items-center gap-2 rounded-xl p-3 text-sm font-semibold ${msg.ok?'bg-emerald-50 text-emerald-700':'bg-red-50 text-red-700'}`}>{msg.ok ? <CheckCircle size={17}/> : <AlertCircle size={17}/>} {msg.text}</div>}
  </div>
}
