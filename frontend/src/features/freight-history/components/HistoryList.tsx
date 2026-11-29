import { LuArrowRight } from "react-icons/lu";
import { Link } from "react-router-dom";
import type { FreightHistoryRecord } from "../types";

interface HistoryListProps {
  records: FreightHistoryRecord[];
  selectedId: string | null;
  onSelect: (record: FreightHistoryRecord) => void;
  onOpenDetails: () => void;
  cliente?: boolean;
  motorista?: boolean;
  operacional?: boolean;
}

export function HistoryList({ records, selectedId, onSelect, onOpenDetails, cliente, motorista, operacional }: HistoryListProps) {
  const selectedRecord = records.find((record) => record.id === selectedId);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs sm:p-6">
      <h2 className="mb-5 text-lg font-bold text-slate-800">
        {operacional
          ? `${records.length} ${records.length === 1 ? "frete ativo" : "fretes ativos"}`
          : `${records.length} ${records.length === 1 ? "registro encontrado" : "registros encontrados"}`}
      </h2>

      {records.length === 0 ? (
        <div className="rounded-xl bg-slate-50 px-5 py-10 text-center text-sm text-slate-500">
          {operacional ? "Nenhum frete ativo foi encontrado com os filtros selecionados." : "Nenhum frete foi encontrado com os filtros selecionados."}
        </div>
      ) : (
        <>
          <div className="hidden grid-cols-5 gap-4 px-3 pb-3 text-[11px] font-bold text-slate-500 md:grid">
            <span>Solicitação / Modalidade</span>
            <span>Origem → Destino</span>
            <span>Data</span>
            <span>Valor acordado</span>
            <span>Situação</span>
          </div>

          <div className="space-y-2.5">
            {records.map((record) => (
              <button
                key={record.id}
                type="button"
                aria-pressed={selectedId === record.id}
                onClick={() => onSelect(record)}
                className={`grid w-full cursor-pointer grid-cols-1 gap-2 rounded-xl border px-3 py-3 text-left text-sm transition md:grid-cols-5 md:items-center md:gap-4 ${
                  selectedId === record.id
                    ? "border-[#176A5B]/50 bg-[#DCEDE8] shadow-[inset_4px_0_0_#176A5B]"
                    : "border-transparent bg-[#F4F6F7] hover:bg-slate-100"
                }`}
              >
                <span className="font-medium text-slate-700 md:font-normal">{record.id} · {record.modality}</span>
                <span className="flex items-center gap-1 text-slate-700">
                  {record.origin} <LuArrowRight size={13} /> {record.destination}
                </span>
                <span className="text-slate-700">{record.displayDate}</span>
                <span className="text-slate-700">{record.agreedValue}</span>
                <span className="font-semibold text-[#176A5B]">{record.status}</span>
              </button>
            ))}
          </div>

          {selectedRecord && (
            <div className="mt-4 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenDetails}
                className="min-h-11 cursor-pointer rounded-lg border border-slate-200 px-4 py-2.5 text-xs font-bold text-[#176A5B] transition hover:bg-slate-50"
              >
                Ver detalhes de {selectedRecord.id}
              </button>
              {!cliente && selectedRecord.id.startsWith("FR-") && selectedRecord.podeDesignar && (
                <Link className="inline-flex min-h-11 cursor-pointer items-center rounded-lg bg-[#176A5B] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#10584d]"
                  to={`/${motorista ? "motorista" : "prestador"}/fretes/${selectedRecord.id.slice(3)}/designacao`}>
                  {motorista ? "Designar veículo" : "Designar motorista e veículo"}
                </Link>
              )}
              {!cliente && selectedRecord.id.startsWith("FR-") && !selectedRecord.podeDesignar && selectedRecord.status === "Contratado" && (
                <Link className="inline-flex min-h-11 cursor-pointer items-center rounded-lg bg-[#176A5B] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#10584d]"
                  to={`/${motorista ? "motorista" : "prestador"}/fretes/${selectedRecord.id.slice(3)}/substituicao`}>
                  {motorista ? "Substituir veículo" : "Substituir motorista ou veículo"}
                </Link>
              )}
              {!cliente && !motorista && selectedRecord.id.startsWith("FR-") && selectedRecord.podeAcompanharExecucao && (
                <Link className="inline-flex min-h-11 cursor-pointer items-center rounded-lg border border-[#176A5B] px-4 py-2.5 text-xs font-bold text-[#176A5B] transition hover:bg-[#E5F2EE]"
                  to={`/prestador/fretes/${selectedRecord.id.slice(3)}/execucao`}>
                  Acompanhar execução
                </Link>
              )}
            </div>
          )}
        </>
      )}
    </section>
  );
}
