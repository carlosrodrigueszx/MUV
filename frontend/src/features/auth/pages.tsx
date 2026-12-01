import { useState, useSyncExternalStore } from 'react'
import type { FormEvent } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { AuthError, errorMessage, write } from './api'
import { AuthLayout, Button, Field, Notice } from './components'
import { emailError, passwordError, passwordHint, useSubmission } from './forms'
import { clearRecoveryToken, getRecoveryToken, subscribeRecoveryToken } from './recoveryToken'
import { useSession } from './session'

const emailPlaceholder = 'voce@exemplo.com'

function focusInvalid(form: HTMLFormElement) {
  requestAnimationFrame(() => form.querySelector<HTMLInputElement>('[aria-invalid="true"]')?.focus())
}

export function LoginPage() {
  const { session, login } = useSession()
  const location = useLocation()
  const { busy, run } = useSubmission()
  const [fields, setFields] = useState({ email: '', senha: '' })
  const [error, setError] = useState('')
  const flags = location.state as { reset?: boolean; notice?: string } | null

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const body = new FormData(event.currentTarget)
    const email = String(body.get('email')).trim()
    const senha = String(body.get('senha'))
    const next = { email: emailError(email), senha: senha ? '' : 'Informe sua senha.' }
    setFields(next)
    setError('')
    if (next.email || next.senha) return focusInvalid(event.currentTarget)
    void run(async () => {
      try {
        const result = await login(email, senha)
        if (result.status !== 'authenticated') {
          setError('Não foi possível verificar a sessão. Tente novamente.')
        }
      } catch (cause) {
        setError(cause instanceof AuthError && cause.status === 401 ? 'E-mail ou senha inválidos.' : errorMessage(cause))
      }
    })
  }

  return <AuthLayout title="Entrar no MUV" intro="Acesse sua conta para acompanhar seus fretes e atuações.">
    {flags?.notice && <Notice>{flags.notice}</Notice>}
    {flags?.reset && <Notice>Senha redefinida. Entre com a nova senha.</Notice>}
    {!flags?.reset && session.status === 'expired' && <Notice error>Sua sessão expirou. Entre novamente.</Notice>}
    <form noValidate onSubmit={submit} className="auth-form">
      <Field label="E-mail" name="email" type="email" autoComplete="username" placeholder={emailPlaceholder} required error={fields.email} />
      <Field label="Senha" name="senha" autoComplete="current-password" password required error={fields.senha} />
      <Link className="auth-link" to="/recuperar-senha">Esqueci minha senha</Link>
      {error && <Notice error>{error}</Notice>}
      <Button busy={busy} pendingLabel="Entrando…">Entrar</Button>
    </form>
    <div className="auth-signup">
      <p id="signup-note">Ainda não tem conta?</p>
      <Link className="auth-button auth-secondary auth-signup-button" to="/cadastro" aria-describedby="signup-note">Criar conta</Link>
    </div>
  </AuthLayout>
}

export function ForgotPage() {
  const { busy, run } = useSubmission()
  const [field, setField] = useState('')
  const [error, setError] = useState('')
  const [sent, setSent] = useState('')
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const email = String(new FormData(event.currentTarget).get('email')).trim()
    const invalid = emailError(email)
    setField(invalid)
    setError('')
    setSent('')
    if (invalid) return focusInvalid(event.currentTarget)
    void run(async () => {
      try {
        const result = await write<{ mensagem: string }>('forgot-password', { email })
        setSent(result.mensagem)
      } catch (cause) { setError(errorMessage(cause)) }
    })
  }

  return <AuthLayout title="Recuperar senha" intro="Informe o e-mail cadastrado na sua conta MUV.">
    <form noValidate onSubmit={submit} className="auth-form auth-compact">
      <Field label="E-mail" name="email" type="email" autoComplete="email" placeholder={emailPlaceholder} required markRequired error={field} />
      {error && <Notice error>{error}</Notice>}
      {sent && <Notice>{sent}</Notice>}
      <Button busy={busy} pendingLabel="Enviando instruções…">Enviar instruções</Button>
    </form>
    <Link className="auth-link auth-back" to="/entrar">Voltar ao login</Link>
  </AuthLayout>
}

const invalidLink = 'O link de recuperação é inválido, expirou ou já foi utilizado.'

export function ResetPage() {
  const navigate = useNavigate()
  const { check } = useSession()
  const { busy, run } = useSubmission()
  const invalid = !useSyncExternalStore(subscribeRecoveryToken, getRecoveryToken)
  const [fields, setFields] = useState({ password: '', confirmation: '' })
  const [error, setError] = useState('')
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const token = getRecoveryToken()
    if (!token) return
    const body = new FormData(event.currentTarget)
    const novaSenha = String(body.get('novaSenha'))
    const confirmacaoSenha = String(body.get('confirmacaoSenha'))
    const next = { password: passwordError(novaSenha), confirmation: !confirmacaoSenha
      ? 'Confirme sua nova senha.' : novaSenha === confirmacaoSenha ? '' : 'A confirmação deve corresponder à senha.' }
    setFields(next)
    setError('')
    if (next.password || next.confirmation) return focusInvalid(event.currentTarget)
    void run(async () => {
      try {
        await write('reset-password', { token, novaSenha, confirmacaoSenha })
        clearRecoveryToken()
        const current = await check()
        navigate(current.status === 'authenticated' ? '/' : '/entrar', { replace: true, state: { reset: true } })
      } catch (cause) {
        if (cause instanceof AuthError && cause.code === 'token_invalido') {
          clearRecoveryToken()
        } else setError(errorMessage(cause))
      }
    })
  }
  return <AuthLayout title="Redefinir senha" intro="Escolha uma nova senha para acessar sua conta.">
    <form noValidate onSubmit={submit} className="auth-form auth-reset">
      <Field label="Nova senha" name="novaSenha" autoComplete="new-password" password required markRequired hint={passwordHint} error={fields.password} disabled={invalid} />
      <Field label="Confirmar nova senha" name="confirmacaoSenha" autoComplete="new-password" password required markRequired error={fields.confirmation} disabled={invalid} />
      {invalid && <Notice error>{invalidLink} <Link to="/recuperar-senha">Solicitar novo link</Link></Notice>}
      {error && <Notice error>{error}</Notice>}
      <Button busy={busy} disabled={invalid} pendingLabel="Redefinindo senha…">Redefinir senha</Button>
    </form>
    <Link className="auth-link auth-back" to="/entrar">Voltar ao login</Link>
  </AuthLayout>
}
