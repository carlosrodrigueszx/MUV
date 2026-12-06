import type { autonomousPortal } from "../auth/portals";
import type { Block, BlockPayload, Negotiation, Trip } from "./api";

const dayMs = 86_400_000;
const monthLabel = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });
const dayLabel = new Intl.DateTimeFormat("pt-BR", { weekday: "long", month: "long", day: "numeric", timeZone: "UTC" });
const shortDate = new Intl.DateTimeFormat("pt-BR", { month: "short", day: "numeric", timeZone: "UTC" });

const dateFor = (day: string) => new Date(`${day.slice(0, 10)}T00:00:00Z`);
const isoDay = (date: Date) => date.toISOString().slice(0, 10);
export const monthTitle = (month: string) => monthLabel.format(dateFor(`${month}-01`));
export const dayTitle = (day: string) => dayLabel.format(dateFor(day));
export const shortDay = (day: string) => shortDate.format(dateFor(day));
export const time = (value: string) => value.includes("T") ? value.slice(11, 16) : value.slice(0, 5);

export function moveMonth(month: string, offset: number) {
  const date = dateFor(`${month}-01`);
  date.setUTCMonth(date.getUTCMonth() + offset);
  return isoDay(date).slice(0, 7);
}

export function monthDays(month: string) {
  const first = dateFor(`${month}-01`);
  const last = dateFor(`${moveMonth(month, 1)}-01`);
  last.setUTCDate(0);
  const start = first.getTime() - first.getUTCDay() * dayMs;
  const end = last.getTime() + (6 - last.getUTCDay()) * dayMs;
  return Array.from({ length: (end - start) / dayMs + 1 }, (_, index) => isoDay(new Date(start + index * dayMs)));
}

export function occursOn(block: Pick<Block, "data" | "semanal">, day: string) {
  if (block.data === day) return true;
  return block.semanal && day > block.data && (dateFor(day).getTime() - dateFor(block.data).getTime()) % (7 * dayMs) === 0;
}

export function overlapsBlock(candidate: BlockPayload, existing: Block) {
  const laterDate = candidate.data > existing.data ? candidate.data : existing.data;
  return occursOn(candidate, laterDate) && occursOn(existing, laterDate)
    && (candidate.inicio ? time(candidate.inicio) : "00:00") < (existing.fim ? time(existing.fim) : "24:00")
    && (existing.inicio ? time(existing.inicio) : "00:00") < (candidate.fim ? time(candidate.fim) : "24:00");
}

export function tripOnDay(trip: Trip | Negotiation, day: string) {
  const departure = trip.partida.slice(0, 10);
  return departure === day || (day > departure && !!trip.retorno && trip.retorno > `${day}T00:00:00`);
}

export type AgendaPortal = "/motorista" | typeof autonomousPortal;

export function tripPath(trip: Trip, portal: AgendaPortal) {
  if (trip.designado) return `${portal}/fretes/${trip.id}/execucao`;
  return trip.status === "AGUARDANDO_DESIGNACAO" ? `${portal}/fretes/${trip.id}/designacao` : undefined;
}
