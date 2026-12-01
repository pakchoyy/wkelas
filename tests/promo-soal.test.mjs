import { test } from 'node:test'
import assert from 'node:assert/strict'
import { canShow, markShown, pickVariant, inWindow } from '../src/shared/promo-soal.ts'

const t = (s) => Date.parse(s)
const H = 3600_000

test('hanya 1–5 Desember 2026 WIB', () => {
  assert.equal(inWindow(t('2026-11-30T23:59:00+07:00')), false)
  assert.equal(inWindow(t('2026-11-30T17:00:00Z')), true, '1 Des 00.00 WIB = 30 Nov 17.00 UTC')
  assert.equal(inWindow(t('2026-12-05T23:59:00+07:00')), true)
  assert.equal(inWindow(t('2026-12-06T00:00:00+07:00')), false)
})

test('maks 2x sehari, jeda 3 jam, reset hari WIB berikutnya', () => {
  let s = {}, now = t('2026-12-02T07:00:00+07:00')
  assert.ok(canShow(s, now)); s = markShown(s, now, 0)
  assert.equal(canShow(s, now + 2.9 * H), false)
  assert.ok(canShow(s, now + 3 * H)); s = markShown(s, now + 3 * H, 1)
  assert.equal(canShow(s, now + 7 * H), false, 'ketiga di hari yang sama ditolak')
  assert.ok(canShow(s, t('2026-12-03T00:30:00+07:00')), 'hari baru WIB')
})

test('klik tombol: tidak tampil lagi hari itu', () => {
  const s = { clickedDay: '2026-12-02' }
  assert.equal(canShow(s, t('2026-12-02T20:00:00+07:00')), false)
  assert.ok(canShow(s, t('2026-12-03T08:00:00+07:00')))
})

test('varian acak tidak sama dengan terakhir', () => {
  for (let i = 0; i < 50; i++) assert.notEqual(pickVariant(1, 3), 1)
})
