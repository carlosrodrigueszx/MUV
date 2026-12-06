import type { Session } from './moduleSession'

export const autonomousPortal = '/prestador/autonomo'
export type ProfessionalPortal = typeof autonomousPortal | '/prestador' | '/motorista'
type Portal = '/cliente/planejar-viagem' | ProfessionalPortal | '/admin/prestadores'
const preferenceKey = 'muv.active-portal'

export const professionalPortals = [
  { path: autonomousPortal, label: 'Portal do Prestador Autônomo', profile: 'Prestador autônomo' },
  { path: '/prestador', label: 'Portal da Empresa', profile: 'Empresa' },
  { path: '/motorista', label: 'Portal do Motorista', profile: 'Motorista' },
] as const

export function portalForPath(pathname: string): Portal | undefined {
  const [, section, subsection] = pathname.split('/')
  if (section === 'cliente') return '/cliente/planejar-viagem'
  if (section === 'prestador') return subsection === 'autonomo' ? autonomousPortal : '/prestador'
  if (section === 'motorista') return '/motorista'
  if (section === 'admin') return '/admin/prestadores'
}

export function hasPortal(account: Session, portal: string | null | undefined): portal is Portal {
  switch (portal) {
    case '/cliente/planejar-viagem': return account.passageiro
    case autonomousPortal: return account.prestador && !account.empresa
    case '/prestador': return account.empresa
    case '/motorista': return account.motorista
    case '/admin/prestadores': return account.administrador === true
    default: return false
  }
}

// Alguns endereços profissionais antigos eram compartilhados pelo autônomo e pelo motorista.
export function portalForAccountPath(account: Session, pathname: string) {
  const portal = portalForPath(pathname)
  if (!hasPortal(account, autonomousPortal)) return portal
  if (portal === '/prestador' && /^\/prestador\/(achados-perdidos|historico|veiculos|solicitacoes|notificacoes|fretes\/\d+)(\/|$)/.test(pathname)) {
    return autonomousPortal
  }
  if (portal === '/motorista' && (
    /^\/motorista\/(solicitacoes|veiculos|historico)(\/|$)/.test(pathname)
      || /^\/motorista\/fretes\/[^/]+\/(designacao|substituicao)$/.test(pathname)
      || (!account.motorista && pathname !== '/motorista/fretes')
  )) return autonomousPortal
  return portal
}

export function portalDestination(account: Session, pathname: string) {
  const current = portalForAccountPath(account, pathname)
  if (hasPortal(account, current)) return current
  let preferred: string | null = null
  try { preferred = sessionStorage.getItem(preferenceKey) } catch { /* A preferência é opcional. */ }
  if (hasPortal(account, preferred)) return preferred
  if (account.empresa) return '/prestador'
  if (hasPortal(account, autonomousPortal)) return autonomousPortal
  if (account.motorista) return '/motorista'
  if (account.passageiro) return '/cliente/planejar-viagem'
  return account.administrador ? '/admin/prestadores' : '/conta'
}

export function rememberPortal(account: Session, pathname: string) {
  const portal = portalForAccountPath(account, pathname)
  if (hasPortal(account, portal)) {
    try { sessionStorage.setItem(preferenceKey, portal) } catch { /* A preferência é opcional. */ }
  }
}

export function clearPortalPreference() {
  try { sessionStorage.removeItem(preferenceKey) } catch { /* O armazenamento pode estar indisponível. */ }
}
