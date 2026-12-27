import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './globals.css'
import './theme-dark.css'
import './theme-neo.css'
import { initTheme } from './theme'
import { initInstallCapture } from './pwa-install'
import { capturePendingActivation } from '../lib/pro-license'
import webAPI from '../lib/web-api'

initTheme()
initInstallCapture()
capturePendingActivation()

if (!window.electronAPI) {
  window.electronAPI = webAPI as any
}

// Daftarkan service worker untuk PWA (hanya di web http/https, bukan Electron/file).
if ('serviceWorker' in navigator && /^https?:$/.test(window.location.protocol)) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {})
  })
}

// Minta penyimpanan permanen supaya browser/HP tidak menghapus data guru saat ruang penyimpanan menipis.
try { void navigator.storage?.persist?.() } catch { /* tidak didukung */ }

// Aplikasi terpasang: tahan layar pembuka (logo + nama) sekitar 2 detik, sekali tiap dibuka, supaya sempat terbaca.
const pembuka = document.querySelector<HTMLElement>('#root .boot')
if (pembuka && matchMedia('(display-mode: standalone)').matches) {
  const lapis = pembuka.cloneNode(true) as HTMLElement
  lapis.setAttribute('aria-hidden', 'true')
  lapis.style.cssText = 'z-index:9999;transition:opacity .25s'
  document.body.append(lapis)
  setTimeout(() => { lapis.style.opacity = '0' }, 2200)
  setTimeout(() => lapis.remove(), 2500)
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
