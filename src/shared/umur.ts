// Hitung umur dari tanggal lahir per tanggal acuan (mis. hari ini, atau 1 Juli untuk PPDB).
export type Umur = { tahun: number; bulan: number; hari: number }
export function hitungUmur(lahir: string, per: string): Umur | null {
  const a = /^(\d{4})-(\d{2})-(\d{2})$/.exec(lahir || ''), b = /^(\d{4})-(\d{2})-(\d{2})$/.exec(per || '')
  if (!a || !b) return null
  const [y1, m1, d1] = a.slice(1).map(Number), [y2, m2, d2] = b.slice(1).map(Number)
  if (y2 * 10000 + m2 * 100 + d2 < y1 * 10000 + m1 * 100 + d1) return null
  // Tambah bulan penuh ke tanggal lahir (dijepit ke akhir bulan), sisanya dihitung hari.
  let bln = (y2 - y1) * 12 + (m2 - m1)
  const tambah = (n: number) => { const y = y1 + Math.floor((m1 - 1 + n) / 12), m = ((m1 - 1 + n) % 12 + 12) % 12; return new Date(Date.UTC(y, m, Math.min(d1, new Date(Date.UTC(y, m + 1, 0)).getUTCDate()))) }
  const akhir = Date.UTC(y2, m2 - 1, d2)
  if (tambah(bln).getTime() > akhir) bln--
  const hari = Math.round((akhir - tambah(bln).getTime()) / 86400000)
  const tahun = Math.floor(bln / 12), bulan = bln % 12
  return { tahun, bulan, hari }
}
export const teksUmur = (u: Umur | null) => u ? `${u.tahun} tahun ${u.bulan} bulan ${u.hari} hari` : '-'
/** Terima yyyy-mm-dd atau dd/mm/yyyy (impor Excel). */
export function normalTanggal(v: string): string {
  const s = (v || '').trim()
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s
  const m = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(s)
  return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : ''
}
