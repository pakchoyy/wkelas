import test from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
await import('fake-indexeddb/auto')
registerHooks({resolve(specifier,context,next) {
  if (specifier.startsWith('.') && context.parentURL?.startsWith('file:')) {
    const url = new URL(specifier,context.parentURL)
    if (!/\.[a-z]+$/i.test(url.pathname) && existsSync(fileURLToPath(url)+'.ts')) return next(url.href+'.ts',context)
  }
  return next(specifier,context)
}})
const { db } = await import('../src/lib/db.ts')
const R = await import('../src/lib/rapor-storage.ts')

test('perubahan yang diterapkan di layar sama dengan muat ulang penuh', async () => {
  const kelas = await db.kelas.add({ nama_kelas: '5A', tingkat: '5', tahun_ajaran: '2026/2027', semester: 1, guru_id: 1, is_aktif: 1 })
  const [a, b] = await db.siswa.bulkAdd([{ kelas_id: kelas, nama: 'Ani' }, { kelas_id: kelas, nama: 'Budi' }], { allKeys: true })
  const mapel = await db.mata_pelajaran.add({ kelas_id: kelas, nama: 'IPA', urutan: 1, is_aktif: 1 })
  const kolom = await db.penilaian_kolom.add({ mata_pelajaran_id: mapel, label: 'Harian 1', periode: '2026/2027:1' })
  await db.nilai.add({ siswa_id: a, kolom_id: kolom, nilai: 80 })
  const p = '2026/2027:1'
  let layar = await R.loadRapor(kelas)
  const langkah = [
    () => R.saveRaporSiswa(kelas, p, a, { catatan_wali: 'Rajin', sakit: 2 }),
    () => R.saveRaporSiswa(kelas, p, a, { catatan_wali: 'Sangat rajin' }),
    () => R.saveRaporNilai(kelas, p, b, mapel, { nilai: 77 }),
    () => R.saveRaporNilai(kelas, p, a, mapel, { dikunci: 1 }),
    () => R.resetRaporNilai(b, mapel, p),
    () => R.resetRaporNilai(b, mapel, p),
    () => R.saveEkskulNilai(kelas, p, a, 1, { predikat: 'A', deskripsi: 'Aktif' }),
    () => R.saveEkskulNilai(kelas, p, a, 1, { predikat: null }),
    () => R.saveKokNilai(kelas, p, a, 1, 'dpl_7', 'hidup bersih', 'mahir'),
    () => R.saveKokNilai(kelas, p, a, 1, 'dpl_7', 'hidup bersih', ''),
  ]
  for (const [i, simpan] of langkah.entries()) {
    const u = await simpan()
    if (u) layar = R.terapkanUbahan(layar, u)
    assert.deepEqual(layar, await R.loadRapor(kelas), `langkah ${i + 1}`)
  }
  assert.equal(layar.rows[0].data.catatan_wali, 'Sangat rajin')
  assert.equal(layar.rows[0].data.sakit, 2)
  // Dua simpan beruntun untuk siswa baru tidak membuat baris ganda.
  await Promise.all([R.saveRaporSiswa(kelas, p, b, { sakit: 1 }), R.saveRaporSiswa(kelas, p, b, { izin: 1 })])
  const rows = await db.rapor_siswa.where({ siswa_id: b }).toArray()
  assert.equal(rows.length, 1); assert.equal(rows[0].sakit, 1); assert.equal(rows[0].izin, 1)
})

const K = await import('../src/lib/katrol-storage.ts')
const { bandingKatrol } = await import('../src/shared/katrol-rapor.ts')
test('pengingat katrol: nilai manual tidak tertimpa, yang dari katrol ikut diperbarui', async () => {
  const p = '2026/2027:1'
  const kelas = await db.kelas.add({ nama_kelas: '6B', tingkat: '6', tahun_ajaran: '2026/2027', semester: 1, guru_id: 1, is_aktif: 1 })
  const s = await db.siswa.bulkAdd(['Ani', 'Budi', 'Cici', 'Dodi'].map(nama => ({ kelas_id: kelas, nama })), { allKeys: true })
  const m = await db.mata_pelajaran.add({ kelas_id: kelas, nama: 'IPA', urutan: 1, is_aktif: 1 })
  const kolom = await db.penilaian_kolom.add({ mata_pelajaran_id: m, label: 'Harian 1', periode: p })
  const nilaiId = await db.nilai.bulkAdd(s.map((id, i) => ({ siswa_id: id, kolom_id: kolom, nilai: 50 + i * 10 })), { allKeys: true })
  assert.equal(await K.muatPembanding(kelas, p), null, 'belum pernah dipakai = tanpa pengingat')
  const cek = async () => { const d = await K.loadKatrol(kelas); const target = K.targetKatrol(d, K.hitungKatrol(d, d.state)); return { target, ...bandingKatrol(target, K.nilaiTercatat(await R.loadRapor(kelas)), await K.bacaJejak(kelas, p)) } }
  let c = await cek()
  assert.equal(c.manual.length, 0); assert.ok(c.aman.length)
  await K.pakaiSebagaiNilaiRapor(kelas, p, { tulis: c.aman, sama: c.sama, biarkan: [] })
  c = await cek(); assert.equal(c.aman.length + c.manual.length, 0, 'sesudah dipakai semua sama')
  // Budi diketik manual, Cici dikunci, Dodi dikembalikan ke hitungan; lalu semua nilai asli berubah.
  await R.saveRaporNilai(kelas, p, s[1], m, { nilai: 88 })
  await R.saveRaporNilai(kelas, p, s[2], m, { dikunci: 1 })
  await R.resetRaporNilai(s[3], m, p)
  for (const [i, v] of [90, 40, 55, 62].entries()) await db.nilai.update(nilaiId[i], { nilai: v })
  c = await cek()
  assert.deepEqual(c.aman.map(x => x.siswaId), [s[0]])
  assert.deepEqual(c.manual.map(x => x.siswaId), [s[1], s[2], s[3]])
  await K.pakaiSebagaiNilaiRapor(kelas, p, { tulis: c.aman, sama: c.sama, biarkan: c.manual })
  const r = await R.loadRapor(kelas)
  assert.equal(r.rows[1].baris[0].nilai, 88)
  assert.equal(r.rows[0].baris[0].nilai, c.target[0].nilai)
  assert.equal(Object.keys((await K.bacaJejak(kelas, p)).biarkan).length, 3)
})
