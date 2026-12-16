import { test } from 'node:test'
import assert from 'node:assert/strict'
import { hitungUmur, teksUmur, normalTanggal } from '../src/shared/umur.ts'

test('umur tahun bulan hari', () => {
  assert.deepEqual(hitungUmur('2019-08-17', '2026-07-01'), { tahun: 6, bulan: 10, hari: 14 })
  assert.deepEqual(hitungUmur('2020-01-31', '2020-03-01'), { tahun: 0, bulan: 1, hari: 1 })
  assert.equal(hitungUmur('2027-01-01', '2026-07-01'), null)
  assert.equal(teksUmur(hitungUmur('2019-07-01', '2026-07-01')), '7 tahun 0 bulan 0 hari')
  assert.equal(normalTanggal('5/3/2019'), '2019-03-05')
})
