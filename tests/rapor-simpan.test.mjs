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
