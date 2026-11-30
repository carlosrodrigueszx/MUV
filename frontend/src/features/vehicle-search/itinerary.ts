import type { Estimativa } from "../freight-estimate/EstimativaFrete";
import type { FuelType } from "../vehicles/types";
import type { Rota } from "../propostas/api";
import type { TripCriteria } from "../trip-planning/criteria";
import { enderecoApi, type Endereco } from "../trip-planning/endereco";

export type Itinerary = {
  estimativa: Estimativa;
  precosCombustivelPorLitro?: Partial<Record<FuelType, number>>;
  percurso: Rota & { distanciaKm: number | null; segundosPorTrecho: Array<number | null> };
};

export async function loadItinerary(trip: TripCriteria, signal: AbortSignal): Promise<Itinerary | undefined> {
  const points = [trip.origin, ...trip.stops, trip.destination];
  if (!points.every((point): point is Endereco => typeof point !== "string")) return undefined;
  const addresses = points.map(enderecoApi);
  const csrf = await fetch("/api/auth/csrf", { cache: "no-store", signal });
  if (!csrf.ok) throw new Error("Não foi possível verificar a sessão.");
  const { headerName, token } = await csrf.json() as { headerName: string; token: string };
  const response = await fetch("/api/cliente/solicitacoes?estimativa&percurso", {
    method: "POST", signal,
    headers: { "Content-Type": "application/json", [headerName]: token },
    body: JSON.stringify({ origem: addresses[0], destino: addresses.at(-1), paradas: addresses.slice(1, -1) }),
  });
  if (!response.ok) throw new Error("Não foi possível consultar o trajeto e a estimativa.");
  return await response.json() as Itinerary;
}
