import type { Profile } from './data'

export type ProfessionalDraft = Record<string, string>
export const professionalPayload = (profile: Profile, draft: ProfessionalDraft) => {
  const selected = ['PESSOAS', 'ENCOMENDAS'].filter(value => draft[value] === 'true')
  if (profile === 'EMPRESA') {
    const { cnpj, razaoSocial, nomeFantasia, telefone, email, cep, logradouro, numero, complemento, bairro, municipio, uf } = draft
    return { empresa: { cnpj, razaoSocial, nomeFantasia, telefone, email, cep, logradouro, numero,
      complemento, bairro, municipio, uf, declarouResponsabilidade: draft.responsabilidade === 'true' }, modalidades: selected }
  }
  const { cnh, categoria, validade, ear } = draft
  const [day, month, year] = validade.split('/')
  return { habilitacao: { cnh, categoria, validade: `${year}-${month}-${day}`, ear: ear === 'true' }, modalidades: selected }
}

export function validateProfessionalDate(value: string, today: string) {
  const [day, month, year] = value.split('/')
  const iso = `${year}-${month}-${day}`
  const parsed = new Date(iso + 'T00:00:00Z')
  if (!/^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(iso) ||
      !Number.isFinite(parsed.getTime()) || parsed.toISOString().slice(0, 10) !== iso) return 'Informe uma data válida.'
  if (iso < today) return 'Informe uma habilitação dentro da validade.'
}
