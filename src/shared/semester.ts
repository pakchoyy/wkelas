// true bila kelas masih di semester 1 padahal tanggal hari ini sudah masuk semester 2 tahun ajarannya.
// Tanggal semester ikut pengaturan Presensi bila ada; bawaannya 1 Januari sampai 30 Juni.
export function saatnyaSemester2(kelas: { semester?: number; tahun_ajaran?: string } | undefined, pengaturanPresensi: string | undefined, hariIni: string): boolean {
  const tahun = /^\s*(\d{4})/.exec(kelas?.tahun_ajaran || '')?.[1]
  if (!tahun || Number(kelas?.semester) === 2) return false
  let p: { s2Mulai?: string; s2Akhir?: string } | null = null
  try { p = JSON.parse(pengaturanPresensi || 'null') } catch { /* pakai bawaan */ }
  return hariIni >= (p?.s2Mulai || `${+tahun + 1}-01-01`) && hariIni <= (p?.s2Akhir || `${+tahun + 1}-06-30`)
}
