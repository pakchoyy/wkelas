// Absen harian satu bulan (gaya buku absen): baris siswa, kolom tanggal 1..akhir bulan.
export type Ev = { jenis: string; judul: string; tanggal_mulai: string; tanggal_selesai?: string }
export type Rec = { siswa_id: number; tanggal: string; status: string }
export type Hari = { tgl: number; iso: string; aktif: boolean; ket: string }
export type BarisAbsen = { siswa_id: number; sel: string[]; S: number; I: number; A: number; T: number; H: number; jumlah: number }

export function hariBulan(bulan: string, statusHari: (iso: string) => { active: boolean; reason: string }): Hari[] {
  const [y, m] = bulan.split('-').map(Number); const n = new Date(y, m, 0).getDate()
  return Array.from({ length: n }, (_, i) => {
    const iso = `${bulan}-${String(i + 1).padStart(2, '0')}`
    const st = statusHari(iso)
    return { tgl: i + 1, iso, aktif: st.active, ket: st.reason }
  })
}
const KODE: Record<string, string> = { H: '•', S: 'S', I: 'I', A: 'A', T: 'T' }
export function barisAbsen(siswaIds: number[], hari: Hari[], records: Rec[]): BarisAbsen[] {
  const peta = new Map(records.map(r => [`${r.siswa_id}|${r.tanggal}`, r.status]))
  return siswaIds.map(id => {
    const b: BarisAbsen = { siswa_id: id, sel: [], S: 0, I: 0, A: 0, T: 0, H: 0, jumlah: 0 }
    for (const h of hari) {
      const s = peta.get(`${id}|${h.iso}`) || ''
      b.sel.push(s ? KODE[s] || s : '')
      if (s === 'S' || s === 'I' || s === 'A' || s === 'T' || s === 'H') b[s]++
    }
    b.jumlah = b.S + b.I + b.A
    return b
  })
}
/** Daftar libur dalam bulan (rentang + judul) untuk keterangan. */
export function keteranganLibur(bulan: string, events: Ev[]) {
  const a = `${bulan}-01`, z = `${bulan}-31`
  return events.filter(e => ['libur_nasional', 'libur_sekolah'].includes(e.jenis) && e.tanggal_mulai <= z && (e.tanggal_selesai || e.tanggal_mulai) >= a)
    .sort((x, y) => x.tanggal_mulai.localeCompare(y.tanggal_mulai))
}
