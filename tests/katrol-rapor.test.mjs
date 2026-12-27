import { test } from 'node:test'
import assert from 'node:assert/strict'
import { katrol, gabungan, nilaiHadir, petakan, peringkat, hitungMapel, bulatkanBobot, totalBobot, analisis, DEFAULT_CFG } from '../src/shared/katrol-rapor.ts'

const r1 = (xs) => xs.map(x => x === null ? null : Math.round(x * 10) / 10)

test('4 cara katrol pada 50/70/90 sesuai contoh', () => {
  const base = { hmin: 75, hmax: 95, poin: 5, kktp: 75, jagaTurun: true }
  assert.deepEqual(r1(katrol([50, 70, 90], { ...base, metode: 'minmax' }).out), [75, 85, 95])
  assert.deepEqual(r1(katrol([50, 70, 90], { ...base, metode: 'tambah' }).out), [55, 75, 95])
  assert.deepEqual(r1(katrol([50, 70, 90], { ...base, metode: 'kktp' }).out), [75, 75, 90])
  assert.deepEqual(r1(katrol([50, 70, 90], { ...base, metode: 'akar' }).out), [70.7, 83.7, 94.9])
  assert.deepEqual(katrol([98, null], { ...base, metode: 'tambah' }).out, [100, null], 'maks 100, kosong tetap kosong')
  assert.deepEqual(r1(katrol([80, 99], { ...base, metode: 'minmax' }).out), [80, 99], 'jaga tidak turun')
})

test('gabungan bobot: nilai kosong dibagi ke yang lain', () => {
  const cfg = { ...DEFAULT_CFG, pakai: { harian: true, asts: true, asas: true, formatif: false, hadir: false, sikap: false, aktif: false }, bobotPersen: { ...DEFAULT_CFG.bobotPersen, harian: 50, asts: 25, asas: 25 } }
  assert.equal(gabungan({ harian: 80, asts: 60, asas: 100 }, cfg), 80)
  assert.equal(gabungan({ harian: 80, asts: null, asas: 100 }, cfg), (80 * 50 + 100 * 25) / 75)
  assert.equal(gabungan({ harian: 80, asts: null, asas: 100 }, { ...cfg, normal: false }), (80 * 50 + 100 * 25) / 100)
  assert.equal(gabungan({}, cfg), null)
})

test('kehadiran, sikap, keaktifan, peringkat, bobot', () => {
  assert.equal(nilaiHadir(1, 1, 0, { ...DEFAULT_CFG, hadirMode: 'pertemuan', pertemuan: 20 }), 90)
  assert.equal(nilaiHadir(1, 1, 1, { ...DEFAULT_CFG, hadirMode: 'poin' }), 92)
  assert.equal(nilaiHadir(null, null, null, DEFAULT_CFG), null)
  assert.equal(petakan('b', DEFAULT_CFG), 85)
  assert.equal(petakan(3, DEFAULT_CFG), 90)
  assert.equal(petakan(88, DEFAULT_CFG), 88)
  assert.deepEqual(peringkat([{ final: 90 }, { final: 80 }, { final: 90 }, { final: null }], 'sama'), [1, 3, 1, null])
  assert.deepEqual(peringkat([{ final: 90, asas: 70 }, { final: 90, asas: 80 }], 'urut'), [2, 1])
  const c = bulatkanBobot({ ...DEFAULT_CFG, bobotPersen: { ...DEFAULT_CFG.bobotPersen, harian: 50 } })
  assert.equal(totalBobot(c), 100)
})

test('hitung satu mapel mode C dan analisis', () => {
  const cfg = { ...DEFAULT_CFG, pakai: { harian: true, asts: false, asas: false, formatif: false, hadir: false, sikap: false, aktif: false }, bobotPersen: { ...DEFAULT_CFG.bobotPersen, harian: 100 } }
  const s = (h) => ({ harian: [h], formatif: [], asts: null, asas: null, s: null, i: null, a: null, sikap: null, aktif: null })
  const { rows } = hitungMapel([s(50), s(70), s(90)], cfg)
  assert.deepEqual(rows.map(r => r.final), [75, 85, 95])
  assert.deepEqual(rows.map(r => r.rank), [3, 2, 1])
  assert.deepEqual(rows.map(r => r.predikat), ['C', 'B', 'A'])
  const a = analisis(rows)
  assert.equal(a.rataAsli, 70); assert.equal(a.rataRapor, 85); assert.equal(a.tuntas, 3); assert.equal(a.persen, 100)
  const none = hitungMapel([s(50), s(70)], { ...cfg, mode: 'A' })
  assert.deepEqual(none.rows.map(r => r.final), [50, 70])
})

import { cfgMapel as _cfgMapel, DEFAULT_CFG as _D, hitungMapel as _hm } from '../src/shared/katrol-rapor.ts'
test('KKTP dan rentang khusus per mapel', () => {
  const cfg = { ..._D, mode: 'C', metode: 'minmax', hmin: 75, hmax: 95, perMapel: { '7': { kktp: 70, hmin: 70, hmax: 90 } } }
  const m = _cfgMapel(cfg, 7), u = _cfgMapel(cfg, 8)
  assert.deepEqual([m.kktp, m.hmin, m.hmax, u.kktp, u.hmin, u.hmax], [70, 70, 90, 75, 75, 95])
  assert.equal(_cfgMapel({ ...cfg, perMapel: { '7': { hmin: 90, hmax: 80 } } }, 7).hmax, 95)
})

import { kktpPerMapel, teksKktp } from '../src/shared/katrol-rapor.ts'
test('KKTP per mapel dari Katrol terbaca, data kosong atau rusak ikut umum', () => {
  const simpan = JSON.stringify({ cfg: { kktp: 60, perMapel: { 7: { kktp: 90 }, 8: { hmin: 80 }, 9: { kktp: 900 } } } })
  assert.deepEqual(kktpPerMapel(simpan, 75, [7, 8, 9]), { 7: 90, 8: 75, 9: 75 })
  for (const v of [undefined, 'rusak', 'null', '{}']) assert.deepEqual(kktpPerMapel(v, 70, [7]), { 7: 70 })
  assert.equal(teksKktp(75, [{ nama: 'Matematika', kktp: 90 }, { nama: 'IPAS', kktp: 75 }]), '75 (Matematika 90)')
  assert.equal(teksKktp(75, [{ nama: 'IPAS', kktp: 75 }]), '75')
})
