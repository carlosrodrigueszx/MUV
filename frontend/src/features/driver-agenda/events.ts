import type { AgendaEvents, Block, Negotiation, Trip } from "./api";
import { occursOn, tripOnDay } from "./dates";

export type AgendaEvent =
  | { kind: "block"; data: Block }
  | { kind: "trip"; data: Trip }
  | { kind: "negotiation"; data: Negotiation };

function startOn(event: AgendaEvent, day: string) {
  if (event.kind === "block") return event.data.inicio ?? "";
  return event.data.partida.startsWith(day) ? event.data.partida.slice(11) : "";
}

export function eventsOn(agenda: AgendaEvents, day: string) {
  const events: AgendaEvent[] = [
    ...agenda.bloqueios.filter(block => occursOn(block, day)).map(data => ({ kind: "block" as const, data })),
    ...agenda.viagens.filter(trip => tripOnDay(trip, day)).map(data => ({ kind: "trip" as const, data })),
    ...agenda.negociacoes.filter(trip => tripOnDay(trip, day)).map(data => ({ kind: "negotiation" as const, data })),
  ];

  return events.sort((a, b) => startOn(a, day).localeCompare(startOn(b, day)));
}
