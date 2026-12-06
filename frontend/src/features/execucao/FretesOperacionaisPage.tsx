import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  LuMapPin,
  LuCalendarDays,
  LuWallet,
  LuUserRound,
  LuCarFront,
  LuArrowRight,
  LuFilter,
} from "react-icons/lu";
import type { Session } from "../auth/api";
import type { ProfessionalPortal } from "../auth/portals";
import { PortalOperacional } from "./PortalOperacional";
import { focarAoMontar } from "./foco";
import { ErroConsultaPortal } from "./consultaPortal";
import {
  consultarFretesOperacionais, situacoesOperacionais, type FreteOperacional, type PaginaFretesOperacionais,
} from "./fretesOperacionais";

const card = "min-w-0 rounded-xl border border-[#dfe6e7] bg-white p-4 sm:p-5";
const link = "inline-flex min-h-11 items-center rounded-lg border border-[#dfe6e7] px-3 py-2 text-sm font-semibold text-[#17695b] hover:bg-[#e5f2ee] focus-visible:outline-2 focus-visible:outline-offset-2";
const dataHora = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeStyle: "short" });

const moeda = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const rotulos = {
  DESIGNAR_RECURSOS: "Designar recursos",
  DESIGNAR_VEICULO: "Designar veículo",
  ACOMPANHAR_EXECUCAO: "Acompanhar execução",
};

type Consulta =
  | { tipo: "carregando" | "negado" | "expirado" | "erro" }
  | { tipo: "resultado"; dados: PaginaFretesOperacionais };

function ConsultaFretes({
  portal,
  titulo,
}: {
  portal: ProfessionalPortal;
  titulo: string;
}) {
  const [situacao, setSituacao] = useState("");
  const [cursores, setCursores] = useState<(string | undefined)[]>([undefined]);
  const [focarPaginacao, setFocarPaginacao] = useState(false);
  const cursor = cursores.at(-1);

  return <>
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div className="min-w-0">
        <h1
          id="titulo-fretes"
          tabIndex={-1}
          ref={focarAoMontar}
          className="rounded-sm text-2xl font-bold outline-[#17695b] sm:text-3xl"
        >
          {titulo}
        </h1>

        <p className="mt-2 text-sm text-[#53636a]">
          {portal === "/motorista"
            ? "Consulte os fretes ativos para os quais você foi designado."
            : "Consulte os fretes ativos sob sua responsabilidade."}
        </p>
      </div>

      <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
        {portal === "/prestador" && (
          <Link to="/prestador/fretes/gestao" className={link}>
            Abrir gestão de fretes
          </Link>
        )}

        <div className="flex min-h-11 w-full items-center gap-2 rounded-lg border border-[#dfe6e7] bg-white px-3 sm:w-auto">
          <LuFilter
            aria-hidden="true"
            className="size-4 shrink-0 text-[#17695b]"
          />

          <label htmlFor="situacao-fretes" className="sr-only">
            Filtrar por situação
          </label>

          <select
            id="situacao-fretes"
            value={situacao}
            className="min-h-11 w-full min-w-0 cursor-pointer rounded bg-transparent text-sm text-[#41565c] focus-visible:outline-2 focus-visible:outline-[#17695b] sm:w-auto"
            onChange={event => {
              setSituacao(event.target.value);
              setCursores([undefined]);
              setFocarPaginacao(false);
            }}
          >
            <option value="">Todas as situações</option>
            {Object.entries(situacoesOperacionais).map(([valor, titulo]) => (
              <option key={valor} value={valor}>
                {titulo}
              </option>
            ))}
          </select>
        </div>
      </div>
    </header>

    <Pagina
      key={`${situacao}:${cursor ?? ""}`}
      portal={portal}
      situacao={situacao}
      cursor={cursor}
      numero={cursores.length}
      focarPaginacao={focarPaginacao}
      anterior={() => {
        setFocarPaginacao(true);
        setCursores(atual => atual.slice(0, -1));
      }}
      proxima={proximo => {
        setFocarPaginacao(true);
        setCursores(atual => [...atual, proximo]);
      }}
    />
  </>;
}

function Pagina({ portal, situacao, cursor, numero, focarPaginacao, anterior, proxima }: {
  portal: ProfessionalPortal; situacao: string; cursor?: string; numero: number; focarPaginacao: boolean;
  anterior: () => void; proxima: (cursor: string) => void;
}) {
  const [consulta, setConsulta] = useState<Consulta>({ tipo: "carregando" });
  const [tentativa, setTentativa] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    consultarFretesOperacionais(portal, controller.signal, { situacao, cursor }).then(dados => {
      if (!controller.signal.aborted) setConsulta({ tipo: "resultado", dados });
    }).catch((erro: unknown) => {
      if (controller.signal.aborted) return;
      const status = erro instanceof ErroConsultaPortal ? erro.status : undefined;
      setConsulta({ tipo: status === 403 ? "negado" : status === 401 ? "expirado" : "erro" });
    });
    return () => controller.abort();
  }, [portal, situacao, cursor, tentativa]);

  if (consulta.tipo === "carregando") return <p className={card} role="status">Carregando fretes…</p>;
  if (consulta.tipo === "negado") return <p className={card} role="alert">Sua conta não tem permissão para consultar os fretes deste portal.</p>;
  if (consulta.tipo === "expirado") return <div className={card}>
    <p role="alert">Sua sessão expirou.</p>
    <Link to="/entrar" className={link + " mt-3"}>Entrar novamente</Link>
  </div>;
  if (consulta.tipo !== "resultado") return <div className={card}>
    <p role="alert">Não foi possível consultar os fretes.</p>
    <button type="button" className={link + " mt-3"} onClick={() => {
      setConsulta({ tipo: "carregando" });
      setTentativa(atual => atual + 1);
    }}>Tentar novamente</button>
  </div>;

  const { itens, proximoCursor } = consulta.dados;
  return <>
    {itens.length === 0 ? <p className={card} role="status">
      {situacao ? "Nenhum frete encontrado nesta situação." : "Nenhum frete ativo neste portal."}
    </p> : <ul aria-label="Fretes ativos" className="grid items-stretch gap-5 xl:grid-cols-2">
      {itens.map(frete => <CartaoFrete key={frete.freteId} frete={frete} portal={portal} />)}
    </ul>}
    {(numero > 1 || proximoCursor) && <nav aria-label="Paginação dos fretes" className="flex flex-wrap items-center gap-2">
      <button type="button" className={link + " disabled:opacity-50"} disabled={numero === 1} onClick={anterior}>Anterior</button>
      <p role="status" tabIndex={-1} ref={focarPaginacao ? focarAoMontar : undefined} className="px-2 text-sm">Página {numero}</p>
      <button type="button" className={link + " disabled:opacity-50"} disabled={!proximoCursor}
        onClick={() => { if (proximoCursor) proxima(proximoCursor); }}>Próxima</button>
    </nav>}
  </>;
}

function estiloSituacao(situacao: FreteOperacional["situacao"]) {
  switch (situacao) {
    case "AGUARDANDO_DESIGNACAO":
      return "bg-amber-50 text-amber-800";

    case "PRONTO_INICIO":
      return "bg-blue-50 text-blue-800";

    case "EM_EXECUCAO":
      return "bg-[#e5f2ee] text-[#155c50]";

    case "INTERROMPIDO":
      return "bg-orange-50 text-orange-800";
  }
}

function CartaoFrete({
  frete,
  portal,
}: {
  frete: FreteOperacional;
  portal: ProfessionalPortal;
}) {
  const { designacao, acao } = frete;

  return (
    <li className={`${card} flex min-w-0 flex-col gap-4`}>
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-semibold uppercase tracking-wide text-[#637479]">
            {frete.modalidade === "PESSOA"
              ? "Transporte de pessoas"
              : "Transporte de encomendas"}
          </p>

          <h2 className="mt-1 text-xl font-bold text-[#172b35]">
            Frete nº {frete.freteId}
          </h2>
        </div>

        <span className={`rounded-full px-3 py-1.5 text-xs font-semibold ${estiloSituacao(frete.situacao)}`}>
          {situacoesOperacionais[frete.situacao]}
        </span>
      </header>

      <div className="space-y-4 border-t border-[#dfe6e7] pt-4">
        <div className="flex min-w-0 items-start gap-3">
          <span className="relative mt-1 flex size-5 shrink-0 items-center justify-center">
            <span className="size-3 rounded-full border-2 border-[#17695b]" />
            <span className="absolute left-1/2 top-5 h-7 w-px border-l border-dashed border-[#91b5aa]" />
          </span>

          <div className="min-w-0">
            <p className="text-xs text-[#637479]">Origem</p>
            <p className="font-semibold [overflow-wrap:anywhere]">
              {frete.origem}
            </p>
          </div>
        </div>

        <div className="flex min-w-0 items-start gap-3">
          <LuMapPin aria-hidden="true"
            className="mt-1 size-5 shrink-0 text-[#17695b]" />

          <div className="min-w-0">
            <p className="text-xs text-[#637479]">Destino</p>
            <p className="font-semibold [overflow-wrap:anywhere]">
              {frete.destino}
            </p>
          </div>
        </div>
      </div>

      <div className={`grid gap-3 ${
        frete.valorContratado !== null
          ? "sm:grid-cols-2"
          : ""
      }`}>
        <div className="min-w-0 rounded-lg bg-[#f5f7f8] p-3">
          <LuCalendarDays aria-hidden="true"
            className="mb-2 size-5 text-[#17695b]" />

          <p className="text-xs text-[#637479]">
            Saída prevista
          </p>

          <time
            dateTime={frete.partidaPrevista}
            className="mt-1 block text-sm font-semibold"
          >
            {dataHora.format(new Date(frete.partidaPrevista))}
          </time>
        </div>

        {frete.valorContratado !== null && (
          <div className="min-w-0 rounded-lg bg-[#f5f7f8] p-3">
            <LuWallet aria-hidden="true"
              className="mb-2 size-5 text-[#17695b]" />

            <p className="text-xs text-[#637479]">
              Valor contratado
            </p>

            <p className="mt-1 text-lg font-bold text-[#17695b]">
              {moeda.format(frete.valorContratado)}
            </p>
          </div>
        )}
      </div>

      {designacao && (
        <dl className="grid gap-4 border-t border-[#dfe6e7] pt-4">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#e5f2ee] text-[#17695b]">
              <LuUserRound aria-hidden="true" className="size-5" />
            </span>

            <div className="min-w-0">
              <dt className="text-xs text-[#637479]">Motorista designado</dt>
              <dd className="text-sm font-semibold [overflow-wrap:anywhere]">
                {designacao.motorista}
              </dd>
            </div>
          </div>

          <div className="flex min-w-0 items-center gap-3">
            <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-[#e5f2ee] text-[#17695b]">
              <LuCarFront aria-hidden="true" className="size-5" />
            </span>

            <div className="min-w-0">
              <dt className="text-xs text-[#637479]">Veículo designado</dt>
              <dd className="text-sm font-semibold [overflow-wrap:anywhere]">
                {designacao.veiculo}
                <span className="block font-normal text-[#637479]">
                  {designacao.placa}
                </span>
              </dd>
            </div>
          </div>
        </dl>
      )}

      {acao && (
        <div className="mt-auto pt-2">
          <Link
            to={`${portal}/fretes/${frete.freteId}/${acao === "ACOMPANHAR_EXECUCAO" ? "execucao" : "designacao"}`}
            aria-label={`${rotulos[acao]} do frete ${frete.freteId}`}
            className="flex min-h-12 w-full items-center justify-center gap-3 rounded-lg bg-[#17695b] px-4 py-3 text-center text-sm font-semibold text-white transition-colors hover:bg-[#12584d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17695b]"
          >
            {rotulos[acao]}
            <LuArrowRight aria-hidden="true"
              className="size-4 shrink-0" />
          </Link>
        </div>
      )}
    </li>
  );
}

function Lista({
  conta,
  portal,
  titulo,
}: {
  conta: Session;
  portal: ProfessionalPortal;
  titulo: string;
}) {
  return (
    <section
      className="mx-auto grid max-w-7xl gap-5"
      aria-labelledby="titulo-fretes"
    >
      <ConsultaFretes
        key={`${portal}:${conta.id}`}
        portal={portal}
        titulo={titulo}
      />
    </section>
  );
}

export default function FretesOperacionaisPage({ portal }: { portal: ProfessionalPortal }) {
  const titulo = portal === "/motorista" ? "Meus fretes" : "Fretes";
  return <PortalOperacional portal={portal} titulo={titulo} item="freights">
    {conta => <Lista conta={conta} portal={portal} titulo={titulo} />}
  </PortalOperacional>;
}
