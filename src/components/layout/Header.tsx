import { LogOut, PanelLeftClose, PanelLeftOpen, ShieldCheck } from 'lucide-react'
import { useAppDispatch, useAppSelector } from '../../store/hooks'
import {
  clearCredentials,
  selectCurrentUser,
} from '../../features/auth/authSlice'
import { useSession } from '../../hooks/useSession'
import { roleLabel } from '../../utils/roles'
import { Badge } from '../ui/Badge'

export function Header({
  onMenuClick,
  sidebarCollapsed,
}: {
  onMenuClick: () => void
  sidebarCollapsed: boolean
}) {
  const dispatch = useAppDispatch()
  const user = useAppSelector(selectCurrentUser)
  const { role } = useSession()

  const initials = (user?.full_name ?? user?.email ?? '?')
    .split(' ')
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase()

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6">
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={onMenuClick}
          className="inline-flex items-center gap-1.5 rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          aria-label={
            sidebarCollapsed ? 'Tampilkan sidebar' : 'Sembunyikan sidebar'
          }
          aria-expanded={!sidebarCollapsed}
          title={
            sidebarCollapsed ? 'Tampilkan sidebar' : 'Sembunyikan sidebar'
          }
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen className="size-5" />
          ) : (
            <PanelLeftClose className="size-5" />
          )}
        </button>
        <div className="hidden items-center gap-2 text-xs text-slate-400 sm:flex">
          <ShieldCheck className="size-4 text-emerald-500" />
          Sesi terautentikasi
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden text-right sm:block">
          <p className="text-sm font-medium text-slate-800">
            {user?.full_name ?? user?.email ?? 'Pengguna'}
          </p>
          <div className="mt-0.5 flex justify-end">
            <Badge tone={role === 'SUPER_ADMIN' ? 'brand' : 'success'}>
              {roleLabel(role)}
            </Badge>
          </div>
        </div>

        <div className="flex size-9 items-center justify-center rounded-full bg-brand-100 text-xs font-semibold text-brand-700">
          {initials}
        </div>

        <button
          type="button"
          onClick={() => {
            dispatch(clearCredentials())
            // Muat ulang penuh agar seluruh cache RTK Query ikut dibersihkan.
            window.location.assign('/signin')
          }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
        >
          <LogOut className="size-3.5" />
          <span className="hidden sm:inline">Keluar</span>
        </button>
      </div>
    </header>
  )
}
