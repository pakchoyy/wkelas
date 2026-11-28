import { useState } from 'react'
import { BellRing, BellOff } from 'lucide-react'
import { bellEnabled, disableBell, enableBell } from '../../lib/lesson-bell'

export default function LessonBellToggle() {
  const [on, setOn] = useState(bellEnabled)
  const [msg, setMsg] = useState('')
  const [busy, setBusy] = useState(false)
  const toggle = async () => {
    setBusy(true); setMsg('')
    try {
      if (on) { disableBell(); setOn(false); return }
      const r = await enableBell(); setOn(true)
      setMsg(r === 'on'
        ? 'Aktif. Saat jam pelajaran berganti, muncul notifikasi dan getar selama aplikasi Wali Kelas masih terbuka (boleh di latar belakang).'
        : 'Aktif di layar saja: izin notifikasi belum diberikan, jadi pengingat hanya muncul saat aplikasi sedang dibuka. Izinkan notifikasi lewat pengaturan situs di browser.')
    } finally { setBusy(false) }
  }
  return <div className="rounded-xl border border-slate-200 bg-white p-3 text-sm">
    <div className="flex flex-wrap items-center justify-between gap-2">
      <span className="flex min-w-0 items-center gap-2 font-semibold text-slate-700">{on ? <BellRing size={17} className="shrink-0 text-teal-700"/> : <BellOff size={17} className="shrink-0 text-slate-400"/>}Pengingat pergantian jam pelajaran</span>
      <button type="button" role="switch" aria-checked={on} disabled={busy} onClick={() => void toggle()} className={`min-h-11 rounded-lg px-3 font-bold disabled:opacity-50 ${on ? 'bg-slate-100 text-slate-700 hover:bg-slate-200' : 'bg-teal-700 text-white hover:bg-teal-800'}`}>{on ? 'Matikan' : 'Aktifkan'}</button>
    </div>
    {msg ? <p role="status" className="mt-2 text-slate-600">{msg}</p> : !on && <p className="mt-1 text-xs text-slate-500">Notifikasi di awal setiap mapel dan istirahat, sesuai jadwal hari ini. Hari libur di Kalender dilewati.</p>}
  </div>
}
