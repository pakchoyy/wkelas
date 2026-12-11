import { useEffect, useId, useRef, useState } from 'react'
import { MoreHorizontal } from 'lucide-react'

// Menu "⋯ Lainnya" untuk aksi jarang/berisiko (mis. hapus semua) agar tidak menonjol di bagian atas.
export type MoreItem = { label: string; onClick: () => void; danger?: boolean; disabled?: boolean; icon?: React.ReactNode }
export default function MoreMenu({ items, label = 'Lainnya' }: { items: MoreItem[]; label?: string }) {
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const id = useId()
  useEffect(() => {
    if (!open) return
    const out = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false) }
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false) }
    document.addEventListener('mousedown', out); document.addEventListener('keydown', esc)
    return () => { document.removeEventListener('mousedown', out); document.removeEventListener('keydown', esc) }
  }, [open])
  const shown = items.filter(Boolean)
  if (!shown.length) return null
  return <div ref={ref} className="relative">
    <button type="button" aria-haspopup="menu" aria-expanded={open} aria-controls={id} onClick={() => setOpen(o => !o)} className="flex min-h-11 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"><MoreHorizontal size={17}/>{label}</button>
    {open && <div id={id} role="menu" className="absolute right-0 z-40 mt-1 min-w-52 overflow-hidden rounded-xl border border-slate-200 bg-white py-1 shadow-lg">
      {shown.map(it => <button key={it.label} type="button" role="menuitem" disabled={it.disabled} onClick={() => { setOpen(false); it.onClick() }} className={`flex min-h-11 w-full items-center gap-2 px-3 text-left text-sm font-semibold disabled:opacity-40 ${it.danger ? 'text-red-700 hover:bg-red-50' : 'text-slate-700 hover:bg-slate-50'}`}>{it.icon}{it.label}</button>)}
    </div>}
  </div>
}
