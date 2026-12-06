import { useState, type FormEvent } from 'react'
import { Navigate } from 'react-router-dom'
import { AuthError, errorMessage } from './api'
import { AuthLayout, Button, Field, Notice } from './components'
import { emailError, useSubmission } from './forms'
import { useSession } from './session'

export function AdminLoginPage() {
  const { session, login, logout, check } = useSession()
  const { busy, run } = useSubmission()

  const [error, setError] = useState('')
  const [fields, setFields] = useState({
    email: '',
    senha: '',
  })

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const data = new FormData(event.currentTarget)
    const email = String(data.get('email') ?? '').trim()
    const senha = String(data.get('senha') ?? '')

    const validation = {
      email: emailError(email),
      senha: senha ? '' : 'Informe sua senha.',
    }

    setFields(validation)
    setError('')

    if (validation.email || validation.senha) return

    void run(async () => {
      try {
        const result = await login(email, senha)

        if (result.status !== 'authenticated') {
          setError('Não foi possível verificar sua sessão.')
          return
        }

        if (result.account.administrador !== true) {
          setError('Esta conta não possui acesso administrativo.')
          await logout()
        }
      } catch (cause) {
        setError(
          cause instanceof AuthError && cause.status === 401
            ? 'E-mail ou senha inválidos.'
            : errorMessage(cause)
        )
      }
    })
  }

  if (
    !busy &&
    session.status === 'authenticated' &&
    session.account.administrador === true
  ) {
    return <Navigate to="/admin" replace />
  }

  return (
    <AuthLayout
      title="Acesso administrativo"
      intro="Área restrita aos administradores do MUV."
    >
      {session.status === 'checking' ? (
        <Notice>Verificando sua sessão…</Notice>
      ) : session.status === 'unavailable' ? (
        <>
          <Notice error>
            Não foi possível verificar sua sessão.
          </Notice>
          <Button
            type="button"
            busy={busy}
            pendingLabel="Verificando…"
            onClick={() => void run(async () => {
              await check()
            })}
          >
            Tentar novamente
          </Button>
        </>
      ) : session.status === 'authenticated' ? (
        <div className="auth-form">
          <Notice error>
            {error || 'Encerre a sessão atual para acessar com uma conta administrativa.'}
          </Notice>

          <Button
            type="button"
            busy={busy}
            pendingLabel="Saindo…"
            onClick={() => void run(async () => {
              try {
                await logout()
                setError('')
              } catch (cause) {
                setError(errorMessage(cause))
              }
            })}
          >
            Sair da conta atual
          </Button>
        </div>
      ) : (
        <form
          noValidate
          onSubmit={submit}
          className="auth-form"
        >
          <Field
            label="E-mail"
            name="email"
            type="email"
            autoComplete="username"
            placeholder="Informe seu e-mail"
            required
            disabled={busy}
            error={fields.email}
          />

          <Field
            label="Senha"
            name="senha"
            autoComplete="current-password"
            password
            required
            disabled={busy}
            error={fields.senha}
          />

          {error && <Notice error>{error}</Notice>}

          <Button busy={busy} pendingLabel="Entrando…">
            Entrar
          </Button>

          <p className="mt-3 text-center text-xs text-[#637479]">
            Acesso exclusivo a usuários autorizados.
          </p>
        </form>
      )}
    </AuthLayout>
  )
}
