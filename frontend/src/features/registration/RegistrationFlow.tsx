import { useEffect, useId, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { LuCheck, LuChevronDown, LuUserRound } from 'react-icons/lu'
import { AuthLayout, Brand, Button, Field, Notice } from '../auth/components'
import { AuthError, errorMessage, getRegistrationReference, getRegistrationTerms, write } from '../auth/api'
import type { RegistrationTerms } from '../auth/api'
import { passwordHint, useSubmission } from '../auth/forms'
import { birthDateError, birthDateMask, cpfMask, emptyDraft, genders, normalize, phoneMask, profileKeys, profiles, validate } from './data'
import type { Draft, FieldErrors, Profile } from './data'
import { ProfessionalFields } from './ProfessionalFields'
import { professionalPayload, validateProfessionalDate } from './professionalData'
import type { ProfessionalDraft } from './professionalData'
import './registration.css'

function Steps({
  second,
  professional,
  third,
}: {
  second?: boolean;
  professional?: boolean;
  third?: boolean;
}) {
  return (
    <ol
      className={`reg-steps${professional ? ' reg-steps-prof' : ''}`}
      aria-label="Etapas do cadastro"
    >
      <li aria-current={!second && !third ? 'step' : undefined}>
        <span aria-hidden="true">
          {second || third ? <LuCheck /> : '1'}
        </span>
        Seus dados
      </li>

      <li aria-current={second ? 'step' : undefined}>
        <span aria-hidden="true">
          {third ? <LuCheck /> : '2'}
        </span>
        Perfil inicial
      </li>

      {professional && (
        <li aria-current={third ? 'step' : undefined}>
          <span aria-hidden="true">3</span>
          Dados profissionais
        </li>
      )}
    </ol>
  )
}

function CompactLayout({ children, confirmation, professional }: { children: ReactNode; confirmation?: boolean; professional?: Profile }) {
  return <div className={`auth-layout reg-compact ${confirmation ? 'reg-confirmation' : ''} ${professional ? 'reg-professional reg-professional-' + professional.toLowerCase() : ''}`}>
    <header className="auth-mobile"><div><Brand /></div></header>
    <main className="reg-compact-main">{children}</main>
    <footer className="auth-footer">MUV</footer>
  </div>
}

function GenderField({ value, error, onChange }: { value: string; error?: string; onChange: (value: string) => void }) {
  const id = useId()
  return <div className="auth-field">
    <label htmlFor={id}>Gênero <span className="auth-required" aria-hidden="true">*</span></label>
    <div className="reg-select-wrap">
      <select id={id} name="genero" value={value} onChange={event => onChange(event.target.value)}
        required aria-invalid={Boolean(error)} aria-describedby={error ? id + '-error' : undefined}>
        <option value="" disabled>Selecione</option>
        {Object.entries(genders).map(([key, label]) => <option key={key} value={key}>{label}</option>)}
      </select>
      <LuChevronDown aria-hidden="true" size={18} />
    </div>
    {error && <p id={id + '-error'} className="auth-field-error" role="alert">{error}</p>}
  </div>
}

export function RegistrationFlow() {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [draft, setDraft] = useState<Draft>(emptyDraft)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [advanced, setAdvanced] = useState(false)
  const [profile, setProfile] = useState<Profile>()
  const [professional, setProfessional] = useState<Partial<Record<Profile, ProfessionalDraft>>>({})
  const [referenceDate, setReferenceDate] = useState('')
  const [professionalErrors, setProfessionalErrors] = useState<Record<string, string>>({})
  const [accepted, setAccepted] = useState(false)
  const [receipt, setReceipt] = useState<Profile>()
  const [problem, setProblem] = useState('')
  const [terms, setTerms] = useState<RegistrationTerms>()
  const { busy, run } = useSubmission()
  const ageCheck = useSubmission()
  const mounted = useRef(false)

  useEffect(() => {
    mounted.current = true
    let active = true
    void getRegistrationTerms().then(documents => {
      if (active) setTerms(documents)
    }).catch(() => { /* A próxima etapa consulta a configuração e apresenta eventual erro. */ })
    return () => { active = false; mounted.current = false }
  }, [])

  useEffect(() => {
    document.querySelector<HTMLElement>('.reg-heading-focus')?.focus()
  }, [pathname])

  function setField(name: keyof Draft, value: string) {
    setDraft(previous => ({ ...previous, [name]: value }))
    setErrors(previous => ({ ...previous, [name]: undefined }))
  }

  function next(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const invalid = validate(draft)
    setErrors(invalid)
    if (Object.values(invalid).some(Boolean)) {
      const form = event.currentTarget
      requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
      return
    }
    const form = event.currentTarget
    void ageCheck.run(async () => {
      setProblem('')
      try {
        const [reference, documents] = await Promise.all([getRegistrationReference(), getRegistrationTerms()])
        if (!mounted.current) return
        setTerms(documents)
        if (!documents.disponivel) {
          setProblem('Os documentos oficiais ainda não estão disponíveis para cadastro.')
          return
        }
        if (documents.experimental && !draft.email.trim().toLowerCase().endsWith('.invalid')) {
          setErrors({ email: 'Informe um e-mail com domínio terminado em .invalid.' })
          requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
          return
        }
        const error = birthDateError(draft.dataNascimento, reference)
        if (error) {
          setErrors({ dataNascimento: error })
          requestAnimationFrame(() => form.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus())
          return
        }
        setReferenceDate(reference.hoje)
        setReceipt(undefined)
        setAdvanced(true)
        navigate('/cadastro/perfil')
      } catch (cause) {
        if (mounted.current) setProblem(errorMessage(cause))
      }
    })
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!profile || !accepted || !advanced || !terms?.disponivel) return
    if (profile !== 'CLIENTE' && pathname === '/cadastro/perfil') {
      setProblem('')
      navigate('/cadastro/dados-profissionais')
      return
    }
    const invalid = validate(draft)
    if (Object.values(invalid).some(Boolean)) {
      setErrors(invalid)
      navigate('/cadastro')
      return
    }
    if (profile === 'AUTONOMO' || profile === 'MOTORISTA_VINCULADO') {
      const error = validateProfessionalDate(professional[profile]?.validade ?? '', referenceDate)
      if (error) {
        setProfessionalErrors({ 'dadosProfissionais.habilitacao.validade': error })
        event.currentTarget.querySelector<HTMLElement>('[name=validade]')?.focus()
        return
      }
    }
    void run(async () => {
      setProblem('')
      try {
        const result = await write<{ id: number; perfilInicial: Profile }>('register', {
          ...normalize(draft), perfilInicial: profile, aceiteTermos: true, versaoTermos: terms.versao,
          ...(profile === 'CLIENTE' ? {} : { dadosProfissionais: professionalPayload(profile, professional[profile] ?? {}) }),
        })
        if (!mounted.current) return
        if (!Number.isInteger(result.id) || !profileKeys.includes(result.perfilInicial)) throw new AuthError(500)
        setProfessional({})
        setProfessionalErrors({})
        setDraft(emptyDraft)
        setErrors({})
        setAccepted(false)
        setProfile(undefined)
        setAdvanced(false)
        setReceipt(result.perfilInicial)
      } catch (error) {
        if (!mounted.current) return
        const fields: FieldErrors = {}
        if (error instanceof AuthError) {
          for (const field of Object.keys(emptyDraft) as (keyof Draft)[]) {
            if (error.fields?.[field]) fields[field] = error.fields[field]
          }
        }
        const professionalFields = error instanceof AuthError
          ? Object.entries(error.fields ?? {}).filter(([key]) => key.startsWith('dadosProfissionais'))
          : []
        if (professionalFields.length) {
          setProfessionalErrors(Object.fromEntries(professionalFields))
          setProblem(professionalFields[0][1])
        } else if (Object.keys(fields).length) {
          setErrors(fields)
          if (error instanceof AuthError && error.status === 409) {
            setProblem('Se uma tentativa anterior tiver sido concluída, entre na sua conta ou recupere a senha.')
          }
          navigate('/cadastro', { state: { focusField: Object.keys(fields)[0] } })
        } else {
          setProblem(error instanceof AuthError && (error.status === 0 || error.status >= 500)
            ? 'Não foi possível confirmar o resultado. Antes de tentar novamente, verifique se consegue entrar ou recuperar a senha.'
            : errorMessage(error))
        }
      }
    })
  }

  const location = useLocation()
  const focusField = (location.state as { focusField?: keyof Draft } | null)?.focusField
  useEffect(() => {
    if (pathname === '/cadastro' && focusField) document.getElementsByName(focusField)[0]?.focus()
  }, [focusField, pathname])

  if (pathname === '/cadastro/confirmacao') {
    if (!receipt) return <Navigate replace to="/cadastro" />
    const { title, Icon } = profiles[receipt]
    return <CompactLayout confirmation>
      <div className="reg-success-icon"><LuCheck size="52%" aria-hidden="true" /></div>
      <h1 className="reg-heading-focus" tabIndex={-1}>Sua conta foi criada</h1>
      <p className="reg-lead">Entre no MUV para continuar com seu perfil inicial.</p>
      <section className="reg-success-card">
        <h2><Icon aria-hidden="true" />{title}</h2>
        {receipt === 'CLIENTE' ? <p>Acesse sua conta para solicitar e acompanhar fretes.</p> : <>
          <p>{receipt === 'MOTORISTA_VINCULADO'
            ? 'Sua habilitação foi cadastrada. A empresa pode localizar seu cadastro para iniciar o vínculo.'
            : 'Seus dados profissionais foram cadastrados. Você pode acompanhar as autorizações na sua conta.'}</p>
        </>}
      </section>
      <Link className="auth-button reg-success-link" to="/entrar" replace>Acessar minha conta</Link>
    </CompactLayout>
  }

  if (pathname === '/cadastro/dados-profissionais') {
    if (receipt) return <Navigate replace to="/cadastro/confirmacao" />
    if (!advanced || !profile || profile === 'CLIENTE' || !accepted) return <Navigate replace to="/cadastro/perfil" />
    const title = profile === 'EMPRESA' ? 'Cadastro da empresa'
      : profile === 'AUTONOMO' ? 'Cadastro de prestador autônomo' : 'Cadastro profissional do motorista'
    return <CompactLayout professional={profile}>
      <Steps professional third />
      <h1 className="reg-heading-focus" tabIndex={-1}>{title}</h1>
      <p className="reg-lead">{profile === 'EMPRESA'
        ? 'Informe os dados cadastrais da organização.' : 'Informe os dados da sua habilitação profissional.'}</p>
      <div className="reg-prof-summary"><strong>{draft.nome}</strong><p>{profiles[profile].title}</p></div>
      <form onSubmit={submit}>
        {problem && <Notice error>{problem}</Notice>}
        <ProfessionalFields profile={profile} value={professional[profile] ?? {}} disabled={busy}
          errors={professionalErrors}
          onChange={(name, value) => {
            setProfessional(previous => ({ ...previous, [profile]: { ...previous[profile], [name]: value } }))
            const field = `dadosProfissionais.${profile === 'EMPRESA' ? 'empresa' : 'habilitacao'}.${name}`
            if (professionalErrors[field]) {
              setProfessionalErrors(previous => Object.fromEntries(Object.entries(previous).filter(([key]) => key !== field)))
              setProblem('')
            }
          }} />
        <div className="reg-actions">
          <Button type="button" secondary disabled={busy} onClick={() => { setProblem(''); navigate('/cadastro/perfil') }}>Voltar</Button>
          <Button busy={busy} pendingLabel="Criando conta…">Criar conta</Button>
        </div>
      </form>
    </CompactLayout>
  }

  if (pathname === '/cadastro/perfil') {
    if (receipt) return <Navigate replace to="/cadastro/confirmacao" />
    if (!advanced) return <Navigate replace to="/cadastro" />
    return <CompactLayout>
      <Steps second professional={Boolean(profile && profile !== 'CLIENTE')} />
      <h1 className="reg-heading-focus" tabIndex={-1}>Como deseja usar o MUV?</h1>
      <p className="reg-lead">Escolha seu perfil inicial. Você poderá adicionar outras atuações na mesma conta.</p>
      <form onSubmit={submit}>
        <fieldset className="reg-options" disabled={busy}>
          <legend>Perfil inicial <span className="auth-required" aria-hidden="true">*</span></legend>
          <div className="reg-cards">
            {profileKeys.map(key => {
              const { title, text, Icon } = profiles[key]
              return <label className="reg-card" key={key}>
                <input type="radio" name="perfilInicial" value={key} aria-label={title} aria-describedby={`perfil-${key}`} checked={profile === key} onChange={() => { setProfile(key); setProfessionalErrors({}); setProblem('') }} />
                <span className="reg-card-icon"><Icon aria-hidden="true" /></span>
                <span className="reg-card-text"><strong>{title}</strong><span id={`perfil-${key}`}>{text}</span></span>
              </label>
            })}
          </div>
          {terms?.disponivel ? <label className="reg-accept">
            <input type="checkbox" checked={accepted} onChange={event => setAccepted(event.target.checked)} aria-describedby={terms.experimental ? undefined : "reg-doc-note"} required />
            <span>{terms?.experimental ? 'Confirmo que os dados informados estão corretos.' : 'Aceito os Termos de Uso e a Política de Privacidade.'} <span className="auth-required" aria-hidden="true">*</span></span>
          </label> : null}
          {!terms?.experimental && <p className="auth-hint reg-policy" id="reg-doc-note">
            {terms?.disponivel && terms.url
              ? <a className="auth-link" href={terms.url} target="_blank" rel="noreferrer">Consultar Termos de Uso e Política de Privacidade</a>
              : 'Os documentos necessários para o cadastro estão indisponíveis.'}
          </p>}
        </fieldset>
        {problem && <Notice error>{problem}</Notice>}
        <div className="reg-actions">
          <Button type="button" secondary disabled={busy} onClick={() => navigate('/cadastro')}>Voltar</Button>
          <Button disabled={!profile || !accepted || !terms?.disponivel} busy={busy} pendingLabel="Criando conta…">{profile && profile !== 'CLIENTE' ? 'Continuar' : 'Criar conta'}</Button>
        </div>
      </form>
    </CompactLayout>
  }

  if (pathname !== '/cadastro') return <Navigate replace to="/cadastro" />

  const field = (name: keyof Draft, label: string, props: Partial<Parameters<typeof Field>[0]> = {}) =>
    <Field {...props} key={name} label={label} name={name} required markRequired value={draft[name]} error={errors[name]}
      onChange={event => setField(name, name === 'cpf' ? cpfMask(event.target.value) : name === 'telefone' ? phoneMask(event.target.value) : name === 'dataNascimento' ? birthDateMask(event.target.value) : event.target.value)} />

  return <AuthLayout className="reg-personal" title="Criar sua conta" intro="Preencha seus dados para começar.">
    <Steps professional={Boolean(profile && profile !== 'CLIENTE')} />
    <form noValidate onSubmit={next}>
      <h2 className="reg-personal-title"><span className="reg-card-icon"><LuUserRound aria-hidden="true" /></span> Dados pessoais</h2>
      {problem && <Notice error>{problem}</Notice>}
      <fieldset className="reg-fields" disabled={ageCheck.busy}>
        <div className="reg-span">{field('nome', 'Nome completo', { autoComplete: 'name', placeholder: 'Nome completo', maxLength: 255 })}</div>
        {field('cpf', 'CPF', { inputMode: 'numeric', placeholder: '000.000.000-00' })}
        {field('telefone', 'Telefone', { type: 'tel', autoComplete: 'tel', placeholder: '(85) 90000-0000' })}
        <GenderField value={draft.genero} error={errors.genero} onChange={value => setField('genero', value)} />
        {field('dataNascimento', 'Data de nascimento', { inputMode: 'numeric', autoComplete: 'bday', placeholder: 'DD/MM/AAAA', hint: 'Idade mínima: 18 anos completos.' })}
        <div className="reg-span">{field('email', 'E-mail', { type: 'email', autoComplete: 'email', placeholder: 'voce@exemplo.com', maxLength: 255 })}</div>
        {field('senha', 'Senha', { password: true, autoComplete: 'new-password', hint: passwordHint })}
        {field('confirmacaoSenha', 'Confirmar senha', { password: true, autoComplete: 'new-password' })}
      </fieldset>
      <div className="reg-actions">
        <Button busy={ageCheck.busy} pendingLabel="Verificando…">Continuar</Button>
      </div>
    </form>
  </AuthLayout>
}
