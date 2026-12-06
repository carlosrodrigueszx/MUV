import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useParams } from "react-router-dom";
import { useSession } from "../auth/session";
import { AdminLayout } from "../provider-authorization/AdminLayout";
import { useAdminQuery, type Event, type Freight, type FreightDetail, type Group, type Overview, type Page, type User, type UserDetail } from "./api";

const card = "min-w-0 rounded-xl border border-[#dfe6e7] bg-white p-4 sm:p-5";
const control = "min-h-11 min-w-0 rounded-lg border border-[#c6d3d6] bg-white px-3 text-sm";
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17695b]";
const action = `inline-flex min-h-11 w-fit max-w-full items-center rounded-lg border border-[#17695b] px-3 text-sm font-semibold text-[#17695b] hover:bg-[#e5f2ee] disabled:opacity-50 ${focus}`;
const profiles: Record<string, string> = {
  CLIENTE: "Cliente", EMPRESA: "Empresa", AUTONOMO: "Autônomo", MOTORISTA: "Motorista", ADMINISTRADOR: "Administrador",
};
const modes: Record<string, string> = { PESSOA: "Pessoas", ENCOMENDA: "Encomendas" };
const states: Record<string, string> = {
  AGUARDANDO_DESIGNACAO: "Aguardando designação", PRONTO_INICIO: "Pronto para início",
  EM_EXECUCAO: "Em execução", INTERROMPIDO: "Interrompido", CONCLUIDO: "Concluído",
  CANCELADO: "Cancelado", ENCERRADO_SEM_CONCLUSAO: "Encerrado sem conclusão",
};
const events: Record<string, string> = {
  DESIGNACAO: "Designação", SUBSTITUICAO_SEM_ALTERACAO: "Substituição", SUBSTITUICAO_COM_ACORDO: "Substituição com acordo",
  INICIO: "Início", OCORRENCIA: "Ocorrência", INTERRUPCAO: "Interrupção", RETOMADA: "Retomada",
  CANCELAMENTO: "Cancelamento", CONCLUSAO: "Conclusão", ENCERRAMENTO_SEM_CONCLUSAO: "Encerramento sem conclusão",
};
const authorization: Record<string, string> = { PENDENTE: "Pendente", APROVADO: "Aprovado", REJEITADO: "Rejeitado" };
const dateTime = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short" });
const number = new Intl.NumberFormat("pt-BR");

function date(value: string) {
  return dateTime.format(new Date(value));
}

function area(group: Group) {
  return group === "ativos" ? { title: "Fretes ativos", key: "active", route: "/admin/fretes" }
    : { title: "Histórico de fretes", key: "history", route: "/admin/historico" };
}

function Screen({ title, nav, children }: { title: string; nav: string; children: ReactNode }) {
  const { session } = useSession();
  if (session.status !== "authenticated") return null;
  return <AdminLayout pageTitle={title} activeNavKey={nav} account={session.account}>
    <div className="min-w-0 space-y-5 break-words pb-16">
      <h1 className="text-2xl font-bold sm:text-3xl">{title}</h1>
      {children}
    </div>
  </AdminLayout>;
}

function Query<T>({ path, children }: { path: string; children: (data: T) => ReactNode }) {
  const { result, refresh } = useAdminQuery<T>(path);
  if (!result) return <p role="status" className={card}>Carregando dados…</p>;
  if ("error" in result) return <div className={card}>
    <p role="alert" className="mb-3 text-red-800">{result.error}</p>
    <button className={action} type="button" onClick={refresh}>Tentar novamente</button>
  </div>;
  return children(result.data);
}

function GridData({ fields }: { fields: [string, ReactNode][] }) {
  return <dl className="grid min-w-0 gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
    {fields.map(([label, value]) => <div className="min-w-0" key={label}>
      <dt className="text-[#526369]">{label}</dt>
      <dd className="font-semibold [overflow-wrap:anywhere]">{value ?? "Não informado"}</dd>
    </div>)}
  </dl>;
}

function Pagination({ meta, change }: { meta: Page<unknown>; change: (value: number) => void }) {
  const pages = Math.max(1, Math.ceil(meta.total / meta.tamanho));
  return <nav aria-label="Paginação dos resultados" className="flex flex-wrap items-center justify-end gap-3">
    <p role="status" className="me-auto text-sm">{number.format(meta.total)} resultado(s) · Página {meta.pagina + 1} de {pages}</p>
    <button className={action} type="button" disabled={meta.pagina === 0} onClick={() => change(meta.pagina - 1)}>Anterior</button>
    <button className={action} type="button" disabled={meta.pagina + 1 >= pages} onClick={() => change(meta.pagina + 1)}>Próxima</button>
  </nav>;
}

function Filters({ children, apply }: { children: ReactNode; apply: (data: FormData) => void }) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    apply(new FormData(event.currentTarget));
  }
  return <form onSubmit={submit} className={`${card} grid gap-3 sm:grid-cols-2 xl:grid-cols-3`}>
    {children}
    <button className={`${action} self-end`} type="submit">Filtrar</button>
  </form>;
}

function Select({ label, name, values }: { label: string; name: string; values: Record<string, string> }) {
  return <label className="grid min-w-0 gap-1 text-sm font-semibold">{label}
    <select className={`${control} ${focus}`} name={name}>
      <option value="">Todas as opções</option>
      {Object.entries(values).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
    </select>
  </label>;
}

function Input({ label, name, type = "text" }: { label: string; name: string; type?: "text" | "date" | "number" }) {
  return <label className="grid min-w-0 gap-1 text-sm font-semibold">{label}
    <input className={`${control} ${focus}`} name={name} type={type} min={type === "number" ? "1" : undefined}
      maxLength={type === "text" ? 120 : undefined} max={type === "date" ? "9999-12-31" : undefined} />
  </label>;
}

function filterString(data: FormData) {
  const params = new URLSearchParams();
  for (const [key, value] of data) if (typeof value === "string" && value.trim()) params.set(key, value.trim());
  return params.toString();
}

export function AdminOverview() {
  return <Screen title="Visão geral" nav="overview">
    <Query<Overview> path="/visao-geral">{data => <>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {([
          ["Usuários cadastrados", data.usuarios, "/admin/usuarios"],
          ["Autorizações pendentes", data.autorizacoesPendentes, "/admin/prestadores"],
          ["Fretes ativos", data.fretesAtivos, "/admin/fretes"],
          ["Fretes concluídos", data.fretesConcluidos, "/admin/historico?situacao=CONCLUIDO"],
        ] as const).map(([label, count, route]) => <Link key={route} to={route} className={`${card} ${focus} hover:border-[#17695b]`}>
          <span className="block text-sm font-semibold">{label}</span>
          <strong className="mt-2 block text-2xl tabular-nums text-[#104e43]">{number.format(count)}</strong>
        </Link>)}
      </div>
      <section className={card}>
        <h2 className="mb-4 text-lg font-bold">Distribuição dos fretes por situação</h2>
        <GridData fields={Object.entries(states).map(([key, label]) => [label, number.format(data.situacoes[key] ?? 0)])} />
      </section>
    </>}</Query>
  </Screen>;
}

export function AdminUsers() {
  const [filter, setFilter] = useState("");
  const [page, setPage] = useState(0);
  return <Screen title="Usuários" nav="users">
    <Filters apply={data => { setFilter(filterString(data)); setPage(0); }}>
      <Input name="termo" label="Nome ou número do usuário" />
      <Select name="perfil" label="Perfil" values={profiles} />
    </Filters>
    <Query<Page<User>> path={`/usuarios?pagina=${page}&${filter}`}>{data => <>
      {data.itens.length === 0 && <p className={card}>Nenhum usuário encontrado.</p>}
      <ul className="space-y-3">
        {data.itens.map(user => <li key={user.id} className={card}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold">{user.nome}</h2>
            <Link className={action} to={`/admin/usuarios/${user.id}`} aria-label={`Consultar usuário ${user.nome}, nº ${user.id}`}>Consultar</Link>
          </div>
          <GridData fields={[
            ["Usuário nº", user.id], ["Perfis", user.perfis.map(profile => profiles[profile]).join(", ") || "Sem perfil"],
            ["Documento", user.documentoMascarado],
          ]} />
        </li>)}
      </ul>
      <Pagination meta={data} change={setPage} />
    </>}</Query>
  </Screen>;
}

export function AdminUserDetails() {
  const { id } = useParams();
  return <Screen title="Detalhes do usuário" nav="users">
    <Link className={action} to="/admin/usuarios">Voltar aos usuários</Link>
    <Query<UserDetail> path={`/usuarios/${encodeURIComponent(id ?? "")}`}>{({ usuario, autorizacoes }) => <>
      <section className={card}>
        <h2 className="mb-4 text-lg font-bold">{usuario.nome}</h2>
        <GridData fields={[
          ["Usuário nº", usuario.id], ["Cadastrado em", date(usuario.cadastradoEm)],
          ["Perfis", usuario.perfis.map(profile => profiles[profile]).join(", ") || "Sem perfil"],
          ["Documento", usuario.documentoMascarado],
        ]} />
      </section>
      <section className={card}>
        <h2 className="mb-4 text-lg font-bold">Autorizações por modalidade</h2>
        {autorizacoes.length ? <GridData fields={autorizacoes.map(item => [modes[item.modalidade], authorization[item.situacao]])} />
          : <p>Nenhuma autorização registrada para esta conta.</p>}
      </section>
    </>}</Query>
  </Screen>;
}

export function AdminFreights({ group }: { group: Group }) {
  const { title, key, route } = area(group);
  const history = group === "historico";
  const initialStatus = history && new URLSearchParams(window.location.search).get("situacao") === "CONCLUIDO" ? "CONCLUIDO" : "";
  const [filter, setFilter] = useState(initialStatus ? `situacao=${initialStatus}` : "");
  const [page, setPage] = useState(0);
  const availableStates = Object.fromEntries(Object.entries(states).filter(([state]) =>
    history === ["CONCLUIDO", "CANCELADO", "ENCERRADO_SEM_CONCLUSAO"].includes(state)));
  return <Screen title={title} nav={key}>
    <Filters apply={data => { setFilter(filterString(data)); setPage(0); }}>
      <Input name="id" label="Número do frete" type="number" />
      <Select name="modalidade" label="Modalidade" values={modes} />
      <label className="grid gap-1 text-sm font-semibold">Situação
        <select name="situacao" defaultValue={initialStatus} className={`${control} ${focus}`}>
          <option value="">Todas as situações</option>
          {Object.entries(availableStates).map(([status, label]) => <option key={status} value={status}>{label}</option>)}
        </select>
      </label>
      {history && <><Input name="inicio" label="Data inicial do encerramento" type="date" />
        <Input name="fim" label="Data final do encerramento" type="date" /></>}
    </Filters>
    <Query<Page<Freight>> path={`/fretes/${group}?pagina=${page}&${filter}`}>{data => <>
      {data.itens.length === 0 && <p className={card}>Nenhum frete encontrado.</p>}
      <ul className="space-y-3">
        {data.itens.map(freight => <li key={freight.id} className={card}>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-bold">Frete nº {freight.id}</h2>
            <Link className={action} to={`${route}/${freight.id}`} aria-label={`Consultar frete nº ${freight.id}`}>Consultar</Link>
          </div>
          <FreightSummary freight={freight} history={history} />
        </li>)}
      </ul>
      <Pagination meta={data} change={setPage} />
    </>}</Query>
  </Screen>;
}

function FreightSummary({ freight, history }: { freight: Freight; history: boolean }) {
  return <GridData fields={[
    ["Modalidade", modes[freight.modalidade]], ["Situação", states[freight.situacao]],
    ["Origem", freight.origem], ["Destino", freight.destino],
    ["Embarque ou coleta prevista", date(freight.previstoEm)], ["Contratação", date(freight.contratadoEm)],
    ...(history ? [["Data de referência do histórico", date(freight.referenciaEm)] as [string, ReactNode]] : []),
    ["Cliente", freight.cliente], ["Prestador responsável", freight.prestador],
    ["Motorista designado", freight.motorista], ["Veículo designado", freight.veiculo], ["Placa", freight.placa],
  ]} />;
}

export function AdminFreightDetails({ group }: { group: Group }) {
  const { id } = useParams();
  const { key, route, title } = area(group);
  const [page, setPage] = useState(0);
  return <Screen title={`Frete nº ${id}`} nav={key}>
    <Link className={action} to={route}>Voltar a {title.toLocaleLowerCase("pt-BR")}</Link>
    <Query<FreightDetail> path={`/fretes/${group}/${encodeURIComponent(id ?? "")}?pagina=${page}`}>{data => <>
      <section className={card}>
        <h2 className="mb-4 text-lg font-bold">Detalhes do frete</h2>
        <FreightSummary freight={data.frete} history={group === "historico"} />
      </section>
      <section className={card}>
        <h2 className="mb-4 text-lg font-bold">Registros do frete</h2>
        {data.registros.itens.length ? <ul className="mb-4 space-y-3">
          {data.registros.itens.map(event => <EventItem key={event.id} event={event} />)}
        </ul> : <p className="mb-4">Nenhum registro disponível.</p>}
        <Pagination meta={data.registros} change={setPage} />
      </section>
    </>}</Query>
  </Screen>;
}

function EventItem({ event }: { event: Event }) {
  return <li className="border-b border-[#dfe6e7] pb-3">
    <p className="font-semibold">{events[event.tipo] ?? event.tipo}</p>
    <p className="text-sm">{event.autor} · <time dateTime={`${event.registradoEmUtc}Z`}>
      {event.registradoEmUtc.slice(0, 16).replace("T", " ")} (UTC)
    </time></p>
  </li>;
}
