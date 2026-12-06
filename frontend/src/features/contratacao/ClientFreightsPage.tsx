import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  LuMapPin,
  LuArrowRight,
  LuCalendarDays,
  LuWallet,
  LuUsers,
  LuPackage,
  LuUserRound,
  LuCarFront,
  LuCircle,
} from "react-icons/lu";
import { AccountNavbar, type FreightHistoryRecord } from "../freight-history";
import { useSession } from "../auth/session";
import { ContratacaoApiError, type Detalhe } from "./api";
import { acessoNegado, consultarFreteCliente, consultarHistoricoCliente } from "./clientFreightData";
import { iniciarAtualizacao } from "./clientFreightRefresh";

const situacoes: Record<string, string> = {
  AGUARDANDO_DESIGNACAO: "Aguardando designação",
  PRONTO_INICIO: "Pronto para início",
  EM_EXECUCAO: "Em execução",
  INTERROMPIDO: "Interrompido",
};

type Item = {
  registro: FreightHistoryRecord;
  detalhe: Detalhe;
};

const moeda = new Intl.NumberFormat("pt-BR", {
  style: "currency",
  currency: "BRL",
});

export default function ClientFreightsPage() {
  const { session } = useSession();
  const conta = session.status === "authenticated" ? session.account
    : session.status === "unavailable" ? session.lastAccount : undefined;
  if (conta?.passageiro) {
    return <FretesAtivos key={conta.id} />;
  }
  return <>
    <AccountNavbar fixed={false} />
    <main className="mx-auto max-w-[1440px] px-5 py-8">
      <h1 className="mb-3 text-3xl font-bold">Meus fretes</h1>
      {session.status === "checking"
        ? <p role="status">Verificando sessão…</p>
        : <p role="alert">{session.status === "unavailable"
          ? "Não foi possível verificar sua sessão."
          : "Entre com uma conta de cliente para consultar seus fretes."}</p>}
    </main>
  </>;
}

function FretesAtivos() {
  const [fretes, setFretes] = useState<Item[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState("");

  useEffect(() => {
    let anteriores = new Map<string, Item>();
    return iniciarAtualizacao(async signal => {
      const registros = await consultarHistoricoCliente(signal, true);
      const itens = new Map<string, Item>();
      const consultados = new Set<string>();
      let incompleta = false;

      for (const registro of registros) {
        if (signal.aborted || document.visibilityState !== "visible") return;
        if (registro.status !== "Contratado" || !/^FR-[1-9]\d*$/.test(registro.id) || consultados.has(registro.id)) continue;
        consultados.add(registro.id);
        try {
          const detalhe = await consultarFreteCliente(registro.id.slice(3), signal);
          if (Object.hasOwn(situacoes, detalhe.frete.status)) itens.set(registro.id, { registro, detalhe });
        } catch (falha) {
          if (signal.aborted) return;
          if (falha instanceof ContratacaoApiError && falha.status === 404) continue;
          if (acessoNegado(falha)) throw falha;
          incompleta = true;
          const anterior = anteriores.get(registro.id);
          if (anterior) itens.set(registro.id, anterior);
        }
      }

      if (signal.aborted) return;
      anteriores = itens;
      setFretes([...itens.values()]);
      setErro(incompleta ? "Alguns fretes estão temporariamente indisponíveis. Uma nova tentativa será realizada automaticamente." : "");
      setCarregando(false);
    }, falha => {
      if (acessoNegado(falha)) {
        anteriores.clear();
        setFretes([]);
        setErro("Sua conta não pode consultar estes fretes.");
      } else {
        setErro("Não foi possível atualizar seus fretes. Uma nova tentativa será realizada automaticamente.");
      }
      setCarregando(false);
    });
  }, []);

  return (
    <div className="min-h-screen bg-[#f5f7f8] text-[#172b35]">
      <AccountNavbar fixed={false} />

      <main className="mx-auto grid max-w-[1440px] gap-6 px-5 py-8 sm:px-8 lg:px-12">
        <header className="space-y-2">
          <h1 className="text-3xl font-bold">Meus fretes</h1>
          <p className="text-sm text-[#637479]">
            Acompanhe seus serviços contratados em andamento.
          </p>
        </header>


        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-[#41565c]">
            {carregando
              ? "Fretes ativos"
              : `${fretes.length} ${fretes.length === 1 ? "frete ativo" : "fretes ativos"}`}
          </h2>

          {!erro && !carregando && (
            <span className="flex items-center gap-2 text-xs text-[#637479]">
              <span
                aria-hidden="true"
                className="size-2 rounded-full bg-[#1D695B]"
              />
              Atualização automática
            </span>
          )}

        </div>

        {carregando && <p role="status">Consultando seus fretes...</p>}
        {erro && <p role="alert" className="rounded-lg bg-amber-50 p-4">{erro}</p>}

        {!carregando && !erro && fretes.length === 0 && (
          <p className="rounded-xl bg-white p-6 text-center">
            Nenhum frete ativo encontrado.
          </p>
        )}

        {!carregando && (
          <div className="grid min-w-0 gap-5 lg:grid-cols-2">
            {fretes.map(item => <CartaoFrete key={item.registro.id} item={item} />)}
          </div>
        )}
      </main>
    </div>
  );
}

function CartaoFrete({ item }: { item: Item }) {
  const { solicitacao, frete } = item.detalhe;
  const recursos = item.registro.assignment;

  const pessoas = solicitacao.modalidade === "PESSOA";
  const IconModalidade = pessoas ? LuUsers : LuPackage;

  const estiloSituacao =
    frete.status === "EM_EXECUCAO"
      ? "bg-[#e5f2ee] text-[#155c50]"
      : ["AGUARDANDO_DESIGNACAO", "INTERROMPIDO"].includes(frete.status)
        ? "bg-amber-50 text-amber-800"
        : "bg-[#eff3f4] text-[#41565c]";

  return (
    <article className="flex min-w-0 flex-col gap-5 rounded-2xl border border-[#dfe6e7] bg-white p-4 transition-shadow hover:shadow-sm sm:p-6">

      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#e5f2ee] text-[#17695b]">
            <IconModalidade
              aria-hidden="true"
              className="size-5"
            />
          </span>

          <div className="min-w-0">
            <p className="text-xs text-[#637479]">
              {pessoas
                ? "Transporte de pessoas"
                : "Transporte de encomendas"}
            </p>

            <h3 className="mt-1 text-xl font-bold">
              Frete nº {frete.id}
            </h3>
          </div>
        </div>

        <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${estiloSituacao}`}>
          {situacoes[frete.status] ?? frete.status}
        </span>
      </header>

      <div className="border-t border-[#dfe6e7] pt-4">

        <div className="relative flex min-w-0 items-start gap-3 pb-5">
          <span
            aria-hidden="true"
            className="absolute bottom-0 left-[9px] top-6 border-l-2 border-dashed border-[#bed3ce]"
          />

          <LuCircle
            aria-hidden="true"
            className="mt-1 size-5 shrink-0 text-[#17695b]"
          />

          <div className="min-w-0">
            <p className="text-xs text-[#637479]">
              Origem
            </p>

            <p className="mt-1 font-semibold [overflow-wrap:anywhere]">
              {solicitacao.origem}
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

            <p className="mt-1 font-semibold [overflow-wrap:anywhere]">
              {solicitacao.destino}
            </p>
          </div>
        </div>
      </div>

      <div className="grid min-w-0 gap-4 rounded-xl bg-[#f5f7f8] p-4 sm:grid-cols-2">
        <div className="flex min-w-0 items-start gap-3">
          <LuCalendarDays
            aria-hidden="true"
            className="mt-1 size-5 shrink-0 text-[#17695b]"
          />

          <div className="min-w-0">
            <p className="text-xs text-[#637479]">
              {pessoas ? "Embarque previsto" : "Coleta prevista"}
            </p>

            <p className="mt-1 text-sm font-semibold">
              {item.registro.request.departureDate}
            </p>

            <p className="text-xs text-[#637479]">
              às {item.registro.request.departureTime}
            </p>
          </div>
        </div>

        <div className="flex min-w-0 items-start gap-3">
          <LuWallet
            aria-hidden="true"
            className="mt-1 size-5 shrink-0 text-[#17695b]"
          />

          <div className="min-w-0">
            <p className="text-xs text-[#637479]">
              Valor contratado
            </p>

            <p className="mt-1 text-xl font-bold text-[#17695b] [overflow-wrap:anywhere]">
              {moeda.format(frete.valor)}
            </p>
          </div>
        </div>
      </div>

      <section
        aria-label="Recursos designados"
        className="grid min-w-0 gap-3 border-t border-[#dfe6e7] pt-4 sm:grid-cols-2"
      >
        {recursos ? (
          <>
            <div className="flex min-w-0 items-start gap-3">
              <LuUserRound
                aria-hidden="true"
                className="mt-1 size-5 shrink-0 text-[#17695b]"
              />

              <div className="min-w-0">
                <p className="text-xs text-[#637479]">
                  Motorista designado
                </p>

                <p className="mt-1 text-sm font-semibold [overflow-wrap:anywhere]">
                  {recursos.driver}
                </p>
              </div>
            </div>

            <div className="flex min-w-0 items-start gap-3">
              <LuCarFront
                aria-hidden="true"
                className="mt-1 size-5 shrink-0 text-[#17695b]"
              />

              <div className="min-w-0">
                <p className="text-xs text-[#637479]">
                  Veículo designado
                </p>

                <p className="mt-1 text-sm font-semibold [overflow-wrap:anywhere]">
                  {recursos.vehicle}
                </p>

                <p className="text-xs text-[#637479]">
                  Placa: {recursos.plate}
                </p>
              </div>
            </div>
          </>
        ) : (
          <p className="col-span-full text-sm text-[#637479]">
            {frete.status === "AGUARDANDO_DESIGNACAO"
              ? "Aguardando a designação do motorista e do veículo."
              : "Informações dos recursos indisponíveis nesta consulta."}
          </p>
        )}
      </section>

      <Link
        to={`/cliente/fretes/${frete.id}`}
        className="mt-auto flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[#1D695B] px-4 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#155247] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17695b]"
      >
        Acompanhar frete

        <LuArrowRight
          aria-hidden="true"
          className="size-4"
        />
      </Link>
    </article>
  );
}
