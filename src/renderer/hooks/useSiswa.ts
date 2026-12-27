import { useState, useEffect, useCallback } from 'react'
import type { Siswa, SiswaFieldDefinition } from '../../shared/types'

export function useSiswaList(kelasId: number) {
  const [data, setData] = useState<Siswa[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await window.electronAPI.siswa.list(kelasId)
      setData(res)
    } finally {
      setLoading(false)
    }
  }, [kelasId])

  useEffect(() => { load() }, [load])

  return { data, loading, reload: load }
}

export function useFieldDefs(kelasId: number) {
  const [data, setData] = useState<SiswaFieldDefinition[]>([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const res = await window.electronAPI.fieldDef.list(kelasId)
      setData(res)
    } finally {
      setLoading(false)
    }
  }, [kelasId])

  useEffect(() => { load() }, [load])

  return { data, loading, reload: load }
}

