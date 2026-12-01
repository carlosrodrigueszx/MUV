import { createContext, useContext } from 'react'
import { useLocation } from 'react-router-dom'
import type { Session as Account } from './moduleSession'
import { portalDestination } from './portals'

export type Session =
  | { status: 'checking' | 'anonymous' | 'expired' }
  | { status: 'authenticated'; account: Account }
  | { status: 'unavailable'; lastAccount?: Account }

export const SessionContext = createContext<{
  session: Session
  check: () => Promise<Session>
  login: (email: string, senha: string) => Promise<Session>
  logout: () => Promise<void>
} | null>(null)

export function useSession() {
  const value = useContext(SessionContext)
  if (!value) throw new Error('Contexto de autenticação ausente')
  return value
}


export function useGuestActions() {
  const { session } = useSession()
  return session.status === 'anonymous' || session.status === 'expired'
}

export function usePortalHome() {
  const { session } = useSession()
  const { pathname } = useLocation()
  return session.status === 'authenticated' ? portalDestination(session.account, pathname) : '/'
}
