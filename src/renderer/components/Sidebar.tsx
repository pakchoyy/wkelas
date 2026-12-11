import { useEffect, useId, useState } from 'react'
import { useLogout } from './useLogout'
import { isOwnerEmail } from '../../shared/cloud-access'
import { useAuthStore } from '../stores/authStore'
import { NavLink, useLocation, useNavigate } from 'react-router-dom'
import { AlertTriangle, BarChart3, BookMarked, Star, TrendingUp, ShieldCheck, BookOpen, Calendar, CalendarDays, CalendarRange, CheckSquare, ChevronDown, ClipboardCheck, ClipboardList, Files, FolderOpen, HeartHandshake, Info, Sparkles, LayoutDashboard, LogOut, NotebookPen, ScrollText, Settings, Target, Users } from 'lucide-react'

type MenuItem = { to: string; icon: typeof Users; label: string; unggulan?: boolean }
const groups: { label: string; icon: typeof Users; children: MenuItem[] }[] = [
  { label: 'Siswa', icon: Users, children: [
    { to: '/siswa/data-siswa', icon: Users, label: 'Data Siswa' },
    { to: '/siswa/presensi', icon: ClipboardCheck, label: 'Presensi' },
    { to: '/siswa/penilaian', icon: ScrollText, label: 'Penilaian' },
    { to: '/siswa/katrol', icon: TrendingUp, label: 'Katrol nilai' },
    { to: '/siswa/rapor', icon: BookMarked, label: 'e-Rapor', unggulan: true },
    { to: '/siswa/perilaku', icon: AlertTriangle, label: 'Catatan Perilaku' },
  ] },
  { label: 'Aktivitas Mengajar', icon: BookOpen, children: [
    { to: '/aktivitas/mapel', icon: BookOpen, label: 'Mata Pelajaran' },
    { to: '/aktivitas/jadwal', icon: Calendar, label: 'Jadwal' },
    { to: '/aktivitas/rencana', icon: NotebookPen, label: 'Rencana Mengajar' },
    { to: '/aktivitas/jurnal', icon: ClipboardList, label: 'Jurnal Harian' },
  ] },
  { label: 'Referensi Mengajar', icon: FolderOpen, children: [
    { to: '/aktivitas/kalender', icon: CalendarDays, label: 'Kalender Akademik' },
    { to: '/aktivitas/prota-prosem', icon: CalendarRange, label: 'Prota & Prosem' },
    { to: '/aktivitas/tujuan-pembelajaran', icon: Target, label: 'Tujuan Pembelajaran' },
    { to: '/perangkat-ajar', icon: Files, label: 'Perangkat Ajar' },
  ] },
  { label: 'Lainnya', icon: CheckSquare, children: [
    { to: '/aktivitas/todo', icon: CheckSquare, label: 'Tugas Saya' },
  ] },
]

const standaloneItems = [
  { to: '/laporan', icon: BarChart3, label: 'Laporan' },
  { to: '/pengaturan', icon: Settings, label: 'Pengaturan' },
  { to: '/bantuan', icon: HeartHandshake, label: 'Bantuan & Saran' },
  { to: '/tentang', icon: Info, label: 'Tentang & Aplikasi Lain' },
]

// Nama halaman untuk header di HP (dipakai saat halaman dibuka lewat Menu).
export function pageTitle(path: string): string | null {
  for (const g of groups) for (const c of g.children) if (path === c.to || path.startsWith(c.to + '/')) return c.label
  for (const it of standaloneItems) if (path === it.to || path.startsWith(it.to + '/')) return it.label
  return null
}

const linkClass = ({ isActive }: { isActive: boolean }) => `flex min-h-11 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold transition-colors [&>svg]:shrink-0 ${isActive ? 'bg-[var(--accent-soft)] text-[var(--accent)] ring-1 ring-inset ring-teal-200' : 'text-slate-600 hover:bg-slate-100'}`

export default function Sidebar({onNavigate}: {onNavigate?: () => void}) {
  const menuId = useId()
  const location = useLocation()
  const activeGroup = groups.find((group) => group.children.some((item) => location.pathname === item.to))?.label
  const [opened, setOpened] = useState<string[]>(activeGroup ? [activeGroup] : ['Siswa'])
  useEffect(() => { if (activeGroup) setOpened(current => current.includes(activeGroup) ? current : [...current,activeGroup]) },[location.pathname,activeGroup])
  const isOpen = (label: string) => opened.includes(label)
  const navigate = useNavigate()
  const loggedIn = useAuthStore((s) => s.mode === 'login' && !!s.user?.email)
  const pro = useAuthStore((s) => s.plan === 'pro')
  const email = useAuthStore((s) => s.mode === 'login' ? s.user?.email : null)
  const { start: startLogout, leaving, dialog: logoutDialog } = useLogout(onNavigate)
  const toggle = (label: string) => setOpened((current) => current.includes(label) ? current.filter((item) => item !== label) : [...current, label])

  return <aside className="min-h-0 w-full flex-1 overflow-y-auto overscroll-contain border-r bg-white [scrollbar-width:thin]" style={{ borderColor: 'var(--border)' }}><nav aria-label="Menu utama" className="space-y-1 p-3">
    <NavLink onClick={onNavigate} to="/" end className={linkClass}><LayoutDashboard size={18}/>Dashboard</NavLink>
    {groups.map((group, index) => { const open = isOpen(group.label); const active = activeGroup === group.label; return <div key={group.label} className="pt-1"><button aria-expanded={open} aria-controls={`${menuId}-${index}`} onClick={() => toggle(group.label)} className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-bold transition ${active ? 'text-teal-700' : 'text-slate-700 hover:bg-slate-100'}`}><group.icon size={18}/><span className="min-w-0 flex-1 truncate whitespace-nowrap text-left">{group.label}</span>{!open && group.children.some(c => c.unggulan) && <Star size={13} fill="currentColor" aria-label="Berisi fitur unggulan" className="text-amber-500"/>}<ChevronDown size={16} className={`transition-transform ${open ? 'rotate-180' : ''}`}/></button>{open && <div id={`${menuId}-${index}`} className="ml-4 mt-1 space-y-1 border-l border-slate-200 pl-2">{group.children.map((item) => <NavLink onClick={onNavigate} key={item.to} to={item.to} className={linkClass}><item.icon size={17}/><span className="flex-1">{item.label}</span>{item.unggulan && <span className="menu-star" title="Fitur unggulan"><Star size={14} fill="currentColor" aria-hidden="true"/><span className="sr-only">Fitur unggulan</span></span>}</NavLink>)}</div>}</div> })}
    <div className="mt-2 space-y-1 border-t border-slate-100 pt-2">{standaloneItems.map((item) => <NavLink onClick={onNavigate} key={item.to} to={item.to} className={linkClass}><item.icon size={18}/>{item.label}</NavLink>)}{isOwnerEmail(email) && <NavLink onClick={onNavigate} to="/admin" className={linkClass}><ShieldCheck size={18}/>Panel admin</NavLink>}{loggedIn && <NavLink onClick={onNavigate} to="/aktivasi" className={linkClass}><Sparkles size={18}/>{pro ? 'Pro Aktif' : 'Aktivasi Pro'}</NavLink>}{loggedIn && <button type="button" onClick={startLogout} disabled={leaving} className="flex min-h-11 w-full items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-semibold text-red-700 transition-colors hover:bg-red-50 disabled:opacity-50"><LogOut size={18}/>{leaving ? 'Keluar…' : 'Keluar'}</button>}</div>
  </nav>
    {logoutDialog}
  </aside>
}
