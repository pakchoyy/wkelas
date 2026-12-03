import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { RotateCcw, Trash2 } from 'lucide-react'

// Bar "Dihapus · Batalkan" selama 10 detik. Dipanggil dari mana saja lewat showUndo().
type Item = { id: number; message: string; undo: () => Promise<void> | void }
const EVENT = 'bgy-undo-toast'
let seq = 0
export function showUndo(message: string, undo: Item['undo']) {
  window.dispatchEvent(new CustomEvent<Item>(EVENT, { detail: { id: ++seq, message, undo } }))
}

export default function UndoToast() {
  const [item, setItem] = useState<Item | null>(null)
  const [busy, setBusy] = useState(false)
  useEffect(() => { const on = (e: Event) => setItem((e as CustomEvent<Item>).detail); window.addEventListener(EVENT, on); return () => window.removeEventListener(EVENT, on) }, [])
  useEffect(() => { if (!item) return; const t = setTimeout(() => setItem(null), 10000); return () => clearTimeout(t) }, [item])
  if (!item) return null
  return createPortal(<div className="pointer-events-none fixed inset-x-3 bottom-20 z-[650] flex justify-center lg:bottom-6">
    <div role="status" className="pointer-events-auto flex w-full max-w-md items-center gap-3 rounded-2xl bg-slate-900 py-2 pl-4 pr-2 text-sm text-white shadow-2xl">
      <Trash2 size={16} aria-hidden="true" className="shrink-0 text-slate-300"/>
      <span className="min-w-0 flex-1 truncate">{item.message}</span>
      <button type="button" disabled={busy} onClick={async () => { setBusy(true); try { await item.undo() } finally { setBusy(false); setItem(null) } }} className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 font-bold text-amber-300 hover:bg-white/10 disabled:opacity-50"><RotateCcw size={15} aria-hidden="true"/>Batalkan</button>
    </div>
  </div>, document.body)
}
