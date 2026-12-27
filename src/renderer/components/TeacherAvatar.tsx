import { useEffect, useState } from 'react'
import { initials, type AvatarKind } from '../../shared/avatar'

// Avatar ilustrasi gaya "Notionists" (DiceBear, lisensi CC0) dibuat dari nama, tanpa internet.
// Hasilnya disimpan di perangkat, jadi library (114 KB) hanya diunduh saat nama atau gaya berganti.
const SIMPAN = 'bgy-avatar-'
type Gaya = 'ilustrasi' | 'lorelei' | 'peeps'
const muat = (g: Gaya) => g === 'lorelei' ? import('@dicebear/lorelei') : g === 'peeps' ? import('@dicebear/open-peeps') : import('@dicebear/notionists')
function baca(gaya: Gaya, seed: string): string {
  try { const v = JSON.parse(localStorage.getItem(SIMPAN + gaya) || 'null'); return v?.seed === seed && typeof v.uri === 'string' ? v.uri : '' } catch { return '' }
}
// Tunggu halaman tenang dulu supaya unduhan ini tidak berebut dengan isi halaman.
const senggang = () => new Promise<void>(ok => { if (window.requestIdleCallback) window.requestIdleCallback(() => ok(), { timeout: 3000 }); else setTimeout(ok, 1000) })
function IlustrasiAvatar({ name, size, gaya = 'ilustrasi' }: { name?: string | null; size: number; gaya?: Gaya }) {
  const seed = (name || 'Guru').trim() || 'Guru'
  const [src, setSrc] = useState(() => baca(gaya, seed))
  useEffect(() => {
    const ada = baca(gaya, seed)
    if (ada) { setSrc(ada); return }
    let off = false
    void senggang().then(async () => {
      if (off) return // nama sementara ("Profil") sudah berganti: jangan unduh, jangan timpa simpanan
      const [core, style] = await Promise.all([import('@dicebear/core'), muat(gaya)])
      const uri = core.createAvatar(style as never, { seed, backgroundColor: ['dbe7f3', 'e3eef8', 'fde2e4', 'fff1c7'] }).toDataUri()
      try { localStorage.setItem(SIMPAN + gaya, JSON.stringify({ seed, uri })) } catch { /* penuh: dibuat ulang kunjungan berikutnya */ }
      if (!off) setSrc(uri)
    }).catch(() => {})
    return () => { off = true }
  }, [gaya, seed])
  return src
    ? <img src={src} alt="" width={size} height={size} style={{ width: size, height: size }} className="shrink-0 rounded-full bg-[#e3eef8]" />
    : <span aria-hidden="true" style={{ width: size, height: size }} className="block shrink-0 rounded-full bg-[#e3eef8]" />
}

// Avatar guru: ilustrasi datar (SVG) yang tajam di semua layar, atau inisial / foto.
export default function TeacherAvatar({ kind, name, size = 32, photo }: { kind: AvatarKind; name?: string | null; size?: number; photo?: string | null }) {
  if (kind === 'foto' && photo) return <img src={photo} alt="" width={size} height={size} style={{ width: size, height: size }} className="shrink-0 rounded-full object-cover" />
  if (kind === 'lorelei' || kind === 'peeps') return <IlustrasiAvatar name={name} size={size} gaya={kind} />
  if (kind === 'inisial') return <span aria-hidden="true" style={{ width: size, height: size, fontSize: size * 0.4 }} className="grid shrink-0 place-items-center rounded-full bg-gradient-to-br from-teal-500 to-teal-700 font-extrabold tracking-tight text-white">{initials(name)}</span>
  return <IlustrasiAvatar name={name} size={size} />
}
