import type { TpBank } from '../shared/tp-bank'

// Bank TP diunduh hanya saat dibutuhkan. Naikkan versi bila isi public/data/tp-bank.json berubah.
export const TP_BANK_VERSION = '2'
let bankCache: Promise<TpBank> | null = null
export const loadTpBank = () => (bankCache ??= fetch(`/data/tp-bank.json?v=${TP_BANK_VERSION}`).then(r => { if (!r.ok) throw new Error(); return r.json() }).catch(e => { bankCache = null; throw e }))
