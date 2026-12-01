// Popup promo "Buat Soal" (sementara). Ubah atau matikan lewat PROMO_SOAL di bawah ini.
const LINK = 'https://www.bantuguruyuk.web.id/soal/?utm_source=wkelas&utm_medium=popup&utm_campaign=promo-soal-des26'

export const PROMO_SOAL = {
  aktif: true,
  // Waktu WIB (Asia/Jakarta, UTC+7). Di luar rentang ini popup tidak tampil, tanpa perlu deploy ulang.
  mulai: '2026-12-01T00:00:00+07:00',
  selesai: '2026-12-05T23:59:59+07:00',
  maksPerHari: 2,
  jedaJam: 3,
  tundaDetik: 4,
  varian: [
    { judul: 'Soal ujian akhir semester belum jadi?', isi: 'Buat Soal menyusun soal, kunci jawaban, dan kisi-kisi sekaligus. Tinggal unduh PDF atau Word.', tombol: 'Coba gratis', link: LINK },
    { judul: 'Bikin soal gak sampai 10 menit', isi: 'Pilih materi, atur jumlah PG, isian, dan uraian. Kunci dan kisi-kisi ikut jadi.', tombol: 'Buat soal sekarang', link: LINK },
    { judul: 'Paket PRO Buat Soal Rp27.000', isi: 'Aktif 6 bulan, 50 kali generate. Versi gratis tetap bisa dipakai 1 kali sehari.', tombol: 'Lihat paket', link: `${LINK}&v=pro` },
  ],
}

export type PromoState = { day?: string; count?: number; last?: number; clickedDay?: string; lastVariant?: number }

// Tanggal kalender di WIB, misalnya "2026-12-01".
export const wibDay = (now: number) => new Date(now + 7 * 3600_000).toISOString().slice(0, 10)

export function inWindow(now: number, cfg = PROMO_SOAL) {
  return cfg.aktif && now >= Date.parse(cfg.mulai) && now <= Date.parse(cfg.selesai)
}

export function canShow(state: PromoState, now: number, cfg = PROMO_SOAL) {
  if (!inWindow(now, cfg)) return false
  const day = wibDay(now)
  if (state.clickedDay === day) return false
  const count = state.day === day ? state.count || 0 : 0
  if (count >= cfg.maksPerHari) return false
  return !state.last || now - state.last >= cfg.jedaJam * 3600_000
}

export function markShown(state: PromoState, now: number, variant: number): PromoState {
  const day = wibDay(now)
  return { ...state, day, count: (state.day === day ? state.count || 0 : 0) + 1, last: now, lastVariant: variant }
}

// Acak, tapi tidak sama dengan yang terakhir dilihat.
export function pickVariant(last: number | undefined, total: number, rand = Math.random) {
  const options = [...Array(total).keys()].filter(i => i !== last)
  return options[Math.floor(rand() * options.length)] ?? 0
}
