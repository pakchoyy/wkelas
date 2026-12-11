import { test } from 'node:test'
import assert from 'node:assert/strict'
import { nilaiRapor, deskripsiCapaian, predikat, rekapKehadiran, rentangSemester, kalimatKokurikuler, mapelUntukSiswa, readRaporSetting, persen } from '../src/shared/rapor.ts'

const tp = (n) => n.map((nilai, i) => ({ kode: `TP${i + 1}`, deskripsi: `materi ${i + 1}`, nilai }))

test('nilai rapor = rata semua nilai terisi, dibulatkan (seperti Excel KMPM)', () => {
  assert.equal(nilaiRapor({ tp: tp([90, 95, 40, 20]), asts: 79, asas: 85 }), 68)
  assert.equal(nilaiRapor({ tp: tp([null, 80]), asts: null, asas: 90 }), 85, 'kosong tidak dihitung 0')
  assert.equal(nilaiRapor({ tp: [], asts: null, asas: null }), null)
  assert.equal(nilaiRapor({ tp: tp([10]), asts: 10, asas: 10, bobotAkhir: 77.6 }, 'bobot'), 78)
})

test('predikat bawaan 90/80/70', () => {
  assert.equal(predikat(90), 'Sangat baik')
  assert.equal(predikat(89), 'Baik')
  assert.equal(predikat(70), 'Cukup')
  assert.equal(predikat(69), 'Perlu bimbingan')
})

test('deskripsi dari TP tertinggi dan terendah', () => {
  const d = deskripsiCapaian([{ kode: 'TP1', deskripsi: 'Memahami nilai tempat.', nilai: 95 }, { kode: 'TP2', deskripsi: 'menyelesaikan penjumlahan', nilai: 20 }, { kode: 'TP3', deskripsi: 'x', nilai: null }])
  assert.equal(d.tertinggi, 'Sangat baik dalam memahami nilai tempat.')
  assert.equal(d.terendah, 'Perlu bimbingan dalam menyelesaikan penjumlahan.')
  assert.deepEqual(deskripsiCapaian([{ kode: 'TP1', deskripsi: 'membaca', nilai: 80 }]), { tertinggi: 'Baik dalam membaca.', terendah: '' })
})

test('rekap kehadiran per semester', () => {
  const rows = [{ tanggal: '2026-07-20', status: 'S' }, { tanggal: '2026-08-01', status: 'A' }, { tanggal: '2026-08-02', status: 'i' }, { tanggal: '2027-01-05', status: 'S' }, { tanggal: '2026-08-03', status: 'H' }]
  const { mulai, selesai } = rentangSemester('2026/2027:1')
  assert.deepEqual(rekapKehadiran(rows, mulai, selesai), { sakit: 1, izin: 1, alpa: 1 })
  assert.deepEqual(rentangSemester('2026/2027:2'), { mulai: '2027-01-01', selesai: '2027-06-30' })
})

test('kokurikuler, mapel agama, pengaturan, persen', () => {
  assert.equal(kalimatKokurikuler('dpl_7', 'hidup bersih dan sehat', 'mahir', 'Memahami manfaat berolahraga'), 'Pada dimensi kesehatan, ananda mahir dalam hidup bersih dan sehat melalui kegiatan memahami manfaat berolahraga.')
  const mapel = [{ n: 'PAI', agama: 'Islam' }, { n: 'Kristen', agama: 'Kristen' }, { n: 'MTK', agama: null }]
  assert.deepEqual(mapelUntukSiswa(mapel, 'islam').map(m => m.n), ['PAI', 'MTK'])
  assert.equal(mapelUntukSiswa(mapel, null).length, 3, 'agama kosong: tampil semua agar guru sadar')
  assert.equal(readRaporSetting('{bad').rumus, 'rata_semua')
  assert.equal(readRaporSetting(JSON.stringify({ kktp: { sangat_baik: 50, baik: 60, cukup: 70 } })).kktp.sangat_baik, 90, 'KKTP tidak valid diabaikan')
  assert.equal(persen([{ label: 'a', selesai: 1, total: 2 }, { label: 'b', selesai: 2, total: 2 }]), 75)
})

test('statistik mapel dan impor nilai rapor dari Excel', async () => {
  const { statistikMapel, cocokkanImpor } = await import('../src/shared/rapor.ts')
  assert.deepEqual(statistikMapel([80, 60, null, 90], [true, false, false, true]), { siswa: 4, terisi: 3, deskripsi: 2, rata: 76.7, min: 60, max: 90, tuntas: 2 })
  const siswa = [{ id: 1, nama: 'Ahmad Fauzi', nis: '2025001' }, { id: 2, nama: 'Citra Ayu', nis: '2025002' }]
  const mapel = [{ id: 10, nama: 'Matematika' }, { id: 11, nama: 'IPA', nama_rapor: 'Ilmu Pengetahuan Alam' }]
  const r = cocokkanImpor(['No', 'NIS', 'Nama', 'Matematika', 'Ilmu Pengetahuan Alam', 'Lainnya'], [[1, '2025001', 'x', 88, '90,4', 5], [2, '', 'citra  ayu', '', 101], [3, '999', 'Tidak Ada', 70]], siswa, mapel)
  assert.deepEqual(r.hasil, [{ siswa_id: 1, mapel_id: 10, nilai: 88 }, { siswa_id: 1, mapel_id: 11, nilai: 90 }])
  assert.deepEqual(r.tidakCocok, ['Tidak Ada'])
  assert.deepEqual(r.mapelDikenali, [10, 11])
})

test('paragraf kokurikuler gaya rapor', async () => {
  const { paragrafKokurikuler, deskripsiAspek } = await import('../src/shared/rapor.ts')
  assert.equal(paragrafKokurikuler([{ capaian: 'cakap', deskripsi: 'Menunjukkan rasa syukur.' }, { capaian: 'cakap', deskripsi: 'Menunjukkan kepedulian' }, { capaian: 'berkembang', deskripsi: 'Menunjukkan kemandirian' }]),
    'Siswa baik dalam Menunjukkan rasa syukur, baik dalam Menunjukkan kepedulian dan cukup baik dalam Menunjukkan kemandirian.')
  assert.equal(paragrafKokurikuler([{ capaian: 'mahir', deskripsi: 'menjaga kebersihan' }], 'Ananda'), 'Ananda sangat baik dalam menjaga kebersihan.')
  assert.equal(paragrafKokurikuler([]), '')
  assert.equal(deskripsiAspek('hidup bersih dan sehat', 'Memahami manfaat olahraga'), 'hidup bersih dan sehat melalui kegiatan memahami manfaat olahraga')
})
