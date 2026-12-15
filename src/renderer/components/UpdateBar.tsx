import { useEffect, useState } from 'react'
import { RefreshCw } from 'lucide-react'

// Versi baru otomatis dipakai: saat aplikasi baru dibuka atau kembali dari latar belakang,
// halaman dimuat ulang sendiri bila file utama di server berbeda. Tidak dimuat ulang saat guru
// sedang mengetik atau ada dialog terbuka (bar kecil muncul sebagai cadangan).
const scriptSaatIni = () => (document.querySelector('script[type="module"][src*="/assets/"]') as HTMLScriptElement | null)?.getAttribute('src') || ''
const KUNCI = 'bgy-auto-reload'
const sibuk = () => {
  const el = document.activeElement as HTMLElement | null
  return !!(el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) || !!document.querySelector('[role="dialog"],[aria-modal="true"]')
}
export default function UpdateBar() {
  const [ada, setAda] = useState(false)
  useEffect(() => {
    const kini = scriptSaatIni(); if (!kini) return
    let terakhir = 0
    const cek = async () => {
      if (document.visibilityState !== 'visible' || Date.now() - terakhir < 30_000) return
      terakhir = Date.now()
      try {
        const html = await (await fetch('/', { cache: 'no-store' })).text()
        const baru = /<script[^>]+type="module"[^>]+src="([^"]*\/assets\/[^"]+)"/.exec(html)?.[1]
        if (!baru || baru === kini) return
        let sudah = ''
        try { sudah = sessionStorage.getItem(KUNCI) || '' } catch { /* abaikan */ }
        // Cegah muat ulang berulang bila versi baru belum benar-benar terpakai.
        if (sudah !== baru && !sibuk()) {
          try { sessionStorage.setItem(KUNCI, baru) } catch { /* abaikan */ }
          location.reload(); return
        }
        setAda(true)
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
