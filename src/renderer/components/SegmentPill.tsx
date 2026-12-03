import { useLayoutEffect, useRef, useState } from 'react'

// Penanda geser untuk kelompok tombol segmen. Taruh sebagai anak pertama wadah (wadah harus `relative`).
// Mengikuti tombol saudara yang aria-pressed="true" atau aria-selected="true".
export default function SegmentPill() {
  const ref = useRef<HTMLSpanElement>(null)
  const [box, setBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null)
  useLayoutEffect(() => {
    const parent = ref.current?.parentElement
    if (!parent) return
    const update = () => {
      const el = parent.querySelector<HTMLElement>(':scope > [aria-pressed="true"], :scope > [aria-selected="true"]')
      setBox(el ? { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight } : null)
    }
    update()
    const mo = new MutationObserver(update)
    mo.observe(parent, { subtree: true, attributes: true, attributeFilter: ['aria-pressed', 'aria-selected'], childList: true })
    const ro = new ResizeObserver(update)
    ro.observe(parent)
    return () => { mo.disconnect(); ro.disconnect() }
  }, [])
  return <span ref={ref} aria-hidden="true" className="tab-indicator pointer-events-none absolute left-0 top-0 rounded-lg bg-white shadow-sm" style={box ? { width: box.w, height: box.h, transform: `translate(${box.x}px, ${box.y}px)` } : { opacity: 0 }}/>
}
