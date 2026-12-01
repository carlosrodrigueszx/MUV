import { MAX_PASSAGEIROS, MIN_PASSAGEIROS } from "./passageirosLimites.ts";
import { campoEnderecoInvalido, lerEndereco, type Endereco } from "./endereco.ts";
import { campoEncomendaInvalido, lerEncomenda, lerHorarioColeta, type DadosEncomenda } from "./encomenda.ts";

export const MAX_PARADAS = 10;

export interface TripCriteria {
  origin: Endereco | string;
  destination: Endereco | string;
  stops: Array<Endereco | string>;
  departure: string;
  returnAt?: string;
  passengers: number;
  details?: string;
}

export function tripDetails(trip?: TripCriteria) {
  // Older drafts stored the trip notes alongside the initial offer.
  const legacy = trip as (TripCriteria & { offer?: { terms?: string } }) | undefined;
  return (legacy?.details ?? legacy?.offer?.terms)?.trim() || undefined;
}

export interface PlanejamentoEncomenda {
  origin: Endereco;
  destination: Endereco;
  departure: string;
  dadosEncomenda: DadosEncomenda;
}

export interface TripNavigationState {
  encomenda?: PlanejamentoEncomenda;
  trip?: TripCriteria;
  prestadorId?: number;
}

export function validateTrip(form: FormData, roundTrip: boolean, now = new Date()) {
  const value = (name: string) => String(form.get(name) ?? "").trim();
  const origin = form.has("origem.cep") ? lerEndereco(form, "origem") : value("embarque");
  const destination = form.has("destino.cep") ? lerEndereco(form, "destino") : value("destino");
  const prefixosParadas = form.getAll("paradaEndereco").map(String);
  const stops: TripCriteria["stops"] = prefixosParadas.length
    ? prefixosParadas.map(prefix => lerEndereco(form, prefix))
    : form.getAll("parada").map(stop => String(stop).trim());
  const departure = `${value("dataIda")}T${value("horaIda")}`;
  const returnAt = roundTrip ? `${value("dataRetorno")}T${value("horaRetorno")}` : undefined;
  const passengers = Number(value("passageiros"));
  const details = value("condicoes");

  if (!origin) return { error: "Informe o ponto de embarque.", field: "embarque" } as const;
  if (!destination) return { error: "Informe o destino.", field: "destino" } as const;
  const erroEndereco = validarEnderecos(origin, destination);
  if (erroEndereco) return erroEndereco;
  if (stops.length > MAX_PARADAS) {
    return { error: `O roteiro pode ter até ${MAX_PARADAS} paradas. Remova as paradas excedentes.`, field: "adicionarParada" } as const;
  }
  for (const [index, prefix] of prefixosParadas.entries()) {
    const campo = campoEnderecoInvalido(lerEndereco(form, prefix));
    if (campo) return { error: `Confira o campo ${campo.label} da parada ${index + 1}.`, field: `${prefix}.${campo.key}` } as const;
  }
  if (stops.includes("")) return { error: "Informe o local de cada parada ou remova a parada vazia.", field: "parada" } as const;
  const departureTime = new Date(departure).getTime();
  if (!Number.isFinite(departureTime) || departureTime <= now.getTime()) {
    return { error: "Informe uma data e um horário de ida futuros.", field: "dataIda" } as const;
  }
  if (returnAt && !(new Date(returnAt).getTime() > departureTime)) {
    return { error: "O retorno deve ocorrer depois da partida.", field: "dataRetorno" } as const;
  }
  if (!Number.isInteger(passengers) || passengers < MIN_PASSAGEIROS || passengers > MAX_PASSAGEIROS) {
    return { error: "Informe uma quantidade inteira e positiva de passageiros.", field: "passageiros" } as const;
  }
  if (details.length > 4000) {
    return { error: "Informe até 4.000 caracteres nas condições da viagem.", field: "condicoes" } as const;
  }

  const trip: TripCriteria = { origin, destination, stops, departure, passengers };
  if (returnAt) trip.returnAt = returnAt;
  if (details) trip.details = details;
  return { trip } as const;
}

function validarEnderecos(origin: Endereco | string, destination: Endereco | string) {
  for (const [prefix, endereco, local] of [
    ["origem", origin, "da origem"], ["destino", destination, "do destino"],
  ] as const) {
    if (typeof endereco === "string") continue;
    const campo = campoEnderecoInvalido(endereco);
    if (campo) return { error: `Confira o campo ${campo.label} ${local}.`, field: `${prefix}.${campo.key}` } as const;
  }
}

export function validarPlanejamentoEncomenda(form: FormData, now = new Date()) {
  const origin = lerEndereco(form, "origem");
  const destination = lerEndereco(form, "destino");
  const erroEndereco = validarEnderecos(origin, destination);
  if (erroEndereco) return erroEndereco;
  const departure = lerHorarioColeta(form);
  if (!departure || !(new Date(`${departure}-03:00`).getTime() > now.getTime())) {
    return { error: "Informe uma data e um horário de coleta futuros.", field: "partida" } as const;
  }
  const dadosEncomenda = lerEncomenda(form);
  const campo = campoEncomendaInvalido(dadosEncomenda);
  if (campo) return { error: "Confira os dados obrigatórios da encomenda.", field: campo } as const;
  const encomenda: PlanejamentoEncomenda = { origin, destination, departure, dadosEncomenda };
  return { encomenda } as const;
}
