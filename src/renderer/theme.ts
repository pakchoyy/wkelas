export type ThemePref = 'light' | 'dark' | 'system'
const KEY = 'bgy-theme'

export function readTheme(): ThemePref {
  try { const v = localStorage.getItem(KEY); return v === 'dark' || v === 'light' ? v : 'system' } catch { return 'system' }
}

function resolved(pref: ThemePref) {
  return pref === 'system' ? (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light') : pref
}

// Tampilan baru (beta) "G2": neobrutal cerah, gelapnya "J". Hanya untuk yang menyalakan.
export type UiPref = 'klasik' | 'g2'
const UI_KEY = 'bgy-ui'
export function readUi(): UiPref {
  // Bawaan: tampilan baru. Yang memilih klasik tetap klasik.
  try { return localStorage.getItem(UI_KEY) === 'klasik' ? 'klasik' : 'g2' } catch { return 'g2' }
}
export function setUi(ui: UiPref) {
  try { ui === 'klasik' ? localStorage.setItem(UI_KEY, 'klasik') : localStorage.removeItem(UI_KEY) } catch {}
  applyTheme()
}

export function applyTheme(pref = readTheme()) {
  const theme = resolved(pref), ui = readUi()
  document.documentElement.dataset.theme = theme
  if (ui === 'g2') document.documentElement.dataset.ui = 'g2'; else delete document.documentElement.dataset.ui
  const warna = ui === 'g2' ? (theme === 'dark' ? '#232428' : '#0b5394') : theme === 'dark' ? '#0b1220' : '#0b5394'
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', warna)
}

export function setTheme(pref: ThemePref) {
  try { pref === 'system' ? localStorage.removeItem(KEY) : localStorage.setItem(KEY, pref) } catch {}
  applyTheme(pref)
}

export function initTheme() {
  applyTheme()
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => { if (readTheme() === 'system') applyTheme() })
  // Cetakan selalu terang agar hemat tinta dan terbaca.
  window.addEventListener('beforeprint', () => { document.documentElement.dataset.theme = 'light' })
  window.addEventListener('afterprint', () => applyTheme())
}
