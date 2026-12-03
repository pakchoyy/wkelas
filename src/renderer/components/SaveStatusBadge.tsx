import { useEffect, useState } from 'react'
import { Cloud, CloudOff, Smartphone } from 'lucide-react'
import { useAuthStore } from '../stores/authStore'

// Penanda tempat data tersimpan: selalu di perangkat; Pro ikut sinkron saat online.
export default function SaveStatusBadge() {
  const { mode, plan } = useAuthStore()
  const [online, setOnline] = useState(() => navigator.onLine)
  useEffect(() => {
    const on = () => setOnline(true), off = () => setOnline(false)
    window.addEventListener('online', on); window.addEventListener('offline', off)
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off) }
  }, [])
  const pro = plan === 'pro' && mode === 'login'
  const [Icon, text, tone] = !online
    ? [CloudOff, pro ? 'Offline · tersimpan di HP, sinkron saat online' : 'Offline · tersimpan di HP ini', 'bg-amber-50 text-amber-900 ring-amber-200']
    : pro ? [Cloud, 'Sinkron cloud aktif', 'bg-emerald-50 text-emerald-800 ring-emerald-200']
      : [Smartphone, 'Tersimpan di HP ini', 'bg-slate-100 text-slate-600 ring-slate-200']
  return <span role="status" className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${tone}`}><Icon size={13} aria-hidden="true"/>{text}</span>
}
