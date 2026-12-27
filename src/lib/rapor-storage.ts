import type { Table } from 'dexie'
import { db, type MataPelajaran, type PenilaianKolom, type RaporNilai, type RaporSiswa, type RaporTp, type Siswa } from './db'
import { ensureGradePeriods } from './grade-periods'
import { calculateGrade, gradePeriod, readGradeWeights, gradeWeightKey, jenisUjian } from '../shared/grades'
import { aspekKey, deskripsiAspek, paragrafKokurikuler, type CapaianKokurikuler, deskripsiCapaian, mapelUntukSiswa, nilaiRapor, predikat, readRaporSetting, rekapKehadiran, rentangSemester, raporSettingKey, type RaporSetting, type TpScore } from '../shared/rapor'
import { katrolKey, kktpPerMapel } from '../shared/katrol-rapor'
import { encodeDropdown } from '../shared/dropdown'

const now = () => new Date().toISOString()

// Kolom Data Siswa yang dipakai halaman identitas rapor.
export const IDENTITAS_FIELDS: { slug: string; nama: string; tipe: string; pilihan?: string }[] = [
  { slug: 'nisn', nama: 'NISN', tipe: 'teks' },
  { slug: 'tempat_lahir', nama: 'Tempat Lahir', tipe: 'teks' },
  { slug: 'tanggal_lahir', nama: 'Tanggal Lahir', tipe: 'tanggal' },
  { slug: 'agama', nama: 'Agama', tipe: 'dropdown', pilihan: 'Islam\nKristen\nKatolik\nHindu\nBuddha\nKonghucu' },
  { slug: 'nama_ayah', nama: 'Nama Ayah', tipe: 'teks' },
  { slug: 'nama_ibu', nama: 'Nama Ibu', tipe: 'teks' },
  { slug: 'nama_wali', nama: 'Nama Wali', tipe: 'teks' },
  { slug: 'alamat', nama: 'Alamat', tipe: 'teks' },
]

export async function ensureIdentitasFields(kelasId: number) {
  const existing = new Set((await db.siswa_field_definitions.where({ kelas_id: kelasId }).toArray()).map(f => f.slug))
  const urutan = existing.size
  let added = 0
  for (const [i, f] of IDENTITAS_FIELDS.entries()) {
    if (existing.has(f.slug)) continue
    await db.siswa_field_definitions.add({ kelas_id: kelasId, nama_field: f.nama, slug: f.slug, tipe: f.tipe, pilihan: f.pilihan ? encodeDropdown(f.pilihan) : null, wajib: 0, urutan: urutan + i, created_at: now(), updated_at: now() })
    added++
  }
  return added
}

export async function loadRaporSetting(kelasId: number): Promise<RaporSetting> {
  const [row, guru] = await Promise.all([db.pengaturan.get(raporSettingKey(kelasId)), db.guru.toCollection().first()])
  return readRaporSetting(row?.value, guru?.nama_sekolah || '')
}
export async function saveRaporSetting(kelasId: number, setting: RaporSetting) {
  await db.pengaturan.put({ key: raporSettingKey(kelasId), value: JSON.stringify(setting), updated_at: now() })
}

export type MapelRapor = { mapel: MataPelajaran; tp: RaporTp[]; kolom: PenilaianKolom[] }
export type BarisRapor = { mapel: MataPelajaran; nilai: number | null; hitung: number | null; tertinggi: string; terendah: string; predikat: string | null; override?: RaporNilai; tpTerisi: number; tpTotal: number }
export type SiswaRapor = { siswa: Siswa; identitas: Record<string, string>; baris: BarisRapor[]; data?: RaporSiswa; hadir: { sakit: number; izin: number; alpa: number }; presensiTercatat: boolean }

async function ambilRapor(kelasId: number) {
  await ensureGradePeriods(db)
  const kelas = await db.kelas.get(kelasId)
  if (!kelas) throw new Error('Kelas tidak ditemukan.')
  const periode = gradePeriod(kelas)
  const [setting, guru, siswa, mapelAll, tpAll, overrides, siswaData, presensi, fields, ekskul, ekskulNilai, kegiatan, kokNilai, weightRow, katrolRow] = await Promise.all([
    loadRaporSetting(kelasId), db.guru.toCollection().first(),
    db.siswa.where({ kelas_id: kelasId }).filter(s => !s.deleted_at).toArray(),
    db.mata_pelajaran.where({ kelas_id: kelasId }).filter(m => m.is_aktif !== 0).toArray(),
    db.rapor_tp.where('[kelas_id+periode]').equals([kelasId, periode]).toArray(),
    db.rapor_nilai.where('[kelas_id+periode]').equals([kelasId, periode]).toArray(),
    db.rapor_siswa.where('[kelas_id+periode]').equals([kelasId, periode]).toArray(),
    db.presensi.where({ kelas_id: kelasId }).toArray(),
    db.siswa_field_definitions.where({ kelas_id: kelasId }).toArray(),
    db.ekskul.where({ kelas_id: kelasId }).toArray(),
    db.ekskul_nilai.where('[kelas_id+periode]').equals([kelasId, periode]).toArray(),
    db.kokurikuler_kegiatan.where('[kelas_id+periode]').equals([kelasId, periode]).toArray(),
    db.kokurikuler_nilai.where('[kelas_id+periode]').equals([kelasId, periode]).toArray(),
    db.pengaturan.get(gradeWeightKey(kelasId, periode)),
    db.pengaturan.get(katrolKey(kelasId, periode)),
  ])
  const kolomAll = await db.penilaian_kolom.where('mata_pelajaran_id').anyOf(mapelAll.map(m => m.id!)).filter(k => k.periode === periode).toArray()
  const nilaiRows = kolomAll.length ? await db.nilai.where('kolom_id').anyOf(kolomAll.map(k => k.id!)).toArray() : []
  const fieldVals = fields.length ? await db.siswa_field_values.where('siswa_id').anyOf(siswa.map(s => s.id!)).toArray() : []
  return { kelas, periode, setting, guru, siswa, mapelAll, tpAll, overrides, siswaData, presensi, fields, ekskul, ekskulNilai, kegiatan, kokNilai, weightRow, katrolRow, kolomAll, nilaiRows, fieldVals }
}
export type RaporMentah = Awaited<ReturnType<typeof ambilRapor>>

// Hitungan murni tanpa database, jadi bisa diulang seketika setelah satu baris berubah.
export function susunRapor(mentah: RaporMentah) {
  const { kelas, periode, setting, guru, siswa, mapelAll, tpAll, overrides, siswaData, presensi, fields, ekskul, ekskulNilai, kegiatan, kokNilai, weightRow, katrolRow, kolomAll, nilaiRows, fieldVals } = mentah
  const weights = (() => { try { return readGradeWeights(weightRow?.value) } catch { return readGradeWeights() } })()
  const mapel = [...mapelAll].sort((a, b) => (a.urutan_rapor ?? a.urutan ?? 0) - (b.urutan_rapor ?? b.urutan ?? 0) || (a.id! - b.id!))
  const values: Record<string, number | null> = {}
  for (const n of nilaiRows) values[`${n.siswa_id}-${n.kolom_id}`] = n.nilai ?? null
  const perMapel: MapelRapor[] = mapel.map(m => ({ mapel: m, tp: tpAll.filter(t => t.mata_pelajaran_id === m.id).sort((a, b) => a.urutan - b.urutan), kolom: kolomAll.filter(k => k.mata_pelajaran_id === m.id) }))
  const slugById = new Map(fields.map(f => [f.id!, f.slug]))
  const { mulai, selesai } = rentangSemester(periode)
  const sorted = [...siswa].sort((a, b) => (a.no_absen ?? 999) - (b.no_absen ?? 999) || a.nama.localeCompare(b.nama))

  const rows: SiswaRapor[] = sorted.map(s => {
    const identitas: Record<string, string> = {}
    for (const v of fieldVals) if (v.siswa_id === s.id && slugById.has(v.field_id)) identitas[slugById.get(v.field_id)!] = v.nilai || ''
    const baris = mapelUntukSiswa(perMapel.map(p => ({ ...p, agama: p.mapel.agama })), identitas.agama).map(({ mapel: m, tp, kolom }) => {
      const val = (k?: PenilaianKolom) => k ? values[`${s.id}-${k.id}`] ?? null : null
      const asts = val(kolom.find(k => jenisUjian(k.label) === 'UTS'))
      const asas = val(kolom.find(k => jenisUjian(k.label) === 'UAS'))
      const harian = kolom.filter(k => !jenisUjian(k.label))
      // Kolom harian yang tertaut ke TP memakai deskripsi TP; kolom lain tetap dihitung nilainya.
      const scores: TpScore[] = harian.map(k => { const t = tp.find(x => x.id === k.tp_id); return { kode: t?.kode || k.label, deskripsi: t?.deskripsi || '', nilai: val(k) } })
      const bobotAkhir = calculateGrade(kolom.map(k => ({ ...k, label: jenisUjian(k.label) ?? k.label })), values, s.id!, weights).akhir
      const hitung = nilaiRapor({ tp: scores, asts, asas, bobotAkhir }, setting.rumus)
      const desc = deskripsiCapaian(scores, setting.kktp)
      const o = overrides.find(x => x.siswa_id === s.id && x.mata_pelajaran_id === m.id)
      const nilai = o?.nilai ?? hitung
      return { mapel: m, nilai, hitung, tertinggi: o?.deskripsi_tertinggi ?? desc.tertinggi, terendah: o?.deskripsi_terendah ?? desc.terendah, predikat: nilai === null ? null : predikat(nilai, setting.kktp), override: o, tpTerisi: scores.filter(x => x.nilai !== null).length, tpTotal: harian.length }
    })
    const data = siswaData.find(x => x.siswa_id === s.id)
    const auto = rekapKehadiran(presensi.filter(p => p.siswa_id === s.id), mulai, selesai)
    const hadir = { sakit: data?.sakit ?? auto.sakit, izin: data?.izin ?? auto.izin, alpa: data?.alpa ?? auto.alpa }
    const presensiTercatat = presensi.some(p => p.siswa_id === s.id && p.tanggal >= mulai && p.tanggal <= selesai) || [data?.sakit, data?.izin, data?.alpa].some(v => v != null)
    return { siswa: s, identitas, baris, data, hadir, presensiTercatat }
  })
  // Batas tuntas umum untuk saran catatan (rata-rata semua mapel), dan per mapel dari Katrol untuk kolom Tuntas.
  const kktpKatrol = setting.kktp_tuntas
  const kktpMapel = kktpPerMapel(katrolRow?.value, setting.kktp_tuntas, mapel.map(m => m.id!))
  return { mentah, kktpKatrol, kktpMapel, kelas, periode, setting, guru, mapel: perMapel, rows, ekskul: [...ekskul].sort((a, b) => a.urutan - b.urutan), ekskulNilai, kegiatan, kokNilai, fields }
}
export type RaporData = ReturnType<typeof susunRapor>
export const loadRapor = async (kelasId: number) => susunRapor(await ambilRapor(kelasId))

// Satu baris yang baru disimpan (atau dihapus), untuk diterapkan ke layar tanpa memuat ulang.
type TabelIsian = 'siswaData' | 'overrides' | 'ekskulNilai' | 'kokNilai'
export type Ubahan = { tabel: TabelIsian; id: number; row: object | null }
export function terapkanUbahan(data: RaporData, u: Ubahan): RaporData {
  const lama = data.mentah[u.tabel] as { id?: number }[]
  const baru = u.row === null ? lama.filter(r => r.id !== u.id)
    : lama.some(r => r.id === u.id) ? lama.map(r => r.id === u.id ? u.row! : r) : [...lama, u.row]
  return susunRapor({ ...data.mentah, [u.tabel]: baru })
}
// Transaksi: dua simpan beruntun tidak membuat baris ganda.
async function upsert(tabel: TabelIsian, table: Table<any, number>, kunci: object, awal: object, patch: object): Promise<Ubahan> {
  return db.transaction('rw', table, async () => {
    const row = { ...(await table.get(kunci) ?? { ...awal, ...kunci }), ...patch, updated_at: now() }
    const id = await table.put(row)
    return { tabel, id, row: { ...row, id } }
  })
}
async function hapusBaris(tabel: TabelIsian, table: Table<any, number>, kunci: object): Promise<Ubahan | null> {
  return db.transaction('rw', table, async () => {
    const ada = await table.get(kunci)
    if (!ada) return null
    await table.delete(ada.id)
    return { tabel, id: ada.id as number, row: null }
  })
}

export const saveRaporNilai = (kelasId: number, periode: string, siswa_id: number, mata_pelajaran_id: number, patch: Partial<Pick<RaporNilai, 'nilai' | 'deskripsi_tertinggi' | 'deskripsi_terendah' | 'dikunci'>>) =>
  upsert('overrides', db.rapor_nilai, { siswa_id, mata_pelajaran_id, periode }, { kelas_id: kelasId, dikunci: 0 }, patch)
export const resetRaporNilai = (siswa_id: number, mata_pelajaran_id: number, periode: string) =>
  hapusBaris('overrides', db.rapor_nilai, { siswa_id, mata_pelajaran_id, periode })
export const saveRaporSiswa = (kelasId: number, periode: string, siswa_id: number, patch: Partial<RaporSiswa>) =>
  upsert('siswaData', db.rapor_siswa, { siswa_id, periode }, { kelas_id: kelasId }, patch)
export const saveEkskulNilai = (kelasId: number, periode: string, siswa_id: number, ekskul_id: number, patch: { predikat?: string | null; deskripsi?: string | null }) =>
  upsert('ekskulNilai', db.ekskul_nilai, { siswa_id, ekskul_id, periode }, { kelas_id: kelasId }, patch)
export function saveKokNilai(kelasId: number, periode: string, siswa_id: number, kegiatan_id: number, dimensi: string, subdimensi: string, capaian: string) {
  const kunci = { siswa_id, kegiatan_id, dimensi, subdimensi }
  return capaian ? upsert('kokNilai', db.kokurikuler_nilai, kunci, { kelas_id: kelasId, periode }, { capaian }) : hapusBaris('kokNilai', db.kokurikuler_nilai, kunci)
}

// TP: simpan daftar untuk satu mapel (ganti semua), lalu tautkan ke kolom nilai harian.
export async function saveTpList(kelasId: number, periode: string, mapelId: number, list: { kode: string; deskripsi: string; sumber: 'bank' | 'manual'; id?: number }[]) {
  await db.transaction('rw', [db.rapor_tp, db.penilaian_kolom], async () => {
    const old = await db.rapor_tp.where('[kelas_id+periode]').equals([kelasId, periode]).filter(t => t.mata_pelajaran_id === mapelId).toArray()
    const keep = new Set(list.filter(t => t.id).map(t => t.id!))
    for (const t of old) if (!keep.has(t.id!)) {
      await db.rapor_tp.delete(t.id!)
      await db.penilaian_kolom.where({ mata_pelajaran_id: mapelId }).filter(k => k.tp_id === t.id).modify({ tp_id: null })
    }
    for (const [i, t] of list.entries()) {
      const row = { kelas_id: kelasId, mata_pelajaran_id: mapelId, periode, kode: t.kode || `TP${i + 1}`, deskripsi: t.deskripsi.trim(), urutan: i + 1, sumber: t.sumber, updated_at: now() }
      if (t.id) await db.rapor_tp.update(t.id, row)
      else await db.rapor_tp.add({ ...row, created_at: now() })
    }
  })
}

// Buat/tautkan satu kolom harian per TP. Kolom harian lama yang belum tertaut dipakai lebih dulu, urut.
export async function linkTpColumns(mapelId: number, periode: string) {
  return db.transaction('rw', [db.rapor_tp, db.penilaian_kolom], async () => {
    const tp = (await db.rapor_tp.where({ mata_pelajaran_id: mapelId }).filter(t => t.periode === periode).toArray()).sort((a, b) => a.urutan - b.urutan)
    const kolom = (await db.penilaian_kolom.where({ mata_pelajaran_id: mapelId }).filter(k => k.periode === periode).toArray()).sort((a, b) => (a.urutan || 0) - (b.urutan || 0) || a.id! - b.id!)
    const harian = kolom.filter(k => !jenisUjian(k.label))
    const linked = new Set(harian.map(k => k.tp_id).filter(Boolean))
    const free = harian.filter(k => !k.tp_id || !tp.some(t => t.id === k.tp_id))
    let created = 0
    for (const t of tp) {
      if (linked.has(t.id)) continue
      const k = free.shift()
      if (k) await db.penilaian_kolom.update(k.id!, { tp_id: t.id, label: t.kode, catatan: t.deskripsi, updated_at: now() })
      else { await db.penilaian_kolom.add({ mata_pelajaran_id: mapelId, periode, label: t.kode, bobot: 1, urutan: t.urutan, tp_id: t.id, catatan: t.deskripsi, created_at: now(), updated_at: now() }); created++ }
    }
    return { created, total: tp.length }
  })
}

export async function saveMapelRapor(mapelId: number, patch: { kelompok?: MataPelajaran['kelompok']; agama?: string | null; urutan_rapor?: number | null; nama_rapor?: string | null }) {
  await db.mata_pelajaran.update(mapelId, patch)
}

// Paragraf kokurikuler otomatis untuk satu siswa, dari semua kegiatan semester ini.
export function kokurikulerOtomatis(data: Pick<RaporData, 'kegiatan' | 'kokNilai' | 'setting'>, siswaId: number) {
  const items = data.kegiatan.flatMap(k => k.dimensi.flatMap(d => d.subdimensi.map(sub => {
    const n = data.kokNilai.find(x => x.siswa_id === siswaId && x.kegiatan_id === k.id && x.dimensi === d.kode && x.subdimensi === sub)
    return n ? { capaian: n.capaian as CapaianKokurikuler, deskripsi: k.aspek_deskripsi?.[aspekKey(d.kode, sub)] || deskripsiAspek(sub, k.tujuan) } : null
  }))).filter((x): x is { capaian: CapaianKokurikuler; deskripsi: string } => !!x)
  return paragrafKokurikuler(items, data.setting.kok_subjek || 'Siswa')
}
