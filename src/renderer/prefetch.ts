// Unduh kode halaman yang paling sering dibuka saat browser sedang senggang,
// agar pindah halaman langsung tampil. Dilewati saat hemat data atau koneksi 2G.
const ROUTES = [
  () => import('./pages/siswa/presensi/Presensi'),
  () => import('./pages/siswa/penilaian/Penilaian'),
  () => import('./pages/aktivitas/Jurnal'),
  () => import('./pages/aktivitas/Jadwal'),
  () => import('./pages/siswa/data-siswa/DataSiswa'),
  () => import('./pages/siswa/rapor/Rapor'),
  () => import('./pages/aktivitas/ToDo'),
]

export function prefetchRoutes() {
  const c = (navigator as any).connection
  if (c?.saveData || /2g/.test(c?.effectiveType || '')) return
  const idle = (cb: () => void) => ('requestIdleCallback' in window ? (window as any).requestIdleCallback(cb, { timeout: 4000 }) : setTimeout(cb, 2500))
  let i = 0
  const next = () => { if (i >= ROUTES.length) return; ROUTES[i++]().catch(() => {}).finally(() => idle(next)) }
  idle(next)
}
