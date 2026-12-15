import { useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'

// Cek versi baru saat aplikasi dibuka lagi dari latar belakang. Bila file utama di server berbeda,
// tawarkan muat ulang (aplikasi terpasang di HP sering tetap memakai versi lama).
const scriptSaatIni = () => (document.querySelector('script[type="module"][src*="/assets/"]') as HTMLScriptElement | null)?.getAttribute('src') || ''
export default function UpdateBar() {
  const [ada, setAda] = useState(false)
  useEffect(() => {
    const kini = scriptSaatIni(); if (!kini) return
    let terakhir = 0
    const cek = async () => {
      if (document.visibilityState !== 'visible' || Date.now() - terakhir < 60_000) return
      terakhir = Date.now()
      try {
        const html = await (await fetch('/', { cache: 'no-store' })).text()
        const m = /<script[^>]+type="module"[^>]+src="([^"]*\/assets\/[^"]+)"/.exec(html)
        if (m && m[1] !== kini) setAda(true)
      } catch { /* offline */ }
    }
    void cek()
    document.addEventListener('visibilitychange', cek); window.addEventListener('focus', cek)
    const t = window.setInterval(cek, 15 * 60_000)
    return () => { document.removeEventListener('visibilitychange', cek); window.removeEventListener('focus', cek); window.clearInterval(t) }
  }, [])
  if (!ada) return null
  return <div role="status" className="no-print flex items-center justify-center gap-3 bg-teal-800 px-4 py-2 text-sm font-semibold text-white">
    <span>Versi baru tersedia.</span>
    <button type="button" onClick={() => location.reload()} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-white px-3 font-bold text-teal-800"><RefreshCw size={15}/>Muat ulang</button>
  </div>
}
