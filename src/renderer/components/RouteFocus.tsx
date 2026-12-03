import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'

// Tiap pindah halaman: judul tab browser mengikuti <h1>, dan fokus pindah ke <h1>
// agar pembaca layar mengumumkan halaman baru. Saat aplikasi pertama dibuka, fokus tidak dipindah.
export default function RouteFocus() {
  const { pathname } = useLocation()
  const first = useRef(true)
  useEffect(() => {
    const moveFocus = !first.current
    first.current = false
    let done = false
    const apply = () => {
      const h1 = [...document.querySelectorAll<HTMLElement>('#main-content h1')].find(el => el.offsetParent !== null || el.getClientRects().length > 0)
      if (!h1 || done) return !!h1
      done = true
      const text = (h1.innerText || h1.textContent || "").replace(/\s+/g, " ").trim()
      document.title = text ? `${text} · BGY Wali Kelas` : 'BGY Wali Kelas'
      if (moveFocus) { if (!h1.hasAttribute('tabindex')) h1.setAttribute('tabindex', '-1'); h1.focus({ preventScroll: true }) }
      return true
    }
    if (apply()) return
    const main = document.getElementById('main-content')
    if (!main) return
    const mo = new MutationObserver(() => { if (apply()) mo.disconnect() })
    mo.observe(main, { childList: true, subtree: true })
    const t = setTimeout(() => mo.disconnect(), 4000)
    return () => { mo.disconnect(); clearTimeout(t) }
  }, [pathname])
  return null
}
