import { useState, useEffect, useCallback } from 'react'
import type { Siswa, SiswaFieldDefinition } from '../../shared/types'

function useDaftar<T>(ambil: (kelasId: number) => Promise<T[]>, kelasId: number) {
  const [data, setData] = useState<T[]>([])
  const [loading, setLoading] = useState(true)
  const reload = useCallback(async () => {
    setLoading(true)
    try { setData(await ambil(kelasId)) } finally { setLoading(false) }
  }, [ambil, kelasId])
  useEffect(() => { void reload() }, [reload])
  return { data, loading, reload }
}

const ambilSiswa = (kelasId: number): Promise<Siswa[]> => window.electronAPI.siswa.list(kelasId)
const ambilKolom = (kelasId: number): Promise<SiswaFieldDefinition[]> => window.electronAPI.fieldDef.list(kelasId)
export const useSiswaList = (kelasId: number) => useDaftar(ambilSiswa, kelasId)
export const useFieldDefs = (kelasId: number) => useDaftar(ambilKolom, kelasId)
