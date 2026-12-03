import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'

interface Props {
  label: string
  detail?: string
  value: number | string
  icon: LucideIcon
  cta?: { label: string; to: string }
}

export default function StatCard({ label, detail, value, icon: Icon, cta }: Props) {
  return <div className="min-w-0 rounded-2xl border border-slate-200 bg-white p-3">
    <div className="mb-1.5 flex items-center justify-between gap-2">
      <span className="text-xs font-semibold leading-relaxed text-slate-600">{label}</span>
      <Icon size={18} aria-hidden="true" className="shrink-0 text-slate-500"/>
    </div>
    <div className="text-2xl leading-[1.2] font-bold tracking-tight tabular-nums">{value}</div>
    {detail && <p className="mt-1 text-xs leading-relaxed text-slate-500">{detail}</p>}
    {cta && <Link to={cta.to} className="mt-1 inline-flex min-h-11 items-center text-xs font-bold text-teal-800 underline underline-offset-2">{cta.label}</Link>}
  </div>
}
