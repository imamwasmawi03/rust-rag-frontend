import { Navigate, Outlet, useLocation } from 'react-router'
import { useAppDispatch } from './store/hooks'
import { clearCredentials } from './features/auth/authSlice'
import { useSession } from './hooks/useSession'
import { FullPageLoader } from './components/ui/Spinner'
import { Button } from './components/ui/Button'
import { ShieldAlert } from 'lucide-react'

/**
 * Guard login + role. Semua route RAG di backend dilindungi
 * `role_guard([OWNER, SUPER_ADMIN])`, sehingga role lain diberi layar 403.
 */
export default function Guard({ requireManage = true }: { requireManage?: boolean }) {
  const location = useLocation()
  const dispatch = useAppDispatch()
  const { isInitialized, isAuthenticated, canManageRag, user } = useSession()

  if (!isInitialized) return <FullPageLoader />

  if (!isAuthenticated) {
    return <Navigate to="/signin" replace state={{ from: location }} />
  }

  if (requireManage && !canManageRag) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="w-full max-w-md rounded-xl border border-amber-200 bg-white p-6 text-center shadow-sm">
          <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-amber-50 text-amber-500">
            <ShieldAlert className="size-6" />
          </div>
          <h1 className="mt-3 text-base font-semibold text-slate-900">
            Akses ditolak
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Akun <span className="font-medium">{user?.email}</span> tidak memiliki
            role OWNER atau SUPER_ADMIN yang dibutuhkan untuk mengelola RAG.
          </p>
          <Button
            className="mt-4"
            variant="secondary"
            onClick={() => dispatch(clearCredentials())}
          >
            Keluar
          </Button>
        </div>
      </div>
    )
  }

  return <Outlet />
}
