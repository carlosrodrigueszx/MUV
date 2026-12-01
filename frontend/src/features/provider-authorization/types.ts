export type Region = { cidade: string; estado: string };
export type Authorization = {
  id: number;
  modalidade: "PESSOA" | "ENCOMENDA";
  situacao: "PENDENTE" | "APROVADO" | "REJEITADO";
  solicitadaEm: string;
  decididaEm: string | null;
  justificativa: string | null;
};
export type Provider = {
  tipo: "AUTONOMO" | "EMPRESA";
  razaoSocial: string | null;
  nomeFantasia: string | null;
  documentoMascarado: string;
  regioes: Region[];
  autorizacoes: Authorization[];
};
export type AccountProfiles = {
  id: number;
  nome: string;
  email: string;
  clienteAtivo: boolean;
  administrador: boolean;
  prestador: Provider | null;
};
export type AdminItem = {
  id: number;
  prestadorId: number;
  prestador: string;
  tipo: "AUTONOMO" | "EMPRESA";
  documentoMascarado: string;
  modalidade: "PESSOA" | "ENCOMENDA";
  situacao: "PENDENTE" | "APROVADO" | "REJEITADO";
  solicitadaEm: string;
  regioes: Region[];
};
export type History = {
  id: number;
  situacaoAnterior: string | null;
  situacaoNova: string;
  justificativa: string | null;
  autor: string;
  dataHora: string;
};
export type AdminDetail = { autorizacao: AdminItem; historico: History[] };
export type Page<T> = { itens: T[]; pagina: number; tamanho: number; total: number };


export type ProfessionalData = {
  habilitacao: { cnh: string; categoria: string; validade: string; ear: boolean } | null;
  empresa: {
    cnpj: string; razaoSocial: string; nomeFantasia?: string; telefone: string; email: string; cep: string;
    logradouro: string; numero: string; complemento?: string; bairro: string; municipio: string; uf: string;
    declarouResponsabilidade: boolean;
  } | null;
  modalidades?: Array<"PESSOAS" | "ENCOMENDAS">;
};
