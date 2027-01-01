import { useState } from 'react'
import { CalendarClock } from 'lucide-react'
import { db, type Kelas } from '../../lib/db'
import { saveClassPeriod } from '../../lib/grade-periods'
import { labelKelas } from '../../shared/format'
import { useAuthStore } from '../stores/authStore'
import { showUndo } from './UndoToast'

const TUNDA = 7 * 86400000

// Ajakan pindah ke semester 2. Tidak pernah berganti sendiri: guru mungkin masih menyelesaikan rapor semester 1.
export default function SemesterReminder({ kelas, onChange }: { kelas: Kelas; onChange: () => void }) {
  const demo = useAuthStore(s => s.mode === 'demo')
  const kunci = `bgy-semester2-nanti-${kelas.id}-${kelas.tahun_ajaran}`
  const [nanti, setNanti] = useState(() => { try { return Number(localStorage.getItem(kunci)) || 0 } catch { return 0 } })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  if (demo || Date.now() - nanti < TUNDA) return null

  const pindah = async (semester: 1 | 2) => {
    const terbaru = await db.kelas.get(kelas.id!)
    if (!terbaru) throw new Error('Kelas tidak ditemukan.')
    await saveClassPeriod(db, { ...terbaru, semester })
    onChange()
  }
  const ganti = async () => {
    setBusy(true); setError('')
    try { await pindah(2); showUndo('Pindah ke semester 2', () => pindah(1)) }
    catch { setError('Semester belum berhasil diganti. Coba lagi.'); setBusy(false) }
  }
  const tunda = () => { const t = Date.now(); try { localStorage.setItem(kunci, String(t)) } catch { /* cukup sampai halaman ditutup */ } setNanti(t) }

  return <aside aria-label="Pengingat semester" className="rounded-2xl border border-teal-200 bg-white p-4">
    <div className="flex items-start gap-3"><CalendarClock size={22} aria-hidden="true" className="mt-0.5 shrink-0 text-teal-700"/>
      <div className="min-w-0"><h2 className="font-bold text-slate-900">Sudah masuk semester 2</h2>
        <p className="mt-1 text-sm text-slate-600">{labelKelas(kelas.nama_kelas)} masih di semester 1. Setelah diganti, kolom nilai dan e-Rapor mulai baru. Nilai semester 1 tetap tersimpan dan bisa dibuka lagi di Pengaturan → Kelas & Semester.</p></div></div>
    {error && <p role="alert" className="mt-2 text-sm font-semibold text-red-700">{error}</p>}
    <div className="mt-3 flex flex-wrap gap-2">
      <button type="button" disabled={busy} onClick={() => void ganti()} className="min-h-11 rounded-xl bg-teal-700 px-4 text-sm font-bold text-white hover:bg-teal-800 disabled:opacity-50">Ganti ke semester 2</button>
      <button type="button" disabled={busy} onClick={tunda} className="min-h-11 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 disabled:opacity-50">Nanti saja</button>
    </div>
  </aside>
}
