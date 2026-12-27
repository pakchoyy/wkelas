import test from 'node:test'
import assert from 'node:assert/strict'
import { tanggalID, labelKelas, amanBerkas } from '../src/shared/format.ts'
import { jenisUjian } from '../src/shared/grades.ts'

test('tanggalID: semua gaya, dan tanggal rusak dikembalikan apa adanya', () => {
  assert.equal(tanggalID('2026-07-13'), '13 Juli 2026')
  assert.equal(tanggalID('2026-07-13', 'pendek'), '13 Jul 2026')
  assert.equal(tanggalID('2026-07-13', 'hari'), 'Senin, 13 Juli 2026')
  assert.equal(tanggalID('2026-07-13', 'singkat'), '13 Jul')
  assert.equal(tanggalID('2026-07', 'bulan'), 'Juli 2026')
  assert.equal(tanggalID('bukan tanggal'), 'bukan tanggal')
})
test('labelKelas tidak menggandakan kata Kelas', () => {
  assert.equal(labelKelas('5A'), 'Kelas 5A')
  assert.equal(labelKelas('kelas 5A'), 'kelas 5A')
})
test('amanBerkas dan jenisUjian', () => {
  assert.equal(amanBerkas('Bahasa Indonesia/5'), 'Bahasa-Indonesia-5')
  assert.deepEqual([' asts ', 'UTS', 'Uas', 'ASAS', 'UH 1'].map(jenisUjian), ['UTS', 'UTS', 'UAS', 'UAS', null])
})
