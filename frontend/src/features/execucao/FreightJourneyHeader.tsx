import {
  LuCircleCheck,
  LuCircle,
  LuCircleDot,
  LuMapPin,
} from "react-icons/lu";
type FreightJourneyData = {
  freteId: number;
  modalidade: "PESSOA" | "ENCOMENDA";
  estado: string;
  resumo?: {
    origem: string;
    destino: string;
  } | null;
};

const estados: Record<string, string> = {
  AGUARDANDO_DESIGNACAO: "Aguardando designação",
  PRONTO_INICIO: "Pronto para início",
  EM_EXECUCAO: "Em execução",
  INTERROMPIDO: "Interrompido",
  ENCERRADO_SEM_CONCLUSAO: "Encerrado sem conclusão",
  CONCLUIDO: "Concluído",
  CANCELADO: "Cancelado",
};

const etapas = [
  "Contratação",
  "Preparação",
  "Execução",
  "Finalização",
];

function etapaAtual(estado: string): number | null {
  switch (estado) {
    case "AGUARDANDO_DESIGNACAO":
    case "PRONTO_INICIO":
      return 1;

    case "EM_EXECUCAO":
    case "INTERROMPIDO":
      return 2;

    case "CONCLUIDO":
      return 3;

    default:
      return null;
  }
}

function estiloEstado(estado: string): string {
  switch (estado) {
    case "INTERROMPIDO":
      return "bg-amber-100 text-amber-800";

    case "CANCELADO":
    case "ENCERRADO_SEM_CONCLUSAO":
      return "bg-red-50 text-red-800";

    case "EM_EXECUCAO":
    case "CONCLUIDO":
      return "bg-[#e5f2ee] text-[#155c50]";

    default:
      return "bg-[#eff3f4] text-[#41565c]";
  }
}

export function FreightJourneyHeader({
  dados,
}: {
  dados: FreightJourneyData;
}) {
  const atual = etapaAtual(dados.estado);
  const resumo = dados.resumo;

  return (
    <section
      aria-label="Contexto do frete"
      className="mb-6 min-w-0 space-y-5 rounded-xl border border-[#dfe6e7] bg-white p-4 sm:p-6"
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <p className="text-sm font-medium text-[#637479]">
            {dados.modalidade === "PESSOA"
              ? "Transporte de pessoas"
              : "Transporte de encomendas"}
          </p>

          <h2 className="text-2xl font-bold text-[#172b35]">
            Frete nº {dados.freteId}
          </h2>
        </div>

        <span
          className={`rounded-full px-3 py-1.5 text-xs font-semibold ${estiloEstado(dados.estado)}`}
        >
          {estados[dados.estado] ?? dados.estado}
        </span>
      </header>

      {resumo && (
        <div className="grid min-w-0 gap-4 border-t border-[#dfe6e7] pt-4 sm:grid-cols-2">
          <div className="flex min-w-0 items-start gap-3">
            <LuMapPin
              aria-hidden="true"
              className="mt-1 size-5 shrink-0 text-[#17695b]"
            />

            <div className="min-w-0">
              <p className="text-xs text-[#637479]">
                Origem
              </p>

              <p className="font-semibold [overflow-wrap:anywhere]">
                {resumo.origem}
              </p>
            </div>
          </div>

          <div className="flex min-w-0 items-start gap-3">
            <LuMapPin
              aria-hidden="true"
              className="mt-1 size-5 shrink-0 text-[#17695b]"
            />

            <div className="min-w-0">
              <p className="text-xs text-[#637479]">
                Destino
              </p>

              <p className="font-semibold [overflow-wrap:anywhere]">
                {resumo.destino}
              </p>
            </div>
          </div>
        </div>
      )}

      {atual !== null && (
        <div className="border-t border-[#dfe6e7] pt-4">
          <p className="mb-4 text-sm font-semibold text-[#41565c]">
            Progresso do frete
          </p>

          <ol
            aria-label="Etapas do frete"
            className="grid grid-cols-4 gap-1"
          >
            {etapas.map((etapa, indice) => {
              const concluida =
                indice < atual || dados.estado === "CONCLUIDO";

              const selecionada =
                indice === atual && !concluida;

              const Icon = concluida
                ? LuCircleCheck
                : selecionada
                  ? LuCircleDot
                  : LuCircle;

              return (
                <li
                  key={etapa}
                  aria-current={selecionada ? "step" : undefined}
                  className="relative flex min-w-0 flex-col items-center gap-2 text-center"
                >
                  {indice < etapas.length - 1 && (
                    <span
                      aria-hidden="true"
                      className={`absolute left-[calc(50%+16px)] top-[15px] h-0.5 w-[calc(100%-28px)] ${
                        concluida
                          ? "bg-[#17695b]"
                          : "bg-[#dfe6e7]"
                      }`}
                    />
                  )}

                  <span
                    className={`relative z-10 grid size-8 place-items-center rounded-full ${
                      concluida || selecionada
                        ? "bg-[#e5f2ee] text-[#17695b]"
                        : "bg-[#f5f7f8] text-[#637479]"
                    }`}
                  >
                    <Icon
                      aria-hidden="true"
                      className="size-5"
                    />
                  </span>

                  <span
                    className={`text-[10px] leading-4 sm:text-xs ${
                      selecionada
                        ? "font-bold text-[#17695b]"
                        : "text-[#637479]"
                    }`}
                  >
                    {etapa}
                    <span className="sr-only">
                      {concluida
                        ? " — concluída"
                        : selecionada
                          ? " — etapa atual"
                          : " — pendente"}
                    </span>
                  </span>
                </li>
              );
            })}
          </ol>

          {dados.estado === "INTERROMPIDO" && (
            <p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
              A execução pode ser retomada quando houver condições para prosseguir.
            </p>
          )}
        </div>
      )}
    </section>
  );
}
