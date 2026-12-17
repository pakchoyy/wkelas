import { test } from 'node:test'
import assert from 'node:assert/strict'
import { deskripsiEkskul, kunciEkskul, TEMA_KOKURIKULER } from '../src/shared/ekskul-deskripsi.ts'
test('ekskul dikenali dan kalimat tersusun', () => {
  assert.equal(kunciEkskul('Pramuka Siaga'), 'pramuka')
  assert.equal(kunciEkskul('Futsal Putra'), 'futsal')
  assert.equal(kunciEkskul('Robot Club'), 'lain')
  const t = deskripsiEkskul('Futsal', 'A', 'Budi', 0)
  assert.match(t, /^Ananda sangat .* mengikuti kegiatan Futsal/)
  assert.match(deskripsiEkskul('Pramuka', 'B', 'Siti', 1, 5), /Pramuka Penggalang Rakit/)
  assert.ok(TEMA_KOKURIKULER.length >= 6)
})
