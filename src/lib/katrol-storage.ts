import { db, type MataPelajaran, type PenilaianKolom, type Siswa } from './db'
import { ensureGradePeriods } from './grade-periods'
import { gradePeriod, nextDailyLabel } from '../shared/grades'
import { rentangSemester } from '../shared/rapor'
import { DEFAULT_CFG, cfgMapel, hitungMapel, katrolKey, kunciNilai, type JejakKatrol, type KatrolCfg, type NilaiTercatat, type SiswaInput, type TargetKatrol } from '../shared/katrol-rapor'
import { saveRaporNilai, loadRaporSetting, saveRaporSetting, type RaporData } from './rapor-storage'

// Pengaturan wizard + sikap & keaktifan disimpan di tabel pengaturan (ikut cadangan dan sinkron Pro).
export type KatrolState = { step: number; cfg: KatrolCfg; sikap: Record<string, string>; aktif: Record<string, string>; mapelAktif?: number; savedAt?: string }

export const isUjian = (label: string) => /^(uts|uas|asts|asas)$/i.test(label.trim())
export const isFormatif = (label: string) => /^(f|formatif)\s*[-_.]?\s*\d*$/i.test(label.trim())
const isUts = (l: string) => /^(uts|asts)$/i.test(l.trim())
const isUas = (l: string) => /^(uas|asas)$/i.test(l.trim())

export type MapelKatrol = { mapel: MataPelajaran; harian: PenilaianKolom[]; formatif: PenilaianKolom[]; uts?: PenilaianKolom; uas?: PenilaianKolom }

export async function loadKatrol(kelasId: number) {
  await ensureGradePeriods(db)
  const kelas = await db.kelas.get(kelasId)
  if (!kelas) throw new Error('Kelas tidak ditemukan.')
  const periode = gradePeriod(kelas)
  const [siswaAll, mapelAll, stateRow, presensi] = await Promise.all([
    db.siswa.where({ kelas_id: kelasId }).filter(s => !s.deleted_at).toArray(),
    db.mata_pelajaran.where({ kelas_id: kelasId }).filter(m => m.is_aktif !== 0).toArray(),
    db.pengaturan.get(katrolKey(kelasId, periode)),
    db.presensi.where({ kelas_id: kelasId }).toArray(),
  ])
  const siswa: Siswa[] = siswaAll.sort((a, b) => (a.no_absen ?? 999) - (b.no_absen ?? 999) || a.nama.localeCompare(b.nama))
  const mapelSorted = mapelAll.sort((a, b) => (a.urutan_rapor ?? a.urutan ?? 0) - (b.urutan_rapor ?? b.urutan ?? 0) || a.id! - b.id!)
  const kolom = mapelSorted.length ? await db.penilaian_kolom.where('mata_pelajaran_id').anyOf(mapelSorted.map(m => m.id!)).filter(k => k.periode === periode).toArray() : []
  const byUrut = (a: PenilaianKolom, b: PenilaianKolom) => (a.urutan || 0) - (b.urutan || 0) || a.id! - b.id!
  const mapel: MapelKatrol[] = mapelSorted.map(m => {
    const ks = kolom.filter(k => k.mata_pelajaran_id === m.id).sort(byUrut)
    return { mapel: m, harian: ks.filter(k => !isUjian(k.label) && !isFormatif(k.label)), formatif: ks.filter(k => isFormatif(k.label)), uts: ks.find(k => isUts(k.label)), uas: ks.find(k => isUas(k.label)) }
  })
  const nilaiRows = kolom.length ? await db.nilai.where('kolom_id').anyOf(kolom.map(k => k.id!)).toArray() : []
  const values: Record<string, number | null> = {}
  for (const n of nilaiRows) values[`${n.siswa_id}-${n.kolom_id}`] = n.nilai ?? null
  // Kehadiran semester dari Presensi. Pertemuan = jumlah hari presensi tercatat di kelas ini.
  const { mulai, selesai } = rentangSemester(periode)
  const sem = presensi.filter(p => p.tanggal >= mulai && p.tanggal <= selesai)
  const hari = new Set(sem.map(p => p.tanggal)).size
  const hadir: Record<number, { s: number; i: number; a: number } | null> = {}
  for (const s of siswa) {
    const mine = sem.filter(p => p.siswa_id === s.id)
    hadir[s.id!] = hari ? { s: mine.filter(p => p.status === 'S').length, i: mine.filter(p => p.status === 'I').length, a: mine.filter(p => p.status === 'A').length } : null
  }
  let state: KatrolState = { step: 1, cfg: { ...DEFAULT_CFG, pertemuan: hari }, sikap: {}, aktif: {} }
  if (stateRow?.value) {
    try {
      const v = JSON.parse(stateRow.value)
      state = { ...state, ...v, cfg: { ...DEFAULT_CFG, ...v.cfg, pakai: { ...DEFAULT_CFG.pakai, ...v.cfg?.pakai }, bobotPersen: { ...DEFAULT_CFG.bobotPersen, ...v.cfg?.bobotPersen }, predikat: { ...DEFAULT_CFG.predikat, ...v.cfg?.predikat }, sikap: { ...DEFAULT_CFG.sikap, ...v.cfg?.sikap }, lvl: { ...DEFAULT_CFG.lvl, ...v.cfg?.lvl } } }
      if (!state.cfg.pertemuan) state.cfg.pertemuan = hari
    } catch { /* pakai bawaan */ }
  }
  // KKTP dan batas predikat satu sumber dengan e-Rapor (Persiapan).
  const setting = await loadRaporSetting(kelasId)
  state.cfg = { ...state.cfg, kktp: setting.kktp_tuntas, predikat: { A: setting.kktp.sangat_baik, B: setting.kktp.baik, C: setting.kktp.cukup } }
  return { kelas, periode, siswa, mapel, values, hadir, hari, state }
}
export type KatrolData = Awaited<ReturnType<typeof loadKatrol>>

export async function saveKatrolState(kelasId: number, periode: string, state: KatrolState) {
  const savedAt = new Date().toISOString()
  await db.pengaturan.put({ key: katrolKey(kelasId, periode), value: JSON.stringify({ ...state, savedAt }), updated_at: savedAt })
  return savedAt
}

export const saveNilai = (siswaId: number, kolomId: number, v: number | null) => window.electronAPI.nilai.save(siswaId, kolomId, v)

export async function tambahKolomHarian(mapelId: number, existing: PenilaianKolom[]) {
  return window.electronAPI.kolom.create({ mata_pelajaran_id: mapelId, label: nextDailyLabel(existing), bobot: 1, urutan: existing.length + 1 })
}
export async function pastikanUjian(mapelId: number, label: 'UTS' | 'UAS') {
  return window.electronAPI.kolom.create({ mata_pelajaran_id: mapelId, label, bobot: 1, urutan: label === 'UTS' ? 900 : 901 })
}

// Hasil katrol tiap mapel, urut siswa. Dipakai halaman Katrol dan pengingat di e-Rapor.
export type HasilKatrol = Map<number, ReturnType<typeof hitungMapel>>
export function hitungKatrol(data: Pick<KatrolData, 'mapel' | 'siswa' | 'values' | 'hadir'>, st: Pick<KatrolState, 'cfg' | 'sikap' | 'aktif'>): HasilKatrol {
  return new Map(data.mapel.map(mk => {
    const id = mk.mapel.id!
    const v = (sid: number, kid?: number) => kid ? data.values[`${sid}-${kid}`] ?? null : null
    const rows: SiswaInput[] = data.siswa.map(s => ({
      harian: mk.harian.map(k => v(s.id!, k.id)), formatif: mk.formatif.map(k => v(s.id!, k.id)),
      asts: v(s.id!, mk.uts?.id), asas: v(s.id!, mk.uas?.id),
      s: data.hadir[s.id!]?.s ?? null, i: data.hadir[s.id!]?.i ?? null, a: data.hadir[s.id!]?.a ?? null,
      sikap: st.sikap[s.id!] || null, aktif: st.aktif[`${s.id}-${id}`] || null,
    }))
    return [id, hitungMapel(rows, cfgMapel(st.cfg, id))]
  }))
}
export function targetKatrol(data: Pick<KatrolData, 'siswa'>, hasil: HasilKatrol): TargetKatrol[] {
  return [...hasil].flatMap(([mapelId, h]) => h.rows.flatMap((r, i) => r.final === null ? [] : [{ siswaId: data.siswa[i].id!, mapelId, nilai: Math.round(r.final) }]))
}

const jejakKey = (kelasId: number, periode: string) => `katrol_dipakai_${kelasId}_${periode}`
/** null = guru belum pernah memakai hasil katrol di semester ini. */
export async function bacaJejak(kelasId: number, periode: string): Promise<JejakKatrol | null> {
  const row = await db.pengaturan.get(jejakKey(kelasId, periode))
  try { const v = JSON.parse(row?.value || 'null'); return v ? { dipakai: v.dipakai || {}, biarkan: v.biarkan || {} } : null } catch { return null }
}
export function nilaiTercatat(rapor: RaporData): Map<string, NilaiTercatat> {
  return new Map(rapor.rows.flatMap(r => r.baris.map(b => [kunciNilai(r.siswa.id!, b.mapel.id!), { manual: b.override?.nilai ?? null, tampil: b.nilai, dikunci: !!b.override?.dikunci }] as const)))
}
/** Hasil katrol terbaru untuk pengingat di e-Rapor; null bila katrol belum pernah dipakai. */
export async function muatPembanding(kelasId: number, periode: string) {
  const jejak = await bacaJejak(kelasId, periode)
  if (!jejak) return null
  const data = await loadKatrol(kelasId)
  return { jejak, target: targetKatrol(data, hitungKatrol(data, data.state)) }
}

// Hasil katrol jadi nilai rapor (bisa dikembalikan ke hitungan di tab Nilai rapor e-Rapor).
// tulis: nilai yang disimpan. sama: sudah sama, cukup dicatat asalnya. biarkan: nilai manual yang dipilih guru untuk tetap.
export async function pakaiSebagaiNilaiRapor(kelasId: number, periode: string, { tulis, sama, biarkan }: Record<'tulis' | 'sama' | 'biarkan', TargetKatrol[]>) {
  await db.transaction('rw', db.rapor_nilai, db.pengaturan, async () => {
    const jejak = await bacaJejak(kelasId, periode) ?? { dipakai: {}, biarkan: {} }
    for (const r of tulis) await saveRaporNilai(kelasId, periode, r.siswaId, r.mapelId, { nilai: r.nilai })
    for (const r of [...tulis, ...sama]) { const k = kunciNilai(r.siswaId, r.mapelId); jejak.dipakai[k] = r.nilai; delete jejak.biarkan[k] }
    for (const r of biarkan) jejak.biarkan[kunciNilai(r.siswaId, r.mapelId)] = r.nilai
    await db.pengaturan.put({ key: jejakKey(kelasId, periode), value: JSON.stringify(jejak), updated_at: new Date().toISOString() })
  })
}

// Simpan KKTP & predikat dari Katrol ke pengaturan e-Rapor (satu sumber).
export async function simpanPredikat(kelasId: number, kktp: number, p: { A: number; B: number; C: number }) {
  if (!(p.A > p.B && p.B > p.C && p.C >= 0 && p.A <= 100 && kktp > 0 && kktp <= 100)) return false
  const s = await loadRaporSetting(kelasId)
  await saveRaporSetting(kelasId, { ...s, kktp_tuntas: kktp, kktp: { sangat_baik: p.A, baik: p.B, cukup: p.C } })
  return true
}
