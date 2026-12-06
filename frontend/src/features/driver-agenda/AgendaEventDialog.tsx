import { useEffect, useId, useRef } from "react";
import { Link } from "react-router-dom";
import { dayTitle, time, tripPath, type AgendaPortal } from "./dates";
import type { AgendaEvent } from "./events";

const tripStatuses: Record<string, string> = {
  AGUARDANDO_DESIGNACAO: "Aguardando designação",
  PRONTO_INICIO: "Pronto para início",
  EM_EXECUCAO: "Em execução",
  INTERROMPIDO: "Interrompido",
};

const titles = {
  block: "Horário bloqueado",
  trip: "Frete confirmado",
  negotiation: "Frete em negociação",
};

const primaryAction = "inline-flex min-h-10 items-center justify-center rounded-lg bg-[#17695b] px-4 text-sm font-semibold text-white hover:bg-[#104e43]";

function scheduledTime(value: string) {
  return `${dayTitle(value)}, às ${time(value)}`;
}

interface AgendaEventDialogProps {
  portal: AgendaPortal;
  event: AgendaEvent;
  day: string;
  onClose: () => void;
  onEditBlock: (day: string, block: string) => void;
}

export function AgendaEventDialog({ portal, event, day, onClose, onEditBlock }: AgendaEventDialogProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  const trip = event.kind === "trip" ? event.data : null;
  const path = event.kind === "negotiation"
    ? `${portal}/solicitacoes/${event.data.id}/avaliacao`
    : trip ? tripPath(trip, portal) : undefined;

  return (
    <dialog ref={dialog} aria-labelledby={title} onClose={onClose}
      onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-md overflow-auto rounded-2xl border border-[#dfe6e7] bg-white p-0 text-[#1d2d32] shadow-xl backdrop:bg-slate-950/45">
      <div className="p-5 sm:p-6">
        <p className="text-xs font-semibold text-[#637479] first-letter:uppercase">{dayTitle(day)}</p>
        <h2 id={title} className="mt-1 text-xl font-bold">{titles[event.kind]}</h2>
        <dl className="mt-4 grid gap-3 rounded-xl bg-[#f5f7f8] p-4 text-sm break-words [&_dt]:font-semibold [&_dd]:mt-0.5 [&_dd]:text-[#44585e]">
          {event.kind === "block" ? (
            <>
              <div><dt>Período</dt><dd>{event.data.inicio && event.data.fim
                ? `${time(event.data.inicio)} às ${time(event.data.fim)}`
                : "Dia inteiro"}</dd></div>
              <div><dt>Motivo (apenas para você)</dt><dd>{event.data.motivo || "Nenhum motivo informado."}</dd></div>
              {event.data.semanal && <div><dt>Repetição</dt><dd>Toda semana</dd></div>}
            </>
          ) : (
            <>
              <div><dt>{trip ? "Trajeto" : "Destino"}</dt><dd>{trip ? `${trip.origem} → ` : ""}{event.data.destino}</dd></div>
              <div><dt>Saída prevista</dt><dd>{scheduledTime(event.data.partida)}</dd></div>
              <div><dt>Retorno previsto</dt><dd>{event.data.retorno ? scheduledTime(event.data.retorno) : "Sem retorno informado."}</dd></div>
              {trip && <div><dt>Passageiro</dt><dd>{trip.passageiro}</dd></div>}
              {trip && tripStatuses[trip.status] && <div><dt>Situação</dt><dd>{tripStatuses[trip.status]}</dd></div>}
            </>
          )}
        </dl>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <button type="button" onClick={() => dialog.current?.close()}
            className="min-h-10 rounded-lg border border-[#dfe6e7] px-4 text-sm font-semibold text-[#17695b] hover:bg-[#f5f7f8]">
            Fechar
          </button>
          {event.kind === "block" && (
            <button type="button" className={primaryAction} onClick={() => {
              dialog.current?.close();
              onEditBlock(day, event.data.id);
            }}>Editar bloqueio</button>
          )}
          {path && <Link to={path} className={primaryAction}>
            {event.kind === "negotiation" ? "Ver negociação" : "Ver detalhes da reserva"}
          </Link>}
        </div>
      </div>
    </dialog>
  );
}
