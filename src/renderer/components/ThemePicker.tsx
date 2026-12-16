import { useState } from 'react'
import { Monitor, Moon, Sun } from 'lucide-react'
import { readTheme, readUi, setTheme, setUi, type ThemePref, type UiPref } from '../theme'

const options: { value: ThemePref; label: string; icon: typeof Sun }[] = [
  { value: 'light', label: 'Terang', icon: Sun },
  { value: 'dark', label: 'Gelap', icon: Moon },
  { value: 'system', label: 'Ikuti perangkat', icon: Monitor },
]

export default function ThemePicker() {
  const [pref, setPref] = useState<ThemePref>(readTheme)
  const [ui, setUiState] = useState<UiPref>(readUi)
  return <fieldset className="space-y-2">
    <legend className="font-extrabold">Tampilan</legend>
    <div className="grid grid-cols-3 gap-2">
      {options.map(({ value, label, icon: Icon }) => <button key={value} type="button" aria-pressed={pref === value} onClick={() => { setTheme(value); setPref(value) }}
        className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border p-2 text-xs font-bold ${pref === value ? 'border-teal-600 bg-teal-50 text-teal-800' : 'border-slate-200 text-slate-600 hover:bg-slate-50'}`}><Icon size={18}/>{label}</button>)}
    </div>
    <div className="mt-3 flex items-center gap-3 rounded-xl border border-slate-200 p-3">
      <div className="min-w-0 flex-1"><p className="text-sm font-bold text-slate-800">Tampilan baru <span className="ml-1 rounded-full bg-amber-200 px-2 py-0.5 text-xs font-bold text-amber-950">Beta</span></p><p className="text-xs text-slate-600">Coba gaya baru yang lebih segar. Bisa dimatikan kapan saja, data tidak berubah.</p></div>
      <button type="button" role="switch" aria-checked={ui === 'g2'} aria-label="Tampilan baru (beta)" onClick={() => { const v = ui === 'g2' ? 'klasik' : 'g2'; setUi(v); setUiState(v) }} className="grid min-h-11 min-w-11 place-items-center"><span className={`relative block h-6 w-11 rounded-full transition-colors ${ui === 'g2' ? 'bg-teal-700' : 'bg-slate-300'}`}><span className={`absolute top-0.5 size-5 rounded-full bg-white shadow transition-transform ${ui === 'g2' ? 'translate-x-5' : 'translate-x-0.5'}`}/></span></button>
    </div>
  </fieldset>
}
