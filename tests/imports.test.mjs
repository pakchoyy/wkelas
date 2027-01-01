import test from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import { existsSync } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { join } from 'node:path'
import { tmpdir } from 'node:os'
await import('fake-indexeddb/auto')
registerHooks({resolve(specifier,context,next) {
  if (specifier.startsWith('.') && context.parentURL?.startsWith('file:')) {
    const url = new URL(specifier,context.parentURL)
    if (!/\.[a-z]+$/i.test(url.pathname) && existsSync(fileURLToPath(url)+'.ts')) return next(url.href+'.ts',context)
  }
  return next(specifier,context)
}})
const {BgyDatabase} = await import('../src/lib/db.ts')
const {importStudentRows} = await import('../src/lib/student-import.ts')
const {saveSchedule,importSchedule,markScheduleBreak,simpanDenganJam} = await import('../src/lib/schedule-storage.ts')
const {defaultTime,resolveScheduleTime,excelTime,jamDiHari,sambungJam,geserJam} = await import('../src/shared/schedule.ts')
async function fixture(t) {
  const db = new BgyDatabase(`import-test-${crypto.randomUUID()}`)
  t.after(() => db.delete())
  await db.mata_pelajaran.add({id:1,kelas_id:1,nama:'Matematika'})
  return db
}
const slot = (extra={}) => ({kelas_id:1,hari:1,jam_ke:2,jam_mulai:'07:40',jam_selesai:'08:15',mata_pelajaran_id:1,...extra})
test('repeat import and repeated rows keep NIS unique and preserve existing data',async t => {
  const db = await fixture(t)
  const rows = [['Nama','NIS','JK'],['Ani','00123','P'],['Ani baru','00123','P']]
  const result = await importStudentRows(db,rows,[],1)
  assert.equal(result.ok,1); assert.equal(result.dilewati,1)
  assert.equal((await importStudentRows(db,rows,[],1)).ok,0)
  assert.equal(await db.siswa.count(),1)
  assert.equal((await db.siswa.toArray())[0].nis,'00123')
  assert.equal((await db.siswa.toArray())[0].nama,'Ani')
})
test('names without identifiers are flagged while equal names with distinct NIS are allowed',async t => {
  const db = await fixture(t)
  let result = await importStudentRows(db,[['Nama','NIS'],['Budi','1'],['Budi','2'],['Budi','']],[],1)
  assert.equal(result.ok,2); assert.equal(result.dilewati,1)
  result = await importStudentRows(db,[['Nama'],['Citra'],[' citra ']],[],1)
  assert.equal(result.ok,1); assert.equal(result.dilewati,1)
})
test('required fields, dropdown, date, gender and attendance number report row errors',async t => {
  const db = await fixture(t)
  const fields = [{id:1,nama_field:'Agama',tipe:'dropdown',pilihan:'["A","B"]',wajib:1},{id:2,nama_field:'Tanggal',tipe:'tanggal',wajib:0}]
  const result = await importStudentRows(db,[['Nama','NIS','JK','No Absen','Agama','Tanggal'],['A','1','X','1','A',''],['B','2','L','1.5','A',''],['C','3','L','1','',''],['D','4','L','1','C',''],['E','5','L','1','A','2026-02-30']],fields,1)
  assert.equal(result.gagal,5); assert.equal(await db.siswa.count(),0)
  assert.match(result.pesan[0],/Baris 2/)
})
test('failed custom-field persistence rolls back the student record',async t => {
  const db = await fixture(t)
  db.siswa_field_values.hook('creating',() => {throw new Error('Simulated quota failure')})
  const result = await importStudentRows(db,[['Nama','Alamat'],['Ani','Jalan 1']],[{id:1,nama_field:'Alamat',tipe:'teks',wajib:0}],1)
  assert.equal(result.gagal,1); assert.equal(await db.siswa.count(),0)
})
test('parallel student imports do not duplicate NIS',async t => {
  const db = await fixture(t)
  const rows = [['Nama','NIS'],['Ani','01']]
  await Promise.all([importStudentRows(db,rows,[],1),importStudentRows(db,rows,[],1)])
  assert.equal(await db.siswa.count(),1)
})
test('time defaults and Excel fractional time agree with second lesson',() => {
  assert.deepEqual(defaultTime(2),{mulai:'07:40',selesai:'08:20'})
  assert.deepEqual(resolveScheduleTime(2,{},[]),defaultTime(2))
  assert.equal(excelTime(460/1440,'00:00'),'07:40')
  assert.equal(excelTime('7:40','00:00'),'07:40')
})
test('repeated schedule import skips an occupied slot without overwriting it',async t => {
  const db = await fixture(t)
  const rows = [{line:2,data:slot()}]
  assert.equal((await importSchedule(db,rows)).ok,1)
  assert.equal((await importSchedule(db,[{line:2,data:slot({nama_guru:'Changed'})}])).dilewati,1)
  assert.equal(await db.jadwal.count(),1)
  assert.equal((await db.jadwal.toArray())[0].nama_guru,undefined)
})
test('concurrent schedule writes cannot duplicate a slot',async t => {
  const db = await fixture(t)
  const results = await Promise.allSettled([saveSchedule(db,slot()),saveSchedule(db,slot())])
  assert.equal(results.filter(r => r.status==='fulfilled').length,1)
  assert.equal(await db.jadwal.count(),1)
})
test('invalid, overlapping, out of range and break slots do not save',async t => {
  const db = await fixture(t)
  await saveSchedule(db,slot())
  for (const data of [slot({jam_ke:3,jam_mulai:'08:00',jam_selesai:'08:35'}),slot({hari:2,jam_mulai:'09:00',jam_selesai:'08:00'}),slot({hari:7}),slot({jam_ke:11})]) await assert.rejects(saveSchedule(db,data))
  await db.pengaturan.put({key:'jadwal_1',value:JSON.stringify({jumlahJam:10,istirahat:[3]})})
  await assert.rejects(saveSchedule(db,slot({jam_ke:3,jam_mulai:'08:20',jam_selesai:'08:55'})),/istirahat/)
  assert.equal(await db.jadwal.count(),1)
})
test('marking a row as break removes that row schedules and preserves other rows',async t => {
  const db = await fixture(t)
  await saveSchedule(db,slot())
  await saveSchedule(db,slot({hari:2}))
  await saveSchedule(db,slot({jam_ke:3,jam_mulai:'08:20',jam_selesai:'08:55'}))
  await markScheduleBreak(db,1,2)
  assert.equal(await db.jadwal.filter(row => row.jam_ke === 2).count(),0)
  assert.equal(await db.jadwal.filter(row => row.jam_ke === 3).count(),1)
  const cfg = JSON.parse((await db.pengaturan.get('jadwal_1')).value)
  assert.deepEqual(cfg.istirahat,[2])
  await assert.rejects(saveSchedule(db,slot()),/istirahat/)
})
test('spreadsheet reader preserves formatted leading zeros',async () => {
  const XLSX = await import('xlsx')
  const {readStudentFile} = await import('../src/renderer/lib/spreadsheet.ts')
  const workbook = XLSX.utils.book_new()
  const sheet = XLSX.utils.aoa_to_sheet([['Nama','NIS'],['Ani',123]])
  sheet.B2.z = '00000'
  XLSX.utils.book_append_sheet(workbook,sheet,'Siswa')
  const file = new File([XLSX.write(workbook,{type:'array',bookType:'xlsx'})],'siswa.xlsx')
  assert.equal((await readStudentFile(file))[1][1],'00123')
})

test('saran jam baris kosong tidak bentrok dengan baris di atasnya', () => {
  const isi = [{jam_ke:5,jam_mulai:'10:40',jam_selesai:'11:20'}]
  assert.deepEqual(resolveScheduleTime(6,{},isi),{mulai:'11:20',selesai:'12:00'})
  assert.deepEqual(resolveScheduleTime(7,{},isi),{mulai:'12:00',selesai:'12:40'})
  assert.deepEqual(resolveScheduleTime(7,{},isi,40,[6]),{mulai:'11:50',selesai:'12:30'})
  assert.deepEqual(resolveScheduleTime(2,{1:{mulai:'07:00',selesai:'08:00'}},[]),{mulai:'08:00',selesai:'08:40'})
  assert.deepEqual(resolveScheduleTime(2,{1:{mulai:'07:00',selesai:'07:35'}},[]),defaultTime(2))
  assert.deepEqual(resolveScheduleTime(5,{},isi),{mulai:'10:40',selesai:'11:20'})
})

test('jam khusus Senin: hari lain tetap, jam di bawahnya ikut geser, bentrok membatalkan semuanya',async t => {
  const db = await fixture(t)
  for (const hari of [1,2]) for (const [jam_ke,jam_mulai,jam_selesai] of [[1,'07:00','07:40'],[2,'07:40','08:20'],[3,'08:20','09:00']]) if (!(hari === 1 && jam_ke === 1)) await saveSchedule(db,slot({hari,jam_ke,jam_mulai,jam_selesai}))
  const jam = async hari => (await db.jadwal.where({hari}).toArray()).sort((a,b)=>a.jam_ke-b.jam_ke).map(r=>`${r.jam_ke} ${r.jam_mulai}-${r.jam_selesai}`)
  const cfg = async () => JSON.parse((await db.pengaturan.get('jadwal_1'))?.value || '{}')
  const upacara = slot({jam_ke:1,jam_mulai:'07:00',jam_selesai:'08:00',mata_pelajaran_id:null,nama_mapel_custom:'Upacara'})
  await assert.rejects(simpanDenganJam(db,upacara,{cakupan:'hari',geser:false}),/bentrok|bertabrakan/)
  assert.deepEqual(await cfg(),{},'gagal = pengaturan tidak berubah')
  await simpanDenganJam(db,upacara,{cakupan:'hari',geser:true})
  assert.deepEqual(await jam(1),['1 07:00-08:00','2 08:00-08:40','3 08:40-09:20'])
  assert.deepEqual(await jam(2),['1 07:00-07:40','2 07:40-08:20','3 08:20-09:00'])
  const semua = await db.jadwal.toArray()
  assert.deepEqual(jamDiHari(2,2,await cfg(),semua),{mulai:'07:40',selesai:'08:20'})
  assert.deepEqual(jamDiHari(1,2,await cfg(),semua),{mulai:'08:00',selesai:'08:40'})
  // Hari lain masih bisa diisi dengan jam umum, Senin dengan jam khususnya.
  await saveSchedule(db,slot({hari:3,jam_ke:2,jam_mulai:'07:40',jam_selesai:'08:20'}))
  await assert.rejects(saveSchedule(db,slot({hari:4,jam_ke:2,jam_mulai:'08:00',jam_selesai:'08:40'})),/Jam khusus per hari/)
  // Semua hari: jam umum dan hari tanpa jam khusus berubah, Senin baris 3 tetap khusus.
  const r = await db.jadwal.where({hari:2}).filter(x=>x.jam_ke===3).first()
  await simpanDenganJam(db,{...r,jam_selesai:'08:55'},{cakupan:'semua',geser:false})
  assert.equal((await jam(2))[2],'3 08:20-08:55')
  await assert.rejects(simpanDenganJam(db,{...r,jam_mulai:'07:00',jam_selesai:'07:30'},{cakupan:'semua',geser:false}))
  assert.equal((await jam(2))[2],'3 08:20-08:55')
})
test('sambung dan geser jam',() => {
  assert.deepEqual(sambungJam([{mulai:'07:00',selesai:'08:00'},{mulai:'07:40',selesai:'08:20'},{mulai:'09:00',selesai:'09:30'}]),[{mulai:'07:00',selesai:'08:00'},{mulai:'08:00',selesai:'08:40'},{mulai:'08:40',selesai:'09:10'}])
  assert.equal(geserJam({mulai:'23:00',selesai:'23:40'},30),null)
})
