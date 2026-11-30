import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { comparar, type Comparacao } from "../../contratacao/api";
import type { FreightHistoryRecord } from "../types";

const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const dateTime = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeStyle: "short" });
const action = "inline-flex min-h-11 cursor-pointer items-center justify-center rounded-lg px-4 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176659]";

export function ProposalDialog({ record, onClose }: {
  record: FreightHistoryRecord;
  onClose: () => void;
}) {
  const modal = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [details, setDetails] = useState<Comparacao>();
  const [error, setError] = useState("");
  const id = record.id.slice(3);

  useEffect(() => {
    const dialog = modal.current;
    if (dialog && !dialog.open) dialog.showModal();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void comparar(record.id.slice(3), controller.signal).then(result => {
      if (controller.signal.aborted) return;
      setDetails(result);
      setError("");
    }).catch((failure: unknown) => {
      if (!controller.signal.aborted) {
        setError(failure instanceof Error ? failure.message : "Não foi possível consultar a proposta.");
      }
    });
    return () => controller.abort();
  }, [record]);

  const proposals = details?.propostas.filter(item => item.status === "ENVIADA") ?? [];
  const trip = details?.solicitacao;
  const open = trip?.status === "ABERTA";
  return <dialog ref={modal} aria-labelledby={titleId} onClose={onClose}
    className="fixed inset-0 m-auto max-h-[85vh] w-[calc(100%-2rem)] max-w-lg overflow-auto rounded-2xl border border-[#d9e2e5] bg-white p-5 text-[#1c2d34] shadow-xl backdrop:bg-black/50 sm:p-6">
    <div className="grid gap-5">
      <header>
        <p className="text-xs font-semibold text-[#106b5d]">{record.id} · {record.modality}</p>
        <h2 id={titleId} className="mt-1 text-xl font-bold">Detalhes da proposta</h2>
      </header>
      <section aria-label="Resumo da viagem" className="grid gap-1 rounded-xl bg-[#f3f6f7] p-4 text-sm">
        <h3 className="font-semibold">{trip?.origem ?? record.origin} → {trip?.destino ?? record.destination}</h3>
        <p className="text-[#536970]">{trip ? dateTime.format(new Date(trip.dataPretendida)) : record.displayDate}</p>
        <p className="text-[#536970]">{record.request.summary}</p>
      </section>

      {error ? <p role="alert" className="text-sm text-red-700">{error}</p>
        : !details ? <p role="status" className="text-sm text-[#536970]">Consultando a proposta…</p>
        : open && proposals.length > 0 ? proposals.map(item => (
          <article key={item.id} className="grid gap-2 rounded-xl border border-[#f1e3c9] bg-[#fcf9f1] p-4 text-sm">
            <p className="w-fit rounded-full bg-[#fdf0d9] px-2.5 py-1 text-xs font-semibold text-[#955508]">Contraproposta</p>
            <h3 className="font-semibold">{item.prestador}</h3>
            <p className="text-xl font-bold text-[#176659]">{currency.format(item.valor)}</p>
            <p className="whitespace-pre-wrap wrap-anywhere text-[#536970]">{item.condicoes}</p>
          </article>
        )) : <p className="rounded-xl bg-[#e8eff9] p-4 text-sm text-[#315e93]">
          {open ? "Aguardando resposta do prestador." : "Esta solicitação foi encerrada."}
        </p>}
      <div className="flex flex-wrap justify-end gap-2">
        <button type="button" className={action + " border border-[#d9e2e5] text-[#176659] hover:bg-[#e2f0ec]"}
          onClick={() => modal.current?.close()}>Fechar</button>
        {!error && open && proposals.length > 0 &&
          <Link className={action + " bg-[#176659] text-white hover:bg-[#0e4940]"} to={`/cliente/solicitacoes/${id}/propostas`}>
            Revisar contratação
          </Link>}
        {details?.freteId != null &&
          <Link className={action + " bg-[#176659] text-white hover:bg-[#0e4940]"} to={`/cliente/fretes/${details.freteId}`}>
            Ver frete contratado
          </Link>}
      </div>
    </div>
  </dialog>;
}
