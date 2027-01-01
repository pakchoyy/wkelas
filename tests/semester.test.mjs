import test from 'node:test'
import assert from 'node:assert/strict'
import { saatnyaSemester2 as f } from '../src/shared/semester.ts'

const kelas = { semester: 1, tahun_ajaran: '2026/2027' }
test('pengingat semester 2 hanya muncul di rentang semester 2', () => {
  assert.equal(f(kelas, undefined, '2026-12-31'), false)
  assert.equal(f(kelas, undefined, '2027-01-01'), true)
  assert.equal(f(kelas, undefined, '2027-06-30'), true)
  assert.equal(f(kelas, undefined, '2027-07-01'), false)
  assert.equal(f({ ...kelas, semester: 2 }, undefined, '2027-01-05'), false)
  assert.equal(f({ ...kelas, tahun_ajaran: '2027/2028' }, undefined, '2027-01-05'), false)
  assert.equal(f(undefined, undefined, '2027-01-05'), false)
})
test('tanggal semester dari pengaturan presensi dipakai; data rusak ikut bawaan', () => {
  const s = JSON.stringify({ s2Mulai: '2027-01-11', s2Akhir: '2027-06-20' })
  assert.equal(f(kelas, s, '2027-01-10'), false)
  assert.equal(f(kelas, s, '2027-01-11'), true)
  assert.equal(f(kelas, 'rusak', '2027-01-01'), true)
})
