import { useLayoutEffect, useRef, useState } from 'react'

// Penanda geser untuk kelompok tombol segmen. Taruh sebagai anak pertama wadah (wadah harus `relative`).
// Mengikuti tombol saudara yang aria-pressed="true" atau aria-selected="true".
export default function SegmentPill() {
  const ref = useRef<HTMLSpanElement>(null)
  const [box, setBox] = useState<{ x: number; y: number; w: number; h: number } | null>(null)
  const ukur = () => {
    const el = ref.current?.parentElement?.querySelector<HTMLElement>(':scope > [aria-pressed="true"], :scope > [aria-selected="true"]')
    const next = el ? { x: el.offsetLeft, y: el.offsetTop, w: el.offsetWidth, h: el.offsetHeight } : null
    setBox(old => old?.x === next?.x && old?.y === next?.y && old?.w === next?.w && old?.h === next?.h ? old : next)
  }
  // Pilihan berganti = wadah dirender ulang, jadi cukup ukur setiap render. Observer hanya untuk ukuran layar dan font.
  useLayoutEffect(ukur)
  useLayoutEffect(() => {
    const ro = new ResizeObserver(ukur)
    if (ref.current?.parentElement) ro.observe(ref.current.parentElement)
    return () => ro.disconnect()
  }, [])
  return <span ref={ref} aria-hidden="true" className="tab-indicator pointer-events-none absolute left-0 top-0 rounded-lg bg-white shadow-sm" style={box ? { width: box.w, height: box.h, transform: `translate(${box.x}px, ${box.y}px)` } : { opacity: 0 }}/>
}
