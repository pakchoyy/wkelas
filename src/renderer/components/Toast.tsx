import { useEffect } from 'react'
import { AlertCircle, CheckCircle2, X } from 'lucide-react'

export type ToastData = { text: string; error?: boolean; type?: 'success' | 'error' }

// Pemberitahuan singkat di atas layar, hilang sendiri. onClose cukup mengosongkan state toast.
export default function Toast({ toast, onClose }: { toast: ToastData | null; onClose: () => void }) {
  useEffect(() => { if (!toast) return; const t = setTimeout(onClose, 3500); return () => clearTimeout(t) }, [toast])
  if (!toast) return null
  const gagal = toast.error || toast.type === 'error'
  const Ikon = gagal ? AlertCircle : CheckCircle2
  return <div className="pointer-events-none fixed inset-x-0 top-6 z-[600] flex justify-center px-4">
    <div role={gagal ? 'alert' : 'status'} className={`pointer-events-auto flex items-center gap-3 rounded-2xl border bg-white px-5 py-3.5 text-sm font-semibold shadow-xl ${gagal ? 'border-red-200 text-red-800' : 'border-emerald-200 text-emerald-800'}`}>
      <span className={`grid size-8 shrink-0 place-items-center rounded-full ${gagal ? 'bg-red-100' : 'bg-emerald-100'}`}><Ikon size={18}/></span>
      <span>{toast.text}</span>
      <button type="button" aria-label="Tutup pemberitahuan" onClick={onClose} className="ml-3 opacity-50 hover:opacity-100"><X size={15}/></button>
    </div>
  </div>
}
