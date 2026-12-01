import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { PROMO_SOAL, canShow, inWindow, markShown, pickVariant, wibDay, type PromoState } from '../../shared/promo-soal'

const KEY = 'bgy-promo-soal'
let sessionShown = false // cadangan bila localStorage tidak bisa dipakai

function load(): PromoState | null { try { return JSON.parse(localStorage.getItem(KEY) || '{}') } catch { return null } }
function save(s: PromoState) { try { localStorage.setItem(KEY, JSON.stringify(s)); return true } catch { return false } }

// Jangan ganggu saat ada modal/dialog terbuka atau pengguna sedang mengetik.
let lastKey = 0
function busy() {
  if (document.querySelector('dialog[open], [role="dialog"], [role="alertdialog"], [aria-modal="true"]')) return true
  const el = document.activeElement as HTMLElement | null
  if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return true
  return Date.now() - lastKey < 5000
}

// Jarak dari bawah: di atas navigasi bawah HP dan strip promo bila terlihat.
function bottomOffset() {
  let top = window.innerHeight
  for (const el of document.querySelectorAll<HTMLElement>('.mobile-navigation, .running-promo')) {
    const r = el.getBoundingClientRect()
    if (r.height > 0 && r.top < top) top = r.top
  }
  return window.innerHeight - top + 12
}

export default function PromoSoalPopup() {
  const [variant, setVariant] = useState<number | null>(null)
  const [bottom, setBottom] = useState(12)
  const closeRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!inWindow(Date.now())) return
    const onKey = () => { lastKey = Date.now() }
    window.addEventListener('keydown', onKey, true)
    let timer = 0
    const attempt = () => {
      const now = Date.now()
      const state = load()
      if (state ? !canShow(state, now) : sessionShown || !inWindow(now)) return
      if (busy()) { timer = window.setTimeout(attempt, 5000); return }
      const v = pickVariant(state?.lastVariant, PROMO_SOAL.varian.length)
      if (!state || !save(markShown(state, now, v))) sessionShown = true
      setBottom(bottomOffset())
      setVariant(v)
    }
    const start = () => { timer = window.setTimeout(attempt, PROMO_SOAL.tundaDetik * 1000) }
    if (document.readyState === 'complete') start(); else window.addEventListener('load', start, { once: true })
    return () => { window.clearTimeout(timer); window.removeEventListener('load', start); window.removeEventListener('keydown', onKey, true) }
  }, [])

  useEffect(() => {
    if (variant === null) return
    const onEsc = (e: KeyboardEvent) => { if (e.key === 'Escape') setVariant(null) }
    const onResize = () => setBottom(bottomOffset())
    window.addEventListener('keydown', onEsc)
    window.addEventListener('resize', onResize)
    return () => { window.removeEventListener('keydown', onEsc); window.removeEventListener('resize', onResize) }
  }, [variant])

  if (variant === null) return null
  const item = PROMO_SOAL.varian[variant]
  const clicked = () => {
    const state = load()
    if (state) save({ ...state, clickedDay: wibDay(Date.now()) })
    setVariant(null)
  }
  return createPortal(
    <aside aria-labelledby="promo-soal-judul" style={{ bottom }} className="animate-slide-up fixed inset-x-3 z-[550] rounded-2xl border border-slate-200 bg-white p-4 text-slate-800 shadow-2xl print:hidden sm:left-auto sm:right-4 sm:w-[360px] lg:right-6">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-bold uppercase tracking-wide text-teal-700">Bantu Guru Yuk</p>
          <h2 id="promo-soal-judul" className="mt-1 text-base font-extrabold text-slate-900">{item.judul}</h2>
        </div>
        <button ref={closeRef} type="button" onClick={() => setVariant(null)} aria-label="Tutup promo" className="-mr-1 -mt-1 grid size-10 shrink-0 place-items-center rounded-xl text-slate-500 hover:bg-slate-100"><X size={18}/></button>
      </div>
      <p className="mt-1.5 text-sm leading-6 text-slate-600">{item.isi}</p>
      <a href={item.link} target="_blank" rel="noopener" onClick={clicked} className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-xl bg-teal-700 px-4 text-sm font-bold text-white hover:bg-teal-800">{item.tombol}</a>
    </aside>,
    document.body,
  )
}
