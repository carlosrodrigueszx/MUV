import { useState, type FormEvent } from 'react'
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

export function PersonalDetails({ account, refresh }: { account: AccountDetails; refresh: () => Promise<void> }) {
  const [editing, setEditing] = useState(false)
  const [error, setError] = useState('')
  const [saved, setSaved] = useState(false)
  const { busy, run } = useSubmission()
  const { check } = useSession()
  const date = account.criadoEm?.slice(0, 10).split('-').reverse().join('/')
  const profile = account.perfilInicial && profileKeys.includes(account.perfilInicial)
    ? profiles[account.perfilInicial].title : null

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    void run(async () => {
      setError('')
      try {
        await write('account', { nome: String(form.get('nome')), telefone: String(form.get('telefone')) })
        await Promise.all([refresh(), check()])
        setEditing(false)
        setSaved(true)
      } catch (cause) {
        setError(cause instanceof AuthError ? cause.fields?.telefone || cause.fields?.nome || errorMessage(cause) : errorMessage(cause))
      }
    })
  }

  return <section className="space-y-4">
    <h2 className="text-xl font-bold text-[#174F45]">Dados pessoais</h2>
    <dl className="grid grid-cols-2 gap-4 break-words text-sm">
      <div><dt>CPF (somente leitura)</dt><dd className="mt-1 font-semibold">{account.cpf ? cpfMask(account.cpf.replace(/\D/g, '')) : 'Não informado'}</dd></div>
      <div className="min-w-0"><dt>E-mail (somente leitura)</dt><dd className="mt-1 font-semibold">{account.email}</dd></div>
      {!editing && <div><dt>Telefone</dt><dd className="mt-1 font-semibold">{phoneMask(account.telefone)}</dd></div>}
      {profile && <div><dt>Perfil inicial</dt><dd className="mt-1 font-semibold">{profile}</dd></div>}
      {date && <div><dt>Data de cadastro</dt><dd className="mt-1 font-semibold">{date}</dd></div>}
    </dl>
    {error && <Notice error>{error}</Notice>}
    {saved && <Notice>Dados atualizados.</Notice>}
    {editing ? <form onSubmit={submit} className="space-y-4">
      <Field label="Nome completo" name="nome" required maxLength={255} defaultValue={account.nome} />
      <Field label="Telefone" name="telefone" type="tel" required maxLength={20} defaultValue={phoneMask(account.telefone)}
        onChange={event => { event.currentTarget.value = phoneMask(event.currentTarget.value) }} />
      <div className="reg-actions">
        <Button type="button" secondary disabled={busy} onClick={() => setEditing(false)}>Cancelar</Button>
        <Button busy={busy}>Salvar dados</Button>
      </div>
    </form> : <button type="button" className="rounded-lg border border-[#1D695B] px-4 py-2 font-semibold text-[#1D695B]"
      onClick={() => { setEditing(true); setSaved(false); setError('') }}>Editar dados</button>}
  </section>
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
        onChange={(key, value) => setDraft({ ...draft, [key]: value })} />
      <Field label="Senha atual" name="senhaAtual" password required autoComplete="current-password" error={fields.senhaAtual} />
      {error && <Notice error>{error}</Notice>}
      <div className="reg-actions">
        <Button type="button" secondary disabled={busy} onClick={cancel}>Cancelar</Button>
        <Button busy={busy}>Salvar alterações</Button>
      </div>
    </form>
  </section>
}
