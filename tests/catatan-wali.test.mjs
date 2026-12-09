import { test } from 'node:test'
import assert from 'node:assert/strict'
import { susunCatatan, cariMirip, gayaDariTingkat, metaBaru, adaPilihan, POS, NEG } from '../src/shared/catatan-wali.ts'

test('susun catatan dari pilihan sikap', () => {
  const m = { ...metaBaru(), seed: 0, lv: 'sb', pos: [0, 3], neg: [0] }
  const t = susunCatatan('Anaya Putri Lestari', m, 0, { kelas: '5A', gaya: 'tinggi', panjang: 'lengkap' })
  assert.match(t, /Anaya Putri/)
  assert.match(t, new RegExp(POS[3][1]))
  assert.ok(t.includes(NEG[0][1]) || t.includes(NEG[0][2]))
  assert.match(t, /^[A-Z]/)
  const r = susunCatatan('Anaya', { ...m, neg: [] }, 0, { kelas: '5A', gaya: 'tinggi', panjang: 'ringkas' })
  assert.ok(r.length < t.length, 'ringkas lebih pendek')
  assert.equal(adaPilihan(metaBaru()), false)
})

test('jenjang dan catatan mirip', () => {
  assert.equal(gayaDariTingkat('2'), 'rendah'); assert.equal(gayaDariTingkat(5), 'tinggi'); assert.equal(gayaDariTingkat(8), 'smp'); assert.equal(gayaDariTingkat(11), 'sma')
  const a = 'Ananda menunjukkan perkembangan yang baik dan rajin mengerjakan tugas sekolah setiap hari'
  const m = cariMirip([{ nama: 'Budi', teks: a }, { nama: 'Sari', teks: a }, { nama: 'Ani', teks: 'Berbeda sekali isinya tentang membaca buku cerita' }])
  assert.deepEqual(m, { 0: [2], 1: [1] })
})
