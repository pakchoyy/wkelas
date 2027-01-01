import Toast from '../../components/Toast'
import { bacaExcel, unduhExcel } from '../../lib/spreadsheet'
import LessonBellToggle from '../../components/LessonBellToggle'
import { excelTime, schedulePreset, defaultTime, jamDiHari, jamUmum, sambungJam, validateTime, type Jam, type JamHari } from '../../../shared/schedule'
import { HARI } from '../../../shared/hari'
import { cekBentrok, importSchedule, markScheduleBreak, simpanDenganJam, type UbahJam } from '../../../lib/schedule-storage'
import { useState, useEffect, useRef } from 'react'
import { Download, Settings2, Trash2, Upload } from 'lucide-react'
import { useAppStore } from '../../stores/appStore'
import ConfirmDialog from '../../components/ConfirmDialog'
import type { Jadwal as JadwalType, MataPelajaran } from '../../../shared/types'
import { db } from '../../../lib/db'
import Modal from '../../components/Modal'

const ISTIRAHAT_UMUM = [{mulai:'09:00',selesai:'09:30'},{mulai:'12:00',selesai:'12:30'}]
const DEFAULT_KEGIATAN = ['Upacara', 'Sholat Dhuha / Doa', 'Literasi & Numerasi', "Tadarus Al-Qur'an", 'Senam Pagi / Jalan Sehat', 'Apel Pagi / Karakter']
export default function Jadwal() {
  const kelasId = useAppStore((s) => s.kelasAktifId) || 1
  const [importing, setImporting] = useState(false)
  const importLock = useRef(false)
  const [importResult, setImportResult] = useState<{ok:number;dilewati:number;gagal:number;pesan:string[]}|null>(null)
  const [data, setData] = useState<JadwalType[]>([])
  const [mapelList, setMapelList] = useState<MataPelajaran[]>([])
  const [showForm, setShowForm] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [usePreset, setUsePreset] = useState(false)
  const [preset, setPreset] = useState({start:'07:00',breakAfter:3,breakMinutes:15})
  const [menitJP, setMenitJP] = useState(40)
  const settingsLock = useRef(false)
  const [settingsBusy, setSettingsBusy] = useState(false)
  const [settingsError, setSettingsError] = useState('')
  const [settingsDraft, setSettingsDraft] = useState({hariSekolah:5,jumlahJam:10,menitJP:40})
  const [settingsBreaks, setSettingsBreaks] = useState<number[]>([])
  const [settingsTimes, setSettingsTimes] = useState<Record<number,{mulai:string;selesai:string}>>({})
  const [hariSekolah, setHariSekolah] = useState<5 | 6>(5)
  const [selectedDay, setSelectedDay] = useState(() => { const day = new Date().getDay(); return day >= 1 && day <= 5 ? day : 1 })
  const activeDay = Math.min(selectedDay, hariSekolah)
  const [jumlahJam, setJumlahJam] = useState(10)
  const [waktuJam, setWaktuJam] = useState<Record<number,{mulai:string;selesai:string}>>({})
  const [istirahat, setIstirahat] = useState<number[]>([])
  const [waktuHari, setWaktuHari] = useState<JamHari>({})
  const jamDi = (hari: number, jam: number) => jamDiHari(hari, jam, { waktuJam, waktuHari, menitJP, istirahat }, data)
  const [settingsHari, setSettingsHari] = useState<JamHari>({})
  const [hariAtur, setHariAtur] = useState(1)
  const [ubahJam, setUbahJam] = useState<UbahJam>({ cakupan: 'hari', geser: true })
  const [kegiatanKhusus, setKegiatanKhusus] = useState<string[]>(DEFAULT_KEGIATAN)
  const [kegiatanDraft, setKegiatanDraft] = useState('')
  const [ketik, setKetik] = useState(false) // nama kegiatan diketik sendiri, tidak dari daftar
  const [semuaHari, setSemuaHari] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)
  const [toast, setToast] = useState<{ text: string; error?: boolean } | null>(null)
  const [form, setForm] = useState({ hari: 1, jam_ke: 1, jam_mulai: '07:00', jam_selesai: '08:00', mata_pelajaran_id: '', nama_mapel_custom: '', nama_guru: '', ruang: '' })
  const [confirmImport, setConfirmImport] = useState<{ file: File; rows: number } | null>(null)
  const [pendingImport, setPendingImport] = useState<{ parsed: any[]; errors: string[] } | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<number | null>(null)
  const [confirmBreakRow, setConfirmBreakRow] = useState<{ jam: number; filled: number } | null>(null)

  const load = async () => {
    setData(await window.electronAPI.jadwal.list(kelasId))
    setMapelList((await window.electronAPI.mapel.list(kelasId)).filter((item:any)=>item.is_aktif!==0))
  }

  useEffect(() => { load(); db.pengaturan.get(`presensi_${kelasId}`).then((x) => { if (x?.value) try { setHariSekolah(JSON.parse(x.value).hariSekolah || 5) } catch {} }); db.pengaturan.get(`jadwal_${kelasId}`).then((x) => { if (x?.value) try { const cfg=JSON.parse(x.value); const total=cfg.jumlahJam||10; setJumlahJam(total); setWaktuJam(cfg.waktuJam||{}); setWaktuHari(cfg.waktuHari||{}); setMenitJP(Number.isInteger(cfg.menitJP) && cfg.menitJP >= 10 && cfg.menitJP <= 90 ? cfg.menitJP : 40); const breaks=Array.isArray(cfg.istirahat) ? cfg.istirahat.filter((jam:number) => jam >= 1 && jam <= total) : []; setIstirahat(breaks.length >= total ? [] : breaks); setKegiatanKhusus(Array.isArray(cfg.kegiatanKhusus) && cfg.kegiatanKhusus.length ? cfg.kegiatanKhusus : DEFAULT_KEGIATAN) } catch {} }) }, [kelasId])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    try {
      const kegiatan = form.nama_mapel_custom.trim()
      if (!form.mata_pelajaran_id && !kegiatan) throw new Error('Pilih mata pelajaran atau kegiatan dulu.')
      const isi = { ...form, kelas_id: kelasId, nama_mapel_custom: kegiatan, mata_pelajaran_id: kegiatan ? null : parseInt(form.mata_pelajaran_id) }
      const simpan = { ...isi, ...(editId ? { id: editId } : {}) }
      if (jamBerubah) await simpanDenganJam(db, simpan, ubahJam)
      else await window.electronAPI.jadwal.save(simpan)
      // Jam hari lain bisa berbeda, jadi dibaca ulang setelah perubahan di atas.
      const aturan = JSON.parse((await db.pengaturan.get(`jadwal_${kelasId}`))?.value || '{}')
      const terbaru = await db.jadwal.where({ kelas_id: kelasId }).toArray()
      setWaktuJam(aturan.waktuJam || {}); setWaktuHari(aturan.waktuHari || {})
      let hariIkut = 0, hariDilewati = 0
      if (semuaHari) for (let hari = 1; hari <= hariSekolah; hari++) {
        if (hari === form.hari) continue
        if (data.some(x => x.id !== editId && x.hari === hari && x.jam_ke === form.jam_ke)) { hariDilewati++; continue }
        const t = jamDiHari(hari, form.jam_ke, aturan, terbaru)
        try { await window.electronAPI.jadwal.save({ ...isi, hari, jam_mulai: t.mulai, jam_selesai: t.selesai }); hariIkut++ } catch { hariDilewati++ } // misalnya bentrok jam di hari itu
      }
      setShowForm(false); setEditId(null)
      setForm({ hari: 1, jam_ke: 1, jam_mulai: '07:00', jam_selesai: '08:00', mata_pelajaran_id: '', nama_mapel_custom: '', nama_guru: '', ruang: '' })
      await load(); setToast({ text: semuaHari ? `Tersimpan di ${hariIkut + 1} hari.${hariDilewati ? ` ${hariDilewati} hari dilewati karena jamnya sudah terpakai.` : ''}` : 'Jadwal berhasil disimpan' })
    } catch (error) { setToast({ text: error instanceof Error ? error.message : 'Jadwal gagal disimpan', error: true }) }
  }

  const handleEdit = (item: JadwalType) => {
    setSemuaHari(false); setKetik(!!item.nama_mapel_custom && !kegiatanKhusus.includes(item.nama_mapel_custom))
    setEditId(item.id); setUbahJam({ cakupan: 'hari', geser: true })
    setForm({ hari: item.hari, jam_ke: item.jam_ke, jam_mulai: jamDi(item.hari, item.jam_ke).mulai, jam_selesai: jamDi(item.hari, item.jam_ke).selesai, mata_pelajaran_id: item.mata_pelajaran_id?.toString() || '', nama_mapel_custom: item.nama_mapel_custom || '', nama_guru: item.nama_guru || '', ruang: item.ruang || '' })
    setShowForm(true)
  }
  // Jam di form beda dari jam barisnya: tanya berlaku untuk hari itu saja atau semua hari.
  const jamAsal = jamDi(form.hari, form.jam_ke)
  const jamBerubah = showForm && (form.jam_mulai !== jamAsal.mulai || form.jam_selesai !== jamAsal.selesai)
  const pindahSlot = (hari: number, jam: number) => { const t = jamDi(hari, jam || 1); setForm({ ...form, hari, jam_ke: jam, jam_mulai: t.mulai, jam_selesai: t.selesai }) }
  const handleCell = (hari: number, jam: number, item?: JadwalType) => { if (item) return handleEdit(item); setEditId(null); setSemuaHari(false); setKetik(false); setUbahJam({ cakupan: 'hari', geser: true }); setForm({ hari, jam_ke: jam, jam_mulai: jamDi(hari,jam).mulai, jam_selesai: jamDi(hari,jam).selesai, mata_pelajaran_id: '', nama_mapel_custom: '', nama_guru: '', ruang: '' }); setShowForm(true) }
  const storeScheduleSettings = async (nextTimes=waktuJam,nextBreaks=istirahat,nextActivities=kegiatanKhusus) => db.pengaturan.put({ key:`jadwal_${kelasId}`,value:JSON.stringify({jumlahJam,menitJP,waktuJam:nextTimes,waktuHari,istirahat:nextBreaks,kegiatanKhusus:nextActivities}),updated_at:new Date().toISOString() })
  const umumDraft = (jam: number) => settingsTimes[jam] || jamUmum(jam, { waktuJam, waktuHari, menitJP: settingsDraft.menitJP, istirahat: settingsBreaks }, data)
  const barisDraft = Array.from({ length: Math.min(16, Math.max(0, settingsDraft.jumlahJam || 0)) }, (_, i) => i + 1)
  const sambungHari = () => { const baris = sambungJam(barisDraft.map(jam => settingsHari[hariAtur]?.[jam] || umumDraft(jam))); setSettingsHari(x => ({ ...x, [hariAtur]: Object.fromEntries(barisDraft.map((jam, i) => [jam, baris[i]])) })) }
  const openSettings = () => {
    setSettingsDraft({hariSekolah,jumlahJam,menitJP}); setUsePreset(false); setSettingsError('')
    setSettingsBreaks([...istirahat])
    // Baris istirahat lama yang belum punya jam: isi jam umum (09.00 & 12.00).
    const sorted = [...istirahat].sort((a,b) => a - b)
    const backfill: Record<number,{mulai:string;selesai:string}> = {}
    sorted.forEach((jam, index) => { if (!waktuJam[jam] && ISTIRAHAT_UMUM[index]) backfill[jam] = {...ISTIRAHAT_UMUM[index]} })
    setSettingsTimes({...waktuJam, ...backfill}); setSettingsHari(structuredClone(waktuHari)); setHariAtur(activeDay)
    setShowSettings(true)
  }
  const saveSettings = async (applyAll = false) => {
    if (settingsLock.current) return
    settingsLock.current = true; setSettingsBusy(true); setSettingsError('')
    try {
      if (![5,6].includes(settingsDraft.hariSekolah) || !Number.isInteger(settingsDraft.jumlahJam) || settingsDraft.jumlahJam < 1 || settingsDraft.jumlahJam > 16) throw new Error('Pilih 5 atau 6 hari dan 1–16 jam pelajaran.')
      if (!Number.isInteger(settingsDraft.menitJP) || settingsDraft.menitJP < 10 || settingsDraft.menitJP > 90) throw new Error('Menit per JP 10–90 menit.')
      const timing = usePreset ? schedulePreset(settingsDraft.jumlahJam, preset.start, settingsDraft.menitJP, preset.breakAfter, preset.breakMinutes) : null
      const finalBreaks = (timing ? timing.istirahat : settingsBreaks.filter(jam => jam >= 1 && jam <= settingsDraft.jumlahJam)).sort((a,b) => a - b)
      if (finalBreaks.length >= settingsDraft.jumlahJam) throw new Error('Sisakan minimal satu JP untuk pelajaran.')
      const finalTimes = {...settingsTimes, ...(timing ? timing.waktuJam : {})}
      // Samakan jam: baris tanpa jam eksplisit dihitung berurutan (1 JP = menitJP, istirahat 30 mnt),
      // lalu tulis ke semua jadwal tersimpan. Memperbaiki jam lama seperti 07.00–08.20.
      if (applyAll) for (let jam = 1; jam <= settingsDraft.jumlahJam; jam++) if (!finalTimes[jam]) finalTimes[jam] = defaultTime(jam, settingsDraft.menitJP, finalBreaks)
      const finalHari: JamHari = {}
      await db.transaction('rw',[db.jadwal,db.pengaturan],async () => {
        const current = await db.jadwal.where({kelas_id:kelasId}).toArray()
        if (current.some(r => r.hari > settingsDraft.hariSekolah || r.jam_ke > settingsDraft.jumlahJam)) throw new Error('Masih ada jadwal di luar batas baru. Pindahkan atau hapus jadwal tersebut terlebih dahulu.')
        if (current.some(row => finalBreaks.includes(row.jam_ke))) throw new Error('Baris istirahat masih berisi mapel. Pindahkan mapelnya sebelum menyimpan.')
        // Jam khusus per hari: buang yang di luar batas, pastikan urutannya benar.
        for (const hari of Object.keys(settingsHari)) {
          const isi = Object.entries(settingsHari[Number(hari)]).filter(([jam]) => Number(jam) <= settingsDraft.jumlahJam)
          if (Number(hari) > settingsDraft.hariSekolah || !isi.length) continue
          for (const [jam, t] of isi) try { validateTime(t.mulai, t.selesai) } catch { throw new Error(`Jam khusus ${HARI[Number(hari) - 1]} baris ${jam}: waktu selesai harus setelah mulai.`) }
          finalHari[Number(hari)] = Object.fromEntries(isi)
        }
        if(timing) for(const row of current) await db.jadwal.update(row.id!,{jam_mulai:timing.waktuJam[row.jam_ke].mulai,jam_selesai:timing.waktuJam[row.jam_ke].selesai})
        if(applyAll) for(const row of current) { const t = finalTimes[row.jam_ke]; if (t) await db.jadwal.update(row.id!,{jam_mulai:t.mulai,jam_selesai:t.selesai}) }
        // Jam umum yang baru diubah ikut dipakai jadwal yang sudah tersimpan.
        for (const row of current) {
          const t = finalTimes[row.jam_ke], lama = waktuJam[row.jam_ke]
          if (t && (t.mulai !== lama?.mulai || t.selesai !== lama?.selesai)) { validateTime(t.mulai, t.selesai); await db.jadwal.update(row.id!, { jam_mulai: t.mulai, jam_selesai: t.selesai }) }
        }
        for (const row of current) {
          const khusus = finalHari[row.hari]?.[row.jam_ke]
          if (!khusus && !waktuHari[row.hari]?.[row.jam_ke]) continue // tidak pernah punya jam khusus
          const t = khusus || finalTimes[row.jam_ke] || jamUmum(row.jam_ke, { waktuJam: finalTimes, waktuHari, menitJP: settingsDraft.menitJP, istirahat: finalBreaks }, current as JadwalType[])
          await db.jadwal.update(row.id!, { jam_mulai: t.mulai, jam_selesai: t.selesai })
        }
        if (Object.keys(finalHari).length || Object.keys(waktuHari).length) cekBentrok(await db.jadwal.where({ kelas_id: kelasId }).toArray())
        const key = `jadwal_${kelasId}`
        const previous = await db.pengaturan.get(key)
        const cfg = previous ? JSON.parse(previous.value) : {}
        await db.pengaturan.put({key,value:JSON.stringify({...cfg,jumlahJam:settingsDraft.jumlahJam,menitJP:settingsDraft.menitJP,istirahat:finalBreaks,waktuJam:finalTimes,waktuHari:finalHari,kegiatanKhusus}),updated_at:new Date().toISOString()})
        const attendance = await db.pengaturan.get(`presensi_${kelasId}`)
        await db.pengaturan.put({key:`presensi_${kelasId}`,value:JSON.stringify({...attendance ? JSON.parse(attendance.value) : {},hariSekolah:settingsDraft.hariSekolah}),updated_at:new Date().toISOString()})
      })
      setWaktuJam(finalTimes); setWaktuHari(finalHari); setIstirahat(finalBreaks)
      await load()
      setHariSekolah(settingsDraft.hariSekolah as 5|6); setJumlahJam(settingsDraft.jumlahJam); setMenitJP(settingsDraft.menitJP); setShowSettings(false)
      setToast({text: applyAll ? 'Pengaturan tersimpan, jam semua baris ikut disamakan' : 'Pengaturan jadwal tersimpan'})
    } catch(error) { setSettingsError(error instanceof Error ? error.message : 'Pengaturan gagal disimpan.') }
    finally { settingsLock.current = false; setSettingsBusy(false) }
  }

  const getMapelName = (item: JadwalType) => item.nama_mapel_custom || mapelList.find((m) => m.id === item.mata_pelajaran_id)?.nama || '-'
  const setCell = async (hari: number, jam: number, value: string) => {
    if (value === 'custom') return
    if (value === '__break__') {
      const filled = data.filter((item) => item.jam_ke === jam).length
      if (filled) { setConfirmBreakRow({ jam, filled }); return }
      await saveBreakRow(jam)
      return
    }
    if (value.startsWith('__activity__:')) {
      const nama = value.slice('__activity__:'.length)
      const existing = data.find((item) => item.hari === hari && item.jam_ke === jam)
      try {
        await window.electronAPI.jadwal.save({ kelas_id: kelasId, hari, jam_ke: jam, jam_mulai: jamDi(hari,jam).mulai, jam_selesai: jamDi(hari,jam).selesai, mata_pelajaran_id: null, nama_mapel_custom: nama, nama_guru: existing?.nama_guru || '', ruang: existing?.ruang || '', ...(existing?.id ? { id: existing.id } : {}) })
        await load(); setToast({ text: `${nama} tersimpan di jadwal` })
      } catch (error) { setToast({ text: error instanceof Error ? error.message : 'Kegiatan gagal disimpan', error: true }) }
      return
    }
    const existing = data.find((item) => item.hari === hari && item.jam_ke === jam)
    try {
      if (!value) { if (existing?.id) await window.electronAPI.jadwal.delete(existing.id) }
      else await window.electronAPI.jadwal.save({ kelas_id: kelasId, hari, jam_ke: jam, jam_mulai: jamDi(hari,jam).mulai, jam_selesai: jamDi(hari,jam).selesai, mata_pelajaran_id: Number(value), nama_mapel_custom: '', nama_guru: existing?.nama_guru || '', ruang: existing?.ruang || '', ...(existing?.id ? { id: existing.id } : {}) })
      await load(); setToast({ text: 'Jadwal tersimpan otomatis' })
    } catch (error) { setToast({ text: error instanceof Error ? error.message : 'Jadwal gagal disimpan', error: true }) }
  }

  const saveBreakRow = async (jam: number) => {
    try {
      await markScheduleBreak(db, kelasId, jam)
      const setting = await db.pengaturan.get(`jadwal_${kelasId}`)
      if (setting?.value) {
        const cfg = JSON.parse(setting.value)
        setJumlahJam(cfg.jumlahJam || jumlahJam)
        setWaktuJam(cfg.waktuJam || {})
        setIstirahat(Array.isArray(cfg.istirahat) ? cfg.istirahat : [])
      }
      setConfirmBreakRow(null)
      await load()
      setToast({ text: `JP ${jam} dijadikan istirahat` })
    } catch (error) {
      setToast({ text: error instanceof Error ? error.message : 'Baris istirahat gagal disimpan', error: true })
    }
  }

  const addKegiatanKhusus = async () => {
    const name = kegiatanDraft.trim()
    if (!name) return
    const exists = kegiatanKhusus.some(item => item.toLowerCase() === name.toLowerCase())
    if (exists) { setKegiatanDraft(''); return }
    const next = [...kegiatanKhusus, name]
    setKegiatanKhusus(next); setKegiatanDraft('')
    await storeScheduleSettings(waktuJam,istirahat,next)
    setToast({ text: 'Kegiatan khusus ditambahkan' })
  }
  const removeKegiatanKhusus = async (name: string) => {
    const next = kegiatanKhusus.filter(item => item !== name)
    setKegiatanKhusus(next)
    await storeScheduleSettings(waktuJam,istirahat,next)
    setToast({ text: 'Kegiatan khusus dihapus dari dropdown' })
  }


  const downloadTemplate = async () => {
    const rows = [['Hari', 'Jam Ke', 'Mulai', 'Selesai', 'Mata Pelajaran', 'Guru', 'Ruang'], ['Senin', 1, '07:00', '07:35', 'Matematika', '', 'Kelas']]
    await unduhExcel('template-jadwal-pelajaran.xlsx', [{ nama: 'Jadwal', isi: rows, lebar: [12, 9, 10, 10, 24, 20, 14] }])
  }

  const uploadTemplate = async (file?: File) => {
    if (!file || importLock.current) return
    importLock.current = true; setImporting(true); setImportResult(null)
    try {
      const { XLSX, sheet } = await bacaExcel(file)
      const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {defval:''})
      if (!rows.length) throw new Error('File kosong. Gunakan template yang disediakan.')
      const parsed: {line:number;data:any}[] = []; const errors: string[] = []
      rows.forEach((row,index) => {
        const line = index + 2
        try {
          const hari = HARI.findIndex(day => day.toLowerCase() === String(row['Hari'] || '').trim().toLowerCase()) + 1
          const jam = Number(row['Jam Ke'])
          const name = String(row['Mata Pelajaran'] || '').trim()
          const subject = mapelList.find(item => item.nama.toLowerCase() === name.toLowerCase())
          const time = jamDi(hari,jam)
          parsed.push({line,data:{kelas_id:kelasId,hari,jam_ke:jam,jam_mulai:excelTime(row['Mulai'],time.mulai),jam_selesai:excelTime(row['Selesai'],time.selesai),mata_pelajaran_id:subject?.id || null,nama_mapel_custom:subject ? '' : name,nama_guru:String(row['Guru'] || ''),ruang:String(row['Ruang'] || '')}})
        } catch(error) { errors.push(`Baris ${line}: ${error instanceof Error ? error.message : 'Format tidak valid.'}`) }
      })
      setPendingImport({ parsed, errors })
      setConfirmImport({ file, rows: rows.length })
      importLock.current = false; setImporting(false)
      return
    } catch(error) { setToast({text:error instanceof Error ? error.message : 'File gagal dibaca.',error:true}); importLock.current = false; setImporting(false) }
  }

  const confirmImportAction = async () => {
    if (!pendingImport || !confirmImport) return
    const { parsed, errors } = pendingImport
    setConfirmImport(null)
    setPendingImport(null)
    importLock.current = true; setImporting(true)
    try {
      const result = await importSchedule(db,parsed)
      setImportResult({...result,gagal:result.gagal + errors.length,pesan:[...errors,...result.pesan]})
      await load()
    } catch(error) { setToast({text:error instanceof Error ? error.message : 'File gagal dibaca.',error:true}) }
    finally { importLock.current = false; setImporting(false) }
  }

  return (
    <fieldset disabled={importing} className="min-w-0">
      {importing && <p role="status">Mengimpor jadwal...</p>}
      {importResult && <div role="status" className="mb-4 rounded-xl border bg-white p-4 text-sm"><strong>{importResult.ok} ditambahkan · {importResult.dilewati} dilewati · {importResult.gagal} gagal</strong><div className="mt-2 max-h-48 overflow-y-auto">{importResult.pesan.map((message,index) => <p key={index}>{message}</p>)}</div></div>}
      <Toast toast={toast} onClose={() => setToast(null)}/>
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h1 className="text-xl font-bold">Jadwal pelajaran</h1>
        <div className="flex flex-wrap gap-2 [&>button]:px-2 [&>label]:px-2 [&>*]:text-xs sm:[&>*]:text-sm"><button onClick={downloadTemplate} className="action-mint min-h-11 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600"><Download size={16}/><span className="sm:hidden">Template</span><span className="hidden sm:inline">Template Excel</span></button><label className="action-teal min-h-11 flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-semibold text-slate-600"><Upload size={16}/><span className="sm:hidden">Unggah</span><span className="hidden sm:inline">Unggah Excel</span><input type="file" accept=".xlsx,.xls" className="hidden" onChange={(e) => { uploadTemplate(e.target.files?.[0]); e.currentTarget.value = '' }}/></label><button onClick={openSettings}
          className="action-mint min-h-11 flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold">
          <Settings2 size={16} /><span className="sm:hidden">Atur</span><span className="hidden sm:inline">Pengaturan</span>
        </button></div>
      </div>
      <div className="mb-4"><LessonBellToggle/></div>

      <section className="lg:hidden" aria-label="Agenda per hari">
        <div className="flex gap-1 pb-1" aria-label="Pilih hari">{HARI.slice(0,hariSekolah).map((day,index) => <button key={day} aria-pressed={activeDay === index + 1} onClick={() => setSelectedDay(index + 1)} className={`min-h-11 min-w-0 flex-1 rounded-lg border px-1 text-xs font-bold ${activeDay === index + 1 ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-200 bg-white text-slate-600'}`}>{day.slice(0,3)}</button>)}</div>
        <h3 className="my-3 font-bold">Jadwal {HARI[activeDay - 1]}</h3>
        <div className="space-y-3">{Array.from({length:jumlahJam},(_,index) => index + 1).map(jam => {
          const item = data.find(record => record.hari === activeDay && record.jam_ke === jam)
          const time = jamDi(activeDay,jam)
          const rest = istirahat.includes(jam)
          return <article key={jam} className={`rounded-lg border px-3 py-2 ${rest ? 'border-amber-200 bg-amber-50' : 'border-slate-200 bg-white'}`}>
            <div className="flex items-center justify-between gap-2 text-xs text-slate-500"><strong>{rest ? 'Istirahat' : `JP ${jam-istirahat.filter(row=>row<jam).length}`}</strong><span className="tabular-nums">{time.mulai}–{time.selesai}</span></div>
            <div className="mt-1.5">{rest ? <span className="block text-sm font-semibold text-amber-900">Istirahat</span> : <button onClick={()=>handleCell(activeDay,jam,item)} className="min-h-11 w-full rounded-lg bg-teal-50 px-2 text-left text-sm font-semibold text-teal-800">{item ? getMapelName(item) : '+ Pilih pelajaran'}</button>}</div>
          </article>
        })}</div>
      </section>
      <div className="hidden lg:block rounded-xl overflow-x-auto" style={{ background: 'var(--card-bg)', boxShadow: 'var(--shadow)' }}>
        <table className="w-full text-sm">
          <thead>
            <tr className="text-xs uppercase tracking-wider" style={{ background: 'var(--color-slate-50)' }}>
              <th className="px-3 py-3 text-left">Jam</th><th className="px-3 py-3 text-left">Waktu</th>
              {HARI.slice(0, hariSekolah).map((h, i) => <th key={i} className="px-3 py-3 text-left">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {Array.from({ length: jumlahJam }, (_, jam) => jam + 1).map((jam) => {
              const time = jamUmum(jam, { waktuJam, waktuHari, menitJP, istirahat }, data)
              const hariKhusus = HARI.slice(0, hariSekolah).flatMap((h, i) => waktuHari[i + 1]?.[jam] ? [`${h} ${waktuHari[i + 1][jam].mulai}–${waktuHari[i + 1][jam].selesai}`] : [])
              return (
              <tr key={jam} className="border-t" style={{ borderColor: 'var(--border)' }}>
                <td className="px-3 py-2 text-xs font-semibold text-gray-500">{istirahat.includes(jam) ? 'Istirahat' : `JP ${jam-istirahat.filter(row=>row<jam).length}`}</td>
                <td className="whitespace-nowrap px-2 py-2 text-xs tabular-nums text-slate-600">{time.mulai}–{time.selesai}</td>
                {istirahat.includes(jam)?<td colSpan={hariSekolah} className="border-l bg-amber-50 text-center text-xs font-bold uppercase tracking-wider text-amber-700">Istirahat{hariKhusus.length > 0 && <span className="ml-2 font-semibold normal-case tracking-normal">({hariKhusus.join(', ')})</span>}</td>:HARI.slice(0, hariSekolah).map((_, hari) => {
                  const item = data.find((d) => d.hari === hari + 1 && d.jam_ke === jam)
                  return (
                    <td key={hari} className="border-l px-2 py-2 text-xs" style={{ borderColor: 'var(--border)' }}><select value={item?.nama_mapel_custom ? 'custom' : item?.mata_pelajaran_id || ''} onChange={(e)=>setCell(hari+1,jam,e.target.value)} aria-label={`Pelajaran hari ${HARI[hari]} jam ${jam}`} className={`w-full rounded-lg border px-2 py-2 text-xs font-semibold outline-none ${item ? 'border-emerald-300 bg-emerald-50 text-emerald-700' : 'border-slate-200 bg-white text-slate-400'}`}><option value="">— Kosong —</option><option value="__break__">Istirahat</option>{item?.nama_mapel_custom && <option value="custom">{item.nama_mapel_custom}</option>}<optgroup label="Mata pelajaran">{mapelList.map((subject)=><option key={subject.id} value={subject.id}>{subject.nama}</option>)}</optgroup><optgroup label="Kegiatan khusus">{kegiatanKhusus.map(name=><option key={name} value={`__activity__:${name}`}>{name}</option>)}</optgroup></select>{waktuHari[hari+1]?.[jam] && <span className="mt-1 block text-center text-xs font-semibold tabular-nums text-amber-800">{waktuHari[hari+1][jam].mulai}–{waktuHari[hari+1][jam].selesai}</span>}</td>
                  )
                })}
              </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-2 text-xs text-slate-500">Pilih "Istirahat" dari dropdown untuk menjadikan satu baris JP sebagai istirahat. Jam lama yang tidak sesuai bisa diperbaiki lewat Pengaturan.</p>

      {showSettings && <Modal title="Pengaturan jadwal" onClose={()=>{if(!settingsLock.current)setShowSettings(false)}} footer={<span className="flex flex-wrap justify-end gap-2"><button disabled={settingsBusy} onClick={() => void saveSettings(false)} className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-bold text-slate-600">{settingsBusy ? 'Menyimpan…' : 'Simpan'}</button><button disabled={settingsBusy} onClick={() => void saveSettings(true)} title="Tulis ulang jam semua jadwal tersimpan mengikuti susunan ini" className="rounded-lg bg-teal-700 text-white px-4 py-2 text-sm font-bold">{settingsBusy ? 'Menyimpan…' : 'Simpan & samakan jam'}</button></span>}>
      {settingsError && <p role="alert" className="mb-3 text-sm text-red-700">{settingsError}</p>}
      <fieldset disabled={settingsBusy} className="min-w-0 space-y-4">
      <p className="text-xs text-slate-600">Hari sekolah berlaku juga untuk Presensi, Rencana Mengajar, dan Jurnal. Untuk istirahat cepat, pilih "Istirahat" langsung dari dropdown tabel jadwal.</p><div className="grid grid-cols-1 sm:grid-cols-3 gap-3"><label className="text-xs font-semibold">Hari sekolah<select value={settingsDraft.hariSekolah} onChange={e=>setSettingsDraft({...settingsDraft,hariSekolah:Number(e.target.value)})} className="field mt-1"><option value={5}>Senin–Jumat</option><option value={6}>Senin–Sabtu</option></select></label><label className="text-xs font-semibold">Jumlah baris (termasuk istirahat)<input type="number" min={1} max={16} value={settingsDraft.jumlahJam} onChange={e=>setSettingsDraft({...settingsDraft,jumlahJam:Number(e.target.value)})} className="field mt-1"/></label><label className="text-xs font-semibold">1 JP = berapa menit?<input type="number" min={10} max={90} value={settingsDraft.menitJP} onChange={e=>setSettingsDraft({...settingsDraft,menitJP:Number(e.target.value)})} className="field mt-1"/></label></div>
      <div className="rounded-xl border border-slate-200 p-3"><div className="flex flex-wrap items-center justify-between gap-2"><h3 className="text-sm font-bold">Jam istirahat</h3><button disabled={!settingsBreaks.length} onClick={() => { const [first,second] = [...settingsBreaks].sort((a,b)=>a-b); setSettingsTimes(current=>({...current,...(first?{[first]:{...ISTIRAHAT_UMUM[0]}}:{}),...(second?{[second]:{...ISTIRAHAT_UMUM[1]}}:{})})) }} className="min-h-11 rounded-lg border border-amber-300 bg-amber-50 px-3 text-xs font-bold text-amber-800 disabled:opacity-50">Pakai 09.00–09.30 & 12.00–12.30</button></div><p className="mt-1 text-xs text-slate-500">Centang baris yang jadi istirahat. Istirahat pertama otomatis 09.00–09.30, kedua 12.00–12.30 (bisa diubah).</p><div className="mt-2 max-h-56 space-y-2 overflow-y-auto">{Array.from({length:settingsDraft.jumlahJam},(_,i)=>i+1).map(jam => { const checked = settingsBreaks.includes(jam); const time = umumDraft(jam); return <div key={jam} className={`flex flex-wrap items-center gap-2 rounded-lg border p-2 ${checked ? 'border-amber-300 bg-amber-50' : 'border-slate-200'}`}><label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={checked} onChange={() => { const checking=!settingsBreaks.includes(jam); const next=checking?[...settingsBreaks,jam].sort((a,b)=>a-b):settingsBreaks.filter(row=>row!==jam); setSettingsBreaks(next); if(checking&&!settingsTimes[jam]){ const umum=ISTIRAHAT_UMUM[next.indexOf(jam)]; if(umum) setSettingsTimes(current=>current[jam]?current:{...current,[jam]:{...umum}}) } }}/>Baris {jam}{checked ? ' · Istirahat' : ''}</label><span className="ml-auto flex items-center gap-1"><input type="time" aria-label={`Mulai baris ${jam}`} value={time.mulai} onChange={e=>setSettingsTimes(current=>({...current,[jam]:{mulai:e.target.value,selesai:current[jam]?.selesai||time.selesai}}))} className="rounded-md border border-slate-200 bg-white px-1 py-1.5 text-xs"/><span className="text-xs">–</span><input type="time" aria-label={`Selesai baris ${jam}`} value={time.selesai} onChange={e=>setSettingsTimes(current=>({...current,[jam]:{mulai:current[jam]?.mulai||time.mulai,selesai:e.target.value}}))} className="rounded-md border border-slate-200 bg-white px-1 py-1.5 text-xs"/></span></div> })}</div></div>
      <div className="rounded-xl border border-slate-200 p-3"><h3 className="text-sm font-bold">Jam khusus per hari</h3><p className="mt-1 text-xs text-slate-500">Untuk hari yang jamnya beda, misalnya Senin ada upacara. Hari lain tetap memakai jam umum di atas.</p>
        <div role="group" aria-label="Pilih hari" className="mt-3 flex gap-1">{HARI.slice(0, settingsDraft.hariSekolah).map((h, i) => <button key={h} type="button" aria-pressed={hariAtur === i + 1} aria-label={h} onClick={() => setHariAtur(i + 1)} className={`min-h-11 min-w-0 flex-1 rounded-lg border px-1 text-xs font-bold ${hariAtur === i + 1 ? 'border-teal-700 bg-teal-700 text-white' : 'border-slate-200 bg-white text-slate-600'}`}>{h.slice(0, 3)}{Object.keys(settingsHari[i + 1] || {}).length > 0 ? ' •' : ''}</button>)}</div>
        <div className="mt-2 space-y-2">{barisDraft.map(jam => { const khusus = settingsHari[hariAtur]?.[jam]; const t = khusus || umumDraft(jam); const ubah = (patch: Partial<Jam>) => setSettingsHari(x => ({ ...x, [hariAtur]: { ...x[hariAtur], [jam]: { ...t, ...patch } } })); return <div key={jam} className={`flex flex-wrap items-center gap-2 rounded-lg border p-2 ${khusus ? 'border-teal-300 bg-teal-50' : 'border-slate-200'}`}><span className="text-sm font-semibold">Baris {jam}{settingsBreaks.includes(jam) ? ' · Istirahat' : ''}</span><span className="ml-auto flex items-center gap-1"><input type="time" aria-label={`Mulai baris ${jam} hari ${HARI[hariAtur - 1]}`} value={t.mulai} onChange={e => ubah({ mulai: e.target.value })} className="min-h-11 rounded-md border border-slate-200 bg-white px-1 text-xs"/><span className="text-xs">–</span><input type="time" aria-label={`Selesai baris ${jam} hari ${HARI[hariAtur - 1]}`} value={t.selesai} onChange={e => ubah({ selesai: e.target.value })} className="min-h-11 rounded-md border border-slate-200 bg-white px-1 text-xs"/></span></div> })}</div>
        {Object.keys(settingsHari[hariAtur] || {}).length > 0 && <div className="mt-3 flex flex-wrap gap-2"><button type="button" onClick={sambungHari} className="min-h-11 rounded-lg bg-teal-700 px-3 text-xs font-bold text-white">Sambung jam berurutan</button><button type="button" onClick={() => setSettingsHari(x => { const n = { ...x }; delete n[hariAtur]; return n })} className="min-h-11 rounded-lg border border-slate-200 px-3 text-xs font-bold text-slate-700">{`Pakai jam umum di hari ${HARI[hariAtur - 1]}`}</button></div>}
      </div>
      <div className="rounded-xl border border-slate-200 p-3"><h3 className="text-sm font-bold">Kegiatan khusus di dropdown</h3><p className="mt-1 text-xs text-slate-500">Untuk kegiatan non-mapel seperti Sholat Dhuha, Upacara, Literasi, Tadarus, atau Senam.</p><div className="mt-3 flex gap-2"><input value={kegiatanDraft} onChange={e=>setKegiatanDraft(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();void addKegiatanKhusus()}}} placeholder="Contoh: Sholat Dhuha" className="field min-w-0 flex-1"/><button type="button" onClick={() => void addKegiatanKhusus()} className="min-h-11 rounded-lg bg-teal-700 px-4 text-sm font-bold text-white">Tambah</button></div><div className="mt-3 flex flex-wrap gap-2">{kegiatanKhusus.map(name=><span key={name} className="inline-flex items-center gap-2 rounded-full bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700">{name}<button type="button" aria-label={`Hapus ${name}`} onClick={() => void removeKegiatanKhusus(name)} className="text-slate-400 hover:text-red-600">×</button></span>)}</div></div>
      <div><label className="flex min-h-11 items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={usePreset} onChange={e=>setUsePreset(e.target.checked)}/>Atur ulang semua jam otomatis</label>
      {usePreset && <div className="mt-2 grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3"><label className="text-xs">Mulai<input type="time" value={preset.start} onChange={e=>setPreset({...preset,start:e.target.value})} className="field mt-1"/></label><label className="text-xs">Menit per JP<input type="number" min={10} max={90} value={settingsDraft.menitJP} onChange={e=>setSettingsDraft({...settingsDraft,menitJP:Number(e.target.value)})} className="field mt-1"/></label><label className="text-xs">Istirahat setelah JP<input type="number" min={1} max={settingsDraft.jumlahJam-1} value={preset.breakAfter} onChange={e=>setPreset({...preset,breakAfter:Number(e.target.value)})} className="field mt-1"/></label><label className="text-xs">Menit istirahat<input type="number" min={5} max={60} value={preset.breakMinutes} onChange={e=>setPreset({...preset,breakMinutes:Number(e.target.value)})} className="field mt-1"/></label><p className="col-span-2 text-xs text-slate-500">Jam pada semua hari akan mengikuti susunan ini. Mata pelajaran tetap tersimpan.</p></div>}</div>
      <p className="text-xs text-slate-500">JP = jam pelajaran.</p>
      </fieldset></Modal>}

      {showForm && (
        <Modal title={`${editId ? 'Edit' : 'Tambah'} Jadwal`} onClose={() => { if (!importing) setShowForm(false) }} maxWidth="max-w-sm">
            <form onSubmit={handleSubmit} className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <div><label className="text-xs font-medium text-gray-700 block mb-1">Hari</label>
                  <select value={form.hari} onChange={(e) => pindahSlot(parseInt(e.target.value), form.jam_ke)} className="min-w-0 min-h-11 w-full rounded-lg px-3 py-2 text-base sm:text-sm border" style={{ background: 'var(--input-bg)', borderColor: 'var(--border)' }}>
                    {HARI.slice(0,hariSekolah).map((h, i) => <option key={i} value={i + 1}>{h}</option>)}
                  </select></div>
                <div><label className="text-xs font-medium text-gray-700 block mb-1">Jam ke</label>
                  <input type="number" min={1} max={jumlahJam} value={form.jam_ke} onChange={(e) => pindahSlot(form.hari, parseInt(e.target.value))} className="min-w-0 min-h-11 w-full rounded-lg px-3 py-2 text-base sm:text-sm border" style={{ background: 'var(--input-bg)', borderColor: 'var(--border)' }} /></div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="text-xs font-medium text-gray-700 block mb-1">Mulai</label>
                  <input type="time" value={form.jam_mulai} onChange={(e) => setForm({ ...form, jam_mulai: e.target.value })} className="min-w-0 min-h-11 w-full rounded-lg px-3 py-2 text-base sm:text-sm border" style={{ background: 'var(--input-bg)', borderColor: 'var(--border)' }} /></div>
                <div><label className="text-xs font-medium text-gray-700 block mb-1">Selesai</label>
                  <input type="time" value={form.jam_selesai} onChange={(e) => setForm({ ...form, jam_selesai: e.target.value })} className="min-w-0 min-h-11 w-full rounded-lg px-3 py-2 text-base sm:text-sm border" style={{ background: 'var(--input-bg)', borderColor: 'var(--border)' }} /></div>
              </div>
              {jamBerubah && <fieldset className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-sm text-amber-950"><legend className="sr-only">Jam baru berlaku untuk</legend>
                <p aria-hidden="true" className="font-bold">Jam baru berlaku untuk</p>
                {([['hari', `Hari ${HARI[form.hari - 1]} saja`], ['semua', 'Semua hari']] as const).map(([v, teks]) => <label key={v} className="flex min-h-11 cursor-pointer items-center gap-3"><input type="radio" name="cakupan-jam" checked={ubahJam.cakupan === v} onChange={() => setUbahJam({ ...ubahJam, cakupan: v })} className="size-5 shrink-0 accent-teal-700"/><span>{teks}{v === 'semua' && HARI.some((_, i) => i + 1 !== form.hari && waktuHari[i + 1]?.[form.jam_ke]) && <span className="block text-xs">Hari lain yang punya jam khusus tidak ikut berubah.</span>}</span></label>)}
                <label className="flex min-h-11 cursor-pointer items-center gap-3 border-t border-amber-200 pt-1"><input type="checkbox" checked={ubahJam.geser} onChange={e => setUbahJam({ ...ubahJam, geser: e.target.checked })} className="size-5 shrink-0 accent-teal-700"/>Geser juga jam di bawahnya</label>
              </fieldset>}
              <label className="block text-xs font-medium text-gray-700">Mata pelajaran atau kegiatan
                <select value={ketik ? '__ketik__' : form.nama_mapel_custom ? `__activity__:${form.nama_mapel_custom}` : form.mata_pelajaran_id} onChange={(e) => {
                  const v = e.target.value
                  setKetik(v === '__ketik__')
                  setForm({ ...form, mata_pelajaran_id: v.startsWith('__') ? '' : v, nama_mapel_custom: v.startsWith('__activity__:') ? v.slice('__activity__:'.length) : '' })
                }} className="mt-1 min-w-0 min-h-11 w-full rounded-lg px-3 py-2 text-base sm:text-sm border" style={{ background: 'var(--input-bg)', borderColor: 'var(--border)' }}>
                  <option value="">Pilih...</option>
                  <optgroup label="Mata pelajaran">{mapelList.map((m) => <option key={m.id} value={m.id}>{m.nama}</option>)}</optgroup>
                  <optgroup label="Kegiatan khusus">{kegiatanKhusus.map(nama => <option key={nama} value={`__activity__:${nama}`}>{nama}</option>)}<option value="__ketik__">Ketik nama kegiatan lain…</option></optgroup>
                </select></label>
              {ketik && <label className="block text-xs font-medium text-gray-700">Nama kegiatan
                <input value={form.nama_mapel_custom} onChange={(e) => setForm({ ...form, nama_mapel_custom: e.target.value })} placeholder="Contoh: Pramuka" className="mt-1 min-w-0 min-h-11 w-full rounded-lg px-3 py-2 text-base sm:text-sm border" style={{ background: 'var(--input-bg)', borderColor: 'var(--border)' }} /></label>}
              <label className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-700"><input type="checkbox" checked={semuaHari} onChange={e => setSemuaHari(e.target.checked)} className="size-5 shrink-0 accent-teal-700"/><span>Pakai di semua hari<span className="block text-xs font-normal text-slate-500">Jam yang sudah terisi tidak ditimpa.</span></span></label>
              <div className="grid grid-cols-2 gap-3">
                <div><label className="text-xs font-medium text-gray-700 block mb-1">Guru</label>
                  <input value={form.nama_guru} onChange={(e) => setForm({ ...form, nama_guru: e.target.value })} className="min-w-0 min-h-11 w-full rounded-lg px-3 py-2 text-base sm:text-sm border" style={{ background: 'var(--input-bg)', borderColor: 'var(--border)' }} /></div>
                <div><label className="text-xs font-medium text-gray-700 block mb-1">Ruang</label>
                  <input value={form.ruang} onChange={(e) => setForm({ ...form, ruang: e.target.value })} className="min-w-0 min-h-11 w-full rounded-lg px-3 py-2 text-base sm:text-sm border" style={{ background: 'var(--input-bg)', borderColor: 'var(--border)' }} /></div>
              </div>
              <div className="flex flex-wrap gap-3 justify-end pt-2">
                <button type="button" onClick={async () => { if (editId) { setConfirmDeleteId(editId); return } setShowForm(false) }}
                  className="rounded-xl px-4 py-2 text-sm font-semibold text-red-600 border border-red-200" style={{ background: '#fef2f2' }}>
                  <Trash2 size={14} className="inline mr-1" />{editId ? 'Hapus' : 'Batal'}</button>
                <button type="submit" className="rounded-xl px-6 py-2 text-sm font-semibold text-white" style={{ background: '#0b5394' }}>Simpan</button>
              </div>
            </form>
        </Modal>
      )}
      <ConfirmDialog open={!!confirmImport} title="Impor jadwal?" message={confirmImport ? `Baca ${confirmImport.rows} baris jadwal dari ${confirmImport.file.name}? Slot yang sudah terisi akan dilewati. Data lama tidak ditimpa.` : ''} confirmText="Impor" danger={false} onCancel={() => { setConfirmImport(null); setPendingImport(null); importLock.current = false; setImporting(false) }} onConfirm={confirmImportAction} />
      <ConfirmDialog open={!!confirmDeleteId} title="Hapus jadwal?" message="Jadwal terpilih akan dihapus permanen." onCancel={() => setConfirmDeleteId(null)} onConfirm={async () => { const id = confirmDeleteId; setConfirmDeleteId(null); if (!id) return; await window.electronAPI.jadwal.delete(id); await load(); setToast({ text: 'Jadwal berhasil dihapus' }); setShowForm(false) }} />
      <ConfirmDialog open={!!confirmBreakRow} title="Jadikan baris istirahat?" message={confirmBreakRow ? `JP ${confirmBreakRow.jam} masih berisi ${confirmBreakRow.filled} jadwal. Jadwal di baris ini akan dihapus, lalu barisnya menjadi istirahat untuk semua hari.` : ''} confirmText="Jadikan istirahat" onCancel={() => setConfirmBreakRow(null)} onConfirm={() => confirmBreakRow && saveBreakRow(confirmBreakRow.jam)} />
    </fieldset>
  )
}
