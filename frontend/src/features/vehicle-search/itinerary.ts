import type { Estimativa } from "../freight-estimate/EstimativaFrete";
import type { FuelType } from "../vehicles/types";
import type { Rota } from "../propostas/api";
import type { TripCriteria } from "../trip-planning/criteria";
import { enderecoApi, type Endereco } from "../trip-planning/endereco.ts";

export type Itinerary = {
  estimativa: Estimativa;
  precosCombustivelPorLitro?: Partial<Record<Exclude<FuelType, "eletrico">, number>>;
  precoEnergiaPorKwh?: number;
  percurso: Rota & { distanciaKm: number | null; segundosPorTrecho: Array<number | null> };
};

export interface ConsultaItinerario {
  consultar(trip: TripCriteria, signal: AbortSignal): Promise<Itinerary | undefined>;
}

type EnderecoApi = ReturnType<typeof enderecoApi>;

interface PedidoItinerario {
  origem: EnderecoApi;
  destino: EnderecoApi;
  paradas: EnderecoApi[];
}

export class ConsultaItinerarioHttpAdapter implements ConsultaItinerario {
  async consultar({ origin, destination, stops }: TripCriteria, signal: AbortSignal) {
    if (typeof origin === "string" || typeof destination === "string"
      || !stops.every((stop): stop is Endereco => typeof stop !== "string")) return undefined;

    return solicitarItinerario({
      origem: enderecoApi(origin),
      destino: enderecoApi(destination),
      paradas: stops.map(enderecoApi),
    }, signal);
  }
}

async function solicitarItinerario(pedido: PedidoItinerario, signal: AbortSignal): Promise<Itinerary> {
  const csrf = await fetch("/api/auth/csrf", { cache: "no-store", signal });
  if (!csrf.ok) throw new Error("Não foi possível verificar a sessão.");
  const { headerName, token } = await csrf.json() as { headerName: string; token: string };
  const response = await fetch("/api/cliente/solicitacoes?estimativa&percurso", {
    method: "POST", signal,
    headers: { "Content-Type": "application/json", [headerName]: token },
    body: JSON.stringify(pedido),
  });
  if (!response.ok) throw new Error("Não foi possível consultar o trajeto e a estimativa.");
  return await response.json() as Itinerary;
}
