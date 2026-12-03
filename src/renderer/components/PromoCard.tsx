import { useState } from 'react'
import { Link } from 'react-router-dom'
import { X } from 'lucide-react'
import { BGY_PRODUCTS } from '../../shared/bgy-products'

const KEY = 'bgy-promo-card-closed'
const PICK = 'bgy-promo-card-pick'

// Satu produk BGY per sesi, di Beranda saja. Bisa ditutup; muncul lagi di sesi berikutnya.
function pick() {
  try {
    const saved = sessionStorage.getItem(PICK)
    if (saved) return Number(saved) % BGY_PRODUCTS.length
    const n = Math.floor(Math.random() * BGY_PRODUCTS.length)
    sessionStorage.setItem(PICK, String(n))
    return n
  } catch { return 0 }
}
const closed = () => { try { return sessionStorage.getItem(KEY) === '1' } catch { return false } }

export default function PromoCard() {
  const [hidden, setHidden] = useState(closed)
  const [index] = useState(pick)
  if (hidden || !BGY_PRODUCTS.length) return null
  const p = BGY_PRODUCTS[index]
  const close = () => { try { sessionStorage.setItem(KEY, '1') } catch { /* mode privat */ } setHidden(true) }
  return <aside aria-label="Produk lain dari Bantu Guru Yuk" className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-white p-4">
    <div className="min-w-0 flex-1">
      <p className="text-xs font-bold text-teal-700">Dari Bantu Guru Yuk</p>
      <p className="mt-0.5 font-bold text-slate-900">{p.name}</p>
      <p className="mt-0.5 text-sm text-slate-600">{p.description}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <a href={p.href} target="_blank" rel="noopener" className="inline-flex min-h-11 items-center rounded-xl bg-teal-700 px-4 text-sm font-bold text-white hover:bg-teal-800">{p.action} {p.name}</a>
        <Link to="/produk" className="inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-bold text-teal-800 hover:bg-teal-50">Lihat semua produk</Link>
      </div>
    </div>
    <button type="button" onClick={close} aria-label="Tutup rekomendasi produk" className="-mr-1 -mt-1 grid size-11 shrink-0 place-items-center rounded-xl text-slate-500 hover:bg-slate-100"><X size={18}/></button>
  </aside>
}
