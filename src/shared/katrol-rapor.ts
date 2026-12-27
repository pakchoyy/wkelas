// Katrol nilai rapor: logika sama dengan alat Katrol Nilai BGY (v26.15), tanpa DOM.
// Nilai harian, ASTS, ASAS diambil dari Penilaian; S/I/A dari Presensi; sikap & keaktifan diisi di wizard.

export type Komponen = 'harian' | 'asts' | 'asas' | 'formatif' | 'hadir' | 'sikap' | 'aktif'
export const KOMPONEN: [Komponen, string][] = [['harian', 'Sumatif harian'], ['asts', 'ASTS'], ['asas', 'ASAS'], ['formatif', 'Formatif'], ['hadir', 'Kehadiran'], ['sikap', 'Sikap'], ['aktif', 'Keaktifan']]
export type Metode = 'minmax' | 'tambah' | 'kktp' | 'akar'
export type ModeKatrol = 'A' | 'B' | 'C'

export type KatrolCfg = {
  pakai: Record<Komponen, boolean>
  bobotPersen: Record<Komponen, number>
  normal: boolean            // nilai kosong: bobotnya dibagi ke nilai lain
  mode: ModeKatrol           // A tanpa katrol, B katrol ASTS/ASAS, C katrol nilai rapor
  metode: Metode
  hmin: number; hmax: number; poin: number; jagaTurun: boolean
  kktp: number
  predikat: { A: number; B: number; C: number }
  hadirMode: 'pertemuan' | 'poin'; pertemuan: number; pS: number; pI: number; pA: number
  sikap: { A: number; B: number; C: number; D: number }
  lvl: { 1: number; 2: number; 3: number; 4: number }
  desimal: 0 | 1
  rankMode: 'sama' | 'urut'
  // Pengaturan khusus per mapel (kosong = ikut pengaturan umum).
  perMapel?: Record<string, { kktp?: number | null; hmin?: number | null; hmax?: number | null }>
}

export const DEFAULT_CFG: KatrolCfg = {
  pakai: { harian: true, asts: true, asas: true, formatif: false, hadir: true, sikap: true, aktif: true },
  bobotPersen: { harian: 40, asts: 20, asas: 20, formatif: 0, hadir: 5, sikap: 5, aktif: 10 },
  normal: true, mode: 'C', metode: 'minmax', hmin: 75, hmax: 95, poin: 5, jagaTurun: true,
  kktp: 75, predikat: { A: 90, B: 80, C: 70 },
  hadirMode: 'pertemuan', pertemuan: 0, pS: 1, pI: 2, pA: 5,
  sikap: { A: 90, B: 85, C: 80, D: 70 }, lvl: { 1: 70, 2: 80, 3: 90, 4: 100 },
  desimal: 0, rankMode: 'sama',
}

export const angka = (v: unknown): number | null => {
  if (v == null || v === '') return null
  const n = typeof v === 'number' ? v : parseFloat(String(v).trim().replace(',', '.'))
  return Number.isFinite(n) ? n : null
}
export const bulat = (x: number, d = 0) => { const p = 10 ** d; return Math.round((x + 1e-9) * p) / p }
export const rata = (arr: unknown[]) => { const a = arr.map(angka).filter((x): x is number => x !== null); return a.length ? a.reduce((s, x) => s + x, 0) / a.length : null }

export function bobotAktif(cfg: KatrolCfg): Partial<Record<Komponen, number>> {
  const b: Partial<Record<Komponen, number>> = {}
  for (const [k] of KOMPONEN) if (cfg.pakai[k] && cfg.bobotPersen[k] > 0) b[k] = cfg.bobotPersen[k]
  return b
}
export const totalBobot = (cfg: KatrolCfg) => Object.values(bobotAktif(cfg)).reduce((a, b) => a + (b || 0), 0)

// Sesuaikan bobot yang dipakai jadi total 100 (sisa pembulatan ke komponen terbesar).
export function bulatkanBobot(cfg: KatrolCfg): KatrolCfg {
  const ks = KOMPONEN.map(([k]) => k).filter(k => cfg.pakai[k] && cfg.bobotPersen[k] > 0)
  if (!ks.length) return cfg
  const tot = ks.reduce((a, k) => a + cfg.bobotPersen[k], 0)
  const baru = ks.map(k => Math.floor(cfg.bobotPersen[k] / tot * 100))
  let sisa = 100 - baru.reduce((a, b) => a + b, 0)
  const urut = ks.map((_, i) => i).sort((a, b) => baru[b] - baru[a])
  for (let n = 0; sisa > 0; n++, sisa--) baru[urut[n % urut.length]]++
  const bobotPersen = { ...cfg.bobotPersen }
  ks.forEach((k, i) => { bobotPersen[k] = baru[i] })
  return { ...cfg, bobotPersen }
}

// S/I/A kosong semua → kehadiran kosong. Mode pertemuan: (P-(S+I+A))/P×100; mode poin: 100 dikurangi poin.
export function nilaiHadir(s: unknown, i: unknown, a: unknown, cfg: KatrolCfg): number | null {
  if ([s, i, a].every(x => x === null || x === undefined)) return null
  const S = angka(s) || 0, I = angka(i) || 0, A = angka(a) || 0
  const v = cfg.hadirMode === 'pertemuan' && cfg.pertemuan > 0 ? (cfg.pertemuan - (S + I + A)) / cfg.pertemuan * 100 : 100 - S * cfg.pS - I * cfg.pI - A * cfg.pA
  return Math.max(0, Math.min(100, v))
}

// Huruf A–D lewat tabel sikap; 1–4 lewat tabel tingkat; angka di atas 4 dianggap nilai 0–100.
export function petakan(v: unknown, cfg: KatrolCfg): number | null {
  if (v == null || String(v).trim() === '') return null
  const n = angka(v)
  if (n !== null) { if (n > 4) return Math.min(100, n); const l = Math.max(1, Math.min(4, Math.round(n))) as 1 | 2 | 3 | 4; return cfg.lvl[l] }
  const h = String(v).trim().toUpperCase().charAt(0) as 'A' | 'B' | 'C' | 'D'
  return cfg.sikap[h] ?? null
}

export type Nilai = Partial<Record<Komponen, number | null>>
export function gabungan(vals: Nilai, cfg: KatrolCfg): number | null {
  const bobot = bobotAktif(cfg)
  let jml = 0, bagi = 0
  for (const k of Object.keys(bobot) as Komponen[]) {
    const w = bobot[k]!, v = vals[k]
    if (v === null || v === undefined) { if (!cfg.normal) bagi += w; continue }
    jml += v * w; bagi += w
  }
  if (!cfg.normal) bagi = 100
  if (!bagi) return null
  return (Object.keys(bobot) as Komponen[]).some(k => vals[k] !== null && vals[k] !== undefined) ? jml / bagi : null
}

export function katrol(list: (number | null)[], cfg: Pick<KatrolCfg, 'metode' | 'hmin' | 'hmax' | 'poin' | 'kktp' | 'jagaTurun'>, aktif = true) {
  const ada = list.filter((x): x is number => x !== null)
  if (!ada.length) return { out: list.map(() => null as number | null), amin: null as number | null, amax: null as number | null }
  const amin = Math.min(...ada), amax = Math.max(...ada)
  const hmin = Math.min(cfg.hmin, cfg.hmax), hmax = Math.max(cfg.hmin, cfg.hmax)
  const out = list.map(x => {
    if (x === null) return null
    if (!aktif) return x
    let f: number
    if (cfg.metode === 'tambah') f = Math.min(100, x + (cfg.poin || 0))
    else if (cfg.metode === 'kktp') f = Math.max(x, cfg.kktp)
    else if (cfg.metode === 'akar') f = Math.min(100, Math.sqrt(Math.max(0, x)) * 10)
    else { if (amax === amin) return x; f = hmin + (x - amin) / (amax - amin) * (hmax - hmin) }
    return cfg.jagaTurun ? Math.max(x, f) : f
  })
  return { out, amin, amax }
}

export function peringkat(rows: { final: number | null; asas?: number | null; harian?: number | null }[], mode: 'sama' | 'urut') {
  const idx = rows.map((_, i) => i).filter(i => rows[i].final !== null)
  const rank: (number | null)[] = rows.map(() => null)
  if (mode === 'urut') {
    idx.sort((a, b) => (rows[b].final! - rows[a].final!) || ((rows[b].asas || 0) - (rows[a].asas || 0)) || ((rows[b].harian || 0) - (rows[a].harian || 0)) || (a - b))
    idx.forEach((i, p) => { rank[i] = p + 1 })
  } else idx.forEach(i => { rank[i] = 1 + idx.filter(j => rows[j].final! > rows[i].final!).length })
  return rank
}

export type SiswaInput = { harian: (number | null)[]; formatif: (number | null)[]; asts: number | null; asas: number | null; s: number | null; i: number | null; a: number | null; sikap: string | null; aktif: string | null }
export type BarisHasil = { mentah: Nilai; nilai: Nilai; asli: number | null; final: number | null; rank: number | null; predikat: string | null; tuntas: boolean | null }

export function predikatHuruf(n: number | null, cfg: KatrolCfg) {
  if (n === null) return null
  return n >= cfg.predikat.A ? 'A' : n >= cfg.predikat.B ? 'B' : n >= cfg.predikat.C ? 'C' : 'D'
}

// Satu mapel: hitung nilai rapor semua siswa.
export function hitungMapel(siswa: SiswaInput[], cfg: KatrolCfg) {
  const mentah: Nilai[] = siswa.map(s => ({ harian: rata(s.harian), formatif: rata(s.formatif), asts: s.asts, asas: s.asas, hadir: nilaiHadir(s.s, s.i, s.a, cfg), sikap: petakan(s.sikap, cfg), aktif: petakan(s.aktif, cfg) }))
  let vals = mentah
  if (cfg.mode === 'B') {
    const kt = katrol(mentah.map(v => v.asts ?? null), cfg), ka = katrol(mentah.map(v => v.asas ?? null), cfg)
    vals = mentah.map((v, i) => ({ ...v, asts: kt.out[i] === null ? null : bulat(kt.out[i]!, cfg.desimal), asas: ka.out[i] === null ? null : bulat(ka.out[i]!, cfg.desimal) }))
  }
  const asli = mentah.map(v => gabungan(v, cfg))
  const gab = vals.map(v => gabungan(v, cfg))
  const k = katrol(gab, cfg, cfg.mode === 'C')
  const rows: BarisHasil[] = siswa.map((_, i) => {
    const final = k.out[i] === null ? null : bulat(k.out[i]!, cfg.desimal)
    return { mentah: mentah[i], nilai: vals[i], asli: asli[i], final, rank: null, predikat: predikatHuruf(final, cfg), tuntas: final === null ? null : final >= cfg.kktp }
  })
  const rank = peringkat(rows.map((r, i) => ({ final: r.final, asas: vals[i].asas, harian: vals[i].harian })), cfg.rankMode)
  rows.forEach((r, i) => { r.rank = rank[i] })
  return { rows, amin: cfg.mode === 'C' ? k.amin : null, amax: cfg.mode === 'C' ? k.amax : null }
}

// Ringkasan per mapel untuk analisis.
export function analisis(rows: BarisHasil[]) {
  const asli = rows.map(r => r.asli).filter((x): x is number => x !== null)
  const fin = rows.map(r => r.final).filter((x): x is number => x !== null)
  const avg = (a: number[]) => a.length ? a.reduce((s, x) => s + x, 0) / a.length : null
  const tuntas = rows.filter(r => r.tuntas === true).length
  return { rataAsli: avg(asli), rataRapor: avg(fin), tertinggi: fin.length ? Math.max(...fin) : null, terendah: fin.length ? Math.min(...fin) : null, tuntas, belum: rows.filter(r => r.tuntas === false).length, persen: fin.length ? Math.round(tuntas / fin.length * 100) : null }
}

/** Pengaturan untuk satu mapel: KKTP dan rentang khusus bila diisi. */
export function cfgMapel(cfg: KatrolCfg, mapelId: number | string): KatrolCfg {
  const o = cfg.perMapel?.[String(mapelId)]
  if (!o) return cfg
  const ok = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v) && v >= 0 && v <= 100
  return { ...cfg, kktp: ok(o.kktp) ? o.kktp : cfg.kktp, hmin: ok(o.hmin) ? o.hmin : cfg.hmin, hmax: ok(o.hmax) && (!ok(o.hmin) || o.hmax >= o.hmin) ? o.hmax : cfg.hmax }
}

export const katrolKey = (kelasId: number, periode: string) => `katrol_${kelasId}_${periode}`
/** Batas tuntas tiap mapel dari pengaturan Katrol yang tersimpan; mapel tanpa pengaturan khusus ikut KKTP umum. */
export function kktpPerMapel(tersimpan: string | undefined, umum: number, mapelIds: number[]): Record<number, number> {
  let perMapel: KatrolCfg['perMapel']
  try { perMapel = JSON.parse(tersimpan || '{}')?.cfg?.perMapel } catch { /* pakai KKTP umum */ }
  const cfg = { ...DEFAULT_CFG, kktp: umum, perMapel }
  return Object.fromEntries(mapelIds.map(id => [id, cfgMapel(cfg, id).kktp]))
}
/** "75 (Matematika 90)", atau "75" bila semua mapel sama. */
export function teksKktp(umum: number, mapel: { nama: string; kktp: number }[]): string {
  const khusus = mapel.filter(m => m.kktp !== umum)
  return khusus.length ? `${umum} (${khusus.map(m => `${m.nama} ${m.kktp}`).join(', ')})` : String(umum)
}

// ---- Hasil katrol vs nilai yang sedang tercatat di e-Rapor
export type TargetKatrol = { siswaId: number; mapelId: number; nilai: number }
/** Jejak nilai yang pernah dipakai dari katrol, dan nilai manual yang sengaja dibiarkan guru. */
export type JejakKatrol = { dipakai: Record<string, number>; biarkan: Record<string, number> }
/** `manual` = angka yang diketik guru (null bila ikut hitungan), `tampil` = angka yang tercetak. */
export type NilaiTercatat = { manual: number | null; tampil: number | null; dikunci: boolean }
export const kunciNilai = (siswaId: number, mapelId: number) => `${siswaId}-${mapelId}`

/** aman: boleh langsung diperbarui. manual: diubah, dikunci, atau dikembalikan ke hitungan oleh guru, jadi perlu ditanya dulu. */
export function bandingKatrol(target: TargetKatrol[], tercatat: Map<string, NilaiTercatat>, jejak: JejakKatrol | null) {
  const aman: TargetKatrol[] = [], manual: TargetKatrol[] = [], sama: TargetKatrol[] = []
  for (const t of target) {
    const kunci = kunciNilai(t.siswaId, t.mapelId)
    const r = tercatat.get(kunci)
    if (!r) continue // mapel ini tidak ada di rapor siswa tersebut, misalnya agama lain
    if (r.tampil === t.nilai) { if (r.manual !== null) sama.push(t); continue }
    const terakhir = jejak?.dipakai[kunci]
    const pilihanGuru = r.dikunci || (r.manual === null ? terakhir !== undefined : r.manual !== terakhir)
    ;(pilihanGuru ? manual : aman).push(t)
  }
  return { aman, manual, sama }
}
