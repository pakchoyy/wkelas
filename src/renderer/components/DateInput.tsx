import type { InputHTMLAttributes } from 'react'

// Input tanggal bawaan browser bisa tampil mm/dd/yyyy. Di bawahnya ditulis tanggal format Indonesia.
export const tanggalIndonesia = (iso?: string) => {
  if (!iso) return ''
  const d = new Date(`${iso}T12:00:00`)
  return Number.isNaN(d.getTime()) ? '' : d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })
}
export default function DateInput(props: InputHTMLAttributes<HTMLInputElement>) {
  const teks = tanggalIndonesia(typeof props.value === 'string' ? props.value : undefined)
  return <>
    <input {...props} type="date" lang="id"/>
    {teks && <span aria-hidden="true" className="mt-1 block text-xs font-semibold text-slate-600">{teks}</span>}
  </>
}
