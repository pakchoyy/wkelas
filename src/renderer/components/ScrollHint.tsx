import { useEffect, useRef, useState, type ReactNode } from 'react'
import { ChevronRight } from 'lucide-react'

// Wadah geser horizontal: tepi kanan memudar + label "Geser ›" selama masih ada isi di kanan.
export default function ScrollHint({ children, className = '', label, region = false }: { children: ReactNode; className?: string; label?: string; region?: boolean }) {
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
  return <div className="relative min-w-0">
    <div ref={ref} className={`overflow-x-auto overscroll-x-contain ${className}`} {...(region ? { tabIndex: 0, role: 'region', 'aria-label': label || 'Geser untuk melihat lainnya' } : {})}>{children}</div>
    {more && <div aria-hidden="true" className="pointer-events-none absolute inset-y-0 right-0 flex w-16 items-center justify-end bg-gradient-to-l from-[var(--bg,#f0f4f8)] via-[var(--bg,#f0f4f8)]/80 to-transparent pr-1">
      <span className="flex items-center rounded-full bg-slate-900/80 py-0.5 pl-2 pr-1 text-xs font-bold text-white">Geser<ChevronRight size={14}/></span>
    </div>}
  </div>
}
