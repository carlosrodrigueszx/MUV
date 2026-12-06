import { Link } from "react-router-dom";
import type { Trip } from "./api";
import { shortDay, time, tripPath, type AgendaPortal } from "./dates";

export function NextTrip({ trip, portal }: { trip: Trip | null; portal: AgendaPortal }) {
  const path = trip && tripPath(trip, portal);
  const sameDay = trip?.retorno?.slice(0, 10) === trip?.partida.slice(0, 10);

  return (
    <section className="rounded-2xl border border-[#dfe6e7] bg-white p-[17px] shadow-sm">
      <h2 className="text-[13px] font-semibold">Próxima viagem confirmada</h2>
      {trip ? (
        <>
          <p className="mt-2.5 text-xs leading-[17px] text-[#637479]">
            {shortDay(trip.partida)} · {time(trip.partida)}
            {trip.retorno && (sameDay ? `–${time(trip.retorno)}` : ` até ${shortDay(trip.retorno)} · ${time(trip.retorno)}`)}
            <br />{trip.origem} → {trip.destino} · {trip.passageiro}
          </p>
          {path && <Link to={path} className="mt-2 inline-block text-[11px] font-semibold text-[#17695b] hover:underline">
            Ver detalhes da reserva →
          </Link>}
        </>
      ) : <p className="mt-2.5 text-xs text-[#637479]">Nenhuma viagem confirmada nas próximas datas.</p>}
    </section>
  );
}
