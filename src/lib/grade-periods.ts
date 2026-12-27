import type { BgyDatabase } from './db'
import { gradePeriod, gradeWeightKey, DEFAULT_WEIGHTS, validateGradeWeights } from '../shared/grades'

// Stamp old columns before any change of the class period. Their IDs and scores stay intact.
export async function ensureGradePeriods(database: BgyDatabase) {
  if (await periodsReady(database)) return
  await database.transaction('rw', [database.kelas, database.mata_pelajaran, database.penilaian_kolom, database.pengaturan], async () => {
    for (const kelas of await database.kelas.toArray()) {
      const markerKey = `nilai_periode_awal_${kelas.id}`
      const marker = await database.pengaturan.get(markerKey)
      const period = marker?.value || gradePeriod(kelas)
      if (!marker) await database.pengaturan.put({key:markerKey,value:period,updated_at:new Date().toISOString()})
      const subjects = await database.mata_pelajaran.where({kelas_id:kelas.id!}).toArray()
      for (const subject of subjects) {
        await database.penilaian_kolom.where({mata_pelajaran_id:subject.id!}).filter(column => !column.periode).modify({periode:period})
      }
      const key = gradeWeightKey(kelas.id!,period)
      if (!await database.pengaturan.get(key)) {
        const old = await database.pengaturan.get(`bobot_nilai_${kelas.id}`)
        await database.pengaturan.put({key,value:old?.value || JSON.stringify(DEFAULT_WEIGHTS),updated_at:new Date().toISOString()})
      }
    }
  })
}

// Hampir selalu sudah rapi: beberapa pembacaan cukup untuk memastikan. Tidak disimpan di memori,
// karena pulihkan cadangan, sinkron, atau tab lain bisa memasukkan kolom lama kapan saja.
function periodsReady(database: BgyDatabase) {
  return database.transaction('r', [database.kelas, database.mata_pelajaran, database.penilaian_kolom, database.pengaturan], async () => {
    const classes = await database.kelas.toArray()
    const markers = await database.pengaturan.bulkGet(classes.map(k => `nilai_periode_awal_${k.id}`))
    if (markers.some(m => !m)) return false
    const weights = await database.pengaturan.bulkGet(classes.map((k, i) => gradeWeightKey(k.id!, markers[i]!.value || gradePeriod(k))))
    if (weights.some(w => !w)) return false
    const unstamped = (await database.penilaian_kolom.toArray()).filter(c => !c.periode)
    if (!unstamped.length) return true
    // Kolom yatim (mapelnya sudah tidak ada) memang tidak pernah dicap.
    const classIds = new Set(classes.map(k => k.id))
    const subjects = await database.mata_pelajaran.bulkGet([...new Set(unstamped.map(c => c.mata_pelajaran_id))])
    return !subjects.some(m => m && classIds.has(m.kelas_id))
  })
}

export async function subjectPeriod(database: BgyDatabase, mapelId: number) {
  const subject = await database.mata_pelajaran.get(mapelId)
  const kelas = subject && await database.kelas.get(subject.kelas_id)
  if (!kelas) throw new Error('Mata pelajaran atau kelas tidak ditemukan.')
  return gradePeriod(kelas)
}

export async function listPeriodColumns(database: BgyDatabase, mapelId: number) {
  await ensureGradePeriods(database)
  const period = await subjectPeriod(database,mapelId)
  return database.penilaian_kolom.where({mata_pelajaran_id:mapelId}).filter(column => column.periode === period).toArray()
}

export async function classWeightKey(database: BgyDatabase, kelasId: number) {
  await ensureGradePeriods(database)
  const kelas = await database.kelas.get(kelasId)
  if (!kelas) throw new Error('Kelas tidak ditemukan.')
  return gradeWeightKey(kelasId,gradePeriod(kelas))
}

export async function ensureDefaultGradeColumns(database: BgyDatabase, mapelId: number) {
  await ensureGradePeriods(database)
  await database.transaction('rw', [database.kelas, database.mata_pelajaran, database.penilaian_kolom, database.pengaturan], async () => {
    const periode = await subjectPeriod(database, mapelId)
    const rows = await database.penilaian_kolom.where({mata_pelajaran_id:mapelId}).filter(c => c.periode === periode).toArray()
    const marker = 'nilai_harian_awal_' + mapelId + '_' + periode
    const now = new Date().toISOString()
    const add = (label:string,urutan:number) => database.penilaian_kolom.add({mata_pelajaran_id:mapelId,periode,label,urutan,bobot:1,created_at:now,updated_at:now})
    if (!await database.pengaturan.get(marker)) {
      if (!rows.some(c => !['UTS','UAS'].includes(c.label.toUpperCase()))) await add('Harian 1',1)
      await database.pengaturan.put({key:marker,value:'1',updated_at:now})
    }
    for (const [index,label] of ['UTS','UAS'].entries()) {
      if (!rows.some(c => c.label.toUpperCase() === label)) await add(label,900 + index)
    }
  })
}

export async function saveGradeWeights(database: BgyDatabase, kelasId: number, expectedKey: string, input: unknown) {
  const weights = validateGradeWeights(input)
  return database.transaction('rw', [database.kelas, database.pengaturan], async () => {
    const kelas = await database.kelas.get(kelasId)
    if (!kelas || gradeWeightKey(kelasId, gradePeriod(kelas)) !== expectedKey) {
      throw new Error('Periode sudah berubah. Muat ulang Penilaian sebelum mengatur bobot.')
    }
    await database.pengaturan.put({ key: expectedKey, value: JSON.stringify(weights), updated_at: new Date().toISOString() })
    return weights
  })
}

export async function saveClassPeriod(database: BgyDatabase, kelas: any) {
  const nextPeriod = gradePeriod(kelas)
  await ensureGradePeriods(database)
  await database.transaction('rw',[database.kelas,database.guru,database.pengaturan],async () => {
    const old = await database.kelas.get(kelas.id)
    if (!old) throw new Error('Kelas tidak ditemukan.')
    await database.kelas.update(kelas.id,{nama_kelas:kelas.nama_kelas,tingkat:kelas.tingkat,tahun_ajaran:kelas.tahun_ajaran.trim(),semester:Number(kelas.semester),updated_at:new Date().toISOString()})
    await database.guru.update(old.guru_id,{tahun_ajaran_aktif:kelas.tahun_ajaran.trim(),semester_aktif:Number(kelas.semester),updated_at:new Date().toISOString()})
    const key = gradeWeightKey(kelas.id,nextPeriod)
    if (!await database.pengaturan.get(key)) await database.pengaturan.put({key,value:JSON.stringify(DEFAULT_WEIGHTS),updated_at:new Date().toISOString()})
  })
}
