import type { Session } from './moduleSession'

type Portal = '/cliente/planejar-viagem' | '/prestador' | '/motorista'
const preferenceKey = 'muv.active-portal'

export function portalForPath(pathname: string): Portal | undefined {
  const section = pathname.split('/')[1]
  if (section === 'cliente') return '/cliente/planejar-viagem'
  if (section === 'prestador') return '/prestador'
  if (section === 'motorista') return '/motorista'
}

function hasPortal(account: Session, portal: string | null | undefined): portal is Portal {
  switch (portal) {
    case '/cliente/planejar-viagem': return account.passageiro
    case '/prestador': return account.empresa
    case '/motorista': return account.motorista || (account.prestador && !account.empresa)
    default: return false
  }
}

export function portalDestination(account: Session, pathname: string) {
  const current = portalForPath(pathname)
  if (hasPortal(account, current)) return current
  let preferred: string | null = null
  try { preferred = sessionStorage.getItem(preferenceKey) } catch { /* A preferência é opcional. */ }
  if (hasPortal(account, preferred)) return preferred
  if (account.empresa) return '/prestador'
  if (account.motorista || account.prestador) return '/motorista'
  return account.passageiro ? '/cliente/planejar-viagem' : '/conta'
}

export function rememberPortal(account: Session, pathname: string) {
  const portal = portalForPath(pathname)
  if (hasPortal(account, portal)) {
    try { sessionStorage.setItem(preferenceKey, portal) } catch { /* A preferência é opcional. */ }
  }
}

export function clearPortalPreference() {
  try { sessionStorage.removeItem(preferenceKey) } catch { /* O armazenamento pode estar indisponível. */ }
}
