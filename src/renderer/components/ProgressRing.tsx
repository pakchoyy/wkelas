// Cincin progress (0–100). Busur bergerak halus saat nilai berubah; diam bila pengguna memilih kurangi gerakan.
export default function ProgressRing({ value, size = 56, stroke = 6, label }: { value: number; size?: number; stroke?: number; label: string }) {
  const v = Math.max(0, Math.min(100, value)), r = (size - stroke) / 2, c = 2 * Math.PI * r
  const color = v >= 100 ? '#059669' : v >= 50 ? '#0f766e' : '#d97706'
  return <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={v} className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" className="-rotate-90">
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="currentColor" strokeWidth={stroke} className="text-slate-200"/>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v / 100)} className="progress-ring-arc"/>
    </svg>
    <span className="tabular absolute text-sm font-extrabold text-slate-900">{v}%</span>
  </div>
}
