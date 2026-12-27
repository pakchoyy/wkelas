import { useState, type ReactNode } from 'react'
import { RefreshCw, TriangleAlert } from 'lucide-react'
import Modal from './Modal'
import { nilaiTercatat, pakaiSebagaiNilaiRapor } from '../../lib/katrol-storage'
import { bandingKatrol, kunciNilai, type JejakKatrol, type TargetKatrol } from '../../shared/katrol-rapor'
import type { RaporData } from '../../lib/rapor-storage'

type Props = { kelasId: number; rapor: RaporData | null; target: TargetKatrol[]; jejak: JejakKatrol | null; selesai: (pesan: string) => void }

// Memindahkan hasil katrol ke nilai rapor. Nilai yang diubah guru sendiri selalu ditanyakan dulu.
export function usePakaiKatrol({ kelasId, rapor, target, jejak, selesai }: Props) {
  const [busy, setBusy] = useState(false)
  const [tanya, setTanya] = useState(false)
  const beda = rapor ? bandingKatrol(target, nilaiTercatat(rapor), jejak) : null
  // Nilai manual yang sudah dipilih untuk dibiarkan tidak diingatkan lagi, kecuali hasil katrolnya berubah.
  const manualBaru = beda?.manual.filter(t => jejak?.biarkan[kunciNilai(t.siswaId, t.mapelId)] !== t.nilai) ?? []

  const terapkan = async (timpaManual: boolean) => {
    if (!rapor || !beda || busy) return
    setBusy(true)
    try {
      const tulis = timpaManual ? [...beda.aman, ...beda.manual] : beda.aman
      const biarkan = timpaManual ? [] : beda.manual
      await pakaiSebagaiNilaiRapor(kelasId, rapor.periode, { tulis, sama: beda.sama, biarkan })
      selesai(`${tulis.length ? `${tulis.length} nilai rapor diperbarui dari hasil katrol.` : 'Tidak ada nilai rapor yang diubah.'}${biarkan.length ? ` ${biarkan.length} nilai yang diubah manual dibiarkan.` : ''}`)
    } catch { selesai('Nilai rapor belum semua tersimpan. Coba tekan lagi.') }
    finally { setBusy(false); setTanya(false) }
  }
  const jalankan = () => { if (beda?.manual.length) setTanya(true); else void terapkan(false) }

  const tombol = 'min-h-11 rounded-xl px-4 text-sm font-bold disabled:opacity-50'
  const dialog: ReactNode = tanya && beda ? <Modal title="Ada nilai yang diubah manual" onClose={() => setTanya(false)} footer={<>
    <button type="button" disabled={busy} onClick={() => void terapkan(true)} className={`${tombol} border border-slate-200 text-slate-700`}>Ganti semua</button>
    <button type="button" disabled={busy} onClick={() => void terapkan(false)} className={`${tombol} bg-teal-700 text-white hover:bg-teal-800`}>Biarkan yang manual</button>
  </>}>
    <p className="text-sm text-slate-700"><strong>{beda.manual.length} nilai</strong> di e-Rapor diubah manual, dikunci, atau dikembalikan ke hitungan, dan berbeda dengan hasil katrol. Mau dibiarkan atau ikut diganti?</p>
    {beda.aman.length > 0 && <p className="mt-2 text-sm text-slate-600">{beda.aman.length} nilai lain tetap diperbarui.</p>}
  </Modal> : null

  const jumlah = jejak && beda ? beda.aman.length + manualBaru.length : 0
  const pengingat: ReactNode = jumlah > 0 ? <div role="status" className="flex flex-wrap items-center gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-3.5">
    <TriangleAlert size={20} aria-hidden="true" className="shrink-0 text-amber-700"/>
    <div className="min-w-0 flex-1 basis-48 text-sm text-amber-900"><p className="font-bold">{jumlah} nilai rapor belum sama dengan hasil katrol.</p>{manualBaru.length > 0 && <p>{manualBaru.length} di antaranya diubah manual.</p>}</div>
    <button type="button" disabled={busy} onClick={jalankan} className={`${tombol} inline-flex items-center gap-1.5 bg-teal-700 text-white hover:bg-teal-800`}><RefreshCw size={15}/>Perbarui</button>
  </div> : null
  return { busy, siap: !!beda, jalankan, dialog, pengingat }
}
