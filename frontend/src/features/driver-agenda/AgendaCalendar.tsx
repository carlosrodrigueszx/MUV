import type { AgendaPortal } from "./dates";
import { useState } from "react";
import { LuChevronLeft, LuChevronRight, LuLockKeyhole, LuShieldCheck } from "react-icons/lu";
import type { AgendaEvents } from "./api";
import { AgendaEventDialog } from "./AgendaEventDialog";
import { dayTitle, monthDays, monthTitle, moveMonth, time } from "./dates";
import { eventsOn, type AgendaEvent } from "./events";

const weekdays = ["Dom", "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb"];
const eventColors = {
  trip: "bg-[#e5f2ee] text-[#17695b]",
  negotiation: "bg-[#fff0d8] text-[#925600]",
  block: "bg-[#e1e7e8] text-[#42575d]",
};

function EventLabel({ event, day }: { event: AgendaEvent; day: string }) {
  if (event.kind === "block") {
    const { inicio, fim } = event.data;
    if (!inicio || !fim) return "Dia bloqueado";
    return <>
      <span>{time(inicio)}</span>
      <span>–{time(fim)}</span>
      <span className="basis-full wrap-anywhere">Bloqueado</span>
    </>;
  }
  return <>
    <span className="sr-only">{event.kind === "trip" ? "Frete confirmado" : "Frete em negociação"}</span>
    <span className="wrap-anywhere">{event.data.partida.startsWith(day) ? time(event.data.partida) : "Continuação"}</span>
    <span className="wrap-anywhere">{event.data.destino}</span>
  </>;
}

interface AgendaCalendarProps {
  portal: AgendaPortal;
  month: string;
  today: string;
  agenda: AgendaEvents;
  selectedDay: string;
  selectedBlock?: string;
  onMonth: (month: string) => void;
  onDay: (day: string) => void;
  onEditBlock: (day: string, block: string) => void;
  removed: boolean;
  loading: boolean;
  busy: boolean;
}

export function AgendaCalendar({
  portal, month, today, agenda, selectedDay, selectedBlock, onMonth, onDay, onEditBlock, removed, loading, busy,
}: AgendaCalendarProps) {
  const [details, setDetails] = useState<{ day: string; event: AgendaEvent }>();

  return (
    <section aria-label="Calendário mensal" aria-busy={busy || loading}
      className="min-w-0 rounded-2xl border border-[#dfe6e7] bg-white p-2.5 shadow-sm sm:p-[19px]">
      <div className="mb-5 flex flex-wrap items-center gap-2 sm:gap-3">
        <h2 className="text-lg font-bold first-letter:uppercase sm:text-[22px]">{monthTitle(month)}</h2>
        <div className="flex gap-1 text-[#637479]">
          <button type="button" aria-label="Mês anterior" disabled={busy} onClick={() => onMonth(moveMonth(month, -1))}
            className="grid size-[30px] place-items-center rounded-md hover:bg-[#eff3f4] disabled:opacity-50">
            <LuChevronLeft size={17} aria-hidden />
          </button>
          <button type="button" aria-label="Próximo mês" disabled={busy} onClick={() => onMonth(moveMonth(month, 1))}
            className="grid size-[30px] place-items-center rounded-md hover:bg-[#eff3f4] disabled:opacity-50">
            <LuChevronRight size={17} aria-hidden />
          </button>
        </div>
        {loading && <p role="status" className="text-xs text-[#637479]">Carregando agenda…</p>}
      </div>
      <div className="grid grid-cols-7 text-center text-[10px] font-semibold uppercase text-[#637479]" aria-hidden>
        {weekdays.map(day => <div key={day} className="pb-2 pt-1">{day}</div>)}
      </div>
      <div className="grid grid-cols-7 border-l border-t border-[#e4eaeb]">
        {monthDays(month).map(day => {
          const events = eventsOn(agenda, day);
          const hasBlock = events.some(event => event.kind === "block");
          const selected = day === selectedDay;
          const isToday = day === today;
          return (
            <div key={day}
              className={`relative isolate flex min-h-[76px] min-w-0 flex-col gap-1 border-b border-r border-[#e4eaeb] p-0.5 sm:min-h-[98px] sm:p-1.5 ${selected ? "bg-[#eff3f4] outline-2 -outline-offset-1 outline-[#17695b]" : ""} ${busy ? "" : "hover:bg-[#e5f2ee]"}`}>
              <button type="button" onClick={() => onDay(day)} disabled={busy}
                aria-label={dayTitle(day)} aria-pressed={selected} aria-current={isToday ? "date" : undefined}
                className="absolute inset-0 enabled:cursor-pointer focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#17695b]" />
              <div aria-hidden className="pointer-events-none relative flex min-h-6 items-start justify-between text-[11px]">
                <time dateTime={day} className={`grid size-[23px] place-items-center rounded-full ${isToday ? "bg-[#17695b] font-semibold text-white" : day.startsWith(month) ? "text-[#1d2d32]" : "text-[#778a90]"}`}>
                  {day.slice(-2)}
                </time>
                {hasBlock && <LuLockKeyhole size={12} className="mt-1 shrink-0 text-[#637479]" aria-hidden />}
              </div>
              {events.map(event => (
                <button key={`${event.kind}-${event.data.id}`} type="button" aria-haspopup="dialog" disabled={busy}
                  onClick={() => setDetails({ day, event })}
                  className={`relative flex w-full flex-wrap gap-x-1 rounded-sm px-0.5 py-1 text-left text-[9px] leading-3 font-medium enabled:cursor-pointer enabled:hover:underline focus-visible:outline-2 focus-visible:outline-[#17695b] sm:px-1.5 ${eventColors[event.kind]} ${selected && event.kind === "block" && selectedBlock === event.data.id ? "ring-1 ring-inset ring-[#637479]" : ""}`}>
                  <EventLabel event={event} day={day} />
                </button>
              ))}
            </div>
          );
        })}
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-[22px] gap-y-2 text-[10px] text-[#637479]">
        <li className="flex items-center gap-2"><span className="size-2 rounded-[2px] bg-[#17695b]" />Confirmado</li>
        <li className="flex items-center gap-2"><span className="size-2 rounded-[2px] bg-[#925600]" />Em negociação</li>
        <li className="flex items-center gap-2"><span className="size-2 rounded-[2px] bg-[#637479]" />Bloqueado</li>
      </ul>
      {removed && (
        <div role="status" className="mt-[18px] flex gap-3 rounded-[10px] bg-[#e5f2ee] p-4 text-[#17695b]">
          <LuShieldCheck size={20} className="shrink-0" aria-hidden />
          <p className="text-xs font-semibold">Bloqueio removido.</p>
        </div>
      )}
      {details && <AgendaEventDialog portal={portal} day={details.day} event={details.event}
        onClose={() => setDetails(undefined)} onEditBlock={onEditBlock} />}
    </section>
  );
}
