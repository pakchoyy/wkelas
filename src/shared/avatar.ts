// Avatar profil guru. Pilihan disimpan di tabel pengaturan (ikut sinkron cloud untuk Pro).
// Pilihan lama (pak, bu, bu-hijab) otomatis jadi ilustrasi.
export type AvatarChoice = 'auto' | 'ilustrasi' | 'lorelei' | 'peeps' | 'inisial' | 'foto'
export type AvatarKind = 'ilustrasi' | 'lorelei' | 'peeps' | 'inisial' | 'foto'
export const AVATAR_KEY = 'avatar_profil'
export const AVATAR_PHOTO_KEY = 'avatar_foto'

export function resolveAvatar(choice: string | null | undefined, photo?: string | null): AvatarKind {
  // Otomatis = avatar ilustrasi dari nama (DiceBear Notionists).
  if (choice === 'foto') return photo ? 'foto' : 'ilustrasi'
  return choice === 'lorelei' || choice === 'peeps' || choice === 'inisial' ? choice : 'ilustrasi'
}

export function initials(name: string | null | undefined): string {
  const words = String(name || '').replace(/[^\p{L}\s]/gu, ' ').trim().split(/\s+/).filter(w => w.length > 1 && !/^(pak|bapak|bu|ibu|hj|h)$/i.test(w))
  return (words.slice(0, 2).map(w => w[0]).join('') || 'G').toUpperCase()
}
