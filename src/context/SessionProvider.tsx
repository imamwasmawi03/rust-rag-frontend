import { useMemo, type ReactNode } from 'react'
import { useAppSelector } from '../store/hooks'
import {
  selectCurrentUser,
  selectIsAuthenticated,
  selectIsAuthInitialized,
} from '../features/auth/authSlice'
import { canManageRag, isOwner, isSuperAdmin, parseRole } from '../utils/roles'
import { SessionContext, type SessionContextValue } from './session'

export function SessionProvider({ children }: { children: ReactNode }) {
  const user = useAppSelector(selectCurrentUser)
  const isAuthenticated = useAppSelector(selectIsAuthenticated)
  const isInitialized = useAppSelector(selectIsAuthInitialized)

  const value = useMemo<SessionContextValue>(() => {
    const role = parseRole(user?.role)
    return {
      user,
      role,
      isAuthenticated,
      isInitialized,
      isOwner: isOwner(role),
      isSuperAdmin: isSuperAdmin(role),
      canManageRag: canManageRag(role),
    }
  }, [user, isAuthenticated, isInitialized])

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  )
}
