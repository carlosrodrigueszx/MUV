import { invalidateSessionProjection } from './moduleSession'
export { authPost, getSession, readRecentSession } from './moduleSession'
export type { Session } from './moduleSession'
export class AuthError extends Error {
  readonly status: number
  readonly code?: string
  readonly fields?: Record<string, string>

  constructor(status: number, code?: string, fields?: Record<string, string>) {
    super('Falha na operação de autenticação')
    this.status = status
    this.code = code
    this.fields = fields
  }
}

interface Csrf {
  cabecalho: string
  token: string
}

let csrf: Promise<Csrf> | undefined

export function clearCsrf() {
  csrf = undefined
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  let response: Response
  try {
    response = await fetch('/api/auth/' + path, { credentials: 'same-origin', ...options })
  } catch {
    throw new AuthError(0)
  }
  const json = response.headers.get('content-type')?.includes('json')
  if (!response.ok) {
    const body = json ? await response.json().catch(() => null) : null
    throw new AuthError(response.status, body?.codigo, body?.campos)
  }
  if (response.status === 204) return undefined as T
  if (!json) throw new AuthError(500)
  return response.json().catch(() => { throw new AuthError(500) })
}

export function refreshCsrf() {
  if (!csrf) {
    const pending = request<Csrf>('csrf').catch((error: unknown) => {
      if (csrf === pending) clearCsrf()
      throw error
    })
    csrf = pending
  }
  return csrf
}

export async function write<T = void>(path: string, body?: Record<string, unknown>): Promise<T> {
  const send = async () => {
    const { cabecalho, token } = await refreshCsrf()
    const result = await request<T>(path, {
      method: 'POST',
      headers: { [cabecalho]: token, ...(body && { 'Content-Type': 'application/json' }) },
      ...(body && { body: JSON.stringify(body) }),
    })
    if (path === 'login' || path === 'logout' || path === 'reset-password') invalidateSessionProjection()
    return result
  }
  try {
    return await send()
  } catch (error) {
    if (!(error instanceof AuthError)) throw error
    const rejectedByFilter = error.status === 403 || (error.status === 401 && !error.code)
    if (!rejectedByFilter) throw error
    // Uma sessão inválida também pode ser rejeitada pelo filtro com 401 sem código.
    clearCsrf()
    return send()
  }
}

export function errorMessage(error: unknown) {
  if (error instanceof AuthError) {
    if (error.status === 0) return 'Não foi possível conectar ao MUV. Verifique sua conexão e tente novamente.'
    if (error.status === 403) return 'Não foi possível verificar a segurança da solicitação. Tente novamente.'
    if (error.status === 429) return 'Muitas tentativas. Aguarde alguns minutos antes de tentar novamente.'
    if (error.status === 413) return 'Os dados excedem o tamanho permitido.'
    if (error.status === 409) return 'Os dados entram em conflito com um registro existente.'
    if (error.status === 400) return 'Confira os dados informados e tente novamente.'
  }
  return 'O MUV não conseguiu concluir a solicitação. Tente novamente.'
}

export interface RegistrationReference {
  hoje: string
  dataNascimentoLimite: string
}

export const getRegistrationReference = () => request<RegistrationReference>('register/reference', { cache: 'no-store' })


export interface RegistrationTerms {
  experimental: boolean
  disponivel: boolean
  versao: string
  url: string
}

export const getRegistrationTerms = () => request<RegistrationTerms>('register/terms', { cache: 'no-store' })
