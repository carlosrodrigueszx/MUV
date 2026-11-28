import { useEffect, useId, useRef } from "react";
import { Link } from "react-router-dom";
import type { FreightHistoryRecord } from "../types";

interface HistoryDetailsProps {
  record: FreightHistoryRecord;
  cliente?: boolean;
  motorista?: boolean;
  onClose: () => void;
}

export function HistoryDetails({ record, cliente, motorista, onClose }: HistoryDetailsProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  return (
    <dialog ref={dialog} aria-labelledby={titleId} onClose={onClose}
      onClick={event => { if (event.target === event.currentTarget) event.currentTarget.close(); }}
      className="fixed inset-0 m-auto max-h-[90vh] w-[calc(100%-2rem)] max-w-5xl overflow-auto rounded-2xl border border-slate-200 bg-[#F4F7F8] p-5 text-slate-900 shadow-2xl backdrop:bg-slate-950/50 sm:p-6">
      <div className="flex items-start justify-between gap-5">
        <div>
          <p className="text-xs font-bold text-[#176A5B]">{record.id} · {record.modality}</p>
          <h2 id={titleId} className="mt-1 text-2xl font-bold text-slate-800">Detalhes do frete</h2>
        </div>
        <button type="button" onClick={() => dialog.current?.close()}
          className="min-h-11 cursor-pointer rounded-lg border border-slate-200 bg-white px-4 text-sm font-semibold text-[#176A5B] hover:bg-slate-50">
          Fechar
        </button>
      </div>
      <section className="mt-5 grid grid-cols-1 gap-5 lg:grid-cols-2">
        <article className="self-start rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="text-xl font-bold text-slate-800">Solicitação e propostas</h3>
            <p className="mt-5 text-sm leading-relaxed text-slate-700">
              Solicitação aberta em {record.request.openedAt} por {record.request.requestedBy}.<br />
              {record.request.summary} · {record.origin} → {record.destination}
            </p>

            <dl className="mt-4 grid gap-3 rounded-xl bg-[#F4F6F7] p-4 text-sm text-slate-700">
              <div>
                <dt className="font-bold text-slate-800">Endereço de origem</dt>
                <dd className="mt-1">{record.request.originAddress}</dd>
              </div>
              <div>
                <dt className="font-bold text-slate-800">Endereço de destino</dt>
                <dd className="mt-1">{record.request.destinationAddress}</dd>
              </div>
              <div>
                <dt className="font-bold text-slate-800">Saída prevista</dt>
                <dd className="mt-1">{record.request.departureDate}, às {record.request.departureTime}</dd>
              </div>
            </dl>

            {record.assignment && (
              <section className="mt-4 rounded-xl border border-[#b8d9cf] bg-[#EDF7F4] p-4 text-sm text-slate-700">
                <h3 className="font-bold text-[#15584D]">Motorista e veículo designados</h3>
                <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-semibold text-slate-500">Motorista</dt>
                    <dd className="mt-1 font-semibold text-slate-800">{record.assignment.driver}</dd>
                  </div>
                  <div>
                    <dt className="text-xs font-semibold text-slate-500">Veículo</dt>
                    <dd className="mt-1 font-semibold text-slate-800">{record.assignment.vehicle} · {record.assignment.plate}</dd>
                  </div>
                </dl>
              </section>
            )}

            <div className="mt-4 space-y-1 text-sm text-slate-700">
              {record.proposals.length > 0 ? (
                record.proposals.map((proposal) => (
                  <p key={proposal.id}>
                    {proposal.id} · {proposal.provider} · {proposal.amount} — {proposal.status}
                  </p>
                ))
              ) : (
                <p>Nenhuma proposta vinculada a esta solicitação.</p>
              )}
            </div>

            {cliente && record.id.startsWith("SL-") && (
              <Link className="mt-4 inline-block cursor-pointer font-semibold text-[#176A5B]" to={`/cliente/solicitacoes/${record.id.slice(3)}/propostas`}>
                Comparar propostas
              </Link>
            )}
            {cliente && record.id.startsWith("FR-") && (
              <Link className="mt-4 inline-block cursor-pointer font-semibold text-[#176A5B]" to={`/cliente/fretes/${record.id.slice(3)}`}>
                Ver frete contratado
              </Link>
            )}
            <div className="mt-5 rounded-xl bg-[#E2F1ED] p-4 text-sm text-slate-700">
              <h3 className="font-bold text-[#15584D]">Condições preservadas</h3>
              <p className="mt-1 leading-relaxed">{record.request.preservedConditions}</p>
            </div>
            {!cliente && record.id.startsWith("FR-") && (
              <div className="mt-4 flex flex-wrap gap-3">
                {record.podeDesignar && (
                  <Link className="inline-flex min-h-11 cursor-pointer items-center rounded-lg bg-[#176A5B] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#10584d]"
                    to={`/${motorista ? "motorista" : "prestador"}/fretes/${record.id.slice(3)}/designacao`}>
                    {motorista ? "Designar veículo" : "Designar motorista e veículo"}
                  </Link>
                )}
                {!record.podeDesignar && record.status === "Contratado" && (
                  <Link className="inline-flex min-h-11 cursor-pointer items-center rounded-lg bg-[#176A5B] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#10584d]"
                    to={`/${motorista ? "motorista" : "prestador"}/fretes/${record.id.slice(3)}/substituicao`}>
                    {motorista ? "Substituir veículo" : "Substituir motorista ou veículo"}
                  </Link>
                )}
                {!motorista && record.podeAcompanharExecucao && (
                  <Link className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-[#176A5B] px-4 py-2.5 text-xs font-bold text-[#176A5B] transition hover:bg-[#E5F2EE]"
                    to={`/prestador/fretes/${record.id.slice(3)}/execucao`}>
                    Acompanhar execução
                  </Link>
                )}
              </div>
            )}
        </article>

        <article className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <h3 className="text-xl font-bold text-slate-800">Linha do tempo</h3>
        {record.timeline.length > 0 ? (
          <div className="mt-5 space-y-3">
            {record.timeline.map((event) => (
              <div key={`${event.date}-${event.time}-${event.title}`} className="rounded-xl bg-[#F4F6F7] p-4">
                <p className="text-[11px] font-bold text-[#176A5B]">{event.date} · {event.time}</p>
                <h3 className="mt-1 text-sm font-bold text-slate-800">{event.title}</h3>
                <p className="mt-1 text-sm text-slate-500">{event.description}</p>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-5 rounded-xl bg-[#F4F6F7] p-5 text-sm text-slate-500">
            Nenhum evento registrado na linha do tempo.
          </p>
        )}
        </article>
      </section>
    </dialog>
  );
}
