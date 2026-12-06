import {
  LuUserRound,
  LuCarFront,
  LuCircleDot,
  LuClipboardList,
  LuPlay,
  LuCirclePause,
  LuCirclePlay,
  LuCircleCheck,
  LuCircleX,
} from "react-icons/lu";
import type { FreightHistoryRecord } from "../freight-history";

export function ClientFreightRecords({
  registro,
  secao,
  prestador,
  erroHistorico,
}: {
  registro?: FreightHistoryRecord;
  secao: "recursos" | "registros";
  prestador?: string;
  erroHistorico: boolean;
}) {
  return (
    <section className="min-w-0 space-y-5 rounded-xl border border-[#dfe6e7] bg-white p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-[#172b35]">
          {secao === "recursos"
            ? "Equipe responsável"
            : "Registros do frete"}
        </h2>


      </div>

      {secao === "recursos" && prestador && (
        <div className="flex min-w-0 items-center gap-3 border-b border-[#dfe6e7] pb-4">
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
              {prestador}
            </p>
          </div>
        </div>
      )}

      {erroHistorico && (
        <p role="status" className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
          Não foi possível atualizar estas informações. Uma nova tentativa será realizada automaticamente.
        </p>
      )}

      {registro ? (
        secao === "recursos"
          ? <Recursos registro={registro} />
          : <Registros registro={registro} />
      ) : !erroHistorico && (
        <p className="text-sm text-[#637479]">
          As informações deste frete não estão disponíveis no histórico.
        </p>
      )}
    </section>
  );
}

function Recursos({
  registro,
}: {
  registro: FreightHistoryRecord;
}) {
  const recursos = registro.assignment;

  if (!recursos) {
    return (
      <p className="rounded-lg bg-[#f5f7f8] p-4 text-sm text-[#637479]">
        Nenhum motorista ou veículo designado foi encontrado.
      </p>
    );
  }

  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <div className="flex min-w-0 items-start gap-3 rounded-xl bg-[#f5f7f8] p-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#e5f2ee] text-[#17695b]">
          <LuUserRound aria-hidden="true" className="size-5" />
        </span>

        <div className="min-w-0">
          <p className="text-xs text-[#637479]">
            Motorista designado
          </p>
          <p className="font-semibold [overflow-wrap:anywhere]">
            {recursos.driver}
          </p>
        </div>
      </div>

      <div className="flex min-w-0 items-start gap-3 rounded-xl bg-[#f5f7f8] p-4">
        <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-[#e5f2ee] text-[#17695b]">
          <LuCarFront aria-hidden="true" className="size-5" />
        </span>

        <div className="min-w-0">
          <p className="text-xs text-[#637479]">
            Veículo designado
          </p>
          <p className="font-semibold [overflow-wrap:anywhere]">
            {recursos.vehicle}
          </p>
          <p className="mt-1 text-xs text-[#637479]">
            Placa: {recursos.plate}
          </p>
        </div>
      </div>
    </div>
  );
}

function estiloEvento(titulo: string) {
  const verde = "bg-[#e5f2ee] text-[#17695b]";
  const amarelo = "bg-amber-50 text-amber-800";
  const vermelho = "bg-red-50 text-red-800";

  switch (titulo) {
    case "Ocorrência registrada":
      return { Icon: LuClipboardList, estilo: amarelo };

    case "Execução iniciada":
      return { Icon: LuPlay, estilo: verde };

    case "Interrupção registrada":
      return { Icon: LuCirclePause, estilo: amarelo };

    case "Execução retomada":
      return { Icon: LuCirclePlay, estilo: verde };

    case "Entrega concluída":
    case "Frete concluído":
      return { Icon: LuCircleCheck, estilo: verde };

    case "Frete cancelado":
    case "Encerrado sem conclusão":
      return { Icon: LuCircleX, estilo: vermelho };

    case "Motorista e veículo designados":
    case "Recursos do frete atualizados":
      return { Icon: LuCarFront, estilo: verde };

    default:
      return {
        Icon: LuCircleDot,
        estilo: "bg-[#f5f7f8] text-[#637479]",
      };
  }
}

function Registros({
  registro,
}: {
  registro: FreightHistoryRecord;
}) {
  const eventos = registro.timeline;

  return (
    <div className="space-y-5">

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm text-[#637479]">
          Acompanhe os eventos registrados neste serviço.
        </p>

        <span className="rounded-lg bg-[#f5f7f8] px-3 py-1.5 text-xs font-semibold text-[#41565c]">
          {eventos.length} {eventos.length === 1
            ? "registro"
            : "registros"}
        </span>
      </div>

      {eventos.length === 0 ? (
        <p className="rounded-xl bg-[#f5f7f8] p-4 text-sm text-[#637479]">
          Nenhum registro disponível para este frete.
        </p>
      ) : <ol aria-label="Linha do tempo" className="space-y-4">
        {eventos.map((evento, indice) => {
          const { Icon, estilo } = estiloEvento(evento.title);

          const novaData =
            indice === 0 ||
            eventos[indice - 1].date !== evento.date;

          return (
            <li
              key={`${evento.date}-${evento.time}-${evento.title}-${indice}`}
              className="min-w-0"
            >
              {novaData && (
                <div className="mb-4 flex items-center gap-3">
                  <span className="text-xs font-semibold text-[#637479]">
                    {evento.date}
                  </span>

                  <span
                    aria-hidden="true"
                    className="h-px flex-1 bg-[#dfe6e7]"
                  />
                </div>
              )}

              <div className="relative flex min-w-0 items-start gap-3">
                {indice < eventos.length - 1 &&
                  eventos[indice + 1].date === evento.date && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-[-16px] left-[19px] top-10 w-px bg-[#dfe6e7]"
                    />
                  )}

                <span className={`relative grid size-10 shrink-0 place-items-center rounded-full ${estilo}`}>
                  <Icon
                    aria-hidden="true"
                    className="size-5"
                  />
                </span>

                <div className="min-w-0 flex-1 rounded-xl border border-[#dfe6e7] p-4">

                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="text-sm font-semibold">
                      {evento.title}
                    </h3>

                    <span className="text-xs font-medium text-[#637479]">
                      {evento.time}
                    </span>
                  </div>

                  <p className="mt-3 whitespace-pre-wrap rounded-lg bg-[#f5f7f8] p-3 text-sm text-[#41565c] [overflow-wrap:anywhere]">
                    {evento.description}
                  </p>

                </div>
              </div>
            </li>
          );
        })}
      </ol>}

    </div>
  );
}
