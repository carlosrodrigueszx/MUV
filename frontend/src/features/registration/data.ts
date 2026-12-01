import { LuBuilding2, LuCarFront, LuContact, LuTruck } from 'react-icons/lu'
import type { RegistrationReference } from '../auth/api'
import { emailError, passwordError } from '../auth/forms'

export const profiles = {
  CLIENTE: { title: 'Cliente', text: 'Solicite e acompanhe fretes de pessoas ou encomendas.', Icon: LuContact },
  AUTONOMO: { title: 'Prestador autônomo', text: 'Ofereça serviços de frete de forma independente.', Icon: LuTruck },
  EMPRESA: { title: 'Empresa', text: 'Ofereça serviços de frete e gerencie veículos e motoristas.', Icon: LuBuilding2 },
  MOTORISTA_VINCULADO: { title: 'Motorista vinculado', text: 'Realize serviços de frete por meio de vínculo com uma empresa.', Icon: LuCarFront },
}
export type Profile = keyof typeof profiles
export const profileKeys = Object.keys(profiles) as Profile[]
export const genders = {
  FEMININO: 'Feminino',
  MASCULINO: 'Masculino',
  NAO_BINARIO: 'Não binário',
  OUTRO: 'Outro',
  PREFIRO_NAO_INFORMAR: 'Prefiro não informar',
}

export const emptyDraft = { nome: '', cpf: '', telefone: '', genero: '', dataNascimento: '', email: '', senha: '', confirmacaoSenha: '' }
export type Draft = typeof emptyDraft
export type FieldErrors = Partial<Record<keyof Draft, string>>

const digits = (value: string) => value.replace(/\D/g, '')
export function cpfMask(value: string) {
  const n = digits(value).slice(0, 11)
  return n.replace(/^(\d{3})(\d)/, '$1.$2').replace(/^(\d{3}\.\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})$/, (match, first: string, last: string) => n.length > 9 ? first + '-' + last : match)
}

export function phoneMask(value: string) {
  const international = value.startsWith('+')
  const n = digits(value).slice(0, international ? 13 : 11)
  if (international && n.length <= 2) return '+' + n
  const local = international ? n.slice(2) : n
  const prefix = international ? '+' + n.slice(0, 2) + ' ' : ''
  if (!local) return prefix
  if (local.length <= 2) return prefix + '(' + local
  const line = local.slice(2)
  const split = local.length === 11 ? 5 : 4
  return prefix + '(' + local.slice(0, 2) + ') ' + line.slice(0, split) + (line.length > split ? '-' + line.slice(split) : '')
}

export function birthDateMask(value: string) {
  if (!/^[0-9/]*$/.test(value) || digits(value).length > 8) return value
  return digits(value).replace(/^(\d{2})(\d)/, '$1/$2').replace(/^(\d{2}\/\d{2})(\d)/, '$1/$2')
}

function birthDateIso(value: string) {
  const date = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(value.trim())
  if (!date) return ''
  const [, day, month, year] = date
  const y = Number(year), m = Number(month), d = Number(day)
  const leap = y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0)
  const monthDays = [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]
  if (y < 1 || m < 1 || m > 12 || d < 1 || d > monthDays[m - 1]) return ''
  return `${year}-${month}-${day}`
}

export function birthDateError(value: string, reference?: RegistrationReference) {
  if (!value.trim()) return 'Informe sua data de nascimento.'
  const iso = birthDateIso(value)
  if (!iso) return 'Informe uma data válida no formato DD/MM/AAAA.'
  if (reference && iso > reference.hoje) return 'A data de nascimento não pode estar no futuro.'
  if (reference && iso > reference.dataNascimentoLimite) return 'Você precisa ter pelo menos 18 anos para criar uma conta no MUV.'
}

export function normalize(draft: Draft): Draft {
  return { ...draft, nome: draft.nome.trim(), cpf: digits(draft.cpf), dataNascimento: birthDateIso(draft.dataNascimento), email: draft.email.trim().toLowerCase(),
    telefone: draft.telefone.startsWith('+') ? '+' + digits(draft.telefone) : digits(draft.telefone) }
}

function validCpf(value: string) {
  if (value.length !== 11 || /^(\d)\1+$/.test(value)) return false
  return [9, 10].every(length => {
    const sum = [...value.slice(0, length)].reduce((total, digit, i) => total + Number(digit) * (length + 1 - i), 0)
    return Number(value[length]) === (sum % 11 < 2 ? 0 : 11 - sum % 11)
  })
}

export function validate(draft: Draft): FieldErrors {
  const data = normalize(draft)
  return {
    nome: !data.nome ? 'Informe seu nome completo.' : data.nome.length > 255 ? 'Use até 255 caracteres.' : undefined,
    cpf: !data.cpf ? 'Informe seu CPF.' : !validCpf(data.cpf) ? 'Informe um CPF válido.' : undefined,
    telefone: !data.telefone ? 'Informe seu telefone.' : !/^(?:\+55)?[1-9][0-9]{9,10}$/.test(data.telefone) ? 'Informe um telefone brasileiro com DDD.' : undefined,
    genero: !draft.genero ? 'Selecione um gênero.' : !Object.hasOwn(genders, draft.genero) ? 'Selecione um gênero válido.' : undefined,
    dataNascimento: birthDateError(draft.dataNascimento),
    email: emailError(data.email) || undefined,
    senha: !data.senha.trim() ? 'Informe uma senha.' : passwordError(data.senha) || undefined,
    confirmacaoSenha: !data.confirmacaoSenha ? 'Confirme sua senha.' : data.confirmacaoSenha !== data.senha ? 'A confirmação deve corresponder à senha.' : undefined,
  }
}
