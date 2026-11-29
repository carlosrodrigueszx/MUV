import { useState } from "react";
import {
  FiArrowUpRight, FiCheckCircle, FiChevronLeft, FiChevronRight,
  FiClock, FiHeadphones, FiMessageSquare, FiPlus, FiSearch,
} from "react-icons/fi";
import { LuCalendarCheck } from "react-icons/lu";
import { Link } from "react-router-dom";
import { ProposalDialog } from "./ProposalDialog";
import type { FreightHistoryRecord, FreightProposal } from "../types";

const filters = [
  { key: "all", label: "Todas" },
  { key: "waiting", label: "Aguardando", status: "Aguardando", color: "bg-[#e8eff9] text-[#315e93]" },
  { key: "received", label: "Contrapropostas", status: "Contraproposta", color: "bg-[#fdf0d9] text-[#955508]" },
  { key: "confirmed", label: "Confirmadas", status: "Confirmado", color: "bg-[#e2f0ec] text-[#106b5d]" },
] as const;

type Filter = (typeof filters)[number]["key"];
type TripFilter = Exclude<(typeof filters)[number], { key: "all" }>;
type Trip = {
  record: FreightHistoryRecord;
  filter: TripFilter;
  proposals: FreightProposal[];
};

const summaries = [
  { filter: "waiting", label: "Aguardando resposta", Icon: FiClock, color: "text-[#106b5d]" },
  { filter: "received", label: "Contraproposta recebida", Icon: FiMessageSquare, color: "text-[#955508]" },
  { filter: "confirmed", label: "Viagens confirmadas", Icon: FiCheckCircle, color: "text-[#106b5d]" },
] as const;
const card = "rounded-2xl border border-[#d9e2e5] bg-white shadow-[0_3px_10px_rgba(28,45,52,0.06)]";
const button = "inline-flex min-h-9 cursor-pointer items-center justify-center rounded-[11px] px-3.5 font-semibold transition-colors hover:bg-[#0e4940] hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176659]";
const greenButton = button + " bg-[#176659] text-white";
const pageSize = 4;
const statusOrder = { received: 0, waiting: 1, confirmed: 2 };

function classify(record: FreightHistoryRecord): Trip[] {
  if (record.id.startsWith("FR-") && record.status === "Contratado") {
    return [{ record, filter: filters[3], proposals: record.proposals.filter(item => item.status === "Aceita") }];
  }
  if (!record.id.startsWith("SL-") || record.status !== "Proposta enviada") return [];
  const proposals = record.proposals.filter(item => item.status === "Enviada");
  if (!proposals.length && record.proposals.length) return [];
  return [{ record, filter: proposals.length ? filters[2] : filters[1], proposals }];
}

function tripName(record: FreightHistoryRecord) {
  return `${record.origin} → ${record.destination}`;
}

function normalize(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLocaleLowerCase("pt-BR");
}

type PassengerProposalsProps = {
  records: FreightHistoryRecord[];
  loading?: boolean;
  error?: string | null;
  preferredId?: string | null;
  sentRequestId?: string | null;
};

export function PassengerProposals({ records, loading, error, preferredId, sentRequestId }: PassengerProposalsProps) {
  const [filter, setFilter] = useState<Filter>("all");
  const [searchOpen, setSearchOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<FreightHistoryRecord>();
  const selectedRecord = records.find(record => record.id === selected?.id) ?? selected;
  const trips = records.flatMap(classify).sort((a, b) => statusOrder[a.filter.key] - statusOrder[b.filter.key]);
  const preferredIndex = trips.findIndex(({ record }) => record.id === preferredId);
  if (preferredIndex > 0) trips.unshift(...trips.splice(preferredIndex, 1));
  const confirmed = trips.find(({ filter }) => filter.key === "confirmed");
  const count = (key: Filter) => key === "all" ? trips.length : trips.filter(trip => trip.filter.key === key).length;
  const query = normalize(search.trim());
  const filtered = trips.filter(trip => (filter === "all" || trip.filter.key === filter) && normalize([
    tripName(trip.record), trip.record.id, trip.record.displayDate,
    ...trip.proposals.map(proposal => proposal.provider),
  ].join(" ")).includes(query));
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const currentPage = Math.min(page, pages);
  const visible = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <section aria-labelledby="passenger-proposals-title" className="grid gap-[25px] text-[#1c2d34]">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase text-[#106b5d]">Seu caminho, organizado</p>
          <h1 id="passenger-proposals-title" className="mt-2 text-[30px] leading-tight font-bold">Propostas</h1>
          <p className="mt-2 text-[13px] text-[#60747c]">
            Acompanhe solicitações, combine os detalhes e prepare a próxima memória.
          </p>
        </div>
        <Link to="/cliente/planejar-viagem" className={greenButton + " min-h-11 gap-2 px-5 text-[13px]"}>
          <FiPlus aria-hidden="true" size={18} /> Planejar nova viagem
        </Link>
      </header>

      {sentRequestId && <p role="status" className="rounded-xl border border-[#d9e2e5] bg-[#e2f0ec] px-4 py-3 text-sm text-[#106b5d]">
        Solicitação {sentRequestId} enviada. Aguarde a resposta do prestador.
      </p>}
      {error ? <p role="alert" className={card + " p-5 text-sm text-red-700"}>{error}</p>
        : loading ? <p role="status" className={card + " p-5 text-sm text-[#60747c]"}>Consultando propostas…</p>
        : <>
          <dl className="grid gap-5 md:grid-cols-3">
            {summaries.map(({ filter: key, label, Icon, color }) => (
              <div key={key} className={card + " flex min-h-[82px] items-center justify-between gap-4 px-5 py-4"}>
                <dt className="flex items-center gap-2.5 text-[13px] text-[#60747c]">
                  <Icon aria-hidden="true" className={color + " shrink-0"} size={18} /> {label}
                </dt>
                <dd className="text-[30px] leading-none font-bold">{count(key)}</dd>
              </div>
            ))}
          </dl>

          <div className={card + " overflow-hidden"}>
            <div className="flex min-h-[54px] flex-wrap items-center justify-between gap-x-4 border-b border-[#d9e2e5] px-4 sm:px-[23px]">
              <div role="group" aria-label="Filtrar por situação" className="flex flex-wrap gap-x-6 sm:gap-x-7">
                {filters.map(item => (
                  <button key={item.key} type="button" aria-pressed={filter === item.key}
                    className="min-h-11 cursor-pointer text-xs font-medium text-[#60747c] hover:text-[#106b5d] aria-pressed:font-bold aria-pressed:text-[#106b5d]"
                    onClick={() => { setFilter(item.key); setPage(1); }}>
                    {item.label} ({count(item.key)})
                  </button>
                ))}
              </div>
              <button type="button" aria-label={searchOpen ? "Fechar busca" : "Buscar viagens"} aria-expanded={searchOpen}
                className="grid size-9 cursor-pointer place-items-center sm:-mr-2 text-[#60747c] hover:text-[#106b5d]"
                onClick={() => { setSearchOpen(!searchOpen); setSearch(""); setPage(1); }}>
                <FiSearch aria-hidden="true" size={18} />
              </button>
              {searchOpen && <input autoFocus type="search" aria-label="Buscar por viagem, código, data ou prestador"
                placeholder="Buscar viagens" value={search}
                className="mb-3 w-full rounded-lg border border-[#d9e2e5] px-3 py-2 text-sm"
                onChange={event => { setSearch(event.target.value); setPage(1); }} />}
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[760px] table-fixed text-left text-xs">
                <thead className="h-[41px] bg-[#f3f6f7] text-[10px] uppercase text-[#60747c]">
                  <tr>
                    <th scope="col" className="w-[29.4%] pl-[23px]">Viagem</th>
                    <th scope="col" className="w-[14.7%]">Data</th>
                    <th scope="col" className="w-[15%]">Motorista</th>
                    <th scope="col" className="w-[11.5%]">Valor</th>
                    <th scope="col" className="w-[14.3%]">Status</th>
                    <th scope="col"><span className="sr-only">Ações</span></th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map(({ record, filter: status, proposals }) => (
                    <tr key={record.id}
                      className={`h-20 border-b border-[#d9e2e5] [&>td]:py-3 [&>td]:pr-3 ${status.key === "received" ? "bg-[#fcf9f1]" : record.id === preferredId ? "bg-[#edf6f3]" : ""}`}>
                      <th scope="row" className="py-3 pr-4 pl-[23px] font-normal">
                        <div className="text-[13px] font-semibold">{tripName(record)}</div>
                        <div className="mt-1 text-[11px] text-[#60747c]">{record.id} · {record.request.summary}</div>
                      </th>
                      <td>{record.displayDate}</td>
                      <td>{proposals.length === 1 ? proposals[0].provider : proposals.length > 1 ? `${proposals.length} prestadores` : "—"}</td>
                      <td className="text-[13px] font-semibold">
                        {status.key === "confirmed" ? record.agreedValue : proposals.length === 1 ? proposals[0].amount : "—"}
                      </td>
                      <td><span className={status.color + " inline-block rounded-full px-2.5 py-1.5 text-[11px] font-semibold"}>{status.status}</span></td>
                      <td>
                        {status.key !== "confirmed" && <button type="button" aria-haspopup="dialog"
                          className={status.key === "received" ? greenButton
                            : button + " bg-[#e6efed] text-[#176659]"}
                          onClick={() => setSelected(record)}>
                          {proposals.length > 1 ? "Ver propostas" : "Ver proposta"}
                        </button>}
                      </td>
                    </tr>
                  ))}
                  {visible.length === 0 && <tr><td colSpan={6} className="px-[23px] py-8 text-[#60747c]">
                    {trips.length ? "Nenhum registro corresponde à busca ou ao filtro." : "Nenhuma solicitação, proposta ou viagem ativa no momento."}
                  </td></tr>}
                </tbody>
              </table>
            </div>
            <footer className="flex min-h-11 flex-wrap items-center justify-between gap-2 px-[23px] text-[11px] text-[#60747c]">
              <p aria-live="polite">Mostrando {visible.length} de {filtered.length} {filtered.length === 1 ? "viagem" : "viagens"}</p>
              <div className="flex items-center gap-1">
                <button type="button" aria-label="Página anterior" disabled={currentPage === 1}
                  className="grid size-7 cursor-pointer place-items-center disabled:cursor-default"
                  onClick={() => setPage(currentPage - 1)}><FiChevronLeft aria-hidden="true" /></button>
                <span>Página {currentPage} de {pages}</span>
                <button type="button" aria-label="Próxima página" disabled={currentPage === pages}
                  className="grid size-7 cursor-pointer place-items-center disabled:cursor-default"
                  onClick={() => setPage(currentPage + 1)}><FiChevronRight aria-hidden="true" /></button>
              </div>
            </footer>
          </div>

          <div className="grid gap-6 md:grid-cols-2">
            {confirmed ? (
              <Link to={`/cliente/fretes/${confirmed.record.id.slice(3)}`} className={card + " flex min-h-[110px] cursor-pointer items-center gap-4 p-6 hover:border-[#176659]"}>
                <LuCalendarCheck aria-hidden="true" className="shrink-0 text-[#106b5d]" size={25} />
                <div className="min-w-0 flex-1">
                  <h2 className="font-semibold">Seu passeio confirmado</h2>
                  <p className="mt-1 text-xs text-[#60747c]">{tripName(confirmed.record)} · {confirmed.record.displayDate}</p>
                  {confirmed.proposals[0] && <p className="mt-0.5 text-xs text-[#60747c]">{confirmed.proposals[0].provider}</p>}
                </div>
                <FiArrowUpRight aria-hidden="true" className="shrink-0 text-[#106b5d]" size={18} />
              </Link>
            ) : <section className={card + " flex min-h-[110px] items-center gap-4 p-6"}>
              <LuCalendarCheck aria-hidden="true" className="shrink-0 text-[#106b5d]" size={25} />
              <div>
                <h2 className="font-semibold">Seu próximo passeio confirmado</h2>
                <p className="mt-1 text-xs text-[#60747c]">Nenhuma viagem confirmada no momento.</p>
              </div>
            </section>}
            <a href="/#duvidas" className={card + " flex min-h-[110px] cursor-pointer items-center gap-4 p-6 hover:border-[#176659]"}>
              <FiHeadphones aria-hidden="true" className="shrink-0 text-[#106b5d]" size={25} />
              <div className="flex-1">
                <h2 className="font-semibold">Alguma mudança de planos?</h2>
                <p className="mt-1 text-xs text-[#60747c]">Fale com a gente para ajustar os detalhes da sua viagem com segurança.</p>
              </div>
              <span className="shrink-0 text-right text-[13px] font-semibold text-[#106b5d]">Pedir ajuda</span>
            </a>
          </div>
        </>}
      {selectedRecord && <ProposalDialog key={selectedRecord.id} record={selectedRecord}
        onClose={() => setSelected(undefined)} />}
    </section>
  );
}
