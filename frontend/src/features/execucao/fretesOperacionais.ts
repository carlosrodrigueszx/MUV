import { autonomousPortal, type ProfessionalPortal } from "../auth/portals";
import { ErroConsultaPortal } from "./consultaPortal";

export const situacoesOperacionais = {
  AGUARDANDO_DESIGNACAO: "Aguardando designação",
  PRONTO_INICIO: "Pronto para início",
  EM_EXECUCAO: "Em execução",
  INTERROMPIDO: "Interrompido",
} as const;

type Situacao = keyof typeof situacoesOperacionais;
type Acao = "DESIGNAR_RECURSOS" | "DESIGNAR_VEICULO" | "ACOMPANHAR_EXECUCAO";

export type FreteOperacional = {
  freteId: number;
  modalidade: "PESSOA" | "ENCOMENDA";
  origem: string;
  destino: string;
  partidaPrevista: string;
  situacao: Situacao;
  valorContratado: number | null;
  designacao: { motorista: string; veiculo: string; placa: string } | null;
  acao: Acao | null;
};

export type PaginaFretesOperacionais = { itens: FreteOperacional[]; proximoCursor: string | null };

export async function consultarFretesOperacionais(portal: ProfessionalPortal, signal: AbortSignal, filtros: {
  situacao?: string;
  cursor?: string;
  tamanho?: number;
} = {}) {
  const contextos = {
    [autonomousPortal]: "AUTONOMO",
    "/prestador": "EMPRESA",
    "/motorista": "MOTORISTA_VINCULADO",
  };
  const params = new URLSearchParams({ contexto: contextos[portal] });
  if (filtros.situacao) params.set("situacao", filtros.situacao);
  if (filtros.cursor) params.set("cursor", filtros.cursor);
  if (filtros.tamanho !== undefined) params.set("tamanho", String(filtros.tamanho));
  const response = await fetch(`/api/fretes/operacionais?${params}`, { signal, cache: "no-store" });
  if (!response.ok) throw new ErroConsultaPortal(response.status);
  return response.json() as Promise<PaginaFretesOperacionais>;
}

export async function verificarContextoMotorista(signal: AbortSignal) {
  try {
    await consultarFretesOperacionais("/motorista", signal, { tamanho: 1 });
    return true;
  } catch (erro) {
    if (erro instanceof ErroConsultaPortal && erro.status === 403) return false;
    throw erro;
  }
}
