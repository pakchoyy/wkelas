import { useEffect, useRef, useState } from 'react'
import Modal from '../../components/Modal'
import ConfirmDialog from '../../components/ConfirmDialog'
import { ArrowLeft, ChevronRight, ExternalLink, Files, FileText, Folder, FolderOpen, Plus, Upload, Download, Trash2 } from 'lucide-react'
import { db, type PerangkatAjarCache } from '../../../lib/db'
import { backendClients } from '../../../lib/choy-auth'
import { downloadChoyDocument, listChoyDocuments, listChoyFolders, openChoyLink } from '../../../lib/document-service'
import { documentAudience, documentSize, isLinkItem, type ChoyDocument } from '../../../shared/pak-choy-documents'
import ShareFolderButton from '../../components/ShareFolderButton'
import { childFolders, folderPath, linkKind, visibleFolderIds, type ChoyFolder } from '../../../shared/pak-choy-folders'
import SegmentPill from '../../components/SegmentPill'
import { ListSkeleton } from '../../components/PageSkeleton'

const JENIS = ['CP','ATP','Prota','Promes','RPM','Modul Ajar','LKPD']
export default function PerangkatAjar() {
  const [tab,setTab] = useState('resmi')
  const [category,setCategory] = useState('Semua')
  const [docs,setDocs] = useState<any[]>([])
  const [show,setShow] = useState(false)
  const [form,setForm] = useState({judul:'',kategori:'',deskripsi:''})
  const [file,setFile] = useState<File|null>(null)
  const [busy,setBusy] = useState(false)
  const lock = useRef(false)
  const [error,setError] = useState('')
  const [formError,setFormError] = useState('')
  const [loading,setLoading] = useState(true)
  const [confirmDelete, setConfirmDelete] = useState<any | null>(null)
  const [officialDocs,setOfficialDocs] = useState<PerangkatAjarCache[]>([])
  const [cloudDocs,setCloudDocs] = useState<{doc:ChoyDocument;backend:number}[]>([])
  const [folders,setFolders] = useState<ChoyFolder[]>([])
  const [folderId,setFolderId] = useState<string|null>(null)
  const chooseFile = (selected:File|undefined) => {
    if (!selected) return
    setFile(selected)
    setForm(current=>({...current,judul:current.judul.trim() ? current.judul : selected.name.replace(/\.[^.]+$/,'').replace(/[_-]+/g,' ')}))
    setFormError('')
  }
  const load = async () => { try {const [mine,official,cloud]=await Promise.all([window.electronAPI.dokumenSaya.list(),db.perangkat_ajar_cache.filter(item=>(item.status||'draft')==='terbit').reverse().sortBy('updated_at'),Promise.all(backendClients().map((client,backend)=>listChoyDocuments(client).then(docs=>docs.filter(doc=>doc.published).map(doc=>({doc,backend}))).catch(()=>[] as {doc:ChoyDocument;backend:number}[]))).then(lists=>lists.flat())]);setDocs(mine);setOfficialDocs(official);setCloudDocs(cloud);const first=backendClients()[0];if(first)listChoyFolders(first).then(setFolders,()=>setFolders([]))} catch {setError('Daftar dokumen gagal dimuat. Muat ulang halaman.')} finally {setLoading(false)} }
  const openCloud = async (item:{doc:ChoyDocument;backend:number}) => { try { if(isLinkItem(item.doc)) { openChoyLink(item.doc); return } const client0=backendClients()[item.backend]; if(!client0) throw new Error('x'); await downloadChoyDocument(client0,item.doc) } catch { setError('Berkas gagal dibuka. Periksa koneksi lalu coba lagi.') } }
  const downloadCloud = async (item:{doc:ChoyDocument;backend:number}) => { try { const client=backendClients()[item.backend]; if(!client) throw new Error('Backend tidak tersedia'); await downloadChoyDocument(client,item.doc) } catch { setError('Berkas gagal diunduh. Periksa koneksi lalu coba lagi.') } }
  useEffect(() => {load()},[])
  const upload = async (event: React.FormEvent) => {
    event.preventDefault()
    if (lock.current || !file) return
    lock.current=true;setBusy(true);setFormError('')
    try {
      if (!form.judul.trim()) throw new Error('Judul wajib diisi.')
      await window.electronAPI.dokumenSaya.create({...form,judul:form.judul.trim(),file_data:new Uint8Array(await file.arrayBuffer()),format_file:file.name.split('.').pop()?.toLowerCase() || '',ukuran_file:file.size})
      setShow(false);setFile(null);await load()
    } catch {setFormError('Dokumen gagal disimpan. Pilihan berkas dan isian tetap tersedia; silakan coba lagi.')}
    finally {lock.current=false;setBusy(false)}
  }
  const download = (doc:any) => {
    try {
      if (!doc.file_data) throw new Error('Isi berkas ada di perangkat tempat dokumen ini diunggah. Sinkron cloud hanya membawa judulnya; pindahkan berkas lewat file cadangan.')
      const url=URL.createObjectURL(new Blob([new Uint8Array(doc.file_data)],{type:'application/octet-stream'}))
      const anchor=document.createElement('a');anchor.href=url
      anchor.download=`${String(doc.judul || 'dokumen').replace(/[<>:"/\\|?*]/g,'_')}${doc.format_file ? '.'+doc.format_file : ''}`
      document.body.appendChild(anchor);anchor.click();anchor.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000)
    } catch {setError('Berkas gagal diunduh. Periksa apakah dokumen memiliki berkas tersimpan.')}
  }
  const remove = async () => {
    if (lock.current || !confirmDelete) return
    const doc = confirmDelete
    setConfirmDelete(null)
    lock.current=true;setBusy(true);setError('')
    try {await window.electronAPI.dokumenSaya.delete(doc.id);await load()}
    catch {setError('Dokumen gagal dihapus. Silakan coba lagi.')}
    finally {lock.current=false;setBusy(false)}
  }
  const downloadOfficial = async (doc:PerangkatAjarCache) => {
    try {
      if(!doc.file_data) throw new Error('File belum tersedia')
      const url=URL.createObjectURL(new Blob([new Uint8Array(doc.file_data)],{type:'application/octet-stream'}))
      const anchor=document.createElement('a');anchor.href=url;anchor.download=`${doc.judul.replace(/[<>:"/\\|?*]/g,'_')}.${doc.format_file||'file'}`;document.body.appendChild(anchor);anchor.click();anchor.remove();window.setTimeout(()=>URL.revokeObjectURL(url),1000)
      await db.perangkat_ajar_cache.update(doc.id,{sudah_diunduh:(doc.sudah_diunduh||0)+1,diunduh_at:new Date().toISOString()});await load()
    } catch { setError('File Pak Choy belum dapat diunduh.') }
  }
  const atRoot=folderId===null
  const shownOfficial=atRoot?officialDocs.filter(doc=>category==='Semua'||doc.jenis===category):[]
  const visible=visibleFolderIds(folders,cloudDocs.map(({doc})=>({folder_id:doc.folder_id,published:doc.published})))
  const subfolders=childFolders(folders,folderId).filter(folder=>visible.has(folder.id))
  const shownCloud=cloudDocs.filter(({doc})=>(doc.folder_id??null)===folderId).sort((a,b)=>a.doc.title.localeCompare(b.doc.title,'id',{numeric:true}))
  const crumbs=folderPath(folders,folderId)
  return <div className="space-y-3">
    <div className="flex items-center gap-2"><Files size={21} className="text-emerald-600"/><h1 className="text-xl font-bold">Perangkat ajar</h1></div>
    <div className="flex gap-1 rounded-xl relative bg-slate-200/70 p-1"><SegmentPill/>{[['resmi','Ref Dokumen'],['saya','Dokumen Saya']].map(([id,label])=><button key={id} aria-pressed={tab===id} onClick={()=>setTab(id)} className={`relative z-10 min-h-11 flex-1 rounded-lg px-2 py-2 text-sm font-bold transition-colors ${tab===id?'text-teal-700':'text-slate-500 hover:text-slate-700'}`}>{label}</button>)}</div>
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    {tab==='resmi' ? <>
      <div className="flex flex-wrap items-center justify-between gap-2"><p className="text-sm text-slate-500">Referensi perangkat ajar, buku, dan administrasi guru. Pilih folder, lalu buka atau unduh.</p><ShareFolderButton folderId={folderId} name={crumbs[crumbs.length-1]?.name||'Ref Dokumen'}/></div>
      {crumbs.length>0&&<button type="button" onClick={()=>setFolderId(crumbs[crumbs.length-1].parent_id)} className="inline-flex min-h-11 w-fit items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 text-sm font-bold text-slate-700 hover:bg-slate-50"><ArrowLeft size={16}/>Kembali{crumbs.length>1?` ke ${crumbs[crumbs.length-2].name}`:''}</button>}
      {(folders.length>0||crumbs.length>0)&&<nav aria-label="Lokasi folder" className="flex flex-wrap items-center gap-1 text-sm"><button type="button" onClick={()=>setFolderId(null)} className={`min-h-11 rounded-lg px-2 font-bold ${atRoot?'text-slate-900':'text-teal-700 hover:bg-teal-50'}`}>Semua</button>{crumbs.map((folder,index)=><span key={folder.id} className="flex items-center gap-1"><ChevronRight size={15} className="text-slate-400"/><button type="button" onClick={()=>setFolderId(folder.id)} className={`min-h-11 rounded-lg px-2 font-bold ${index===crumbs.length-1?'text-slate-900':'text-teal-700 hover:bg-teal-50'}`}>{folder.name}</button></span>)}</nav>}
      {subfolders.length>0&&<div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">{subfolders.map(folder=><button key={folder.id} type="button" onClick={()=>setFolderId(folder.id)} className="flex min-h-14 items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 text-left hover:bg-slate-50"><span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-50 text-amber-600"><Folder size={20}/></span><span className="min-w-0 flex-1 break-words font-bold text-slate-800">{folder.name}</span><ChevronRight size={17} className="shrink-0 text-slate-400"/></button>)}</div>}
      {atRoot&&officialDocs.length>0&&<div className="flex flex-wrap gap-2" aria-label="Kategori Dokumen Pak Choy">{['Semua',...JENIS].map(item=><button key={item} aria-pressed={category===item} onClick={()=>setCategory(item)} className={`min-h-11 rounded-lg border px-3 text-xs font-semibold ${category===item?'border-teal-700 bg-teal-700 text-white':'border-slate-200 bg-white text-slate-600'}`}>{item}</button>)}</div>}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">{shownCloud.map(({doc,backend})=><article key={`cloud-${backend}-${doc.id}`} className="flex flex-col rounded-xl border border-slate-200 bg-white p-4">{isLinkItem(doc)?<ExternalLink size={22} className="text-teal-700"/>:<FileText size={22} className="text-teal-700"/>}<h3 className="mt-3 break-words font-bold text-slate-800">{doc.title}</h3><p className="mt-1 text-xs text-slate-500">{isLinkItem(doc)?linkKind(doc.link_url):`${doc.category} · ${documentAudience(doc.target_grades)} · ${documentSize(doc.file_size)}`}</p>{doc.description&&<p className="mt-3 flex-1 text-sm leading-6 text-slate-600">{doc.description}</p>}<button onClick={()=>void openCloud({doc,backend})} className="action-mint mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-bold">{isLinkItem(doc)?<><ExternalLink size={16}/>Buka link</>:<><Download size={16}/>Unduh</>}</button></article>)}{shownOfficial.map(doc=><article key={doc.id} className="flex flex-col rounded-xl border border-slate-200 bg-white p-4"><FileText size={22} className="text-teal-700"/><h3 className="mt-3 break-words font-bold text-slate-800">{doc.judul}</h3><p className="mt-1 text-xs text-slate-500">{doc.jenis} · {doc.format_file?.toUpperCase()}</p>{doc.deskripsi&&<p className="mt-3 flex-1 text-sm leading-6 text-slate-600">{doc.deskripsi}</p>}<button onClick={()=>void downloadOfficial(doc)} className="action-mint mt-4 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 text-sm font-bold"><Download size={16}/>Unduh</button></article>)}</div>
      {!shownOfficial.length&&!shownCloud.length&&!subfolders.length&&<div className="flex min-h-48 flex-col items-center justify-center rounded-xl border border-slate-200 bg-white p-6 text-center"><FolderOpen size={30} className="mb-3 text-slate-400"/><h3 className="text-sm font-semibold text-slate-700">{atRoot?(category==='Semua'?'Referensi dokumen belum tersedia':`${category} belum tersedia`):'Folder ini belum berisi dokumen'}</h3><p className="mt-1 text-xs text-slate-500">Dokumen akan muncul setelah diterbitkan oleh Pak Choy.</p></div>}
    </> : <>
      <p className="text-xs text-slate-500">Tersimpan di browser ini. Sertakan berkas dalam backup.</p>
      <button disabled={busy} onClick={()=>{setForm({judul:'',kategori:'',deskripsi:''});setFile(null);setFormError('');setShow(true)}} className="action-primary inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-semibold"><Plus size={17}/>Tambah dokumen</button>
      {loading ? <ListSkeleton label="Memuat dokumen…"/> : <div className="space-y-3">{docs.map(doc=><article key={doc.id} className="rounded-xl border border-slate-200 bg-white p-4">
        <h3 className="font-bold break-words">{doc.judul}</h3><p className="mt-1 text-sm text-slate-500 break-words">{doc.format_file?.toUpperCase()} {doc.kategori && `· ${doc.kategori}`} · {Math.ceil((doc.ukuran_file || 0)/1024)} KB</p>
        {doc.deskripsi && <p className="mt-2 text-sm whitespace-pre-wrap break-words">{doc.deskripsi}</p>}
        <div className="mt-3 flex flex-wrap gap-3"><button onClick={()=>download(doc)} className="action-mint inline-flex min-h-11 items-center gap-2 rounded-lg border px-4 text-sm"><Download size={16}/>Unduh</button><button disabled={busy} onClick={()=>setConfirmDelete(doc)} className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-red-200 px-4 text-sm text-red-700"><Trash2 size={16}/>Hapus</button></div>
      </article>)}{!docs.length && <p className="rounded-lg border border-dashed border-slate-200 bg-white p-5 text-center text-sm text-slate-500">Belum ada berkas. Pilih Tambah dokumen untuk mulai.</p>}</div>}
    </>}
    <ConfirmDialog open={!!confirmDelete} title="Hapus dokumen?" message={confirmDelete ? `Hapus dokumen ${confirmDelete.judul}?` : ''} onCancel={() => setConfirmDelete(null)} onConfirm={remove} />
    {show && <Modal title="Tambah dokumen saya" onClose={()=>{if(!lock.current)setShow(false)}} footer={<button type="submit" form="document-upload" disabled={!file || !form.judul.trim() || busy} className="action-primary min-h-11 w-full rounded-xl px-4 font-semibold disabled:opacity-40">{busy?'Menyimpan...':'Simpan dokumen'}</button>}><form id="document-upload" onSubmit={upload}><fieldset disabled={busy} className="min-w-0 space-y-4">
      {formError && <p role="alert" className="text-sm text-red-700">{formError}</p>}
      <div className="rounded-xl border border-dashed border-teal-200 bg-teal-50/50 p-4">
        {file && <div className="mb-3 flex items-start gap-2"><FileText size={19} className="shrink-0 text-teal-700"/><div className="min-w-0"><p className="break-words text-sm font-semibold text-slate-700">{file.name}</p><p className="mt-1 text-xs text-slate-500">{Math.max(1,Math.ceil(file.size/1024))} KB</p></div></div>}
        <label className="relative flex min-h-11 cursor-pointer items-center justify-center gap-2 rounded-lg border border-teal-200 bg-white px-3 py-2 text-sm font-semibold text-teal-800 focus-within:ring-2 focus-within:ring-teal-600"><Upload size={17}/>{file?'Ganti berkas':'Pilih berkas'}<input aria-label="Pilih berkas dokumen" required type="file" onChange={e=>chooseFile(e.target.files?.[0])} className="absolute inset-0 h-full w-full cursor-pointer opacity-0"/></label>
      </div>
      <label className="block text-xs font-semibold text-slate-600">Judul dokumen<input required value={form.judul} onChange={e=>setForm({...form,judul:e.target.value})} placeholder="Contoh: LKPD Pecahan Kelas 5" className="field mt-1.5"/></label>
      <label className="block text-xs font-semibold text-slate-600">Kategori<select value={form.kategori} onChange={e=>setForm({...form,kategori:e.target.value})} className="field mt-1.5"><option value="">Tanpa kategori</option>{[...JENIS,'Lainnya'].map(item=><option key={item} value={item}>{item}</option>)}</select></label>
      <details><summary className="min-h-11 cursor-pointer content-center text-xs font-semibold text-slate-500">Tambah deskripsi (opsional)</summary><label className="mt-2 block text-xs font-semibold text-slate-600">Deskripsi<textarea value={form.deskripsi} onChange={e=>setForm({...form,deskripsi:e.target.value})} rows={2} className="field mt-1.5"/></label></details>
    </fieldset></form></Modal>}
  </div>
}
