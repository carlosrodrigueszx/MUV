import { useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import {
  LuRoute,
  LuClock,
  LuCircleCheck,
  LuCirclePause,
  LuCircleX,
  LuRefreshCw,
} from "react-icons/lu";
import { Link, useNavigate, useParams } from "react-router-dom";
import { canCancelFreight } from "../freight-cancellation/api";
import { AccountNavbar } from "../freight-history/components/AccountNavbar";
import { aceitar, comparar } from "./api";
import type { FreightHistoryRecord } from "../freight-history";
import { useSession } from "../auth/session";
import { acessoNegado, consultarFreteCliente, consultarHistoricoCliente, registroDoFrete } from "./clientFreightData";
import type { Detalhe, Solicitacao } from "./api";
import { FreightJourneyHeader } from "../execucao/FreightJourneyHeader";
import {
  ClientFreightTabs,
  type ClientFreightTab,
} from "./ClientFreightTabs";
import { ClientFreightRecords } from "./ClientFreightRecords";
import { ClientFreightDetails } from "./ClientFreightDetails";
import { iniciarAtualizacao } from "./clientFreightRefresh";

const painel = "rounded-2xl border border-[#d8e2e5] bg-white p-6";
const destaque = "rounded-2xl bg-[#e2f1ed] p-4 text-sm";
const acao = "inline-flex cursor-pointer rounded-lg border px-4 py-3 text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176659] disabled:cursor-not-allowed disabled:bg-[#e3e9eb] disabled:text-[#61747c]";
const botao = acao + " border-[#d8e2e5] text-[#176659] not-disabled:hover:border-[#176659] not-disabled:hover:bg-[#e2f1ed]";
const primario = acao + " border-[#176659] bg-[#176659] text-white not-disabled:hover:border-[#0e4940] not-disabled:hover:bg-[#0e4940] disabled:border-transparent";
const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const data = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium" });
const dataHora = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" });

function Layout({ children }: { children: ReactNode }) {
  return <>
    <AccountNavbar fixed={false} />
    <main className="min-h-screen bg-[#f5f7f8] text-[#1b2c32]">
      <div className="mx-auto grid max-w-[1440px] gap-6 px-5 py-9 sm:px-8 lg:px-12">{children}</div>
    </main>
  </>;
}

function useConsulta<T>(id: string, consultar: (id: string, signal: AbortSignal) => Promise<T>) {
  const [resultado, setResultado] = useState<{ id: string; dados?: T; erro?: string }>();
  useEffect(() => {
    const controle = new AbortController();
    consultar(id, controle.signal).then(dados => {
      if (!controle.signal.aborted) setResultado({ id, dados });
    }).catch((erro: Error) => {
      if (!controle.signal.aborted) setResultado({ id, erro: erro.message });
    });
    return () => controle.abort();
  }, [id, consultar]);
  return resultado?.id === id ? resultado : undefined;
}

function Estado({ erro }: { erro?: string }) {
  return <Layout>{erro ? <p role="alert">{erro}</p> : <p role="status">Carregando…</p>}</Layout>;
}

function trecho(solicitacao: Solicitacao) {
  return `${solicitacao.origem} → ${solicitacao.destino}`;
}

export function CompararPropostas() {
  const { id = "" } = useParams();
  return <Comparacao key={id} id={id} />;
}

function Comparacao({ id }: { id: string }) {
  const resultado = useConsulta(id, comparar);
  const navegar = useNavigate();
  const envio = useRef(false);
  const revisao = useRef<HTMLElement>(null);
  const [selecionada, selecionar] = useState<number>();
  const [concordou, concordar] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  if (!resultado?.dados) return <Estado erro={resultado?.erro} />;
  const { solicitacao, propostas, freteId } = resultado.dados;
  const proposta = propostas.find(item => item.id === selecionada);
  const aberta = solicitacao.status === "ABERTA";

  async function confirmar() {
    if (!proposta || !concordou || envio.current) return;
    envio.current = true;
    setEnviando(true);
    setErro("");
    try {
      const frete = await aceitar(id, proposta.id);
      navegar(`/cliente/fretes/${frete.id}`);
    } catch (falha) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível confirmar a contratação.");
    } finally {
      envio.current = false;
      setEnviando(false);
    }
  }

  return <Layout>
    <h1 className="text-3xl font-bold">Compare as propostas recebidas</h1>
    <p className="text-sm text-[#61747c]">FR-{id} · {aberta ? "Solicitação aberta" : "Solicitação encerrada"} · {solicitacao.modalidade === "ENCOMENDA" ? "Encomendas" : "Pessoas"} · {trecho(solicitacao)} · {data.format(new Date(solicitacao.dataPretendida))}</p>
    {aberta && <div className={destaque}>
      <p className="font-semibold text-[#124d43]">Escolha apenas uma proposta</p>
      <p className="mt-1">Ao confirmar a contratação, as demais propostas serão encerradas para esta solicitação.</p>
    </div>}
    {freteId !== null && <Link className={botao + " w-fit"} to={`/cliente/fretes/${freteId}`}>Ver frete contratado</Link>}
    {propostas.length === 0 && <p>Ainda não há propostas para comparar.</p>}
    <div className="grid items-start gap-5 md:grid-cols-2 xl:grid-cols-3">
      {propostas.map(item => {
        const escolhida = item.id === selecionada;
        const disponivel = aberta && item.status === "ENVIADA";
        return <article className={painel + " grid gap-4"} key={item.id}>
          <h2 className="text-xl font-semibold">{item.prestador}</h2>
          <p className="text-3xl font-bold text-[#176659]">{moeda.format(item.valor)}</p>
          {item.autorizado && <p className="text-xs font-semibold text-[#176659]">Autorizado para {solicitacao.modalidade === "ENCOMENDA" ? "encomendas" : "transporte de pessoas"}</p>}
          {item.tipoPrestador && <p className="text-sm">{item.tipoPrestador === "AUTONOMO" ? "Prestador autônomo" : "Empresa ou cooperativa"}{item.avaliacao !== null && ` · Avaliação ${item.avaliacao.toLocaleString("pt-BR", { maximumFractionDigits: 2 })}/5`}</p>}
          <p className="whitespace-pre-line text-sm">{item.condicoes}</p>
          <p className="text-xs font-semibold text-[#61747c]">{escolhida ? "Selecionada para revisão" : disponivel ? "Disponível" : item.status === "ACEITA" ? "Aceita" : "Encerrada"}</p>
          {disponivel && <button type="button" className={(escolhida ? primario : botao) + " w-fit"} disabled={enviando} onClick={() => {
            if (item.id !== selecionada) concordar(false);
            selecionar(item.id);
            setErro("");
            requestAnimationFrame(() => revisao.current?.focus());
          }}>{escolhida ? "Revisar contratação" : "Ver proposta"}</button>}
        </article>;
      })}
    </div>
    {proposta && aberta && <section ref={revisao} tabIndex={-1} className={painel + " grid scroll-mt-24 gap-4"} aria-labelledby="titulo-revisao">
      <h2 id="titulo-revisao" className="text-xl font-semibold">Revisão antes do aceite</h2>
      <div className="text-sm">
        <p>Prestador: {proposta.prestador} · Proposta P-{proposta.id}</p>
        <p>Valor acordado: {moeda.format(proposta.valor)}</p>
        <p className="whitespace-pre-line">{proposta.condicoes}</p>
      </div>
      <label className="flex items-center gap-2 text-sm font-semibold">
        <input type="checkbox" checked={concordou} disabled={enviando} onChange={event => concordar(event.target.checked)} />
        Li e aceito o valor e as condições desta proposta.
      </label>
      {erro && <p role="alert" className="text-sm text-red-700">{erro}</p>}
      <button type="button" disabled={!concordou || enviando} className={primario + " w-fit"} onClick={confirmar}>
        {enviando ? "Confirmando…" : `Confirmar contratação de ${proposta.prestador}`}
      </button>
      <p className="text-xs text-[#61747c]">Se outra proposta já tiver sido aceita, um novo aceite será bloqueado. Nenhum pagamento é realizado nesta etapa.</p>
    </section>}
  </Layout>;
}

const situacoes: Record<string, string> = {
  AGUARDANDO_DESIGNACAO: "Aguardando designação",
  PRONTO_INICIO: "Pronto para início",
  EM_EXECUCAO: "Em execução",
  INTERROMPIDO: "Interrompido",
  CONCLUIDO: "Concluído",
  CANCELADO: "Cancelado",
  ENCERRADO_SEM_CONCLUSAO: "Encerrado sem conclusão",
};

export function FreteContratado() {
  const { id = "" } = useParams();
  const { session } = useSession();
  if (session.status === "checking") return <Layout><p role="status">Verificando sessão…</p></Layout>;
  const conta = session.status === "authenticated" ? session.account
    : session.status === "unavailable" ? session.lastAccount : undefined;
  if (!conta?.passageiro) {
    return <Layout><p role="alert">{session.status === "unavailable"
      ? "Não foi possível verificar sua sessão."
      : "Entre com uma conta de cliente para acompanhar seus fretes."}</p></Layout>;
  }
  if (!/^[1-9]\d*$/.test(id)) {
    return <Layout><p role="alert">Frete indisponível.</p></Layout>;
  }
  return <AcompanhamentoCliente key={`${conta.id}:${id}`} id={id} />;
}

type ConsultaCliente = {
  dados?: Detalhe;
  registro?: FreightHistoryRecord;
  erro?: string;
  erroHistorico?: boolean;
};

function AcompanhamentoCliente({ id }: { id: string }) {
  const [resultado, setResultado] = useState<ConsultaCliente>({});
  const [aba, setAba] = useState<ClientFreightTab>("acompanhamento");

  useEffect(() => iniciarAtualizacao(async signal => {
    const dados = await consultarFreteCliente(id, signal);
    if (signal.aborted || document.visibilityState !== "visible") return;

    try {
      const registros = await consultarHistoricoCliente(signal);
      if (!signal.aborted) setResultado({ dados, registro: registroDoFrete(registros, dados.frete.id) });
    } catch (erro) {
      if (signal.aborted) return;
      if (acessoNegado(erro)) throw erro;
      setResultado(anterior => ({ dados, registro: anterior.registro, erroHistorico: true }));
    }
  }, erro => {
    if (acessoNegado(erro)) {
      setResultado({ erro: "Frete indisponível para esta conta." });
    } else {
      setResultado(anterior => ({
        ...anterior,
        erro: "Não foi possível atualizar o frete. Uma nova tentativa será realizada automaticamente.",
      }));
    }
  }), [id]);

  if (!resultado.dados) {
    return <Layout>{resultado.erro
      ? <p role="alert">{resultado.erro}</p>
      : <p role="status">Carregando…</p>}</Layout>;
  }

  const { solicitacao, frete } = resultado.dados;

  const mensagens: Record<string, string> = {
    AGUARDANDO_DESIGNACAO:
      "Aguarde a designação do motorista e do veículo.",
    PRONTO_INICIO:
      "Os recursos foram designados. Aguarde o início do serviço.",
    EM_EXECUCAO:
      "O serviço contratado está em execução.",
    INTERROMPIDO:
      "A execução está interrompida. Consulte os registros disponíveis.",
    CONCLUIDO:
      "O serviço foi concluído.",
    CANCELADO:
      "O frete foi cancelado.",
    ENCERRADO_SEM_CONCLUSAO:
      "O serviço foi encerrado sem conclusão.",
  };

  const IconSituacao =
    frete.status === "EM_EXECUCAO"
      ? LuRoute
      : frete.status === "INTERROMPIDO"
        ? LuCirclePause
        : frete.status === "CONCLUIDO"
          ? LuCircleCheck
          : ["CANCELADO", "ENCERRADO_SEM_CONCLUSAO"].includes(frete.status)
            ? LuCircleX
            : LuClock;

  const estiloSituacao =
    frete.status === "INTERROMPIDO"
      ? "bg-amber-50 text-amber-800"
      : ["CANCELADO", "ENCERRADO_SEM_CONCLUSAO"].includes(frete.status)
        ? "bg-red-50 text-red-800"
        : ["EM_EXECUCAO", "CONCLUIDO"].includes(frete.status)
          ? "bg-[#e5f2ee] text-[#155c50]"
          : "bg-[#f5f7f8] text-[#41565c]";



  return <Layout>
    <div className="grid gap-3">
      <Link
        to="/cliente/fretes"
        className="w-fit text-sm font-semibold text-[#1D695B] hover:underline"
      >
        ← Voltar aos meus fretes
      </Link>

      <h1 className="text-3xl font-bold">
        Acompanhamento do frete
      </h1>

      <p className="text-sm text-[#61747c]">
        Consulte a situação e as informações do serviço contratado.
      </p>
    </div>

    <div className="-mb-6">
      <FreightJourneyHeader
        dados={{
          freteId: frete.id,
          modalidade: solicitacao.modalidade,
          estado: frete.status,
          resumo: {
            origem: solicitacao.origem,
            destino: solicitacao.destino,
          },
        }}
      />
    </div>

    <ClientFreightTabs ativa={aba} onChange={setAba} />
    {resultado.erro && <p role="status" className="rounded-lg bg-amber-50 p-4">{resultado.erro}</p>}

    {aba === "acompanhamento" && (
      <div className="grid min-w-0 gap-4">
        <section className="space-y-4 rounded-xl border border-[#dfe6e7] bg-white p-4 sm:p-6">
          <h2 className="text-lg font-bold">
            Situação do serviço
          </h2>

          <div className={`flex items-start gap-4 rounded-xl p-4 ${estiloSituacao}`}>
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-white">
              <IconSituacao
                aria-hidden="true"
                className="size-6"
              />
            </span>

            <div className="min-w-0">
              <p className="font-semibold">
                {situacoes[frete.status] ?? frete.status}
              </p>

              <p className="mt-2 text-sm">
                {mensagens[frete.status] ?? "Consulte a situação do serviço."}
              </p>
            </div>
          </div>

          <p className="flex items-center gap-2 text-xs text-[#637479]">
            <LuRefreshCw
              aria-hidden="true"
              className="size-3.5 shrink-0"
            />
            As informações são atualizadas automaticamente.
          </p>

          {frete.conclusao && (
            <div className="space-y-1 rounded-xl bg-[#f5f7f8] p-4 text-sm">
              <p className="font-semibold">Conclusão do serviço</p>
              <p>
                {dataHora.format(new Date(frete.conclusao.realizadaEm))}
                {" "}(horário de Fortaleza)
              </p>

              {frete.conclusao.nomeRecebedor && (
                <p>Recebido por {frete.conclusao.nomeRecebedor}</p>
              )}
            </div>
          )}

          {canCancelFreight(frete.status) && (
            <div className="flex justify-end">
              <Link className={botao} to={`/fretes/${frete.id}/cancelar`}>
                Cancelar frete
              </Link>
            </div>
          )}
        </section>

        <ClientFreightRecords
          registro={resultado.registro}
          erroHistorico={Boolean(resultado.erroHistorico)}
          secao="recursos"
          prestador={frete.prestador}
        />
      </div>
    )}

    {aba === "detalhes" && (
      <ClientFreightDetails dados={resultado.dados} enderecos={resultado.registro?.request}
        erroHistorico={Boolean(resultado.erroHistorico)} />
    )}

    {aba === "registros" && (
      <ClientFreightRecords
        registro={resultado.registro}
        erroHistorico={Boolean(resultado.erroHistorico)}
        secao="registros"
      />
    )}
  </Layout>;
}
