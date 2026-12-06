import { useEffect, useState } from "react";
import { LuPlay, LuClipboardPen, LuCirclePause, LuCirclePlay, LuCircleCheck, LuCircleX, LuChevronRight } from "react-icons/lu";
import { Link, useLocation, useParams } from "react-router-dom";
import { ProviderLayout } from "../../components/layout/ProviderLayout";
import { autonomousPortal } from "../auth/portals";
import { usePortalHome } from "../auth/session";
import { canCancelFreight } from "../freight-cancellation/api";
import { focarAoMontar } from "./foco";
import { FreightJourneyHeader } from "./FreightJourneyHeader";
import { FreightDetails } from "./FreightDetails";
import { FreightExecutionTabs, type ExecutionTab } from "./FreightExecutionTabs";
import type { DadosFormulario } from "./FormularioExecucao";
import { ConclusaoFormulario } from "./ConclusaoFormulario";
import { TransicaoFormulario } from "./TransicaoFormulario";
import { type Acompanhamento, type AcaoExecucao, type AcaoTransicao, type TransicaoConfirmada, consultarExecucao } from "./api";

const rotulos: Record<AcaoExecucao | "CONCLUSAO", string> = {
  CONCLUSAO: "Frete concluído",
  INICIO: "Execução iniciada",
  OCORRENCIA: "Ocorrência registrada",
  INTERRUPCAO: "Interrupção registrada",
  RETOMADA: "Execução retomada",
  ENCERRAMENTO_SEM_CONCLUSAO: "Encerrado sem conclusão",
};

const formatoHorario = new Intl.DateTimeFormat("pt-BR", {
  dateStyle: "short",
  timeStyle: "short",
  timeZone: "UTC",
});

const painelConsulta = "mx-auto mt-6 max-w-lg space-y-3 rounded-xl border border-[#dfe6e7] bg-white p-5 text-[#172b35] sm:mt-10";

type Consulta =
  | { tipo: "carregando" }
  | { tipo: "erro"; mensagem: string }
  | { tipo: "pronto"; dados: Acompanhamento };

export default function AcompanhamentoExecucaoPage() {
  const { freteId } = useParams();
  if (!freteId || !/^[1-9]\d*$/.test(freteId)) {
    return <main className="px-4"><p role="alert" className={painelConsulta}>Número do frete inválido.</p></main>;
  }
  return <AcompanhamentoDoFrete key={freteId} freteId={freteId} />;
}

function AcompanhamentoDoFrete({ freteId }: { freteId: string }) {
  const [consulta, setConsulta] = useState<Consulta>({ tipo: "carregando" });
  const [tentativa, setTentativa] = useState(0);
  const [conclusao, setConclusao] = useState(false);
  const [aba, setAba] = useState<ExecutionTab>("execucao");
  const [concluidoAgora, setConcluidoAgora] = useState(false);
  const [acao, setAcao] = useState<AcaoTransicao | null>(null);
  const [rascunho, setRascunho] = useState<DadosFormulario>();
  const [recibo, setRecibo] = useState<TransicaoConfirmada | null>(null);

  function atualizar() {
    setAcao(null);
    setConclusao(false);
    setConsulta({ tipo: "carregando" });
    setTentativa((anterior) => anterior + 1);
  }

  useEffect(() => {
    const controller = new AbortController();
    consultarExecucao(freteId, controller.signal)
      .then((dados) => {
        if (!controller.signal.aborted) setConsulta({ tipo: "pronto", dados });
      })
      .catch((erro: unknown) => {
        if (!controller.signal.aborted) {
          setConsulta({
            tipo: "erro",
            mensagem: erro instanceof Error ? erro.message : "Não foi possível consultar o frete.",
          });
        }
      });
    return () => controller.abort();
  }, [freteId, tentativa]);

  if (consulta.tipo === "carregando") {
    return (
      <ProviderLayout
        pageTitle="Acompanhamento da execução"
        activeNavKey="freights"
        isOnline={null}
      >
        <div
          role="status"
          aria-live="polite"
          className="space-y-5"
        >
          <span className="sr-only">Carregando frete…</span>

          <div
            aria-hidden="true"
            className="motion-safe:animate-pulse space-y-5 rounded-xl border border-[#dfe6e7] bg-white p-5"
          >
            <div className="h-3 w-32 rounded bg-[#e5e9eb]" />
            <div className="h-7 w-40 rounded bg-[#e5e9eb]" />
            <div className="h-px bg-[#dfe6e7]" />

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="h-12 rounded-lg bg-[#f0f3f4]" />
              <div className="h-12 rounded-lg bg-[#f0f3f4]" />
            </div>

            <div className="h-12 rounded-lg bg-[#f0f3f4]" />
          </div>

          <div
            aria-hidden="true"
            className="motion-safe:animate-pulse space-y-4 rounded-xl border border-[#dfe6e7] bg-white p-5"
          >
            <div className="h-5 w-40 rounded bg-[#e5e9eb]" />
            <div className="h-11 rounded-lg bg-[#f0f3f4]" />
          </div>
        </div>
      </ProviderLayout>
    );
  }
  if (consulta.tipo === "erro") {
    return (
      <main className="px-4">
        <div className={painelConsulta}>
          {recibo && <p role="status">{mensagemRecibo(recibo)}</p>}
          <p tabIndex={-1} ref={focarAoMontar} role="alert"
            className="rounded-sm font-semibold text-[#8b3030] focus-visible:outline-2 focus-visible:outline-offset-2">
            {consulta.mensagem}
          </p>
          <button type="button" onClick={atualizar}
            className="min-h-11 rounded-lg border border-[#17695b] px-3 py-2 font-semibold text-[#17695b] focus-visible:outline-2 focus-visible:outline-offset-2">
            Tentar novamente
          </button>
        </div>
      </main>
    );
  }
  const { dados } = consulta;
  const prestador = dados.prestadorResponsavel;
  const tituloConclusao = dados.modalidade === "ENCOMENDA" ? "Concluir entrega" : "Concluir transporte de pessoas";
  const titulo = conclusao ? tituloConclusao : acao ? titulosFormulario[acao] : "Acompanhamento da execução";
  return (
    <ProviderLayout
      pageTitle={titulo}
      activeNavKey="freights"
      isOnline={null}
      organizationName={dados.usuarioAutenticado}
      activePortal={!prestador ? "/motorista" : undefined}
    >
      <FreightJourneyHeader dados={dados} />
      {conclusao ? (
        <ConclusaoFormulario dados={dados} onVoltar={atualizar} onConcluido={() => {
          setConcluidoAgora(true);
          atualizar();
        }} />
      ) : acao ? (
        <TransicaoFormulario key={acao} acao={acao} contexto={dados} rascunho={rascunho?.acao === acao ? rascunho : undefined}
          onAtualizar={(dados) => { setRascunho(dados); atualizar(); }}
          onVoltar={() => { setRascunho(undefined); atualizar(); }}
          onConfirmada={(resultado) => {
            setRascunho(undefined);
            setRecibo(resultado);
            setAba("registros");
            atualizar();
          }} />
      ) : (
        <ResumoExecucao dados={dados} recibo={recibo} concluidoAgora={concluidoAgora}
          aba={aba} onAbaChange={setAba}
          onConcluir={() => setConclusao(true)} onAcao={(proxima) => {
          if (rascunho?.acao !== proxima) setRascunho(undefined);
          setRecibo(null);
          setAcao(proxima);
        }} />
      )}
    </ProviderLayout>
  );
}

const gruposAcoes = [
  {
    titulo: "Início do serviço",
    descricao: "Confira as informações antes de iniciar.",
    acoes: ["INICIO"],
  },
  {
    titulo: "Registros operacionais",
    descricao: "Registre acontecimentos e alterações durante o serviço.",
    acoes: ["OCORRENCIA", "INTERRUPCAO", "RETOMADA"],
  },
  {
    titulo: "Finalização do serviço",
    descricao: "Informe como o serviço foi finalizado.",
    acoes: ["CONCLUSAO", "ENCERRAMENTO_SEM_CONCLUSAO"],
  },
] as const;

const configuracaoAcoes = {
  INICIO: {
    titulo: "Iniciar execução",
    descricao: "Inicie o serviço contratado.",
    icone: LuPlay,
    estilo: "border-[#17695b] bg-[#17695b] text-white hover:bg-[#12584d]",
  },
  OCORRENCIA: {
    titulo: "Registrar ocorrência",
    descricao: "Registre um acontecimento sem alterar a situação do frete.",
    icone: LuClipboardPen,
    estilo: "border-[#17695b] bg-white text-[#17695b] hover:bg-[#e5f2ee]",
  },
  INTERRUPCAO: {
    titulo: "Registrar interrupção",
    descricao: "Interrompa temporariamente a execução.",
    icone: LuCirclePause,
    estilo: "border-amber-400 bg-amber-50 text-amber-800 hover:bg-amber-100",
  },
  RETOMADA: {
    titulo: "Retomar execução",
    descricao: "Continue o serviço após a interrupção.",
    icone: LuCirclePlay,
    estilo: "border-[#17695b] bg-[#e5f2ee] text-[#17695b] hover:bg-[#d4e9e2]",
  },
  CONCLUSAO: {
    titulo: "Registrar conclusão",
    descricao: "Confirme que o serviço foi realizado.",
    icone: LuCircleCheck,
    estilo: "border-[#17695b] bg-[#17695b] text-white hover:bg-[#12584d]",
  },
  ENCERRAMENTO_SEM_CONCLUSAO: {
    titulo: "Encerrar sem conclusão",
    descricao: "Encerre o frete quando não for possível retomar o serviço.",
    icone: LuCircleX,
    estilo: "border-red-300 bg-red-50 text-red-800 hover:bg-red-100",
  },
};

function PainelAcoesExecucao({
  dados,
  onAcao,
  onConcluir,
}: {
  dados: Acompanhamento;
  onAcao: (acao: AcaoTransicao) => void;
  onConcluir: () => void;
}) {
  if (dados.acoesElegiveis.length === 0) return null;

  return (
    <div className="mt-5 grid items-start gap-4">
      {gruposAcoes.map(grupo => {
        const acoes = grupo.acoes.filter(
          acao => dados.acoesElegiveis.includes(acao)
        );

        if (acoes.length === 0) return null;

        return (
          <section
            key={grupo.titulo}
            aria-label={grupo.titulo}
            className="min-w-0 rounded-xl border border-[#dfe6e7] bg-white p-4 sm:p-5"
          >
            <h2 className="font-semibold">
              {grupo.titulo}
            </h2>

            <p className="mt-1 text-sm text-[#637479]">
              {grupo.descricao}
            </p>

            <div className="mt-4 grid gap-3">
              {acoes.map(acao => {
                const config = configuracaoAcoes[acao];
                const Icon = config.icone;

                return (
                  <button
                    key={acao}
                    type="button"
                    onClick={
                      acao === "CONCLUSAO"
                        ? onConcluir
                        : () => onAcao(acao)
                    }
                    aria-label={config.titulo}
                    className={`flex w-full min-w-0 cursor-pointer items-center gap-3 rounded-lg border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17695b] ${config.estilo}`}
                  >
                    <Icon
                      aria-hidden="true"
                      className="size-6 shrink-0"
                    />

                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-semibold">
                        {config.titulo}
                      </span>

                      <span className="mt-1 block text-xs leading-5 opacity-90">
                        {config.descricao}
                      </span>
                    </span>

                    <LuChevronRight
                      aria-hidden="true"
                      className="size-5 shrink-0"
                    />
                  </button>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}

function ResumoExecucao({ dados, recibo, onAcao, onConcluir, concluidoAgora, aba, onAbaChange }: {
  aba: ExecutionTab;
  onAbaChange: (aba: ExecutionTab) => void;
  dados: Acompanhamento;
  recibo: TransicaoConfirmada | null;
  onAcao: (acao: AcaoTransicao) => void;
  onConcluir: () => void;
  concluidoAgora: boolean;
}) {
  const { pathname } = useLocation();
  const home = usePortalHome();
  const portal = pathname.startsWith(autonomousPortal + "/") || home === autonomousPortal ? autonomousPortal : "/prestador";
  const podeCancelar = !pathname.startsWith("/motorista/") && dados.prestadorResponsavel && canCancelFreight(dados.estado);
  return (
    <>
      <h1 className="text-2xl font-bold">Acompanhamento da execução</h1>
      <FreightExecutionTabs
        ativa={aba}
        quantidadeRegistros={dados.eventos.length}
        onChange={onAbaChange}
      />
      {dados.acordoPendenteAplicavel && (
        <p role="status" className="mt-4 rounded-lg bg-[#fff2dd] p-4 text-[#172b35]">
          Há uma alteração de acordo pendente. {dados.estado === "PRONTO_INICIO"
            ? "Resolva a alteração pendente antes de iniciar a execução."
            : "Resolva a alteração pendente antes de retomar a execução."}
        </p>
      )}
      {recibo && <p tabIndex={-1} ref={focarAoMontar} role="status"
        className="mt-4 rounded-lg border border-[#bfd9d1] bg-[#e5f2ee] p-4 font-semibold text-[#104e43]">
        {mensagemRecibo(recibo)} Consulte os detalhes na aba Registros.
      </p>}
      {concluidoAgora && <div tabIndex={-1} ref={focarAoMontar}
        className="mt-4 space-y-2 rounded-lg border border-[#bfd9d1] bg-[#e5f2ee] p-4 text-[#104e43]">
        <p role="status"><strong>Conclusão registrada.</strong></p>
        <button type="button" onClick={() => onAbaChange("registros")}
          className="inline-flex min-h-11 items-center rounded-sm font-semibold underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17695b]">
          Ver registros de execução
        </button>
      </div>}
      {aba === "execucao" && (
        <>
          <PainelAcoesExecucao
            dados={dados}
            onAcao={onAcao}
            onConcluir={onConcluir}
          />
          {podeCancelar && (
            <div className="mt-5 flex justify-end">
              <Link to={`/fretes/${dados.freteId}/cancelar?portal=${portal === autonomousPortal ? "autonomo" : "empresa"}`}
                className="inline-flex min-h-11 items-center rounded-lg border border-red-300 px-4 text-sm font-semibold text-red-800 hover:bg-red-50 focus-visible:outline-2 focus-visible:outline-offset-2">
                Cancelar frete
              </Link>
            </div>
          )}
          {dados.acoesElegiveis.length === 0 && !podeCancelar && (
            <p className="mt-5 rounded-xl border border-[#dfe6e7] bg-white p-5 text-sm text-[#637479]">
              Nenhuma ação operacional disponível neste momento.
            </p>
          )}
        </>
      )}
      {aba === "detalhes" && (
        <div className="mt-5">
          <FreightDetails dados={dados} />
        </div>
      )}

      {aba === "registros" && (
        <div className="mt-5">
          <section aria-labelledby="registros-execucao" className="min-w-0 rounded-xl border border-[#dfe6e7] bg-white p-5">
          <h2 id="registros-execucao" tabIndex={-1}
            className="scroll-mt-6 rounded-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#17695b]">
            Registros de execução
          </h2>
          {dados.eventos.length === 0 ? <p className="mt-3 text-sm">Ainda não há registros de execução.</p> : (
            <ol role="list" className="mt-4 space-y-4 text-sm">
              {dados.eventos.map((evento) => (
                <li className="relative space-y-1 rounded-e-lg border-s border-[#dfe6e7] bg-[#f5f7f8] p-3 [overflow-wrap:anywhere]" key={evento.id}>
                  <span aria-hidden="true"
                    className="absolute -start-1 top-[18px] size-2 rounded-full bg-[#17695b]" />
                  <h3 className="font-semibold">{rotulos[evento.tipo]}</h3>
                  <p className="text-[#41565c]">Por {evento.autor}</p>
                  {evento.horarioRegistro && <p className="text-[#104e43]">
                    Data e hora do registro (UTC): <time dateTime={evento.horarioRegistro}>{
                      formatoHorario.format(new Date(evento.horarioRegistro))
                    }</time>
                  </p>}
                  {evento.horarioInformado && <p className="text-[#41565c]">
                    Data e hora informadas: <time dateTime={evento.horarioInformado}>{
                      formatoHorario.format(new Date(`${evento.horarioInformado}Z`))
                    }</time>
                  </p>}
                  {evento.localOcorrencia && <p>Local da ocorrência: {evento.localOcorrencia}</p>}
                  {evento.situacaoEncomenda && <p>Situação da encomenda: {evento.situacaoEncomenda}</p>}
                  {evento.descricao && <p>{evento.descricao}</p>}
                  {evento.justificativa && <p>{evento.justificativa}</p>}
                </li>
              ))}
            </ol>
          )}
        </section>
        </div>
      )}
    </>
  );
}

function mensagemRecibo(recibo: TransicaoConfirmada) {
  if (recibo.estadoAnterior === "PRONTO_INICIO") return "Execução iniciada.";
  if (recibo.estadoAnterior === recibo.estadoResultante) return "Ocorrência registrada.";
  switch (recibo.estadoResultante) {
    case "INTERROMPIDO": return "Interrupção registrada.";
    case "EM_EXECUCAO": return "Retomada registrada.";
    case "ENCERRADO_SEM_CONCLUSAO": return "Encerramento sem conclusão registrado.";
  }
}

const titulosFormulario: Record<AcaoTransicao, string> = {
  INICIO: "Iniciar execução",
  OCORRENCIA: "Registrar ocorrência e interrupção",
  INTERRUPCAO: "Registrar ocorrência e interrupção",
  RETOMADA: "Retomar execução",
  ENCERRAMENTO_SEM_CONCLUSAO: "Encerrar sem conclusão",
};
