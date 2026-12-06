import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { LuRoute } from "react-icons/lu";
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

function ConsultaFretes({ portal }: { portal: ProfessionalPortal }) {
  const [situacao, setSituacao] = useState("");
  const [cursores, setCursores] = useState<(string | undefined)[]>([undefined]);
  const [focarPaginacao, setFocarPaginacao] = useState(false);
  const cursor = cursores.at(-1);
  return <>
    <div className={card}>
      <label htmlFor="situacao-fretes" className="block text-sm font-semibold">Situação</label>
      <select id="situacao-fretes" value={situacao} className="mt-2 min-h-11 w-full rounded-lg border border-[#aebdc1] px-3 text-sm sm:max-w-xs"
        onChange={event => { setSituacao(event.target.value); setCursores([undefined]); setFocarPaginacao(false); }}>
        <option value="">Todas as situações</option>
        {Object.entries(situacoesOperacionais).map(([valor, titulo]) =>
          <option key={valor} value={valor}>{titulo}</option>)}
      </select>
    </div>
    <Pagina key={`${situacao}:${cursor ?? ""}`} portal={portal} situacao={situacao} cursor={cursor}
      numero={cursores.length} focarPaginacao={focarPaginacao}
      anterior={() => { setFocarPaginacao(true); setCursores(atual => atual.slice(0, -1)); }}
      proxima={proximo => { setFocarPaginacao(true); setCursores(atual => [...atual, proximo]); }} />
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
  if (consulta.tipo === "negado") return <p className={card} role="alert">Acesso negado à consulta de fretes deste portal.</p>;
  if (consulta.tipo === "expirado") return <div className={card}>
    <p role="alert">Sua sessão terminou.</p>
    <Link to="/entrar" className={link + " mt-3"}>Entrar novamente</Link>
  </div>;
  if (consulta.tipo !== "resultado") return <div className={card}>
    <p role="alert">Não foi possível consultar os fretes. Tente novamente.</p>
    <button type="button" className={link + " mt-3"} onClick={() => {
      setConsulta({ tipo: "carregando" });
      setTentativa(atual => atual + 1);
    }}>Tentar novamente</button>
  </div>;

  const { itens, proximoCursor } = consulta.dados;
  return <>
    {itens.length === 0 ? <p className={card} role="status">
      {situacao ? "Nenhum frete nesta situação." : "Nenhum frete ativo neste portal."}
    </p> : <ul aria-label="Fretes ativos disponíveis" className="grid gap-3">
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

function CartaoFrete({ frete, portal }: { frete: FreteOperacional; portal: ProfessionalPortal }) {
  const { designacao, acao } = frete;
  return <li className={`${card} flex flex-wrap items-center justify-between gap-4`}>
    <div className="min-w-0 [overflow-wrap:anywhere]">
      <h2 className="text-base font-bold">Frete #{frete.freteId} · {frete.modalidade === "PESSOA" ? "Pessoas" : "Encomendas"}</h2>
      <p className="mt-1 font-medium">{frete.origem} → {frete.destino}</p>
      <p className="mt-1 text-sm text-[#53636a]">
        Saída prevista em <time dateTime={frete.partidaPrevista}>{dataHora.format(new Date(frete.partidaPrevista))}</time>
      </p>
      {frete.valorContratado !== null && <p className="mt-1 text-sm">Valor contratado {moeda.format(frete.valorContratado)}</p>}
      {designacao && <dl className="mt-2 space-y-1 text-sm text-[#53636a]">
        <div><dt className="inline font-semibold">Motorista </dt><dd className="inline">{designacao.motorista}</dd></div>
        <div><dt className="inline font-semibold">Veículo </dt><dd className="inline">{designacao.veiculo} · {designacao.placa}</dd></div>
      </dl>}
      <p className="mt-2 inline-block rounded-full bg-[#e5f2ee] px-2.5 py-1 text-xs font-semibold text-[#155c50]">
        {situacoesOperacionais[frete.situacao]}
      </p>
    </div>
    {acao && <Link to={`${portal}/fretes/${frete.freteId}/${acao === "ACOMPANHAR_EXECUCAO" ? "execucao" : "designacao"}`}
      className={link} aria-label={`${rotulos[acao]} do frete ${frete.freteId}`}>
      {rotulos[acao]}
    </Link>}
  </li>;
}

function Lista({ conta, portal, titulo }: { conta: Session; portal: ProfessionalPortal; titulo: string }) {
  return <section className="mx-auto grid max-w-7xl gap-5" aria-labelledby="titulo-fretes">
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 id="titulo-fretes" tabIndex={-1} ref={focarAoMontar} className="flex w-fit items-center gap-2 rounded-sm text-2xl font-bold outline-[#17695b] sm:text-3xl">
          <LuRoute aria-hidden className="shrink-0 text-[#17695b]" />{titulo}
        </h1>
        <p className="mt-2 text-sm text-[#53636a]">
          {portal === "/motorista" ? "Consulte os fretes ativos designados a você." : "Consulte os fretes ativos sob sua responsabilidade."}
        </p>
      </div>
      {portal === "/prestador" && <Link to="/prestador/fretes/gestao" className={link}>Abrir gestão de fretes</Link>}
    </header>
    <ConsultaFretes key={`${portal}:${conta.id}`} portal={portal} />
  </section>;
}

export default function FretesOperacionaisPage({ portal }: { portal: ProfessionalPortal }) {
  const titulo = portal === "/motorista" ? "Meus fretes" : "Fretes";
  return <PortalOperacional portal={portal} titulo={titulo} item="freights">
    {conta => <Lista conta={conta} portal={portal} titulo={titulo} />}
  </PortalOperacional>;
}
