// Pengingat pergantian jam pelajaran: dari jadwal hari ini dibentuk blok per mapel
// (JP berurutan dengan mapel sama digabung), lalu satu notifikasi di awal tiap blok dan istirahat.

// jam_ke = nomor baris jadwal (termasuk baris istirahat); jp = nomor JP yang tampil ke guru.
export type BellSlot = { jam_ke: number; jp?: number; mulai: string; selesai: string; nama: string; istirahat?: boolean }
export type BellBlock = { key: string; jpFrom: number; jpTo: number; rowTo: number; mulai: string; selesai: string; nama: string; istirahat: boolean }

const toMin = (hhmm: string) => { const m = /^(\d{1,2})[:.](\d{2})/.exec(hhmm); return m ? Number(m[1]) * 60 + Number(m[2]) : NaN }

export function lessonBlocks(slots: BellSlot[]): BellBlock[] {
  const sorted = slots.filter(s => Number.isFinite(toMin(s.mulai)) && s.nama.trim()).sort((a, b) => a.jam_ke - b.jam_ke)
  const blocks: BellBlock[] = []
  for (const s of sorted) {
    const last = blocks[blocks.length - 1]
    const isBreak = !!s.istirahat
    const jp = s.jp ?? s.jam_ke
    if (last && last.nama === s.nama && last.istirahat === isBreak && last.rowTo === s.jam_ke - 1 && last.selesai === s.mulai) {
      last.jpTo = jp; last.rowTo = s.jam_ke; last.selesai = s.selesai
    } else {
      blocks.push({ key: `${s.jam_ke}-${s.mulai}`, jpFrom: jp, jpTo: jp, rowTo: s.jam_ke, mulai: s.mulai, selesai: s.selesai, nama: s.nama, istirahat: isBreak })
    }
  }
  return blocks
}

// Blok yang baru dimulai pada menit ini (toleransi beberapa menit agar tidak terlewat saat browser menunda timer).
export function dueBlock(blocks: BellBlock[], nowMinutes: number, graceMinutes = 3): BellBlock | null {
  return blocks.find(b => { const start = toMin(b.mulai); return nowMinutes >= start && nowMinutes - start <= graceMinutes }) || null
}

export function nextBlock(blocks: BellBlock[], nowMinutes: number): BellBlock | null {
  return blocks.find(b => toMin(b.mulai) > nowMinutes) || null
}

const dot = (t: string) => t.replace(':', '.')

export function bellMessage(block: BellBlock, next: BellBlock | null): { title: string; body: string } {
  const jp = block.jpFrom === block.jpTo ? `JP ${block.jpFrom}` : `JP ${block.jpFrom}–${block.jpTo}`
  const title = block.istirahat ? `Waktunya ${block.nama.toLowerCase()}` : `${jp}: ${block.nama}`
  const after = next ? ` Selanjutnya ${next.istirahat ? next.nama.toLowerCase() : next.nama} pukul ${dot(next.mulai)}.` : ' Ini jam terakhir hari ini.'
  return { title, body: `${dot(block.mulai)}–${dot(block.selesai)}.${after}` }
}
