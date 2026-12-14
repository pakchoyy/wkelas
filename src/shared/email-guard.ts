// Penjaga sebelum Supabase mengirim email Auth (daftar, kode masuk, reset sandi).
// Tujuan: menekan bounce. Email salah ketik ditolak, kirim ulang beruntun ditahan.

const TYPO: Record<string, string> = {
  'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gamil.com': 'gmail.com', 'gmal.com': 'gmail.com', 'gmali.com': 'gmail.com',
  'gmail.co': 'gmail.com', 'gmail.con': 'gmail.com', 'gmail.cm': 'gmail.com', 'gmail.om': 'gmail.com', 'gmail.comm': 'gmail.com',
  'gmail.co.id': 'gmail.com', 'gmail.id': 'gmail.com', 'gmaill.com': 'gmail.com', 'gmeil.com': 'gmail.com', 'gnail.com': 'gmail.com', 'gmsil.com': 'gmail.com',
  'yahoo.co': 'yahoo.com', 'yahoo.con': 'yahoo.com', 'yaho.com': 'yahoo.com', 'yahooo.com': 'yahoo.com', 'yhoo.com': 'yahoo.com', 'yahoo.co.i': 'yahoo.co.id',
  'hotmail.co': 'hotmail.com', 'hotmial.com': 'hotmail.com', 'hotmai.com': 'hotmail.com', 'hotmail.con': 'hotmail.com',
  'outlook.co': 'outlook.com', 'outlok.com': 'outlook.com', 'outlook.con': 'outlook.com',
  'icloud.co': 'icloud.com', 'iclod.com': 'icloud.com', 'ymail.co': 'ymail.com',
}
// Domain contoh/dummy yang pasti bounce.
const DUMMY = /^(example\.(com|org|net)|test\.com|tes\.com|mail\.com\.com|email\.com|domain\.com|xxx\.com|abc\.com|sekolah\.com)$/

export const normalisasiEmail = (raw: string) => raw.trim().toLowerCase().replace(/\s+/g, '')

/** null bila aman; selain itu pesan untuk pengguna. */
export function cekEmail(raw: string): string | null {
  const email = normalisasiEmail(raw)
  if (!/^[a-z0-9._%+-]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/.test(email) || email.includes('..') || /^\.|\.@/.test(email)) return 'Format email belum benar. Contoh: nama@gmail.com'
  const [user, domain] = email.split('@')
  if (TYPO[domain]) return `Sepertinya salah ketik. Maksud Anda ${user}@${TYPO[domain]}?`
  if (DUMMY.test(domain)) return 'Pakai email asli yang bisa menerima pesan.'
  return null
}

const KEY = 'bgy-email-cooldown'
/** Detik tersisa sebelum boleh kirim lagi ke email yang sama untuk jenis yang sama (0 = boleh). */
export function sisaJeda(email: string, jenis: string, detik = 60): number {
  try {
    const m = JSON.parse(localStorage.getItem(KEY) || '{}') as Record<string, number>
    const t = m[`${jenis}:${normalisasiEmail(email)}`]
    return t ? Math.max(0, Math.ceil((t + detik * 1000 - Date.now()) / 1000)) : 0
  } catch { return 0 }
}
export function catatKirim(email: string, jenis: string) {
  try {
    const m = JSON.parse(localStorage.getItem(KEY) || '{}') as Record<string, number>
    const now = Date.now()
    for (const k of Object.keys(m)) if (now - m[k] > 3600_000) delete m[k]
    m[`${jenis}:${normalisasiEmail(email)}`] = now
    localStorage.setItem(KEY, JSON.stringify(m))
  } catch { /* abaikan */ }
}
/** Lempar Error berpesan bila email tidak layak dikirimi; kembalikan email yang sudah dinormalisasi. */
export function jagaKirim(raw: string, jenis: string, detik = 60): string {
  const salah = cekEmail(raw); if (salah) throw new Error(salah)
  const sisa = sisaJeda(raw, jenis, detik); if (sisa) throw new Error(`Tunggu ${sisa} detik sebelum mengirim lagi. Cek juga folder Spam.`)
  return normalisasiEmail(raw)
}
