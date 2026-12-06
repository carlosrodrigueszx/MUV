import {
  LuUsers,
  LuPackage,
  LuCalendarDays,
  LuClock,
  LuFileCheck,
  LuMapPin,
  LuCircle,
  LuWallet,
  LuUserRound,
} from "react-icons/lu";
import type { FreightHistoryRecord } from "../freight-history";
import type { Detalhe } from "./api";

const moeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

const dataHora = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
});

const painel =
  "min-w-0 space-y-5 rounded-xl border border-[#dfe6e7] bg-white p-4 sm:p-6";

export function ClientFreightDetails({
  dados,
  enderecos,
  erroHistorico,
}: {
  dados: Detalhe;
  enderecos?: FreightHistoryRecord["request"];
  erroHistorico: boolean;
}) {
  const { frete, solicitacao, outrasPropostas } = dados;

  const pessoas = solicitacao.modalidade === "PESSOA";

  const campos = [
    {
      Icon: pessoas ? LuUsers : LuPackage,
      titulo: "Modalidade",
      valor: pessoas ? "Pessoas" : "Encomendas",
    },
    {
      Icon: LuCalendarDays,
      titulo: pessoas ? "Embarque previsto" : "Coleta prevista",
      valor: dataHora.format(
        new Date(solicitacao.dataPretendida),
      ),
    },
    {
      Icon: LuFileCheck,
      titulo: "Proposta contratada",
      valor: `P-${frete.propostaId}`,
    },
    {
      Icon: LuClock,
      titulo: "Contratação confirmada",
      valor: dataHora.format(
        new Date(frete.contratadoEm),
      ),
    },
  ];

  return (
    <div className="grid min-w-0 gap-4">

      <section className={painel}>
        <h2 className="text-lg font-bold">
          Informações do serviço
        </h2>

        <dl className="grid gap-3 sm:grid-cols-2">
          {campos.map(({ Icon, titulo, valor }) => (
            <div
              key={titulo}
              className="flex min-w-0 items-start gap-3 rounded-xl bg-[#f5f7f8] p-4"
            >
              <Icon
                aria-hidden="true"
                className="mt-1 size-5 shrink-0 text-[#17695b]"
              />

              <div className="min-w-0">
                <dt className="text-xs text-[#637479]">
                  {titulo}
                </dt>
                <dd className="mt-1 text-sm font-semibold [overflow-wrap:anywhere]">
                  {valor}
                </dd>
              </div>
            </div>
          ))}
        </dl>
      </section>

      <section className={painel}>
        <h2 className="text-lg font-bold">
          Endereços do serviço
        </h2>

        <div className="relative flex min-w-0 gap-3 pb-3">
          <span
            aria-hidden="true"
            className="absolute bottom-[-12px] left-[9px] top-7 border-l-2 border-dashed border-[#bed3ce]"
          />

          <LuCircle
            aria-hidden="true"
            className="mt-1 size-5 shrink-0 text-[#17695b]"
          />

          <div className="min-w-0">
            <p className="text-xs text-[#637479]">
              Endereço de origem
            </p>
            <p className="mt-1 font-semibold [overflow-wrap:anywhere]">
              {solicitacao.origem}
            </p>
            {enderecos && (
              <p className="mt-1 text-sm text-[#637479] [overflow-wrap:anywhere]">
                {enderecos.originAddress}
              </p>
            )}
          </div>
        </div>

        <div className="flex min-w-0 gap-3">
          <LuMapPin
            aria-hidden="true"
            className="mt-1 size-5 shrink-0 text-[#17695b]"
          />

          <div className="min-w-0">
            <p className="text-xs text-[#637479]">
              Endereço de destino
            </p>
            <p className="mt-1 font-semibold [overflow-wrap:anywhere]">
              {solicitacao.destino}
            </p>
            {enderecos && (
              <p className="mt-1 text-sm text-[#637479] [overflow-wrap:anywhere]">
                {enderecos.destinationAddress}
              </p>
            )}
          </div>
        </div>

        {!enderecos && (
          <p role="status" className="text-xs text-[#637479]">
            {erroHistorico
              ? "Endereços completos temporariamente indisponíveis."
              : "Endereços completos indisponíveis nesta consulta."}
          </p>
        )}
      </section>

      <section className={painel}>
        <h2 className="text-lg font-bold">
          Condições contratadas
        </h2>

        <div className="flex items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#e5f2ee] text-[#17695b]">
            <LuUserRound
              aria-hidden="true"
              className="size-5"
            />
          </span>

          <div className="min-w-0">
            <p className="text-xs text-[#637479]">
              Prestador responsável
            </p>

            <p className="font-semibold [overflow-wrap:anywhere]">
              {frete.prestador}
            </p>
          </div>
        </div>

        <div className="border-t border-[#dfe6e7] pt-4">
          <p className="mb-2 text-xs text-[#637479]">
            Condições acordadas
          </p>

          <p className="whitespace-pre-wrap rounded-xl bg-[#f5f7f8] p-4 text-sm [overflow-wrap:anywhere]">
            {frete.condicoes || "Não informado"}
          </p>
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-[#dfe6e7] pt-4">
          <div className="min-w-0">
            <p className="text-sm text-[#637479]">
              Valor contratado
            </p>

            <p className="mt-1 text-2xl font-bold text-[#17695b] [overflow-wrap:anywhere]">
              {moeda.format(frete.valor)}
            </p>
          </div>

          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#e5f2ee] text-[#17695b]">
            <LuWallet
              aria-hidden="true"
              className="size-6"
            />
          </span>
        </div>
      </section>

      {outrasPropostas.length > 0 && (
        <section className={painel}>
          <h2 className="text-lg font-bold">
            Outras propostas
          </h2>

          <ul className="space-y-2 text-sm">
            {outrasPropostas.map(item => (
              <li key={item.id}>
                {item.prestador} · P-{item.id} — Encerrada
              </li>
            ))}
          </ul>
        </section>
      )}

    </div>
  );
}
