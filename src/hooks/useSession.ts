import { useContext } from 'react'
import { SessionContext, type SessionContextValue } from '../context/session'

export function useSession(): SessionContextValue {
  const context = useContext(SessionContext)
  if (!context) {
    throw new Error('useSession harus dipakai di dalam <SessionProvider>')
  }
  return context
}
