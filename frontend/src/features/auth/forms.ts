import { useRef, useState } from 'react'

export function useSubmission() {
  const lock = useRef(false)
  const [busy, setBusy] = useState(false)
  const run = async (action: () => Promise<void>) => {
    if (lock.current) return
    lock.current = true
    setBusy(true)
    try { await action() } finally {
      lock.current = false
      setBusy(false)
    }
  }
  return { busy, run }
}

export function emailError(email: string) {
  if (!email) return 'Informe seu e-mail.'
  if (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@.]+$/.test(email)) return 'Informe um e-mail válido.'
  return ''
}

export const passwordHint = 'Pelo menos oito caracteres, com uma letra e um número.'

export function passwordError(password: string) {
  if (!password.trim()) return 'Informe a nova senha.'
  if (new TextEncoder().encode(password).length > 72 || password.includes('\0')) return 'A senha deve ter até 72 bytes e não pode conter caracteres nulos.'
  if ([...password].length < 8 || !/\p{L}/u.test(password) || !/\p{Nd}/u.test(password)) return passwordHint
  return ''
}
