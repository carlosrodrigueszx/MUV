import { LuBuilding2, LuChevronDown, LuContact, LuMail, LuMapPin, LuPackage, LuShieldCheck, LuUsers } from 'react-icons/lu'
import { Field } from '../auth/components'
import { CamposEndereco } from '../trip-planning/CamposEndereco'
import type { Endereco } from '../trip-planning/endereco'
import { useState } from 'react'
import { birthDateMask, phoneMask } from './data'
import type { Profile } from './data'

const categories = ['A', 'B', 'C', 'D', 'E', 'AB', 'AC', 'AD', 'AE']
const states = 'AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' ')
const modalities = [
  { value: 'PESSOAS', title: 'Frete de pessoas', description: 'Transporte de passageiros com origem e destino definidos.', Icon: LuUsers },
  { value: 'ENCOMENDAS', title: 'Frete de encomendas', description: 'Coleta e entrega de volumes com veículo compatível.', Icon: LuPackage },
]

import type { ProfessionalDraft } from './professionalData'

function CompanyAddress({
  value,
  onChange,
  disabled,
  errors,
}: {
  value: ProfessionalDraft;
  onChange: (name: string, value: string) => void;
  disabled: boolean;
  errors: Record<string, string>;
}) {
  const [aviso, setAviso] = useState("");

  const inicial: Endereco = {
    cidade: value.municipio ?? "",
    uf: value.uf ?? "",
    cep: value.cep ?? "",
    logradouro: value.logradouro ?? "",
    numero: value.numero ?? "",
    bairro: value.bairro ?? "",
    complemento: value.complemento ?? "",
  };

  const erro = (campo: string) =>
    errors[`dadosProfissionais.empresa.${campo}`];

  function atualizarEndereco(campos: Partial<Endereco>) {
    for (const [campo, conteudo] of Object.entries(campos)) {
      onChange(campo === "cidade" ? "municipio" : campo, conteudo);
    }
  }

  return (
    <div className="mt-3 min-w-0">
      <CamposEndereco
        prefix="empresa-endereco"
        titulo="Dados do endereço"
        inicial={inicial}
        disabled={disabled}
        onCamposChange={atualizarEndereco}
        anunciar={setAviso}
        limites={{
          cidade: 120,
          logradouro: 255,
          numero: 32,
          bairro: 120,
          complemento: 120,
        }}
        errosExternos={{
          cidade: erro("municipio"),
          uf: erro("uf"),
          cep: erro("cep"),
          logradouro: erro("logradouro"),
          numero: erro("numero"),
          bairro: erro("bairro"),
          complemento: erro("complemento"),
        }}
      />
      <p role="status" aria-live="polite" className="mt-2 text-xs text-[#637479]">
        {aviso}
      </p>
    </div>
  );
}

export function ProfessionalFields({ profile, value, onChange, disabled, errors, fixedIdentity = false, assistCompanyAddress = false }: {
  profile: Profile; value: ProfessionalDraft; onChange: (name: string, value: string) => void;
  disabled: boolean; fixedIdentity?: boolean; assistCompanyAddress?: boolean; errors: Record<string, string>;
}) {
  const company = profile === 'EMPRESA'
  const error = (name: string) => errors[`dadosProfissionais.${company ? 'empresa' : 'habilitacao'}.${name}`]
  const field = (name: string, label: string, props: Partial<Parameters<typeof Field>[0]> = {}) =>
    <Field label={label} name={name} required markRequired {...props} value={value[name] ?? ''} error={error(name)}
      onChange={event => onChange(name, name === 'telefone' ? phoneMask(event.target.value)
        : name === 'validade' ? birthDateMask(event.target.value)
          : name === 'cnh' ? event.target.value.replace(/\D/g, '').slice(0, 11) : event.target.value)} />
  const select = (name: string, label: string, options: string[]) => <div className="auth-field">
    <label htmlFor={name}>{label} <span className="auth-required" aria-hidden="true">*</span></label>
    <div className="reg-select-wrap">
      <select id={name} name={name} disabled={fixedIdentity && name === 'categoria'} required value={value[name] ?? ''} onChange={event => onChange(name, event.target.value)}
        aria-invalid={Boolean(error(name))} aria-describedby={error(name) ? name + '-error' : undefined}>
        <option value="" disabled>Selecione</option>
        {options.map(option => <option key={option}>{option}</option>)}
      </select>
      <LuChevronDown aria-hidden="true" size={18} />
    </div>
    {error(name) && <p className="auth-field-error" id={name + '-error'} role="alert">{error(name)}</p>}
  </div>
  return <fieldset className="reg-options" disabled={disabled}>
    {company ? <>
      <section className="reg-prof-section">
        <h2><LuBuilding2 aria-hidden="true" />Identificação da empresa</h2>
        <div className="reg-prof-row">
          {field('cnpj', 'CNPJ', { inputMode: 'numeric', pattern: '[0-9]{14}|[0-9]{2}\\.[0-9]{3}\\.[0-9]{3}/[0-9]{4}-[0-9]{2}', maxLength: 18, readOnly: fixedIdentity })}
          {field('razaoSocial', 'Razão social', { maxLength: 255 })}
          {field('nomeFantasia', 'Nome fantasia', { required: false, markRequired: false, maxLength: 255 })}
        </div>
      </section>
      <section className="reg-prof-section">
        <h2><LuMail aria-hidden="true" />Contato comercial</h2>
        <div className="reg-prof-row">
          {field('telefone', 'Telefone comercial', { type: 'tel', inputMode: 'tel', pattern: '.*[0-9].*', maxLength: 20 })}
          {field('email', 'E-mail comercial', { type: 'email', maxLength: 255 })}
        </div>
      </section>
      <section className="reg-prof-section">
        <h2><LuMapPin aria-hidden="true" />Endereço cadastral</h2>
        <p className="auth-hint">As regiões de atendimento são configuradas no perfil operacional.</p>
        {assistCompanyAddress ? (
          <CompanyAddress
            value={value}
            onChange={onChange}
            disabled={disabled}
            errors={errors}
          />
        ) : <>
          <div className="reg-prof-row">
            {field('cep', 'CEP', { inputMode: 'numeric', pattern: '[0-9]{5}-?[0-9]{3}', maxLength: 9 })}
            {field('logradouro', 'Logradouro', { maxLength: 255 })}
            {field('numero', 'Número', { maxLength: 32 })}
          </div>
          <div className="reg-prof-row">
            {field('complemento', 'Complemento', { required: false, markRequired: false, maxLength: 120 })}
            {field('bairro', 'Bairro', { maxLength: 120 })}
            {field('municipio', 'Município', { maxLength: 120 })}
            {select('uf', 'UF', states)}
          </div>
        </>}
      </section>
    </> : <section className="reg-prof-section">
      <h2><LuContact aria-hidden="true" />Habilitação profissional</h2>
      <div className="reg-prof-row">
        {field('cnh', 'Número da CNH', { inputMode: 'numeric', pattern: '[0-9]{11}', readOnly: fixedIdentity })}
        {select('categoria', 'Categoria', categories)}
        {field('validade', 'Data de validade', { inputMode: 'numeric', placeholder: 'DD/MM/AAAA', pattern: '[0-9]{2}/[0-9]{2}/[0-9]{4}' })}
      </div>
      <fieldset className="reg-options reg-prof-ear">
        <legend>Exerce atividade remunerada (EAR)? <span className="auth-required" aria-hidden="true">*</span></legend>
        <p className="auth-hint">A declaração de atividade remunerada é informada pelo titular.</p>
        {[['true', 'Sim'], ['false', 'Não']].map(([key, label]) => <label key={key}>
          <input type="radio" name="ear" required checked={value.ear === key} onChange={() => onChange('ear', key)} />{label}
        </label>)}
      </fieldset>
    </section>}
    {profile === 'MOTORISTA_VINCULADO' ? <div className="reg-prof-summary">
      <strong>Vínculo e autorização</strong>
      <p>O cadastro registra sua habilitação. O vínculo é gerenciado pela empresa na área de motoristas. A autorização por modalidade é vinculada ao prestador.</p>
    </div> : <fieldset className="reg-options reg-prof-section">
      <legend className="reg-prof-legend">Modalidades pretendidas</legend>
      <p className="auth-hint">A solicitação de autorização é feita na página Autorizações.</p>
      <div className="reg-cards">{modalities.map(({ value: key, title, description, Icon }) => <label className="reg-card" key={key}>
        <input type="checkbox" checked={value[key] === 'true'} onChange={event => onChange(key, String(event.target.checked))} />
        <span className="reg-card-icon"><Icon aria-hidden="true" /></span>
        <span className="reg-card-text"><strong>{title}</strong><span>{description}</span></span>
      </label>)}</div>
    </fieldset>}
    {company && <section className="reg-prof-section">
      <h2><LuShieldCheck aria-hidden="true" />Responsável pela empresa</h2>
      <label className="reg-accept">
        <input type="checkbox" required checked={value.responsabilidade === 'true'}
          onChange={event => onChange('responsabilidade', String(event.target.checked))} />
        Declaro ser responsável pela organização.
      </label>
    </section>}
  </fieldset>
}
