import { db } from './db'
import { resolveScheduleTime } from '../shared/schedule'
import { schoolDayStatus } from '../shared/school-day'
import { todayISO } from '../shared/utils'
import { bellMessage, dueBlock, lessonBlocks, nextBlock, type BellBlock, type BellSlot } from '../shared/lesson-bell'

// Pengingat pergantian jam pelajaran. Tanpa server: berjalan selama aplikasi terbuka
// (termasuk di latar belakang). Pilihan disimpan per perangkat.
const PREF = 'bgy-lesson-bell'
const LAST = 'bgy-lesson-bell-last'
export const BELL_EVENT = 'bgy-lesson-bell'

export const bellNotifySupported = () => typeof window !== 'undefined' && 'Notification' in window && 'serviceWorker' in navigator
export function bellEnabled() { try { return localStorage.getItem(PREF) === 'on' } catch { return false } }

export async function enableBell(): Promise<'on' | 'on-no-notification'> {
  try { localStorage.setItem(PREF, 'on') } catch { /* mode privat */ }
  if (bellNotifySupported() && Notification.permission !== 'granted') {
    try { if (await Notification.requestPermission() !== 'granted') return 'on-no-notification' } catch { return 'on-no-notification' }
  }
  return bellNotifySupported() && Notification.permission === 'granted' ? 'on' : 'on-no-notification'
}
export function disableBell() { try { localStorage.removeItem(PREF) } catch { /* abaikan */ } }

// Blok pelajaran hari ini untuk kelas aktif; kosong bila hari libur atau jadwal belum diisi.
export async function todayBlocks(kelasId: number, now = new Date()): Promise<BellBlock[]> {
  const hari = now.getDay()
  const today = todayISO(now)
  const [rows, cfgRow, presensiRow, events, mapel] = await Promise.all([
    db.jadwal.where('kelas_id').equals(kelasId).toArray(),
    db.pengaturan.get(`jadwal_${kelasId}`),
    db.pengaturan.get(`presensi_${kelasId}`),
    db.kalender_akademik.where('kelas_id').equals(kelasId).toArray(),
    db.mata_pelajaran.where('kelas_id').equals(kelasId).toArray(),
  ])
  let cfg: Record<string, any> = {}, pres: Record<string, any> = {}
  try { cfg = cfgRow?.value ? JSON.parse(cfgRow.value) : {} } catch { /* bawaan */ }
  try { pres = presensiRow?.value ? JSON.parse(presensiRow.value) : {} } catch { /* bawaan */ }
  if (!schoolDayStatus(today, pres.hariSekolah === 6 ? 6 : 5, events as any).active) return []
  const waktuJam = cfg.waktuJam || {}, menitJP = Number(cfg.menitJP) || 40
  const istirahat: number[] = Array.isArray(cfg.istirahat) ? cfg.istirahat : []
  const todays = rows.filter(r => r.hari === hari)
  if (!todays.length) return []
  const names = new Map(mapel.map(m => [m.id, m.nama]))
  const slots: BellSlot[] = todays.map(r => {
    const t = resolveScheduleTime(r.jam_ke, waktuJam, todays, menitJP, istirahat)
    // Nomor JP seperti di halaman Jadwal: baris istirahat tidak dihitung.
    return { jam_ke: r.jam_ke, jp: r.jam_ke - istirahat.filter(row => row < r.jam_ke).length, mulai: t.mulai, selesai: t.selesai, nama: (r.mata_pelajaran_id && names.get(r.mata_pelajaran_id)) || r.nama_mapel_custom || '' }
  })
  // Istirahat hanya di antara jam pelajaran hari itu.
  const first = Math.min(...todays.map(r => r.jam_ke)), last = Math.max(...todays.map(r => r.jam_ke))
  for (const jam of istirahat) if (jam > first && jam < last) {
    const t = resolveScheduleTime(jam, waktuJam, [], menitJP, istirahat)
    slots.push({ jam_ke: jam, mulai: t.mulai, selesai: t.selesai, nama: 'Istirahat', istirahat: true })
  }
  return lessonBlocks(slots)
}

// Dipanggil berkala: kirim satu pengingat untuk blok yang baru dimulai.
export async function checkBell(kelasId: number, now = new Date()) {
  if (!bellEnabled()) return
  const blocks = await todayBlocks(kelasId, now)
  const minutes = now.getHours() * 60 + now.getMinutes()
  const block = dueBlock(blocks, minutes)
  if (!block) return
  const key = `${todayISO(now)}|${kelasId}|${block.key}`
  try { if (localStorage.getItem(LAST) === key) return; localStorage.setItem(LAST, key) } catch { return }
  const msg = bellMessage(block, nextBlock(blocks, minutes))
  window.dispatchEvent(new CustomEvent(BELL_EVENT, { detail: msg }))
  try { navigator.vibrate?.([200, 100, 200]) } catch { /* tidak didukung */ }
  if (bellNotifySupported() && Notification.permission === 'granted') {
    try {
      const reg = await navigator.serviceWorker.ready
      await reg.showNotification(msg.title, { body: msg.body, tag: 'bgy-jam', icon: '/icons/icon-192.png?v=biru', badge: '/icons/icon-192.png?v=biru', data: { url: '/#/aktivitas/jurnal' } })
    } catch { /* pengingat di layar tetap tampil */ }
  }
}
