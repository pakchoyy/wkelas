import type { BgyDatabase } from './db'

export const BACKUP_TABLES = ['guru', 'kelas', 'siswa', 'siswa_field_definitions', 'siswa_field_values', 'presensi', 'mata_pelajaran', 'penilaian_kolom', 'nilai', 'perilaku', 'jadwal', 'kalender_akademik', 'rencana_mengajar', 'jurnal_harian', 'catatan_guru', 'todo', 'dokumen_saya', 'perangkat_ajar_cache', 'pengaturan',
  'rapor_tp', 'rapor_nilai', 'rapor_siswa', 'ekskul', 'ekskul_nilai', 'kokurikuler_kegiatan', 'kokurikuler_nilai'] as const
// Tabel e-Rapor (Dexie v3). Cadangan/cloud lama belum punya tabel ini: dianggap tidak ada, data lokal tidak dihapus.
export const OPTIONAL_TABLES: ReadonlySet<string> = new Set(['rapor_tp', 'rapor_nilai', 'rapor_siswa', 'ekskul', 'ekskul_nilai', 'kokurikuler_kegiatan', 'kokurikuler_nilai'])
export type BackupTables = Record<typeof BACKUP_TABLES[number], Record<string, any>[]>
const FORMAT = 'bgy-wali-kelas-backup'
const object = (value: unknown): value is Record<string, any> => !!value && typeof value === 'object' && !Array.isArray(value)
const invalid = () => new Error('File cadangan tidak lengkap atau rusak. Data saat ini tidak diubah.')
const required: Record<typeof BACKUP_TABLES[number], string[]> = {
  guru: ['nama'], kelas: ['nama_kelas'], siswa: ['nama'], siswa_field_definitions: ['nama_field', 'slug', 'tipe'],
  siswa_field_values: [], presensi: ['tanggal', 'status'], mata_pelajaran: ['nama'], penilaian_kolom: ['label'],
  nilai: [], perilaku: ['tanggal', 'jenis'], jadwal: [], kalender_akademik: ['tanggal_mulai', 'judul', 'jenis'],
  rencana_mengajar: ['tanggal', 'topik'], jurnal_harian: ['tanggal'], catatan_guru: ['judul'], todo: ['judul'],
  dokumen_saya: ['judul'], perangkat_ajar_cache: ['judul'], pengaturan: ['value'],
  rapor_tp: ['periode', 'kode'], rapor_nilai: ['periode'], rapor_siswa: ['periode'], ekskul: ['nama'], ekskul_nilai: ['periode'],
  kokurikuler_kegiatan: ['periode', 'nama'], kokurikuler_nilai: ['periode', 'dimensi', 'capaian'],
}
const numeric: Partial<Record<typeof BACKUP_TABLES[number], string[]>> = {
  kelas: ['guru_id'], siswa: ['kelas_id'], siswa_field_definitions: ['kelas_id'], siswa_field_values: ['siswa_id', 'field_id'],
  presensi: ['siswa_id', 'kelas_id'], mata_pelajaran: ['kelas_id'], penilaian_kolom: ['mata_pelajaran_id'],
  nilai: ['siswa_id', 'kolom_id'], perilaku: ['siswa_id'], jadwal: ['kelas_id', 'hari', 'jam_ke'], rencana_mengajar: ['kelas_id'],
  rapor_tp: ['kelas_id', 'mata_pelajaran_id'], rapor_nilai: ['kelas_id', 'siswa_id', 'mata_pelajaran_id'], rapor_siswa: ['kelas_id', 'siswa_id'],
  ekskul: ['kelas_id'], ekskul_nilai: ['kelas_id', 'siswa_id', 'ekskul_id'], kokurikuler_kegiatan: ['kelas_id'], kokurikuler_nilai: ['kelas_id', 'siswa_id', 'kegiatan_id'],
}

function decodeBytes(value: unknown): Uint8Array {
  // Old backups serialized Uint8Array as an object with numeric keys.
  let bytes: unknown[]
  if (Array.isArray(value)) bytes = value
  else if (object(value)) {
    const keys = Object.keys(value)
    if (keys.some((key, index) => key !== String(index))) throw invalid()
    bytes = keys.map(key => value[key])
  } else throw invalid()
  if (bytes.some(byte => !Number.isInteger(byte) || Number(byte) < 0 || Number(byte) > 255)) throw invalid()
  return Uint8Array.from(bytes as number[])
}

export function parseBackup(text: string): BackupTables { return parseBackupDetailed(text).tables }

export function parseBackupDetailed(text: string): { tables: BackupTables; missing: Set<string> } {
  let raw: unknown
  try { raw = JSON.parse(text) } catch { throw invalid() }
  if (!object(raw)) throw invalid()
  let source = raw
  if ('format' in raw || 'version' in raw || 'tables' in raw) {
    if (raw.format !== FORMAT || raw.version !== 1 || !object(raw.tables)) throw invalid()
    source = raw.tables
  }
  const missing = new Set<string>(BACKUP_TABLES.filter(name => OPTIONAL_TABLES.has(name) && !(name in source)))
  if (Object.keys(source).some(name => !(BACKUP_TABLES as readonly string[]).includes(name)) || BACKUP_TABLES.some(name => !missing.has(name) && !Array.isArray(source[name]))) throw invalid()
  const tables = {} as BackupTables
  let count = 0
  for (const name of BACKUP_TABLES) {
    const keys = new Set<string | number>()
    tables[name] = (missing.has(name) ? [] : source[name]).map((record: unknown) => {
      if (!object(record)) throw invalid()
      const key = name === 'pengaturan' ? record.key : record.id
      const stringKey = name === 'pengaturan' || name === 'perangkat_ajar_cache'
      if (stringKey ? typeof key !== 'string' || !key.trim() : !Number.isSafeInteger(key) || key <= 0) throw invalid()
      if (keys.has(key)) throw invalid()
      keys.add(key)
      if (required[name].some(field => typeof record[field] !== 'string')) throw invalid()
      if ((numeric[name] || []).some(field => !Number.isSafeInteger(record[field]) || record[field] <= 0)) throw invalid()
      const copy = { ...record }
      if (name === 'dokumen_saya' || name === 'perangkat_ajar_cache') {
        if (copy.file_data != null) {
          copy.file_data = decodeBytes(copy.file_data)
          if (copy.ukuran_file != null && copy.ukuran_file !== copy.file_data.length) throw invalid()
        }
      }
      count++
      return copy
    })
  }
  if (!count) throw new Error('Cadangan ini kosong. Data saat ini tidak diubah.')
  return { tables, missing }
}

// Tables whose rows may carry file bytes. Cloud sync sends only their metadata.
const FILE_TABLES = ['dokumen_saya', 'perangkat_ajar_cache'] as const

// withFiles=false: file bytes stay on this device (cloud sync never uploads personal documents).
export async function createBackupText(database: BgyDatabase, options: { withFiles?: boolean } = {}): Promise<string> {
  const withFiles = options.withFiles ?? true
  const tables = {} as BackupTables
  await database.transaction('r', database.tables, async () => {
    for (const name of BACKUP_TABLES) tables[name] = await database.table(name).toArray()
  })
  if (!withFiles) for (const name of FILE_TABLES) tables[name] = tables[name].map(({ file_data: _drop, ...rest }) => rest)
  const text = JSON.stringify({ format: FORMAT, version: 1, createdAt: new Date().toISOString(), tables }, (_key, value) => value instanceof Uint8Array ? Array.from(value) : value)
  if (withFiles) parseBackup(text)
  return text
}

// keepLocalFiles: rows restored without file bytes keep the bytes already on this device.
export async function restoreBackupText(database: BgyDatabase, text: string, confirm: (tables: BackupTables) => boolean | Promise<boolean>, options: { keepLocalFiles?: boolean } = {}): Promise<boolean> {
  const { tables, missing } = parseBackupDetailed(text)
  if (!await confirm(tables)) return false
  const names = BACKUP_TABLES.filter(name => !missing.has(name))
  await database.transaction('rw', database.tables, async () => {
    if (options.keepLocalFiles) {
      for (const name of FILE_TABLES) {
        const local = new Map<unknown, Uint8Array>()
        for (const row of await database.table(name).toArray()) if (row.file_data) local.set(row.id, row.file_data)
        tables[name] = tables[name].map(row => row.file_data == null && local.has(row.id) ? { ...row, file_data: local.get(row.id) } : row)
      }
    }
    for (const name of names) await database.table(name).clear()
    for (const name of names) await database.table(name).bulkAdd(tables[name])
  })
  return true
}
