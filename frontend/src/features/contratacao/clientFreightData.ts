import {
  createFreightHistoryService,
  type FreightHistoryRecord,
} from "../freight-history";
import { detalhar } from "./api";

const historico = createFreightHistoryService({
  baseUrl: import.meta.env.VITE_API_URL ?? "",
});

export function acessoNegado(erro: unknown) {
  return erro instanceof Error && "status" in erro &&
    (erro.status === 401 || erro.status === 403 || erro.status === 404);
}

function prazo(signal: AbortSignal) {
  return AbortSignal.any([signal, AbortSignal.timeout(15_000)]);
}

export function consultarHistoricoCliente(signal: AbortSignal, ativos = false) {
  return historico.list({
    profile: "cliente",
    modality: "todas",
    status: ativos ? "Contratado" : "todas",
    periodPreset: "all",
    periodStart: "",
    periodEnd: "",
  }, prazo(signal));
}

export async function consultarFreteCliente(id: string, signal: AbortSignal) {
  const detalhe = await detalhar(id, prazo(signal));
  if (String(detalhe.frete.id) !== id) throw new Error("A consulta retornou outro frete.");
  return detalhe;
}

export function registroDoFrete(registros: FreightHistoryRecord[], id: number) {
  return registros.find(registro => registro.id === `FR-${id}`);
}
