// Angka tampilan format Indonesia: koma desimal (78,0), titik ribuan.
export const angkaID = (n: number, digits = 1) => n.toLocaleString('id-ID', { minimumFractionDigits: digits, maximumFractionDigits: digits })

const POLA_TANGGAL = {
  panjang: { day: 'numeric', month: 'long', year: 'numeric' }, // 13 Juli 2026
  pendek: { day: 'numeric', month: 'short', year: 'numeric' }, // 13 Jul 2026
  hari: { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }, // Senin, 13 Juli 2026
  singkat: { day: 'numeric', month: 'short' }, // 13 Jul
  bulan: { month: 'long', year: 'numeric' }, // Juli 2026
} as const
// Untuk tanggal saja (yyyy-mm-dd, atau yyyy-mm untuk gaya bulan). Jam 12 siang supaya tidak bergeser zona waktu.
export function tanggalID(iso: string, gaya: keyof typeof POLA_TANGGAL = 'panjang'): string {
  const d = new Date(`${iso.length === 7 ? `${iso}-01` : iso}T12:00:00`)
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString('id-ID', POLA_TANGGAL[gaya])
}
// Untuk cap waktu lengkap: "13 Jul 2026, 08.00".
export const waktuID = (cap: string | number) => new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(cap))

// "5A" jadi "Kelas 5A"; "Kelas 5A" tetap.
export const labelKelas = (nama: string) => /^kelas\b/i.test(nama) ? nama : `Kelas ${nama}`
// Aman dipakai sebagai nama berkas.
export const amanBerkas = (teks: string) => teks.replace(/[^\w]+/g, '-')
