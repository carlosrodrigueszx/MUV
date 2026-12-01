import { useCallback, useEffect, useRef, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { AuthError, clearCsrf, getSession, refreshCsrf, write } from './api'
import { SessionContext } from './session'
import type { Session } from './session'
import { clearPortalPreference, rememberPortal } from './portals'
import { clearRecoveryToken } from './recoveryToken'

export function SessionProvider() {
  const [session, setSession] = useState<Session>({ status: 'checking' })
  const confirmed = useRef<Session>({ status: 'checking' })
  const revision = useRef(0)
  const { pathname } = useLocation()

  const update = useCallback((next: Session) => {
    if (next.status === 'anonymous' || next.status === 'expired') clearPortalPreference()
    confirmed.current = next
    setSession(next)
  }, [])

  const check = useCallback(async (): Promise<Session> => {
    const request = ++revision.current
    const previous = confirmed.current
    const lastAccount = previous.status === 'authenticated' ? previous.account
      : previous.status === 'unavailable' ? previous.lastAccount : undefined
    let next: Session
    try {
      const account = await getSession(AbortSignal.timeout(10_000))
      next = account ? { status: 'authenticated', account }
        : { status: lastAccount || previous.status === 'expired' ? 'expired' : 'anonymous' }
    } catch {
      next = { status: 'unavailable', lastAccount }
    }
    if (request !== revision.current) return confirmed.current
    if (next.status === 'expired') clearCsrf()
    update(next)
    return next
  }, [update])

  const cancelChecks = useCallback(() => { revision.current++ }, [])

  useEffect(() => {
    void check()
    return cancelChecks
  }, [check, cancelChecks])

  useEffect(() => {
    const revalidate = () => { if (document.visibilityState === 'visible') void check() }
    window.addEventListener('focus', revalidate)
    window.addEventListener('muv:session', revalidate)
    const restore = (event: PageTransitionEvent) => { if (event.persisted) revalidate() }
    window.addEventListener('pageshow', restore)
    document.addEventListener('visibilitychange', revalidate)
    return () => {
      window.removeEventListener('focus', revalidate)
      window.removeEventListener('muv:session', revalidate)
      window.removeEventListener('pageshow', restore)
      document.removeEventListener('visibilitychange', revalidate)
    }
  }, [check])

  useEffect(() => {
    if (session.status === 'authenticated') rememberPortal(session.account, pathname)
  }, [session, pathname])

  useEffect(() => {
    if (pathname !== '/redefinir-senha') clearRecoveryToken()
    return () => {
      queueMicrotask(() => {
        if (window.location.pathname !== '/redefinir-senha') clearRecoveryToken()
      })
    }
  }, [pathname])

  const resetSession = () => {
    revision.current++
    clearCsrf()
    update({ status: 'anonymous' })
  }
  const login = async (email: string, senha: string) => {
    await write('login', { email, senha })
    clearCsrf()
    const next = await check()
    if (next.status === 'authenticated') void refreshCsrf().catch(() => undefined)
    return next
  }
  const logout = async () => {
    try {
      await write('logout')
    } catch (error) {
      if (!(error instanceof AuthError) || error.status !== 401) throw error
    }
    resetSession()
  }

  return <SessionContext.Provider value={{ session, check, login, logout }}><Outlet /></SessionContext.Provider>
}
