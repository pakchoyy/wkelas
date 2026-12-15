import { test } from 'node:test'
import assert from 'node:assert/strict'
import { hariBulan, barisAbsen } from '../src/shared/absen-bulanan.ts'
import { schoolDayStatus } from '../src/shared/school-day.ts'

test('hari efektif, libur, dan rekap per siswa', () => {
  const ev = [{ jenis: 'libur_sekolah', judul: 'Libur semester', tanggal_mulai: '2026-07-01', tanggal_selesai: '2026-07-12' }]
  const h = hariBulan('2026-07', iso => schoolDayStatus(iso, 5, ev))
  assert.equal(h.length, 31)
  assert.equal(h[0].aktif, false)            // 1 Juli libur
  assert.equal(h[12].aktif, true)            // 13 Juli Senin
  assert.equal(h[17].aktif, false)           // 18 Juli Sabtu
  assert.equal(h.filter(x => x.aktif).length, 15)
  const r = barisAbsen([1], h, [{ siswa_id: 1, tanggal: '2026-07-13', status: 'H' }, { siswa_id: 1, tanggal: '2026-07-14', status: 'S' }, { siswa_id: 1, tanggal: '2026-07-15', status: 'A' }])
  assert.deepEqual([r[0].sel[12], r[0].sel[13], r[0].sel[14], r[0].H, r[0].S, r[0].A, r[0].jumlah], ['•', 'S', 'A', 1, 1, 1, 2])
})
