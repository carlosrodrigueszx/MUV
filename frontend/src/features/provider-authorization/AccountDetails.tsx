import { useEffect, useRef, useState, type FormEvent, type ReactNode, } from 'react'
import { LuLock, LuPencil } from 'react-icons/lu'
import { useNavigate } from 'react-router-dom'
import { AuthError, errorMessage, write } from '../auth/api'
import { Button, Field, Notice } from '../auth/components'
import { useSubmission, passwordHint } from '../auth/forms'
import { useSession } from '../auth/session'
import { cpfMask, phoneMask, profiles, profileKeys, type Profile } from '../registration/data'
import { ProfessionalFields } from '../registration/ProfessionalFields'
import { professionalPayload, type ProfessionalDraft } from '../registration/professionalData'
import { ProfessionalSummary } from './ProfessionalSummary'
import type { ProfessionalData } from './types'

export type AccountDetails = {
  nome: string; email: string; cpf: string | null; telefone: string;
  perfilInicial: Profile | null; criadoEm: string | null; motorista: boolean;
}

export function PersonalValue({
  label,
  children,
  locked = false,
}: {
  label: string
  children: ReactNode
  locked?: boolean
}) {
  return (
    <dl className="min-w-0 space-y-1">
      <dt className="flex items-center gap-2 text-sm text-[#53636A]">
        {label}

        {locked && (
          <>
            <LuLock size={13} aria-hidden="true" />
            <span className="sr-only">
              Campo não editável
            </span>
          </>
        )}
      </dt>

      <dd className="break-words font-semibold text-[#202F34]">
        {children}
      </dd>
    </dl>
  )
}

export function PersonalDetails({
  account,
  refresh,
}: {
  account: AccountDetails
  refresh: () => Promise<void>
}) {
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const [showCpf, setShowCpf] = useState(false)

  const sectionRef = useRef<HTMLElement>(null)
  const focusAfterChange = useRef(false)

  const { busy, run } = useSubmission()
  const { check } = useSession()

  const date = account.criadoEm
    ?.slice(0, 10)
    .split('-')
    .reverse()
    .join('/')

  const profile =
    account.perfilInicial &&
    profileKeys.includes(account.perfilInicial)
      ? profiles[account.perfilInicial].title
      : null

  const cpf = account.cpf?.replace(/\D/g, '')

  useEffect(() => {
    if (!focusAfterChange.current) return

    focusAfterChange.current = false

    sectionRef.current
      ?.querySelector<HTMLElement>(
        editing
          ? 'input[name="nome"]'
          : '[data-edit-personal]',
      )
      ?.focus()
  }, [editing])

  function startEditing() {
    setSaved(false)
    setError('')
    focusAfterChange.current = true
    setEditing(true)
  }

  function cancelEditing() {
    setError('')
    focusAfterChange.current = true
    setEditing(false)
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!editing || busy) return

    const form = new FormData(event.currentTarget)

    void run(async () => {
      setError('')

      try {
        await write('account', {
          nome: String(form.get('nome')),
          telefone: String(form.get('telefone')),
        })

        await Promise.all([refresh(), check()])

        focusAfterChange.current = true
        setEditing(false)
        setSaved(true)
      } catch (cause) {
        setError(
          cause instanceof AuthError
            ? cause.fields?.telefone ||
                cause.fields?.nome ||
                errorMessage(cause)
            : errorMessage(cause),
        )
      }
    })
  }

  return (
    <section ref={sectionRef} className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-[#174F45]">
            Dados pessoais
          </h2>

          <p className="mt-1 text-sm text-[#53636A]">
            Consulte e atualize suas informações pessoais.
          </p>
        </div>

        {!editing && (
          <button
            type="button"
            data-edit-personal
            onClick={startEditing}
            className="inline-flex min-h-11 cursor-pointer
              items-center justify-center gap-2 rounded-lg
              border border-[#1D695B] px-4 py-2
              text-sm font-semibold text-[#1D695B]
              hover:bg-[#E2F0EC]
              focus-visible:outline-2
              focus-visible:outline-offset-2
              focus-visible:outline-[#1D695B]"
          >
            <LuPencil size={16} aria-hidden="true" />
            Editar dados
          </button>
        )}
      </header>

      {error && <Notice error>{error}</Notice>}

      {saved && (
        <Notice>
          Dados pessoais atualizados com sucesso.
        </Notice>
      )}

      <form onSubmit={submit} className="space-y-6">
        {/* Identificação */}
        <div className="space-y-4 border-t border-[#D8E2E5] pt-5">
          <h3 className="text-sm font-bold uppercase tracking-wide text-[#174F45]">
            Identificação
          </h3>

          <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
            {editing ? (
              <Field
                label="Nome completo"
                name="nome"
                required
                maxLength={255}
                autoComplete="name"
                defaultValue={account.nome}
                disabled={busy}
              />
            ) : (
              <PersonalValue label="Nome completo">
                {account.nome}
              </PersonalValue>
            )}

            <PersonalValue label="CPF" locked>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>
                  {!cpf
                    ? 'Não informado'
                    : showCpf
                      ? cpfMask(cpf)
                      : `***.***.***-${cpf.slice(-2)}`}
                </span>

                {cpf && (
                  <button
                    type="button"
                    onClick={() => setShowCpf(value => !value)}
                    className="min-h-11 cursor-pointer text-sm
                      font-semibold text-[#1D695B] hover:underline
                      focus-visible:outline-2
                      focus-visible:outline-offset-2
                      focus-visible:outline-[#1D695B]"
                  >
                    {showCpf ? 'Ocultar CPF' : 'Mostrar CPF'}
                  </button>
                )}
              </div>
            </PersonalValue>
          </div>
        </div>

        {/* Contato */}
        <div className="space-y-4 border-t border-[#D8E2E5] pt-5">
          <h3 className="text-sm font-bold uppercase tracking-wide text-[#174F45]">
            Contato
          </h3>

          <div className="grid grid-cols-1 items-start gap-5 sm:grid-cols-2">
            <PersonalValue label="E-mail" locked>
              {account.email}
            </PersonalValue>

            {editing ? (
              <Field
                label="Telefone"
                name="telefone"
                type="tel"
                required
                maxLength={20}
                autoComplete="tel"
                defaultValue={phoneMask(account.telefone)}
                disabled={busy}
                onChange={event => {
                  event.currentTarget.value = phoneMask(
                    event.currentTarget.value,
                  )
                }}
              />
            ) : (
              <PersonalValue label="Telefone">
                {phoneMask(account.telefone)}
              </PersonalValue>
            )}
          </div>
        </div>

        {/* Informações da conta */}
        <div className="space-y-4 border-t border-[#D8E2E5] pt-5">
          <h3 className="text-sm font-bold uppercase tracking-wide text-[#174F45]">
            Informações da conta
          </h3>

          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            <PersonalValue label="Perfil inicial">
              {profile ?? 'Não informado'}
            </PersonalValue>

            <PersonalValue label="Membro desde">
              {date ?? 'Não informado'}
            </PersonalValue>
          </div>
        </div>

        {editing && (
          <div className="space-y-3 border-t border-[#D8E2E5] pt-4">
            <p className="flex items-start gap-2 text-sm text-[#53636A]">
              <LuLock
                size={16}
                className="mt-0.5 shrink-0"
                aria-hidden="true"
              />

              CPF e e-mail não podem ser alterados
              nesta seção.
            </p>

            <div className="reg-actions">
              <Button
                type="button"
                secondary
                disabled={busy}
                onClick={cancelEditing}
              >
                Cancelar
              </Button>

              <Button
                busy={busy}
                pendingLabel="Salvando…"
              >
                Salvar alterações
              </Button>
            </div>
          </div>
        )}
      </form>
    </section>
  )
}

export function Credentials() {
  const { check } = useSession()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState('')
  const { busy, run } = useSubmission()

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const body = Object.fromEntries(new FormData(event.currentTarget))
    void run(async () => {
      setError('')
      try {
        await write('change-password', body)
        await check()
        navigate('/entrar', { replace: true, state: { notice: 'Senha alterada. Entre com a nova senha.' } })
      } catch (cause) {
        setError(cause instanceof AuthError && cause.code === 'senha_atual_invalida'
          ? 'Senha atual incorreta.' : errorMessage(cause))
      }
    })
  }

  return <section className="space-y-4" id="credenciais">
    <h2 className="text-xl font-bold text-[#174F45]">Credenciais</h2>
    <p className="text-sm">Ao alterar a senha, entre novamente em seus dispositivos.</p>
    {editing ? <form onSubmit={submit} className="space-y-4">
      <Field label="Senha atual" name="senhaAtual" password required autoComplete="current-password" />
      <Field label="Nova senha" name="novaSenha" password required autoComplete="new-password" hint={passwordHint} />
      <Field label="Confirmar nova senha" name="confirmacaoSenha" password required autoComplete="new-password" />
      {error && <Notice error>{error}</Notice>}
      <div className="reg-actions">
        <Button type="button" secondary disabled={busy} onClick={() => setEditing(false)}>Cancelar</Button>
        <Button busy={busy}>Salvar senha</Button>
      </div>
    </form> : <button type="button" className="rounded-lg border border-[#1D695B] px-4 py-2 font-semibold text-[#1D695B]"
      onClick={() => { setEditing(true); setError('') }}>Alterar senha</button>}
  </section>
}

function draftFromProfessional(data?: ProfessionalData): ProfessionalDraft {
  const next: ProfessionalDraft = {}
  if (data?.empresa) {
    for (const [key, value] of Object.entries(data.empresa)) if (typeof value === 'string') next[key] = value
    next.responsabilidade = String(data.empresa.declarouResponsabilidade)
  } else if (data?.habilitacao) {
    const { cnh, categoria, validade, ear } = data.habilitacao
    Object.assign(next, { cnh, categoria, validade: validade.split('-').reverse().join('/'), ear: String(ear) })
  }
  for (const modalidade of data?.modalidades ?? []) next[modalidade] = 'true'
  return next
}

export function ProfessionalDetails({ data, profile, refresh, cancel, onEdit, name }: {
  data?: ProfessionalData; profile: Profile; refresh: () => Promise<void>; cancel?: () => void; onEdit?: () => void; name?: string;
}) {
  const [draft, setDraft] = useState(() => draftFromProfessional(data))
  const [error, setError] = useState('')
  const [fields, setFields] = useState<Record<string, string>>({})
  const { busy, run } = useSubmission()
  const title = profile === 'EMPRESA' ? 'cadastro da empresa' : profile === 'AUTONOMO'
    ? 'cadastro de prestador autônomo' : 'cadastro profissional do motorista'

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const senhaAtual = String(new FormData(event.currentTarget).get('senhaAtual'))
    void run(async () => {
      setError('')
      setFields({})
      try {
        await write(data ? 'account/professional' : 'account/professional/add', { perfil: profile, dadosProfissionais: professionalPayload(profile, draft), senhaAtual })
        await refresh()
      } catch (cause) {
        if (cause instanceof AuthError && cause.fields) {
          setFields(cause.fields)
          setError(Object.values(cause.fields)[0] ?? errorMessage(cause))
        } else setError(errorMessage(cause))
      }
    })
  }

  if (onEdit && data) return <section className="space-y-3">
    <ProfessionalSummary data={data} />
    <button type="button" className="rounded-lg border border-[#1D695B] px-4 py-2 font-semibold text-[#1D695B]"
      onClick={onEdit}>Editar dados profissionais</button>
  </section>

  return <section className="space-y-4">
    <h1 id="professional-editor-title" tabIndex={-1} className="!text-left !max-w-none">{data ? `Editar ${title}` : profiles[profile].title}</h1>
    <p className="text-[#53636A]">{profile === 'EMPRESA'
      ? 'Informe os dados cadastrais da organização.' : 'Informe os dados da sua habilitação profissional.'}</p>
    {name && <div className="reg-prof-summary"><strong>{name}</strong><p>{profiles[profile].title}</p></div>}
    <form onSubmit={submit} className="space-y-4">
      <ProfessionalFields profile={profile} value={draft} disabled={busy} errors={fields} fixedIdentity={Boolean(data)}
        onChange={(key, value) => setDraft(previous => ({ ...previous, [key]: value }))} />
      <Field label="Senha atual" name="senhaAtual" password required autoComplete="current-password" error={fields.senhaAtual} />
      {error && <Notice error>{error}</Notice>}
      <div className="reg-actions">
        <Button type="button" secondary disabled={busy} onClick={cancel}>Cancelar</Button>
        <Button busy={busy}>Salvar alterações</Button>
      </div>
    </form>
  </section>
}
