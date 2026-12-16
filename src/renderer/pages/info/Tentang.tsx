import { whatsappDisplay, whatsappUrl } from '../../../shared/contact'
import { BookOpenCheck, ExternalLink, MessageCircle, Music2, Users } from 'lucide-react'
import { APP_UPDATED_AT, APP_VERSION } from '../../../shared/app-info'

const FITUR = ['Presensi harian, rekap semester & Auto Hadir', 'Penilaian, katrol nilai rapor, catatan perilaku & rekap nilai', 'Prota, Prosem & minggu efektif otomatis', 'Bank Tujuan Pembelajaran kelas 1–12 untuk e-Rapor', 'Jadwal, Rencana Mengajar & Jurnal Harian', 'Kalender Akademik (otomatis Jatim 2026/2027)', 'Laporan siap cetak & cadangan data .bgy']

export default function Tentang() {
  return <div className="mx-auto max-w-6xl space-y-6">
    <header className="overflow-hidden rounded-2xl bg-gradient-to-br from-teal-800 via-teal-900 to-slate-800 p-6 text-white sm:p-8">
      <h1 className="mt-1 text-3xl font-black tracking-tight">Wali kelas</h1>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-teal-50">Teman kerja wali kelas SD, SMP, dan SMA: absensi, nilai, dan perangkat mengajar beres dalam satu aplikasi. Data tersimpan aman di perangkat ini dan bisa dicadangkan sebagai file .bgy.</p>
      <p className="mt-3 inline-block rounded-full bg-white/15 px-3 py-1 text-xs font-bold">Versi {APP_VERSION} · diperbarui {APP_UPDATED_AT}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-white/15 pt-4">
        <span className="text-sm font-bold text-teal-100">Dibuat oleh Pak Choy</span>
        <a href="https://www.tiktok.com/@pak.choyy" target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white/15 px-3 py-2 text-xs font-bold text-white hover:bg-white/25"><Music2 size={15}/>TikTok @pak.choyy</a>
        <a href={whatsappUrl()} target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white/15 px-3 py-2 text-xs font-bold text-white hover:bg-white/25"><MessageCircle size={15}/>WA {whatsappDisplay()}</a>
        <a href="https://chat.whatsapp.com/CK7joLk242kJxZeXu9GBPu" target="_blank" rel="noreferrer" className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-white/15 px-3 py-2 text-xs font-bold text-white hover:bg-white/25"><Users size={15}/>Grup diskusi Wali Kelas<ExternalLink size={13}/></a>
      </div>
    </header>

    <section aria-label="Fitur yang tersedia di BGY Wali Kelas" className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <h2 className="flex items-center gap-2 text-lg font-extrabold text-slate-800"><BookOpenCheck size={20} className="text-teal-700"/>Fitur yang tersedia di BGY Wali Kelas</h2>
      <ul className="mt-3 grid gap-2 sm:grid-cols-2">
        {FITUR.map((fitur) => <li key={fitur} className="flex items-start gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-700"><span aria-hidden="true" className="mt-1.5 size-2 shrink-0 rounded-full bg-teal-500"/>{fitur}</li>)}
      </ul>
    </section>

  </div>
}
