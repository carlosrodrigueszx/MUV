import { useId, useRef } from "react";
import { Link } from "react-router-dom";
import { LuArrowLeftRight, LuArrowRight, LuPackage } from "react-icons/lu";
import { tripDetails, type TripNavigationState } from "./criteria";
import { formatarEndereco, formatarResumoEndereco } from "./endereco";
import { medidasEncomenda } from "./encomenda";

const dateTime = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeStyle: "short" });
const action = "inline-flex cursor-pointer transition-colors hover:border-[#17695b] hover:bg-[#e3f1ed] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17695b] min-h-11 items-center justify-center rounded-[9px] border border-[#dbe4e5] px-3 text-sm font-semibold text-[#17695b]";

export function ReviewItinerary({ state }: { state: TripNavigationState }) {
  const modal = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const { trip, encomenda } = state;
  const freight = trip ?? encomenda;
  if (!freight) return null;

  const departure = freight.departure;
  const points = [
    { label: trip ? "Embarque" : "Coleta", value: freight.origin },
    ...(trip?.stops ?? []).map((value, index) => ({ label: `Parada ${index + 1}`, value })),
    { label: trip ? "Destino" : "Entrega", value: freight.destination },
  ];
  const Icon = encomenda ? LuPackage : trip?.returnAt ? LuArrowLeftRight : LuArrowRight;
  const type = encomenda ? "Encomenda" : trip?.returnAt ? "Ida e volta" : "Ida";
  const details = tripDetails(trip);
  const cargo = encomenda?.dadosEncomenda;

  function summary(full: boolean) {
    return <dl className="grid gap-2 text-sm text-[#536970]">
      {points.map(({ label, value }) => <div key={label}>
        <dt className="font-semibold text-[#1d2d32]">{label}</dt>
        <dd className="wrap-anywhere">{full ? formatarEndereco(value) : formatarResumoEndereco(value)}</dd>
      </div>)}
      <div><dt className="sr-only">{type}</dt>
        <dd>{encomenda ? "Coleta" : "Ida"} · {dateTime.format(new Date(departure))}</dd>
        {trip?.returnAt && <dd>Retorno · {dateTime.format(new Date(trip.returnAt))}</dd>}
        {trip && <dd>{trip.passengers} {trip.passengers === 1 ? "passageiro" : "passageiros"}</dd>}
      </div>
      {details && <div>
        <dt className="font-semibold text-[#1d2d32]">Condições e detalhes da viagem</dt>
        <dd className="whitespace-pre-wrap wrap-anywhere">{details}</dd>
      </div>}
      {cargo && <>
        <div><dt className="font-semibold text-[#1d2d32]">Volumes</dt>
          <dd>{cargo.quantidade} vol. · {cargo.pesoKg.toLocaleString("pt-BR")} kg</dd>
          <dd className="wrap-anywhere">{cargo.descricao}</dd>
        </div>
        {full && <>
          {medidasEncomenda.filter(({ key }) => key !== "pesoKg").map(({ key, label }) => <div key={key}>
            <dt>{label}</dt><dd>{cargo[key].toLocaleString("pt-BR")}</dd>
          </div>)}
          {(["coleta", "entrega"] as const).map(kind => <div key={kind}>
            <dt className="font-semibold text-[#1d2d32]">Contato de {kind}</dt>
            <dd className="wrap-anywhere">{cargo[kind].nome} · {cargo[kind].telefone}</dd>
            {cargo[kind].instrucoes && <dd className="whitespace-pre-wrap wrap-anywhere">{cargo[kind].instrucoes}</dd>}
          </div>)}
        </>}
      </>}
    </dl>;
  }

  const city = (point: typeof freight.origin) => typeof point === "string" ? point : point.cidade;
  return <>
    <span className="w-fit rounded-full bg-[#e3f1ed] px-3 py-1 text-xs font-semibold uppercase text-[#12584d]">Seu roteiro · {type}</span>
    <h2 className="flex flex-wrap items-center gap-2 text-xl font-bold wrap-anywhere">
      {city(freight.origin)} <Icon aria-hidden="true" className="size-5 shrink-0" /> {city(freight.destination)}
    </h2>
    {summary(false)}
    <button type="button" className={action} onClick={() => modal.current?.showModal()}>Revisar detalhes</button>
    <dialog ref={modal} aria-labelledby={titleId}
      className="fixed inset-0 m-auto max-h-[85vh] w-[calc(100%-2rem)] max-w-lg overflow-auto rounded-2xl bg-white p-6 text-[#1d2d32] backdrop:bg-black/50">
      <div className="grid gap-4">
        <h3 id={titleId} className="text-xl font-bold">Revisar detalhes do frete</h3>
        {summary(true)}
        <div className="flex flex-wrap justify-end gap-2">
          <button type="button" className={action} onClick={() => modal.current?.close()}>Fechar</button>
          <Link className={action} to="/cliente/planejar-viagem" state={state} onClick={() => modal.current?.close()}>Editar itinerário</Link>
        </div>
      </div>
    </dialog>
  </>;
}
