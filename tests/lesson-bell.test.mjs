import { test } from 'node:test'
import assert from 'node:assert/strict'
import { lessonBlocks, dueBlock, nextBlock, bellMessage } from '../src/shared/lesson-bell.ts'

const slots = [
  { jam_ke: 2, mulai: '07:40', selesai: '08:20', nama: 'Matematika' },
  { jam_ke: 1, mulai: '07:00', selesai: '07:40', nama: 'Matematika' },
  { jam_ke: 3, mulai: '08:20', selesai: '09:00', nama: 'IPA' },
  { jam_ke: 4, mulai: '09:00', selesai: '09:30', nama: 'Istirahat', istirahat: true },
  { jam_ke: 5, mulai: '09:30', selesai: '10:10', nama: 'IPA' },
  { jam_ke: 6, mulai: '10:10', selesai: '10:50', nama: '' },
]
const m = (hhmm) => Number(hhmm.slice(0, 2)) * 60 + Number(hhmm.slice(3))

test('JP berurutan dengan mapel sama digabung; istirahat memisahkan blok', () => {
  const b = lessonBlocks(slots)
  assert.deepEqual(b.map(x => [x.nama, x.jpFrom, x.jpTo, x.mulai, x.selesai]), [
    ['Matematika', 1, 2, '07:00', '08:20'],
    ['IPA', 3, 3, '08:20', '09:00'],
    ['Istirahat', 4, 4, '09:00', '09:30'],
    ['IPA', 5, 5, '09:30', '10:10'],
  ])
})

test('notifikasi hanya di awal blok, dengan toleransi beberapa menit', () => {
  const b = lessonBlocks(slots)
  assert.equal(dueBlock(b, m('07:40')), null, 'tengah blok Matematika: tidak berbunyi')
  assert.equal(dueBlock(b, m('08:20')).nama, 'IPA')
  assert.equal(dueBlock(b, m('08:22')).nama, 'IPA', 'telat 2 menit masih dikirim')
  assert.equal(dueBlock(b, m('08:25')), null)
  assert.equal(nextBlock(b, m('08:20')).nama, 'Istirahat')
  assert.equal(nextBlock(b, m('09:30')), null)
})

test('isi pesan notifikasi', () => {
  const b = lessonBlocks(slots)
  assert.deepEqual(bellMessage(b[0], b[1]), { title: 'JP 1–2: Matematika', body: '07.00–08.20. Selanjutnya IPA pukul 08.20.' })
  assert.deepEqual(bellMessage(b[2], b[3]), { title: 'Waktunya istirahat', body: '09.00–09.30. Selanjutnya IPA pukul 09.30.' })
  assert.equal(bellMessage(b[3], null).body, '09.30–10.10. Ini jam terakhir hari ini.')
})

test('nomor JP mengikuti tampilan Jadwal (baris istirahat tidak dihitung)', () => {
  const b = lessonBlocks([
    { jam_ke: 3, jp: 3, mulai: '08:20', selesai: '09:00', nama: 'IPA' },
    { jam_ke: 4, mulai: '09:00', selesai: '09:30', nama: 'Istirahat', istirahat: true },
    { jam_ke: 5, jp: 4, mulai: '09:30', selesai: '10:10', nama: 'IPS' },
    { jam_ke: 6, jp: 5, mulai: '10:10', selesai: '10:50', nama: 'IPS' },
  ])
  assert.equal(bellMessage(b[2], null).title.startsWith('JP 4–5: IPS'), true)
})
