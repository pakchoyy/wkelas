import { useEffect, useState } from 'react'
import { initials, type AvatarKind } from '../../shared/avatar'

// Avatar ilustrasi gaya "Notionists" (DiceBear, lisensi CC0) dibuat dari nama, tanpa internet.
const cache = new Map<string, string>()
function IlustrasiAvatar({ name, size }: { name?: string | null; size: number }) {
  const seed = (name || 'Guru').trim() || 'Guru'
  const [src, setSrc] = useState(() => cache.get(seed) || '')
  useEffect(() => {
    if (cache.has(seed)) { setSrc(cache.get(seed)!); return }
    let off = false
    void Promise.all([import('@dicebear/core'), import('@dicebear/notionists')]).then(([core, style]) => {
      const uri = core.createAvatar(style, { seed, backgroundColor: ['dbe7f3', 'e3eef8', 'fde2e4', 'fff1c7'] }).toDataUri()
      cache.set(seed, uri); if (!off) setSrc(uri)
    }).catch(() => {})
    return () => { off = true }
  }, [seed])
  return src
    ? <img src={src} alt="" width={size} height={size} style={{ width: size, height: size }} className="shrink-0 rounded-full bg-[#e3eef8]" />
    : <span aria-hidden="true" style={{ width: size, height: size }} className="block shrink-0 rounded-full bg-[#e3eef8]" />
}

// Avatar guru: ilustrasi datar (SVG) yang tajam di semua layar, atau inisial / foto.
export default function TeacherAvatar({ kind, name, size = 32, photo }: { kind: AvatarKind; name?: string | null; size?: number; photo?: string | null }) {
  if (kind === 'foto' && photo) return <img src={photo} alt="" width={size} height={size} style={{ width: size, height: size }} className="shrink-0 rounded-full object-cover" />
  if (kind === 'ilustrasi') return <IlustrasiAvatar name={name} size={size} />
  if (kind === 'inisial') return <span aria-hidden="true" style={{ width: size, height: size, fontSize: size * 0.4 }} className="grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-teal-500 to-teal-700 font-extrabold tracking-tight text-white">{initials(name)}</span>
  const skin = '#F5C9A6', skinShade = '#E9B08A'
  const pak = kind === 'pak', hijab = kind === 'bu-hijab'
  const bg = pak ? '#CCFBF1' : '#FFE4E6'
  const baju = pak ? '#0F766E' : '#E11D48'
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 64 64" className="shrink-0 rounded-full">
    <defs><clipPath id={`av-${kind}`}><circle cx="32" cy="32" r="32"/></clipPath></defs>
    <g clipPath={`url(#av-${kind})`}>
      <rect width="64" height="64" fill={bg}/>
      {hijab && <path d="M14 64V40c0-12 8-22 18-22s18 10 18 22v24z" fill="#0D9488"/>}
      <path d="M8 66c1-11 11-17 24-17s23 6 24 17z" fill={baju}/>
      {pak && <path d="M26 49l6 7 6-7-6-2z" fill="#F8FAFC"/>}
      {!hijab && <rect x="28" y="40" width="8" height="9" rx="3" fill={skinShade}/>}
      {hijab
        ? <><path d="M18 34c0-10 6-17 14-17s14 7 14 17v6c-3 6-8 9-14 9s-11-3-14-9z" fill="#14B8A6"/><ellipse cx="32" cy="33" rx="9.5" ry="11" fill={skin}/></>
        : <>
            {!pak && <path d="M19 36c-1-13 5-21 13-21s14 8 13 21l-1 9h-5V30H25v15h-5z" fill="#3B2417"/>}
            <ellipse cx="32" cy="31" rx="10.5" ry="12" fill={skin}/>
            {pak
              ? <path d="M21 29c-1-9 4-14 11-14s12 5 11 14c-2-5-6-7-11-7s-9 2-11 7z" fill="#1F2937"/>
              : <path d="M21.5 29c0-8 4.5-12.5 10.5-12.5S42.5 21 42.5 29c-3-4-6.5-6.5-10.5-6.5S24.5 25 21.5 29z" fill="#3B2417"/>}
          </>}
      <ellipse cx="28" cy="32.5" rx="1.5" ry="1.8" fill="#1F2937"/><ellipse cx="36" cy="32.5" rx="1.5" ry="1.8" fill="#1F2937"/>
      <circle cx="25.5" cy="36.5" r="1.8" fill="#FB7185" opacity=".35"/><circle cx="38.5" cy="36.5" r="1.8" fill="#FB7185" opacity=".35"/>
      <path d="M29 37.5c1.8 1.5 4.2 1.5 6 0" stroke="#9A3412" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
    </g>
  </svg>
}
