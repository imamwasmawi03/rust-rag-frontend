import { createContext } from 'react'
import type { UserOutput } from '../types/dto_auth'
import type { Role } from '../utils/roles'

export interface SessionContextValue {
  user: UserOutput | null
  role: Role | null
  isAuthenticated: boolean
  isInitialized: boolean
  isOwner: boolean
  isSuperAdmin: boolean
  /** OWNER / SUPER_ADMIN: boleh mengakses seluruh route RAG. */
  canManageRag: boolean
}

export const SessionContext = createContext<SessionContextValue | null>(null)
