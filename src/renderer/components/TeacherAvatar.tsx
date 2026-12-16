import { useEffect, useState } from 'react'
import { initials, type AvatarKind } from '../../shared/avatar'

// Avatar ilustrasi gaya "Notionists" (DiceBear, lisensi CC0) dibuat dari nama, tanpa internet.
const cache = new Map<string, string>()
type Gaya = 'ilustrasi' | 'lorelei' | 'peeps'
const muat = (g: Gaya) => g === 'lorelei' ? import('@dicebear/lorelei') : g === 'peeps' ? import('@dicebear/open-peeps') : import('@dicebear/notionists')
function IlustrasiAvatar({ name, size, gaya = 'ilustrasi' }: { name?: string | null; size: number; gaya?: Gaya }) {
  const seed = (name || 'Guru').trim() || 'Guru', key = `${gaya}|${seed}`
  const [src, setSrc] = useState(() => cache.get(key) || '')
  useEffect(() => {
    if (cache.has(key)) { setSrc(cache.get(key)!); return }
    let off = false
    void Promise.all([import('@dicebear/core'), muat(gaya)]).then(([core, style]) => {
      const uri = core.createAvatar(style as never, { seed, backgroundColor: ['dbe7f3', 'e3eef8', 'fde2e4', 'fff1c7'] }).toDataUri()
      cache.set(key, uri); if (!off) setSrc(uri)
    }).catch(() => {})
    return () => { off = true }
  }, [key, gaya, seed])
  return src
    ? <img src={src} alt="" width={size} height={size} style={{ width: size, height: size }} className="shrink-0 rounded-full bg-[#e3eef8]" />
    : <span aria-hidden="true" style={{ width: size, height: size }} className="block shrink-0 rounded-full bg-[#e3eef8]" />
}

// Avatar guru: ilustrasi datar (SVG) yang tajam di semua layar, atau inisial / foto.
export default function TeacherAvatar({ kind, name, size = 32, photo }: { kind: AvatarKind; name?: string | null; size?: number; photo?: string | null }) {
  if (kind === 'foto' && photo) return <img src={photo} alt="" width={size} height={size} style={{ width: size, height: size }} className="shrink-0 rounded-full object-cover" />
  if (kind === 'ilustrasi' || kind === 'pak' || kind === 'bu' || kind === 'bu-hijab') return <IlustrasiAvatar name={name} size={size} />
  if (kind === 'lorelei' || kind === 'peeps') return <IlustrasiAvatar name={name} size={size} gaya={kind} />
  if (kind === 'inisial') return <span aria-hidden="true" style={{ width: size, height: size, fontSize: size * 0.4 }} className="grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-teal-500 to-teal-700 font-extrabold tracking-tight text-white">{initials(name)}</span>
  return <IlustrasiAvatar name={name} size={size} />
}
