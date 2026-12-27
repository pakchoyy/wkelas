export type ThemePref = 'light' | 'dark' | 'system'
const KEY = 'bgy-theme'

export function readTheme(): ThemePref {
  try { const v = localStorage.getItem(KEY); return v === 'dark' || v === 'light' ? v : 'system' } catch { return 'system' }
}

function resolved(pref: ThemePref) {
  return pref === 'system' ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : pref
}

export function applyTheme(pref = readTheme()) {
  const theme = resolved(pref)
  document.documentElement.dataset.theme = theme
  const warna = theme === 'dark' ? '#232428' : '#0b5394'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', warna)
}

export function setTheme(pref: ThemePref) {
  try { pref === 'system' ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, pref) } catch {}
  applyTheme(pref)
}

export function initTheme() {
  // Pilihan "tampilan klasik" sudah dihapus; bersihkan sisanya di perangkat.
  try { localStorage.removeItem('bgy-ui') } catch {}
  applyTheme()
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (readTheme() === 'system') applyTheme() })
  // Cetakan selalu terang agar hemat tinta dan terbaca.
  window.addEventListener('beforeprint', () => { document.documentElement.dataset.theme = 'light' })
  window.addEventListener('afterprint', () => applyTheme())
}
