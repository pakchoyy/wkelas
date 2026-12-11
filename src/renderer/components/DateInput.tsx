import { useEffect, useRef, useState, type ChangeEvent, type InputHTMLAttributes } from 'react'
import { CalendarDays } from 'lucide-react'

// Kolom tanggal berformat dd/mm/yyyy di semua perangkat. Nilai tetap ISO (yyyy-mm-dd) untuk pemanggil.
export const tanggalIndonesia = (iso?: string) => {
  if (!iso) return ''
  const d = new Date(`${iso}T12:00:00`)
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}
const keTeks = (iso?: string) => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? `${m[3]}/${m[2]}/${m[1]}` : '' }
const keIso = (t: string) => {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(t); if (!m) return null
  const iso = `${m[3]}-${m[2]}-${m[1]}`; const d = new Date(`${iso}T12:00:00`)
  return !Number.isNaN(d.getTime()) && d.getDate() === Number(m[1]) && d.getMonth() + 1 === Number(m[2]) ? iso : null
}
const topeng = (s: string) => { const d = s.replace(/\D/g, '').slice(0, 8); return [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter(Boolean).join('/') }

export default function DateInput({ value, onChange, className = '', min, max, disabled, required, id, name, ...rest }: InputHTMLAttributes<HTMLInputElement>) {
  const iso = typeof value === 'string' ? value : ''
  const [teks, setTeks] = useState(keTeks(iso))
  const asli = useRef<HTMLInputElement>(null)
  useEffect(() => { setTeks(keTeks(iso)) }, [iso])
  const kirim = (v: string) => onChange?.({ target: { value: v, name }, currentTarget: { value: v, name } } as unknown as ChangeEvent<HTMLInputElement>)
  const ketik = (raw: string) => {
    const t = topeng(raw); setTeks(t)
    if (!t) kirim('')
    else { const v = keIso(t); if (v && (!min || v >= String(min)) && (!max || v <= String(max))) kirim(v) }
  }
  const salah = teks.length === 10 && !keIso(teks)
  const hari = tanggalIndonesia(iso)
  return <>
    <span className="relative block">
      <input {...rest} id={id} name={name} disabled={disabled} required={required} type="text" inputMode="numeric" placeholder="hh/bb/tttt" maxLength={10}
        aria-invalid={salah || undefined} value={teks} onChange={e => ketik(e.target.value)} onBlur={() => setTeks(keTeks(iso))}
        className={`${className} pr-12 tabular-nums`}/>
      <button type="button" disabled={disabled} aria-label="Pilih dari kalender" onClick={() => { try { asli.current?.showPicker() } catch { asli.current?.click() } }}
        className="absolute right-0 top-0 grid h-full min-h-11 w-11 place-items-center rounded-r-xl text-teal-700 hover:bg-teal-50 disabled:opacity-50"><CalendarDays size={18}/></button>
      <input ref={asli} type="date" tabIndex={-1} aria-hidden="true" value={iso} min={min} max={max} onChange={e => kirim(e.target.value)}
        className="pointer-events-none absolute bottom-0 right-0 h-px w-px opacity-0"/>
    </span>
    {hari && !salah && <span aria-hidden="true" className="mt-1 block text-xs font-semibold text-slate-600">{hari}</span>}
    {salah && <span role="alert" className="mt-1 block text-xs font-semibold text-red-700">Tanggal tidak valid.</span>}
  </>
}
