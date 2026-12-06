import { refreshCsrf } from "../auth/api";

export type BlockPayload = {
  data: string;
  inicio: string | null;
  fim: string | null;
  motivo: string;
  semanal: boolean;
};

export type Block = BlockPayload & { id: string };

export type Trip = {
  id: number;
  partida: string;
  retorno: string | null;
  origem: string;
  destino: string;
  passageiro: string;
  status: string;
  designado: boolean;
};

export type Negotiation = Pick<Trip, "id" | "partida" | "retorno" | "destino">;

export type AgendaEvents = {
  bloqueios: Block[];
  viagens: Trip[];
  negociacoes: Negotiation[];
};

export type Agenda = AgendaEvents & {
  contaId: number;
  hoje: string;
  online: boolean;
  proximaViagem: Trip | null;
};

const base = "/api/auth/agenda-motorista";

async function check(response: Response, fallback: string) {
  if (response.ok) return;
  if (response.status === 401) throw new Error("Sua sessão expirou. Entre novamente para acessar a agenda.");
  if (response.status === 404) throw new Error("O bloqueio foi alterado ou removido. Atualize a agenda e tente novamente.");
  const problem = await response.json().catch(() => null) as { detail?: string } | null;
  throw new Error(problem?.detail ?? fallback);
}

export async function loadAgenda(month: string | null, signal: AbortSignal): Promise<Agenda> {
  const path = month ? `${base}?mes=${month}-01` : base;
  const response = await fetch(path, { signal, cache: "no-store" });
  await check(response, "Não foi possível carregar a agenda.");
  return response.json();
}

async function mutate(path: string, method: "POST" | "PUT" | "DELETE", data?: object) {
  const { cabecalho, token } = await refreshCsrf();
  const response = await fetch(base + path, {
    method,
    headers: { [cabecalho]: token, ...(data && { "Content-Type": "application/json" }) },
    body: data && JSON.stringify(data),
  });
  await check(response, "Não foi possível atualizar a agenda. Tente novamente.");
}

export const saveBlock = (id: string, data: BlockPayload, isNew: boolean) =>
  mutate(`/bloqueios/${id}`, isNew ? "POST" : "PUT", data);

export const removeBlock = (id: string) => mutate(`/bloqueios/${id}`, "DELETE");

export const setAvailability = (online: boolean) => mutate("/disponibilidade", "PUT", { online });
