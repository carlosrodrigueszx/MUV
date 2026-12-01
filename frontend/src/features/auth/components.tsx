import { useId, useState } from 'react'
import type { InputHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { LuEye, LuEyeOff } from 'react-icons/lu'
import routeIcon from '../../assets/figma/route.svg'
import { usePortalHome } from "./session"
import './auth.css'

export function Brand() {
  const home = usePortalHome()
  return <Link to={home} className="auth-brand" aria-label="Início do MUV">
    <span className="auth-brand-mark"><img src={routeIcon} alt="" /></span><span>MUV</span>
  </Link>
}

export function AuthLayout({ title, intro, children, className }: { title: string; intro: string; children: ReactNode; className?: string }) {
  return <div className={className ? "auth-layout " + className : "auth-layout"}>
    <header className="auth-mobile"><Brand /></header>
    <aside className="auth-institution">
      <Brand />
      <div className="auth-institution-copy">
        <p>Conectando<br />pessoas,<br />encomendas<br />e destinos.</p>
        <span>Encontre prestadores de transporte e solicite<br className="auth-wide-break" /> fretes em um só lugar.</span>
      </div>
    </aside>
    <div className="auth-side">
      <main className="auth-main">
        <section className="auth-content" aria-labelledby="auth-title">
          <h1 id="auth-title">{title}</h1>
          <p className="auth-intro">{intro}</p>
          {children}
        </section>
      </main>
      <footer className="auth-footer">Fretes de pessoas e encomendas · MUV</footer>
    </div>
  </div>
}

interface FieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  error?: string
  hint?: string
  password?: boolean
  markRequired?: boolean
}

export function Field({ label, error, hint, password, markRequired, ...props }: FieldProps) {
  const id = useId()
  const [visible, setVisible] = useState(false)
  const visibleHint = hint !== error ? hint : undefined
  const describedBy = [visibleHint && id + '-hint', error && id + '-error'].filter(Boolean).join(' ')
  const Icon = visible ? LuEyeOff : LuEye
  return <div className="auth-field">
    <label htmlFor={id}>{label}{markRequired && <span className="auth-required" aria-hidden="true"> *</span>}</label>
    <div className={password ? 'auth-input-wrap auth-password' : 'auth-input-wrap'}>
      <input {...props} id={id} type={password ? (visible ? 'text' : 'password') : props.type}
        aria-invalid={Boolean(error)} aria-describedby={describedBy || undefined} />
      {password && <button type="button" className="auth-eye" aria-controls={id}
        aria-label={visible ? 'Ocultar ' + label.toLowerCase() : 'Mostrar ' + label.toLowerCase()}
        onClick={() => setVisible(!visible)}><Icon aria-hidden="true" size={19} /></button>}
    </div>
    {visibleHint && <p id={id + '-hint'} className="auth-hint">{visibleHint}</p>}
    {error && <p id={id + '-error'} className="auth-field-error" role="alert">{error}</p>}
  </div>
}

export function Button({ children, busy, pendingLabel, secondary, disabled, onClick, type = 'submit' }: {
  children: ReactNode; busy?: boolean; pendingLabel?: string; secondary?: boolean; disabled?: boolean
  onClick?: () => void; type?: 'button' | 'submit'
}) {
  return <><button type={type} className={'auth-button' + (secondary ? ' auth-secondary' : '')}
    disabled={disabled || busy} aria-busy={busy || undefined} onClick={onClick}>
    {busy ? pendingLabel : children}
  </button>{busy && <span className="sr-only" role="status">{pendingLabel}</span>}</>
}

export function Notice({ children, error = false }: { children: ReactNode; error?: boolean }) {
  return <p className={'auth-notice' + (error ? ' auth-notice-error' : '')} role={error ? 'alert' : 'status'}>{children}</p>
}
