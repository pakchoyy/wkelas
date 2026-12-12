import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'

// Wadah geser horizontal: tepi kanan memudar + label "Geser ›" selama masih ada isi di kanan.
export default function ScrollHint({ children, className = '', label, region = false, compact = false }: { children: ReactNode; className?: string; label?: string; region?: boolean; compact?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const [more, setMore] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const check = () => setMore(el.scrollWidth - el.clientWidth - el.scrollLeft > 4)
    check()
    el.addEventListener('scroll', check, { passive: true })
    const ro = new ResizeObserver(check); ro.observe(el)
    if (el.firstElementChild) ro.observe(el.firstElementChild)
    return () => { el.removeEventListener('scroll', check); ro.disconnect() }
  }, [])
  // Tepi kanan dipudarkan dengan mask (ikut latar apa pun), lalu tombol geser yang bisa diketuk.
  const mask = more ? { maskImage: 'linear-gradient(to left, transparent 0, #000 72px)', WebkitMaskImage: 'linear-gradient(to left, transparent 0, #000 72px)' } : undefined
  const geser = () => ref.current?.scrollBy({ left: ref.current.clientWidth * 0.7, behavior: 'smooth' })
  return <div className="relative min-w-0">
    <div ref={ref} style={mask} className={`overflow-x-auto overscroll-x-contain ${className}`} {...(region ? { tabIndex: 0, role: 'region', 'aria-label': label || 'Geser untuk melihat lainnya' } : {})}>{children}</div>
    {more && <button type="button" tabIndex={-1} aria-hidden="true" onClick={geser} className="absolute right-0 top-1/2 flex min-h-11 -translate-y-1/2 items-center justify-center">
      {compact
        ? <span className="grid size-8 place-items-center rounded-full bg-white text-teal-800 shadow-md ring-1 ring-slate-200"><ChevronRight size={18}/></span>
        : <span className="flex items-center rounded-full bg-slate-900/85 py-0.5 pl-2 pr-1 text-xs font-bold text-white shadow">Geser<ChevronRight size={14}/></span>}
    </button>}
  </div>
}
