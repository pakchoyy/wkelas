import { db } from '../../lib/db'
import { studentTemplateHeaders } from '../../shared/student-template'
import { importStudentRows } from '../../lib/student-import'
import type { SiswaFieldDefinition } from '../../shared/types'

async function getXLSX(): Promise<typeof import('xlsx')> {
  return await import('xlsx')
}

export function parseCSV(text: string): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let field = ''
  let inQuotes = false

  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"'
          i++
        } else {
          inQuotes = false
        }
      } else {
        field += c
      }
    } else if (c === '"') {
      inQuotes = true
    } else if (c === ',') {
      row.push(field)
      field = ''
    } else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++
      row.push(field)
      field = ''
      if (row.some((f) => f.trim() !== '')) rows.push(row)
      row = []
    } else {
      field += c
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field)
    if (row.some((f) => f.trim() !== '')) rows.push(row)
  }
  return rows
}

function cellToString(value: unknown): string {
  if (value === null || value === undefined) return ''
  if (value instanceof Date) return value.toISOString().split('T')[0]
  return String(value).trim()
}

// Isi lembar: baris berupa larik (judul bebas) atau objek (nama kunci jadi judul kolom).
export type LembarExcel = { nama: string; isi: unknown[][] | Record<string, unknown>[]; lebar?: number[] }
export async function unduhExcel(namaBerkas: string, lembar: LembarExcel[]): Promise<void> {
  const XLSX = await getXLSX()
  const wb = XLSX.utils.book_new()
  for (const { nama, isi, lebar } of lembar) {
    const ws = Array.isArray(isi[0]) ? XLSX.utils.aoa_to_sheet(isi as unknown[][]) : XLSX.utils.json_to_sheet(isi as Record<string, unknown>[])
    if (lebar) ws['!cols'] = lebar.map(wch => ({ wch }))
    XLSX.utils.book_append_sheet(wb, ws, nama.slice(0, 31))
  }
  XLSX.writeFile(wb, namaBerkas)
}

export async function downloadTemplate(fields: SiswaFieldDefinition[]): Promise<void> {
  const header = studentTemplateHeaders(fields)
  await unduhExcel('template-import-siswa.xlsx', [
    { nama: 'Siswa', isi: [header], lebar: [22, 12, 6, 10, ...header.slice(4).map(() => 20)] },
    { nama: 'Petunjuk', isi: [['Petunjuk'],['Isi siswa pada sheet Siswa. NIS sebaiknya disimpan sebagai teks agar nol awal tetap ada.'],['JK: L atau P. Tanggal: YYYY-MM-DD. Baris dengan NIS yang sudah ada akan dilewati.']] },
  ])
}

export interface ImportResult {
  ok: number
  dilewati?: number
  gagal: number
  total: number
  pesan: string[]
}

function rowToStrings(row: unknown[]): string[] {
  return row.map(cellToString)
}

export async function importRows(rows: string[][], fields: SiswaFieldDefinition[], kelasId: number): Promise<ImportResult> {
  return importStudentRows(db, rows, fields, kelasId)
}

// Batas ukuran: file besar atau rusak tidak membekukan HP.
const MAX_IMPORT_BYTES = 2 * 1024 * 1024
function assertImportSize(size: number) {
  if (size > MAX_IMPORT_BYTES) throw new Error('File terlalu besar. Maksimal 2 MB untuk impor.')
}

// Satu pintu untuk semua impor Excel: cek ukuran, lalu baca lembar pertama.
export async function bacaExcel(file: File) {
  assertImportSize(file.size)
  const XLSX = await getXLSX()
  const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' })
  return { XLSX, sheet: workbook.Sheets[workbook.SheetNames[0]] }
}
export const pesanGagalBaca = (e: unknown) => e instanceof Error && e.message.startsWith('File terlalu besar') ? e.message : 'File tidak bisa dibaca. Pakai file Excel (.xlsx).'

export async function readStudentFile(file: File): Promise<string[][]> {
  const extension = file.name.split('.').pop()?.toLowerCase()
  if (extension === 'csv') { assertImportSize(file.size); return parseCSV(await file.text()) }
  if (!['xlsx','xls'].includes(extension || '')) throw new Error('Gunakan file Excel atau CSV.')
  const { XLSX, sheet } = await bacaExcel(file)
  return XLSX.utils.sheet_to_json<unknown[]>(sheet,{header:1,defval:'',raw:false}).map(rowToStrings)
}
