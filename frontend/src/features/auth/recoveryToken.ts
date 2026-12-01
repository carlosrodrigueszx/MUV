let recoveryToken: string | undefined
const listeners = new Set<() => void>()

function setToken(value: string | undefined) {
  if (value === recoveryToken) return
  recoveryToken = value
  listeners.forEach(listener => listener())
}

function captureFragment() {
  if (window.location.pathname !== '/redefinir-senha' || !window.location.hash) return
  const candidate = new URLSearchParams(window.location.hash.slice(1)).get('token')
  window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
  setToken(candidate && /^[A-Za-z0-9_-]{43}$/.test(candidate) ? candidate : undefined)
}

// A captura inicial precede o Router; hashchange cobre um novo link na mesma página.
captureFragment()
window.addEventListener('hashchange', captureFragment)

export const getRecoveryToken = () => recoveryToken
export const clearRecoveryToken = () => setToken(undefined)
export function subscribeRecoveryToken(listener: () => void) {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}
