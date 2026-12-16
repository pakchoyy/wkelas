import type { ReactNode } from 'react'

// Keadaan kosong yang seragam: ilustrasi kecil + judul + penjelasan + aksi opsional.
type Jenis = 'kosong' | 'cari' | 'folder' | 'kalender' | 'siswa'
const ink = 'var(--empty-ink, #1e293b)', soft = 'var(--empty-soft, #dbe8f5)', acc = 'var(--empty-acc, #0b5394)', sun = 'var(--empty-sun, #fff0c2)'
function Gambar({ jenis }: { jenis: Jenis }) {
  const s = { stroke: ink, strokeWidth: 2.5, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  return <svg aria-hidden="true" viewBox="0 0 96 72" width="96" height="72" className="mx-auto mb-3 block">
    <circle cx="80" cy="12" r="7" fill={sun} {...s}/>
    {jenis === 'cari' ? <><rect x="12" y="16" width="52" height="40" rx="8" fill={soft} {...s}/><path d="M22 30h24M22 40h16" {...s}/><circle cx="62" cy="48" r="11" fill="var(--empty-bg, #fff)" {...s}/><path d="M70 56l8 8" {...s}/></>
      : jenis === 'folder' ? <><path d="M14 22a6 6 0 0 1 6-6h14l6 7h28a6 6 0 0 1 6 6v25a6 6 0 0 1-6 6H20a6 6 0 0 1-6-6z" fill={soft} {...s}/><path d="M36 42h24" stroke={acc} strokeWidth={3} strokeLinecap="round"/></>
      : jenis === 'kalender' ? <><rect x="16" y="16" width="56" height="44" rx="8" fill={soft} {...s}/><path d="M16 28h56M30 10v10M58 10v10" {...s}/><path d="M32 44l6 6 12-12" stroke={acc} strokeWidth={3} fill="none" strokeLinecap="round" strokeLinejoin="round"/></>
      : jenis === 'siswa' ? <><circle cx="36" cy="30" r="9" fill={soft} {...s}/><path d="M20 60c1-10 8-15 16-15s15 5 16 15" fill={soft} {...s}/><circle cx="60" cy="34" r="7" fill="var(--empty-bg, #fff)" {...s}/><path d="M50 60c1-8 5-12 10-12s9 4 10 12" fill="var(--empty-bg, #fff)" {...s}/></>
      : <><rect x="12" y="16" width="64" height="44" rx="8" fill={soft} {...s}/><path d="M12 26h64" {...s}/><circle cx="20" cy="21" r="1.6" fill={ink}/><circle cx="26" cy="21" r="1.6" fill={ink}/><path d="M30 44c4-5 8-5 12 0s8 5 12 0" stroke={acc} strokeWidth={3} fill="none" strokeLinecap="round"/></>}
  </svg>
}
export default function EmptyState({ title, children, action, jenis = 'kosong', className = '' }: { title: string; children?: ReactNode; action?: ReactNode; jenis?: Jenis; className?: string }) {
  return <div role="status" className={`empty-state px-5 py-8 text-center ${className}`}>
    <Gambar jenis={jenis}/>
    <p className="text-sm font-bold text-slate-800">{title}</p>
    {children && <div className="mx-auto mt-1 max-w-sm text-sm text-slate-600">{children}</div>}
    {action && <div className="mt-3 flex justify-center">{action}</div>}
  </div>
}
