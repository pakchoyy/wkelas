import type { BgyDatabase } from './db'
import { HARI } from '../shared/hari'
import { defaultTime, geserJam, jamDiHari, jamUmum, selisihMenit, validateTime, type AturanJam, type JamHari } from '../shared/schedule'

export async function saveSchedule(database: BgyDatabase, data: any) {
  return database.transaction('rw',[database.jadwal,database.pengaturan,database.mata_pelajaran],async () => {
    const [setting, attendance] = await Promise.all([database.pengaturan.get(`jadwal_${data.kelas_id}`),database.pengaturan.get(`presensi_${data.kelas_id}`)])
    const cfg = setting ? JSON.parse(setting.value) : {}
    const days = attendance ? JSON.parse(attendance.value).hariSekolah || 5 : 5
    if (!Number.isInteger(data.hari) || data.hari < 1 || data.hari > days) throw new Error('Hari berada di luar hari sekolah yang diatur.')
    if (!Number.isInteger(data.jam_ke) || data.jam_ke < 1 || data.jam_ke > (cfg.jumlahJam || 10)) throw new Error('Jam ke berada di luar jumlah jam pelajaran.')
    if (cfg.istirahat?.includes(data.jam_ke)) throw new Error('Slot ini digunakan untuk istirahat.')
    validateTime(data.jam_mulai,data.jam_selesai)
    if (data.mata_pelajaran_id) {
      const subject = await database.mata_pelajaran.get(data.mata_pelajaran_id)
      if (!subject || subject.kelas_id !== data.kelas_id || subject.is_aktif === 0) throw new Error('Mata pelajaran tidak tersedia untuk kelas ini.')
    } else if (!data.nama_mapel_custom?.trim()) throw new Error('Mata pelajaran wajib diisi.')
    const all = await database.jadwal.where({kelas_id:data.kelas_id}).toArray()
    const same = all.filter(r => r.hari === data.hari && r.jam_ke === data.jam_ke && r.id !== data.id)
    if (same.length) throw new Error('Slot jadwal sudah terisi. Edit slot yang ada untuk mengubahnya.')
    if (data.id && !all.some(r => r.id === data.id)) throw new Error('Jadwal tidak ditemukan. Muat ulang halaman.')
    if (all.some(r => r.id !== data.id && r.hari === data.hari && r.jam_ke !== data.jam_ke && data.jam_mulai < r.jam_selesai && data.jam_selesai > r.jam_mulai)) throw new Error('Waktu bertabrakan dengan jam pelajaran lain pada hari yang sama.')
    const khusus = cfg.waktuHari?.[data.hari]?.[data.jam_ke]
    const fixed = khusus || cfg.waktuJam?.[data.jam_ke]
    const row = fixed ? undefined : all.find(r => r.id !== data.id && r.jam_ke === data.jam_ke && !cfg.waktuHari?.[r.hari]?.[r.jam_ke])
    if (fixed && (fixed.mulai !== data.jam_mulai || fixed.selesai !== data.jam_selesai) || row && (row.jam_mulai !== data.jam_mulai || row.jam_selesai !== data.jam_selesai)) throw new Error('Jamnya berbeda dari hari lain. Atur dulu di Pengaturan jadwal, bagian Jam khusus per hari.')
    const now = new Date().toISOString()
    if (data.id) { await database.jadwal.update(data.id,{...data,updated_at:now}); return database.jadwal.get(data.id) }
    const id = await database.jadwal.add({...data,created_at:now,updated_at:now})
    return database.jadwal.get(id)
  })
}

// Tidak boleh ada dua pelajaran yang jamnya bertumpuk di hari yang sama.
export function cekBentrok(rows: {hari:number;jam_ke:number;jam_mulai:string;jam_selesai:string}[]) {
  const urut = [...rows].sort((a,b) => a.hari - b.hari || a.jam_mulai.localeCompare(b.jam_mulai))
  urut.forEach((r,i) => {
    const atas = urut[i-1]
    if (atas?.hari === r.hari && r.jam_mulai < atas.jam_selesai) throw new Error(`Jam hari ${HARI[r.hari-1]} bentrok: baris ${atas.jam_ke} (${atas.jam_mulai}–${atas.jam_selesai}) dan baris ${r.jam_ke} (${r.jam_mulai}–${r.jam_selesai}).`)
  })
}

export type UbahJam = {cakupan:'hari'|'semua';geser:boolean}
/** Simpan satu jadwal sekaligus mengubah jam barisnya, untuk hari itu saja atau semua hari. Gagal = tidak ada yang berubah. */
export async function simpanDenganJam(database: BgyDatabase, data: any, {cakupan,geser}: UbahJam) {
  return database.transaction('rw',[database.jadwal,database.pengaturan,database.mata_pelajaran],async () => {
    validateTime(data.jam_mulai,data.jam_selesai)
    const key = `jadwal_${data.kelas_id}`
    const stored = await database.pengaturan.get(key)
    const cfg: AturanJam & {jumlahJam?:number} = stored ? JSON.parse(stored.value) : {}
    const all = await database.jadwal.where({kelas_id:data.kelas_id}).toArray()
    const semua = cakupan === 'semua'
    const lama = (jam:number) => semua ? jamUmum(jam,cfg,all) : jamDiHari(data.hari,jam,cfg,all)
    const baru = {[data.jam_ke]:{mulai:data.jam_mulai,selesai:data.jam_selesai}}
    const menit = selisihMenit(lama(data.jam_ke).selesai,data.jam_selesai)
    if (geser && menit) for (let jam = data.jam_ke + 1; jam <= (cfg.jumlahJam || 10); jam++) { const t = geserJam(lama(jam),menit); if (t) baru[jam] = t }
    const waktuHari: JamHari = structuredClone(cfg.waktuHari || {})
    // Semua hari = jam umum. Hari lain yang punya jam khusus sendiri tetap.
    if (semua) delete waktuHari[data.hari]?.[data.jam_ke]
    else waktuHari[data.hari] = {...waktuHari[data.hari],...baru}
    const next = {...cfg,waktuHari,waktuJam:semua ? {...cfg.waktuJam,...baru} : cfg.waktuJam || {}}
    await database.pengaturan.put({key,value:JSON.stringify(next),updated_at:new Date().toISOString()})
    for (const r of all) {
      const t = baru[r.jam_ke]
      if (t && (semua ? !waktuHari[r.hari]?.[r.jam_ke] : r.hari === data.hari)) await database.jadwal.update(r.id!,{jam_mulai:t.mulai,jam_selesai:t.selesai})
    }
    await saveSchedule(database,data)
    cekBentrok((await database.jadwal.where({kelas_id:data.kelas_id}).toArray()).filter(r => semua || r.hari === data.hari))
  })
}

export async function markScheduleBreak(database: BgyDatabase, kelasId: number, jam: number) {
  return database.transaction('rw',[database.jadwal,database.pengaturan],async () => {
    const key = `jadwal_${kelasId}`
    const stored = await database.pengaturan.get(key)
    const cfg = stored ? JSON.parse(stored.value) : {}
    const total = Number.isInteger(cfg.jumlahJam) ? cfg.jumlahJam : 10
    if (!Number.isInteger(jam) || jam < 1 || jam > total) throw new Error('Baris jadwal tidak valid.')
    const breaks = Array.isArray(cfg.istirahat) ? cfg.istirahat.filter((row:number) => row >= 1 && row <= total) : []
    const nextBreaks = [...new Set([...breaks,jam])].sort((a,b) => a - b)
    if (nextBreaks.length >= total) throw new Error('Sisakan minimal satu JP untuk pelajaran.')
    await database.jadwal.where({kelas_id:kelasId}).filter(row => row.jam_ke === jam).delete()
    await database.pengaturan.put({key,value:JSON.stringify({...cfg,jumlahJam:total,istirahat:nextBreaks,waktuJam:{...cfg.waktuJam,[jam]:cfg.waktuJam?.[jam] || defaultTime(jam,cfg.menitJP || 40,nextBreaks)}}),updated_at:new Date().toISOString()})
    return {success:true}
  })
}

export async function importSchedule(database: BgyDatabase, rows: {line:number;data:any}[]) {
  const result = {ok:0,dilewati:0,gagal:0,pesan:[] as string[]}
  for (const {line,data} of rows) {
    try {
      const skipped = await database.transaction('rw',[database.jadwal,database.pengaturan,database.mata_pelajaran],async () => {
        if (await database.jadwal.where({kelas_id:data.kelas_id}).filter(r => r.hari === data.hari && r.jam_ke === data.jam_ke).first()) return true
        await saveSchedule(database,data)
        return false
      })
      if (skipped) { result.dilewati++; result.pesan.push(`Baris ${line}: slot sudah terisi; data lama tidak ditimpa.`) } else result.ok++
    } catch(error) { result.gagal++; result.pesan.push(`Baris ${line}: ${error instanceof Error ? error.message : 'Gagal menyimpan.'}`) }
  }
  return result
}
