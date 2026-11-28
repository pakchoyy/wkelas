import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { BellRing, X } from 'lucide-react'
import { BELL_EVENT, bellEnabled, checkBell } from '../../lib/lesson-bell'
import { useAppStore } from '../stores/appStore'

// Mengecek tiap 20 detik selama aplikasi terbuka, dan menampilkan bar pengingat di layar.
export default function LessonBell() {
  const kelasId = useAppStore(s => s.kelasAktifId) || 1
  const [msg, setMsg] = useState<{ title: string; body: string } | null>(null)
  useEffect(() => {
    const run = () => { if (bellEnabled()) void checkBell(kelasId).catch(() => {}) }
    run()
    const timer = window.setInterval(run, 20000)
    document.addEventListener('visibilitychange', run)
    return () => { window.clearInterval(timer); document.removeEventListener('visibilitychange', run) }
  }, [kelasId])
  useEffect(() => {
    const on = (e: Event) => setMsg((e as CustomEvent).detail)
    window.addEventListener(BELL_EVENT, on)
    return () => window.removeEventListener(BELL_EVENT, on)
  }, [])
  useEffect(() => { if (!msg) return; const t = setTimeout(() => setMsg(null), 30000); return () => clearTimeout(t) }, [msg])
  if (!msg) return null
  return createPortal(<div role="alert" className="fixed inset-x-0 top-3 z-[600] flex justify-center px-3">
    <div className="flex w-full max-w-md items-start gap-3 rounded-2xl bg-slate-900 p-3.5 text-white shadow-2xl">
      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-amber-400 text-slate-900"><BellRing size={20}/></span>
      <div className="min-w-0 flex-1"><p className="font-extrabold">{msg.title}</p><p className="mt-0.5 text-sm text-slate-300">{msg.body}</p></div>
      <button type="button" onClick={() => setMsg(null)} aria-label="Tutup pengingat" className="grid size-11 shrink-0 place-items-center rounded-xl hover:bg-white/10"><X size={18}/></button>
    </div>
  </div>, document.body)
}
