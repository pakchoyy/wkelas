// Kerangka loading sesuai bentuk halaman, agar perpindahan terasa cepat dan tata letak tidak meloncat.
export type SkeletonKind = 'cards' | 'list' | 'table' | 'form'
const bar = 'skeleton rounded-lg'

export default function PageSkeleton({ kind = 'list' }: { kind?: SkeletonKind }) {
  return <div role="status" aria-label="Memuat halaman…" className="mx-auto max-w-6xl space-y-4">
    <div className="space-y-2"><div className={`${bar} h-7 w-48`}/><div className={`${bar} h-4 w-72 max-w-full`}/></div>
    {kind === 'cards' && <><div className={`${bar} h-36 w-full rounded-2xl`}/><div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{[0, 1, 2, 3].map(i => <div key={i} className={`${bar} h-24 rounded-2xl`}/>)}</div><div className="grid gap-3 sm:grid-cols-2">{[0, 1].map(i => <div key={i} className={`${bar} h-48 rounded-2xl`}/>)}</div></>}
    {kind === 'list' && <div className="space-y-2">{[0, 1, 2, 3, 4, 5].map(i => <div key={i} className={`${bar} h-16 rounded-2xl`}/>)}</div>}
    {kind === 'table' && <div className="space-y-2 rounded-2xl border border-slate-200 bg-white p-3"><div className={`${bar} h-10`}/>{[0, 1, 2, 3, 4, 5, 6].map(i => <div key={i} className={`${bar} h-8`}/>)}</div>}
    {kind === 'form' && <div className="grid gap-4 lg:grid-cols-[1fr_320px]"><div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4">{[0, 1, 2, 3].map(i => <div key={i} className="space-y-1.5"><div className={`${bar} h-4 w-32`}/><div className={`${bar} h-11`}/></div>)}</div><div className={`${bar} h-64 rounded-2xl`}/></div>}
    <span className="sr-only">Memuat halaman…</span>
  </div>
}

// Kerangka seluruh aplikasi saat pertama dibuka (header, isi, navigasi bawah).
export function AppShellSkeleton() {
  return <div role="status" aria-label="Menyiapkan aplikasi…" className="flex min-h-dvh flex-col bg-[var(--bg,#f1f5f9)]">
    <div className="h-14 shrink-0" style={{ background: 'var(--header-bg)' }}/>
    <div className="flex-1 p-3 sm:p-6"><PageSkeleton kind="cards"/></div>
    <div className="h-14 shrink-0 border-t border-slate-200 bg-white lg:hidden"/>
    <span className="sr-only">Menyiapkan aplikasi…</span>
  </div>
}

// Kerangka kecil untuk daftar/tabel yang sedang dimuat (pengganti tulisan "Memuat …").
export function ListSkeleton({ label = 'Memuat…', rows = 4 }: { label?: string; rows?: number }) {
  return <div role="status" aria-label={label} className="space-y-2 py-2">
    {Array.from({ length: rows }, (_, i) => <div key={i} className="skeleton h-12 rounded-xl" style={{ opacity: 1 - i * 0.15 }}/>)}
    <span className="sr-only">{label}</span>
  </div>
}
