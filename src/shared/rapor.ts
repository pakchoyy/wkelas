// Logika e-Rapor (murni, tanpa database): nilai rapor, predikat, deskripsi capaian,
// rekap kehadiran, kalimat kokurikuler, dan kelengkapan. Lihat docs/SPEC-erapor.md.

export type Kktp = { sangat_baik: number; baik: number; cukup: number }
// Satu pengaturan predikat untuk e-Rapor dan Katrol: A = Sangat baik, B = Baik, C = Cukup, D = Perlu bimbingan.
export const DEFAULT_KKTP: Kktp = { sangat_baik: 90, baik: 80, cukup: 70 }
export const DEFAULT_TUNTAS = 75
export type RumusRapor = 'rata_semua' | 'bobot'

export type RaporSetting = {
  sekolah: { npsn?: string; nama: string; alamat?: string; desa?: string; kecamatan?: string; kabupaten?: string; provinsi?: string; kode_pos?: string; telepon?: string }
  kepala_sekolah: { nama: string; nip?: string }
  tanggal_rapor: Record<string, string>
  tempat_rapor?: string
  kktp: Kktp
  kktp_tuntas: number         // batas tuntas (KKTP), dipakai juga oleh Katrol
  rumus: RumusRapor
  kertas: 'A4' | 'F4'
  tampil_ttd: boolean
  pemda?: string            // baris kop, mis. PEMERINTAH KABUPATEN SLEMAN
  logo_sekolah?: string     // data URL kecil (dikompres), disimpan bersama pengaturan
  logo_pemda?: string
  ttd_kepsek?: string
  watermark?: 'off' | 'tutwuri' | 'sekolah' | 'unggah'
  watermark_img?: string
  watermark_opacity?: number   // persen, 3–25
  watermark_teks?: string      // pola teks latar berulang (opsional)
  cetak?: { sampul: boolean; identitas: boolean; nilai: boolean }
  margin_mm?: number               // margin semua sisi, bawaan 12
  posisi_ttd_ks?: 'bawah' | 'sejajar'  // kepala sekolah di bawah wali kelas atau sejajar
  tampil_nama_wali?: boolean
  catatan_gaya?: 'rendah' | 'tinggi' | 'smp' | 'sma'
  catatan_panjang?: 'lengkap' | 'ringkas'
  kok_subjek?: 'Siswa' | 'Ananda'
}

export const raporSettingKey = (kelasId: number) => `rapor_${kelasId}`

export function defaultRaporSetting(namaSekolah = ''): RaporSetting {
  return { sekolah: { nama: namaSekolah }, kepala_sekolah: { nama: '' }, tanggal_rapor: {}, kktp: { ...DEFAULT_KKTP }, kktp_tuntas: DEFAULT_TUNTAS, rumus: 'rata_semua', kertas: 'A4', tampil_ttd: true, cetak: { sampul: false, identitas: false, nilai: true }, margin_mm: 12, posisi_ttd_ks: 'bawah', tampil_nama_wali: true }
}

export function readRaporSetting(stored?: string | null, namaSekolah = ''): RaporSetting {
  const base = defaultRaporSetting(namaSekolah)
  if (!stored) return base
  try {
    const v = JSON.parse(stored)
    return { ...base, ...v, sekolah: { ...base.sekolah, ...v.sekolah }, kepala_sekolah: { ...base.kepala_sekolah, ...v.kepala_sekolah }, kktp: validKktp(v.kktp) ? v.kktp : base.kktp, kktp_tuntas: Number.isFinite(Number(v.kktp_tuntas)) && Number(v.kktp_tuntas) > 0 && Number(v.kktp_tuntas) <= 100 ? Number(v.kktp_tuntas) : base.kktp_tuntas, tanggal_rapor: v.tanggal_rapor || {}, cetak: { ...base.cetak!, ...v.cetak } }
  } catch { return base }
}

export function validKktp(k: unknown): k is Kktp {
  const x = k as Kktp
  return !!x && [x.sangat_baik, x.baik, x.cukup].every(n => typeof n === 'number' && n >= 0 && n <= 100) && x.sangat_baik > x.baik && x.baik > x.cukup
}

export type Predikat = 'Sangat baik' | 'Baik' | 'Cukup' | 'Perlu bimbingan'
export function predikat(nilai: number, kktp: Kktp = DEFAULT_KKTP): Predikat {
  return nilai >= kktp.sangat_baik ? 'Sangat baik' : nilai >= kktp.baik ? 'Baik' : nilai >= kktp.cukup ? 'Cukup' : 'Perlu bimbingan'
}

export type TpScore = { kode: string; deskripsi: string; nilai: number | null }
export type RaporInput = { tp: TpScore[]; asts: number | null; asas: number | null; bobotAkhir?: number | null }

const filled = (n: number | null | undefined): n is number => typeof n === 'number' && Number.isFinite(n)
const lower = (s: string) => s.trim().replace(/\.$/, '').replace(/^./, c => c.toLowerCase())

// Nilai rapor: rata-rata semua nilai yang terisi (TP, ASTS, ASAS), dibulatkan.
// Untuk rumus 'bobot', nilai akhir dari calculateGrade() dikirim lewat bobotAkhir.
export function nilaiRapor(input: RaporInput, rumus: RumusRapor = 'rata_semua'): number | null {
  if (rumus === 'bobot') return filled(input.bobotAkhir) ? Math.round(input.bobotAkhir) : null
  const all = [...input.tp.map(t => t.nilai), input.asts, input.asas].filter(filled)
  return all.length ? Math.round(all.reduce((a, b) => a + b, 0) / all.length) : null
}

// Deskripsi capaian dari TP bernilai tertinggi dan terendah.
export function deskripsiCapaian(tp: TpScore[], kktp: Kktp = DEFAULT_KKTP): { tertinggi: string; terendah: string } {
  const scored = tp.filter(t => filled(t.nilai) && t.deskripsi.trim())
  if (!scored.length) return { tertinggi: '', terendah: '' }
  const sorted = [...scored].sort((a, b) => b.nilai! - a.nilai!)
  const text = (t: TpScore) => `${predikat(t.nilai!, kktp)} dalam ${lower(t.deskripsi)}.`
  const hi = sorted[0], lo = sorted[sorted.length - 1]
  return { tertinggi: text(hi), terendah: scored.length > 1 && lo !== hi ? text(lo) : '' }
}

// Rekap S/I/A dari presensi harian pada rentang semester.
export function rekapKehadiran(rows: { tanggal: string; status: string }[], mulai: string, selesai: string) {
  const r = { sakit: 0, izin: 0, alpa: 0 }
  for (const p of rows) {
    if (p.tanggal < mulai || p.tanggal > selesai) continue
    const s = p.status.toUpperCase()
    if (s === 'S') r.sakit++; else if (s === 'I') r.izin++; else if (s === 'A') r.alpa++
  }
  return r
}

// Rentang semester dari periode "2026/2027:1". Semester 1: Juli–Desember, semester 2: Januari–Juni.
export function rentangSemester(periode: string): { mulai: string; selesai: string } {
  const m = /^(\d{4})\/(\d{4}):([12])$/.exec(periode)
  if (!m) throw new Error('Periode tidak valid.')
  return m[3] === '1' ? { mulai: `${m[1]}-07-01`, selesai: `${m[1]}-12-31` } : { mulai: `${m[2]}-01-01`, selesai: `${m[2]}-06-30` }
}

export const DPL: { kode: string; nama: string; sub: string[] }[] = [
  { kode: 'dpl_1', nama: 'keimanan dan ketakwaan terhadap Tuhan YME', sub: ['hubungan dengan Tuhan Yang Maha Esa', 'hubungan dengan sesama manusia', 'hubungan dengan lingkungan alam'] },
  { kode: 'dpl_2', nama: 'kewargaan', sub: ['kewargaan lokal', 'kewargaan nasional', 'kewargaan global'] },
  { kode: 'dpl_3', nama: 'penalaran kritis', sub: ['penyampaian argumentasi', 'pengambilan keputusan', 'penyelesaian masalah'] },
  { kode: 'dpl_4', nama: 'kreativitas', sub: ['gagasan baru', 'fleksibilitas berpikir', 'karya'] },
  { kode: 'dpl_5', nama: 'kolaborasi', sub: ['peduli', 'berbagi', 'kerja sama'] },
  { kode: 'dpl_6', nama: 'kemandirian', sub: ['bertanggung jawab', 'kepemimpinan', 'pengembangan diri'] },
  { kode: 'dpl_7', nama: 'kesehatan', sub: ['hidup bersih dan sehat', 'kebugaran, kesehatan fisik, dan mental', 'kesehatan lingkungan'] },
  { kode: 'dpl_8', nama: 'komunikasi', sub: ['menyimak', 'berbicara', 'membaca', 'menulis'] },
]
export const CAPAIAN_KOKURIKULER = ['mulai', 'berkembang', 'cakap', 'mahir'] as const
export type CapaianKokurikuler = typeof CAPAIAN_KOKURIKULER[number]
const CAPAIAN_KATA: Record<CapaianKokurikuler, string> = { mulai: 'mulai menunjukkan kemampuan', berkembang: 'berkembang', cakap: 'cakap', mahir: 'mahir' }

export function kalimatKokurikuler(kodeDimensi: string, subdimensi: string, capaian: CapaianKokurikuler, tujuan: string) {
  const dim = DPL.find(d => d.kode === kodeDimensi)?.nama || kodeDimensi
  const t = tujuan.trim() ? ` melalui kegiatan ${lower(tujuan)}` : ''
  return `Pada dimensi ${dim}, ananda ${CAPAIAN_KATA[capaian]} dalam ${subdimensi}${t}.`
}

// Mapel agama dicetak hanya untuk siswa seagama. Mapel tanpa agama berlaku untuk semua.
export function mapelUntukSiswa<T extends { agama?: string | null }>(mapel: T[], agamaSiswa?: string | null): T[] {
  const norm = (s?: string | null) => (s || '').trim().toLowerCase().replace('budha', 'buddha')
  return mapel.filter(m => !m.agama || !agamaSiswa || norm(m.agama) === norm(agamaSiswa))
}

export type Kelengkapan = { label: string; selesai: number; total: number }
export function persen(items: Kelengkapan[]) {
  const total = items.reduce((a, b) => a + b.total, 0)
  return total ? Math.round(items.reduce((a, b) => a + Math.min(b.selesai, b.total), 0) / total * 100) : 0
}

// Statistik nilai per mapel untuk "Status Penilaian".
export function statistikMapel(nilai: (number | null)[], deskripsi: boolean[], tuntas: number = DEFAULT_TUNTAS) {
  const isi = nilai.filter(filled)
  const n = isi.length
  return {
    siswa: nilai.length, terisi: n, deskripsi: deskripsi.filter(Boolean).length,
    rata: n ? Math.round(isi.reduce((a, b) => a + b, 0) / n * 10) / 10 : null,
    min: n ? Math.min(...isi) : null, max: n ? Math.max(...isi) : null,
    tuntas: isi.filter(v => v >= tuntas).length,
  }
}

// Baca tabel impor nilai rapor: baris berisi NIS/nama + kolom per mapel. Kembalikan pasangan yang cocok.
export function cocokkanImpor(
  header: string[], rows: unknown[][],
  siswa: { id: number; nama: string; nis?: string | null }[], mapel: { id: number; nama: string; nama_rapor?: string | null }[],
) {
  const norm = (v: unknown) => String(v ?? '').trim().toLowerCase().replace(/\s+/g, ' ')
  const h = header.map(norm)
  const iNis = h.findIndex(x => x === 'nis'), iNama = h.findIndex(x => x === 'nama' || x === 'nama siswa')
  const kolom = mapel.map(m => ({ m, i: h.findIndex(x => x === norm(m.nama_rapor || m.nama) || x === norm(m.nama)) })).filter(k => k.i >= 0)
  const hasil: { siswa_id: number; mapel_id: number; nilai: number }[] = []
  const tidakCocok: string[] = []
  for (const r of rows) {
    const nis = iNis >= 0 ? norm(r[iNis]) : '', nama = iNama >= 0 ? norm(r[iNama]) : ''
    if (!nis && !nama) continue
    const s = siswa.find(x => nis && norm(x.nis) === nis) || siswa.find(x => nama && norm(x.nama) === nama)
    if (!s) { tidakCocok.push(String(r[iNama] ?? r[iNis] ?? '')); continue }
    for (const k of kolom) {
      const raw = r[k.i]
      if (raw === '' || raw == null) continue
      const v = Number(String(raw).replace(',', '.'))
      if (Number.isFinite(v) && v >= 0 && v <= 100) hasil.push({ siswa_id: s.id, mapel_id: k.m.id, nilai: Math.round(v) })
    }
  }
  return { hasil, tidakCocok, mapelDikenali: kolom.map(k => k.m.id) }
}

// Deskripsi kokurikuler gaya rapor: "Siswa baik dalam A, sangat baik dalam B dan cukup baik dalam C."
export const PREDIKAT_KOK: Record<CapaianKokurikuler, string> = { mahir: 'sangat baik', cakap: 'baik', berkembang: 'cukup baik', mulai: 'perlu bimbingan' }
export const LABEL_KOK: Record<CapaianKokurikuler, string> = { mahir: 'Sangat baik', cakap: 'Baik', berkembang: 'Cukup baik', mulai: 'Perlu bimbingan' }
export const aspekKey = (kode: string, sub: string) => `${kode}|${sub}`
export function deskripsiAspek(sub: string, tujuan: string) {
  return tujuan.trim() ? `${sub} melalui kegiatan ${lower(tujuan)}` : sub
}
export function paragrafKokurikuler(items: { capaian: CapaianKokurikuler; deskripsi: string }[], subjek = 'Siswa') {
  const parts = items.filter(i => i.deskripsi.trim()).map(i => `${PREDIKAT_KOK[i.capaian]} dalam ${i.deskripsi.trim().replace(/\.$/, '')}`)
  if (!parts.length) return ''
  const joined = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(', ')} dan ${parts[parts.length - 1]}`
  return `${subjek} ${joined}.`
}
