// Jam bawaan dihitung berurutan dari 07:00: tiap JP = menitJP (bawaan 40),
// tiap baris istirahat = 30 menit. Jadi baris setelah istirahat tidak lagi
// "bocor" ke jam yang salah (mis. istirahat tampil jam 11).
export function defaultTime(jam: number, menitJP = 40, istirahat: number[] = []) {
  const format = (minutes: number) => `${String(Math.floor(minutes / 60)).padStart(2,'0')}:${String(minutes % 60).padStart(2,'0')}`
  let minute = 7 * 60
  for (let row = 1; row <= jam; row++) {
    const durasi = istirahat.includes(row) ? 30 : menitJP
    if (row === jam) return {mulai:format(minute),selesai:format(minute + durasi)}
    minute += durasi
  }
  return {mulai:format(minute),selesai:format(minute + menitJP)}
}

export function schedulePreset(total: number, start: string, duration: number, breakAfter: number, breakMinutes: number) {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(start) || !Number.isInteger(total) || total < 2 || total > 16
    || !Number.isInteger(duration) || duration < 10 || duration > 90 || !Number.isInteger(breakAfter) || breakAfter < 1 || breakAfter >= total
    || !Number.isInteger(breakMinutes) || breakMinutes < 5 || breakMinutes > 60) throw new Error('Periksa jam mulai, durasi JP, dan letak istirahat.')
  let minute = Number(start.slice(0,2))*60 + Number(start.slice(3))
  const format = (value:number) => `${String(Math.floor(value/60)).padStart(2,'0')}:${String(value%60).padStart(2,'0')}`
  const waktuJam: Record<number,{mulai:string;selesai:string}> = {}
  for(let row=1;row<=total;row++) {
    const end = minute + (row === breakAfter+1 ? breakMinutes : duration)
    if(end>=1440) throw new Error('Jadwal melewati tengah malam.')
    waktuJam[row]={mulai:format(minute),selesai:format(end)};minute=end
  }
  return {waktuJam,istirahat:[breakAfter+1]}
}
// Saran jam untuk baris yang belum punya jam: jam bawaan, atau tepat setelah baris di atasnya bila jam bawaan bentrok.
function saranJam(jam: number, configured: Record<number,{mulai:string;selesai:string}>, records: {jam_ke:number;jam_selesai:string}[], menitJP: number, istirahat: number[]) {
  const bawaan = defaultTime(jam, menitJP, istirahat)
  const menit = (t: string) => Number(t.slice(0,2)) * 60 + Number(t.slice(3))
  const teks = (m: number) => `${String(Math.floor(m / 60)).padStart(2,'0')}:${String(m % 60).padStart(2,'0')}`
  const durasi = (row: number) => istirahat.includes(row) ? 30 : menitJP
  for (let row = jam - 1, jarak = 0; row >= 1; row--) {
    const selesai = configured[row]?.selesai || records.find(r => r.jam_ke === row)?.jam_selesai
    if (!selesai) { jarak += durasi(row); continue }
    const mulai = menit(selesai) + jarak
    if (mulai <= menit(bawaan.mulai) || mulai + durasi(jam) >= 1440) return bawaan
    return { mulai: teks(mulai), selesai: teks(mulai + durasi(jam)) }
  }
  return bawaan
}
export function resolveScheduleTime(jam: number, configured: Record<number,{mulai:string;selesai:string}>, records: {jam_ke:number;jam_mulai:string;jam_selesai:string}[], menitJP = 40, istirahat: number[] = []) {
  const saved = records.find(record => record.jam_ke === jam)
  const fallback = saranJam(jam, configured, records, menitJP, istirahat)
  return {mulai:configured[jam]?.mulai || saved?.jam_mulai || fallback.mulai,selesai:configured[jam]?.selesai || saved?.jam_selesai || fallback.selesai}
}
export type Jam = {mulai:string;selesai:string}
/** Jam yang berbeda untuk hari tertentu: waktuHari[hari][baris]. Baris tanpa isi ikut jam umum. */
export type JamHari = Record<number, Record<number, Jam>>
export type AturanJam = {waktuJam?:Record<number,Jam>;waktuHari?:JamHari;menitJP?:number;istirahat?:number[]}
type JadwalTercatat = {hari:number;jam_ke:number;jam_mulai:string;jam_selesai:string}
/** Jam umum satu baris, tanpa terpengaruh hari yang jamnya khusus. */
export const jamUmum = (jam:number, a:AturanJam, records:JadwalTercatat[]): Jam =>
  resolveScheduleTime(jam, a.waktuJam || {}, records.filter(r => !a.waktuHari?.[r.hari]?.[r.jam_ke]), a.menitJP || 40, a.istirahat || [])
/** Jam satu baris di hari tertentu: jam khusus hari itu bila ada, selain itu jam umum. */
export const jamDiHari = (hari:number, jam:number, a:AturanJam, records:JadwalTercatat[]): Jam => a.waktuHari?.[hari]?.[jam] || jamUmum(jam, a, records)

const keMenit = (t:string) => Number(t.slice(0,2)) * 60 + Number(t.slice(3))
const keJam = (m:number) => `${String(Math.floor(m / 60)).padStart(2,'0')}:${String(m % 60).padStart(2,'0')}`
/** Geser jam sejumlah menit; null bila keluar dari satu hari. */
export function geserJam(t:Jam, menit:number): Jam | null {
  const mulai = keMenit(t.mulai) + menit, selesai = keMenit(t.selesai) + menit
  return mulai < 0 || selesai >= 1440 ? null : {mulai:keJam(mulai),selesai:keJam(selesai)}
}
export const selisihMenit = (dari:string, ke:string) => keMenit(ke) - keMenit(dari)
/** Sambung baris berurutan: tiap baris mulai saat baris di atasnya selesai, lamanya tetap. */
export function sambungJam(baris:Jam[]): Jam[] {
  const out: Jam[] = []
  for (const t of baris) { const atas = out.at(-1); out.push(atas ? geserJam(t, selisihMenit(t.mulai, atas.selesai)) || t : t) }
  return out
}

export function excelTime(value: unknown, fallback: string): string {
  if (value === '' || value == null) return fallback
  if (typeof value === 'number' && value >= 0 && value < 1) {
    const minutes = Math.round(value * 1440)
    return `${String(Math.floor(minutes / 60)).padStart(2,'0')}:${String(minutes % 60).padStart(2,'0')}`
  }
  const match = /^(\d{1,2}):(\d{2})(?::00)?$/.exec(String(value).trim())
  if (!match) throw new Error('Waktu harus HH:MM atau sel waktu Excel.')
  return `${match[1].padStart(2,'0')}:${match[2]}`
}
export function validateTime(mulai: string, selesai: string) {
  const valid = (value: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value)
  if (!valid(mulai) || !valid(selesai) || mulai >= selesai) throw new Error('Waktu selesai harus setelah mulai, dengan format HH:MM.')
}
