import { LuSlidersHorizontal, LuRotateCcw, LuSearch } from "react-icons/lu";
import { LuPackage, LuMapPin, LuCircle, LuCalendarDays } from "react-icons/lu";
import { LuUsers, LuShieldCheck, LuTruck, LuCircleCheck, LuArrowRight, LuChartNoAxesColumn } from "react-icons/lu";
import { useState, type FormEvent, type ReactNode } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { useSession } from "../auth/session";
import { AdminLayout } from "../provider-authorization/AdminLayout";
import { useAdminQuery, type Event, type Freight, type FreightDetail, type Group, type Overview, type Page, type User, type UserDetail } from "./api";

const card = "min-w-0 rounded-xl border border-[#dfe6e7] bg-white p-4 sm:p-5";
const control = "min-h-11 min-w-0 rounded-lg border border-[#dfe6e7] bg-[#f4f6f7] px-3 text-sm";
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
const dateTime = new Intl.DateTimeFormat("pt-BR", { dateStyle: "short", timeStyle: "short", timeZone: "UTC" });
const number = new Intl.NumberFormat("pt-BR");

function date(value: string) {
  // The API sends offset-free timestamp components. Preserve their wall-clock values.
  const timestamp = new Date(`${value}Z`);
  return Number.isNaN(timestamp.valueOf()) ? "Não informado" : dateTime.format(timestamp);
}

function historyDate(freight: Freight): [string, string] {
  if (freight.conclusaoInformadaEm) return ["Conclusão informada", date(freight.conclusaoInformadaEm)];
  if (freight.origemReferencia === "EVENTO_TERMINAL") {
    return ["Registro do encerramento", date(freight.referenciaEm) + (freight.referenciaUtc ? " (UTC)" : "")];
  }
  return ["Referência do histórico (contratação)", date(freight.referenciaEm)];
}

function useListQuery(filters: readonly string[]) {
  const [search, setSearch] = useSearchParams();
  const applied = new URLSearchParams();
  for (const name of filters) {
    const value = search.get(name)?.trim();
    if (value) applied.set(name, value);
  }
  const filterKey = applied.toString();
  const pageText = search.get("pagina") ?? "";
  const page = /^\d{1,10}$/.test(pageText) && Number(pageText) <= 2147483647 ? Number(pageText) : 0;
  if (page > 0) applied.set("pagina", String(page));
  const query = applied.size ? `?${applied}` : "";
  return {
    applied,
    filterKey,
    query,
    apply(data: FormData) {
      const next = new URLSearchParams();
      for (const name of filters) {
        const value = data.get(name);
        if (typeof value === "string" && value.trim()) next.set(name, value.trim());
      }
      setSearch(next);
    },
    changePage(next: number) {
      if (next > 0) applied.set("pagina", String(next));
      else applied.delete("pagina");
      setSearch(applied);
    },
  };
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

function Filters({ children, apply, filterKey }: {
  children: ReactNode;
  apply: (data: FormData) => void;
  filterKey: string;
}) {
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    apply(new FormData(event.currentTarget));
  }

  function clear(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const form = event.currentTarget;

    for (const field of form.elements) {
      if (field instanceof HTMLInputElement ||
          field instanceof HTMLSelectElement) {
        field.value = "";
      }
    }

    apply(new FormData(form));
  }

  return (
    <form onSubmit={submit} onReset={clear}
      className={`${card} space-y-4`}>

      <header className="flex items-center gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#e5f2ee] text-[#1D695B]">
          <LuSlidersHorizontal aria-hidden="true" className="size-5" />
        </span>

        <div className="min-w-0">
          <h2 className="font-bold">Filtros de consulta</h2>
          <p className="text-xs text-[#56696e]">
            Refine os resultados da pesquisa.
          </p>
        </div>
      </header>

      <div key={filterKey} className="grid min-w-0 gap-4 border-t border-[#dfe6e7] pt-4 sm:grid-cols-2 xl:grid-cols-3">
        {children}
      </div>

      <div className="grid gap-2 border-t border-[#dfe6e7] pt-4 sm:flex sm:flex-wrap sm:justify-end">

        <button
          type="reset"
          className={`flex min-h-11 items-center justify-center gap-2 rounded-lg border border-[#dfe6e7] px-4 text-sm font-semibold text-[#1D695B] hover:bg-[#e5f2ee] ${focus}`}
        >
          <LuRotateCcw aria-hidden="true" className="size-4" />
          Limpar filtros
        </button>

        <button
          type="submit"
          className={`flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#1D695B] px-6 text-sm font-semibold text-white hover:bg-[#155247] ${focus}`}
        >
          <LuSearch aria-hidden="true" className="size-4" />
          Filtrar
        </button>

      </div>
    </form>
  );
}

function Select({ label, name, values, initial }: { label: string; name: string; values: Record<string, string>; initial?: string }) {
  return <label className="grid min-w-0 gap-1 text-sm font-semibold">{label}
    <select className={`${control} ${focus}`} name={name} defaultValue={initial}>
      <option value="">Todas as opções</option>
      {Object.entries(values).map(([key, text]) => <option key={key} value={key}>{text}</option>)}
    </select>
  </label>;
}

function Input({ label, name, type = "text", initial }: { label: string; name: string; type?: "text" | "number"; initial?: string }) {
  return <label className="grid min-w-0 gap-1 text-sm font-semibold">{label}
    <input className={`${control} ${focus}`} name={name} type={type} defaultValue={initial}
      placeholder={name === "id"
        ? "Ex.: 32234"
        : name === "termo"
          ? "Digite o nome ou número"
          : undefined}
      min={type === "number" ? "1" : undefined}
      maxLength={type === "text" ? 120 : undefined} />
  </label>;
}

export function AdminOverview() {
  return (
    <Screen title="Visão geral" nav="overview">
      <p className="text-sm text-[#56696e]">
        Acompanhe as atividades e os indicadores do MUV.
      </p>

      <Query<Overview> path="/visao-geral">
        {data => {
          const indicators = [
            {
              label: "Usuários cadastrados",
              value: data.usuarios,
              route: "/admin/usuarios",
              description: "Consultar usuários",
              icon: LuUsers,
              tone: "bg-[#e5f2ee] text-[#1D695B]",
            },
            {
              label: "Autorizações pendentes",
              value: data.autorizacoesPendentes,
              route: "/admin/prestadores",
              description: "Analisar solicitações",
              icon: LuShieldCheck,
              tone: "bg-amber-50 text-amber-800",
            },
            {
              label: "Fretes ativos",
              value: data.fretesAtivos,
              route: "/admin/fretes",
              description: "Acompanhar fretes",
              icon: LuTruck,
              tone: "bg-[#e5f2ee] text-[#1D695B]",
            },
            {
              label: "Fretes concluídos",
              value: data.fretesConcluidos,
              route: "/admin/historico?situacao=CONCLUIDO",
              description: "Consultar histórico",
              icon: LuCircleCheck,
              tone: "bg-[#e5f2ee] text-[#1D695B]",
            },
          ];

          const distribution = [
            { key: "AGUARDANDO_DESIGNACAO", color: "#94A3B8" },
            { key: "PRONTO_INICIO", color: "#60A5FA" },
            { key: "EM_EXECUCAO", color: "#1D695B" },
            { key: "INTERROMPIDO", color: "#D97706" },
            { key: "CONCLUIDO", color: "#69AD8A" },
            { key: "CANCELADO", color: "#DC6565" },
            { key: "ENCERRADO_SEM_CONCLUSAO", color: "#64748B" },
          ].map(item => ({
            ...item,
            label: states[item.key],
            count: data.situacoes[item.key] ?? 0,
          }));

          const total = distribution.reduce(
            (sum, item) => sum + item.count,
            0,
          );

          return (
            <>
              <div className="grid min-w-0 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {indicators.map(item => (
                  <Link
                    key={item.route}
                    to={item.route}
                    className={`${card} ${focus} flex flex-col gap-3 transition-colors hover:border-[#17695b]`}
                  >
                    <span className={`grid size-12 place-items-center rounded-xl ${item.tone}`}>
                      <item.icon aria-hidden="true" className="size-6" />
                    </span>

                    <span className="text-sm font-medium text-[#56696e]">
                      {item.label}
                    </span>

                    <strong className="text-3xl font-bold tabular-nums text-[#104e43]">
                      {number.format(item.value)}
                    </strong>

                    <div className="mt-auto flex items-center justify-between gap-2 border-t border-[#dfe6e7] pt-3 text-sm font-semibold text-[#1D695B]">
                      <span>{item.description}</span>
                      <LuArrowRight aria-hidden="true" className="size-4 shrink-0" />
                    </div>
                  </Link>
                ))}
              </div>

              <section className={`${card} space-y-6`}>
                <header className="flex items-start gap-3">
                  <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#e5f2ee] text-[#1D695B]">
                    <LuChartNoAxesColumn aria-hidden="true" className="size-6" />
                  </span>

                  <div className="min-w-0">
                    <h2 className="text-lg font-bold">
                      Distribuição dos fretes por situação
                    </h2>
                    <p className="mt-1 text-sm text-[#56696e]">
                      {number.format(total)} {total === 1 ? "frete contratado" : "fretes contratados"}
                    </p>
                  </div>
                </header>

                {total > 0 ? (
                  <div
                    aria-hidden="true"
                    className="flex h-4 overflow-hidden rounded-full bg-[#e6eceb]"
                  >
                    {distribution.filter(item => item.count > 0).map(item => (
                      <div
                        key={item.key}
                        style={{
                          width: `${item.count / total * 100}%`,
                          backgroundColor: item.color,
                        }}
                      />
                    ))}
                  </div>
                ) : (
                  <p className="rounded-lg bg-[#f4f6f7] p-4 text-sm">
                    Nenhum frete contratado registrado.
                  </p>
                )}

                <ul className="grid gap-x-8 gap-y-4 md:grid-cols-2">
                  {distribution.map(item => (
                    <li
                      key={item.key}
                      className="flex min-w-0 items-center gap-3 border-b border-[#dfe6e7] pb-3"
                    >
                      <span
                        aria-hidden="true"
                        className="size-3 shrink-0 rounded-full"
                        style={{ backgroundColor: item.color }}
                      />
                      <span className="min-w-0 flex-1 text-sm">
                        {item.label}
                      </span>
                      <strong className="tabular-nums">
                        {number.format(item.count)}
                      </strong>
                    </li>
                  ))}
                </ul>
              </section>
            </>
          );
        }}
      </Query>
    </Screen>
  );
}

function UserAvatar({ name }: { name: string }) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const initials = words.length > 1
    ? words[0][0] + words[words.length - 1][0]
    : words[0]?.slice(0, 2) || "?";

  return (
    <span
      aria-hidden="true"
      className="grid size-12 shrink-0 place-items-center rounded-full bg-[#e5f2ee] font-semibold text-[#1D695B]"
    >
      {initials.toLocaleUpperCase("pt-BR")}
    </span>
  );
}

function ProfileTags({ values }: { values: string[] }) {
  return (
    <div className="flex flex-wrap gap-2">
      {values.length === 0 && (
        <span className="text-sm text-[#56696e]">Sem perfil</span>
      )}
      {values.map(profile => (
        <span
          key={profile}
          className="rounded-md bg-[#e5f2ee] px-2.5 py-1 text-xs font-medium text-[#104e43]"
        >
          {profiles[profile] ?? profile}
        </span>
      ))}
    </div>
  );
}

export function AdminUsers() {
  const list = useListQuery(["termo", "perfil"]);

  return (
    <Screen title="Usuários" nav="users">
      <p className="text-sm text-[#56696e]">
        Consulte as contas e os perfis cadastrados no sistema.
      </p>

      <Filters filterKey={list.filterKey} apply={list.apply}>
        <Input name="termo" label="Nome ou número do usuário" initial={list.applied.get("termo") ?? ""} />
        <Select name="perfil" label="Perfil" values={profiles} initial={list.applied.get("perfil") ?? ""} />
      </Filters>

      <Query<Page<User>> path={`/usuarios${list.query}`}>
        {data => (
          <>
            <p className="text-sm font-semibold">
              {number.format(data.total)} {data.total === 1
                ? "usuário encontrado"
                : "usuários encontrados"}
            </p>

            {data.itens.length === 0 && (
              <p className={card}>Nenhum usuário encontrado.</p>
            )}

            <ul className="grid min-w-0 gap-3 xl:grid-cols-2">
              {data.itens.map(user => (
                <li key={user.id} className={`${card} flex flex-col gap-4`}>
                  <div className="flex min-w-0 items-center gap-3">
                    <UserAvatar name={user.nome} />
                    <div className="min-w-0">
                      <h2 className="font-bold [overflow-wrap:anywhere]">
                        {user.nome}
                      </h2>
                      <p className="text-xs text-[#56696e]">
                        Usuário nº {user.id}
                      </p>
                    </div>
                  </div>

                  <ProfileTags values={user.perfis} />

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-[#dfe6e7] pt-3">
                    <div className="min-w-0">
                      <p className="text-xs text-[#56696e]">Documento</p>
                      <p className="mt-1 text-sm font-medium [overflow-wrap:anywhere]">
                        {user.documentoMascarado ?? "Não informado"}
                      </p>
                    </div>

                    <Link
                      className={`${action} gap-2`}
                      to={`/admin/usuarios/${user.id}${list.query}`}
                      aria-label={`Consultar usuário ${user.nome}, nº ${user.id}`}
                    >
                      Consultar
                      <LuArrowRight aria-hidden="true" className="size-4" />
                    </Link>
                  </div>
                </li>
              ))}
            </ul>

            <Pagination meta={data} change={list.changePage} />
          </>
        )}
      </Query>
    </Screen>
  );
}

export function AdminUserDetails() {
  const { id } = useParams();
  const list = useListQuery(["termo", "perfil"]);

  return (
    <Screen title="Detalhes do usuário" nav="users">
      <Link className={action} to={`/admin/usuarios${list.query}`}>
        Voltar aos usuários
      </Link>

      <Query<UserDetail> path={`/usuarios/${encodeURIComponent(id ?? "")}`}>
        {({ usuario, autorizacoes }) => (
          <>
            <section className={`${card} space-y-5`}>
              <div className="flex min-w-0 items-center gap-3">
                <UserAvatar name={usuario.nome} />
                <div className="min-w-0">
                  <p className="text-xs text-[#56696e]">
                    Usuário nº {usuario.id}
                  </p>
                  <h2 className="text-xl font-bold [overflow-wrap:anywhere]">
                    {usuario.nome}
                  </h2>
                </div>
              </div>

              <div className="border-t border-[#dfe6e7] pt-4">
                <h3 className="mb-3 text-sm font-semibold">
                  Perfis associados
                </h3>
                <ProfileTags values={usuario.perfis} />
              </div>

              <div className="rounded-xl bg-[#f4f6f7] p-4">
                <GridData fields={[
                  ["Cadastrado em", date(usuario.cadastradoEm)],
                  ["Documento", usuario.documentoMascarado],
                ]} />
              </div>
            </section>

            <section className={`${card} space-y-4`}>
              <div className="flex items-center gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#e5f2ee] text-[#1D695B]">
                  <LuShieldCheck aria-hidden="true" className="size-6" />
                </span>
                <h2 className="text-lg font-bold">
                  Autorizações por modalidade
                </h2>
              </div>

              {autorizacoes.length ? (
                <div className="grid gap-3 sm:grid-cols-2">
                  {autorizacoes.map(item => (
                    <div
                      key={item.modalidade}
                      className="space-y-3 rounded-xl border border-[#dfe6e7] p-4"
                    >
                      <p className="font-semibold">
                        {modes[item.modalidade] ?? item.modalidade}
                      </p>

                      <span className={`inline-flex rounded-full px-3 py-1.5 text-xs font-semibold ${
                        item.situacao === "APROVADO"
                          ? "bg-[#e5f2ee] text-[#104e43]"
                          : item.situacao === "REJEITADO"
                            ? "bg-red-100 text-red-800"
                            : item.situacao === "PENDENTE"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-[#f4f6f7] text-[#41565c]"
                      }`}>
                        {authorization[item.situacao] ?? item.situacao}
                      </span>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="rounded-lg bg-[#f4f6f7] p-4 text-sm text-[#56696e]">
                  Nenhuma autorização registrada para esta conta.
                </p>
              )}
            </section>
          </>
        )}
      </Query>
    </Screen>
  );
}

export function AdminFreights({ group }: { group: Group }) {
  const { title, key, route } = area(group);
  const history = group === "historico";
  const list = useListQuery(["id", "modalidade", "situacao"]);
  const availableStates = Object.fromEntries(Object.entries(states).filter(([state]) =>
    history === ["CONCLUIDO", "CANCELADO", "ENCERRADO_SEM_CONCLUSAO"].includes(state)));
  return <Screen title={title} nav={key}>
    <p className="text-sm text-[#56696e]">
      {history
        ? "Consulte os serviços finalizados e seus registros."
        : "Acompanhe os serviços contratados em andamento."}
    </p>
    <Filters filterKey={list.filterKey} apply={list.apply}>
      <Input name="id" label="Número do frete" type="number" initial={list.applied.get("id") ?? ""} />
      <Select name="modalidade" label="Modalidade" values={modes} initial={list.applied.get("modalidade") ?? ""} />
      <label className="grid gap-1 text-sm font-semibold">Situação
        <select name="situacao" defaultValue={list.applied.get("situacao") ?? ""} className={`${control} ${focus}`}>
          <option value="">Todas as situações</option>
          {Object.entries(availableStates).map(([status, label]) => <option key={status} value={status}>{label}</option>)}
        </select>
      </label>

    </Filters>
    <Query<Page<Freight>> path={`/fretes/${group}${list.query}`}>{data => <>
      {data.itens.length === 0 && <p className={card}>Nenhum frete encontrado.</p>}
      <p className="text-sm font-semibold">
        {number.format(data.total)} {data.total === 1
          ? "frete encontrado"
          : "fretes encontrados"}
      </p>

      <ul className="grid min-w-0 gap-4 xl:grid-cols-2">
        {data.itens.map(freight => (
          <FreightCard
            key={freight.id}
            freight={freight}
            history={history}
            route={`${route}/${freight.id}${list.query}`}
          />
        ))}
      </ul>
      <Pagination meta={data} change={list.changePage} />
    </>}</Query>
  </Screen>;
}

function FreightStatus({ status }: { status: string }) {
  const tone =
    status === "EM_EXECUCAO" || status === "CONCLUIDO"
      ? "bg-[#e5f2ee] text-[#104e43]"
      : status === "INTERROMPIDO"
        ? "bg-amber-100 text-amber-800"
        : status === "CANCELADO" || status === "ENCERRADO_SEM_CONCLUSAO"
          ? "bg-red-100 text-red-800"
          : status === "PRONTO_INICIO"
            ? "bg-blue-50 text-blue-800"
            : "bg-[#f4f6f7] text-[#41565c]";

  return (
    <span className={`max-w-full rounded-full px-3 py-1.5 text-xs font-semibold ${tone}`}>
      {states[status] ?? status}
    </span>
  );
}

function FreightCard({
  freight,
  history,
  route,
}: {
  freight: Freight;
  history: boolean;
  route: string;
}) {
  const people = freight.modalidade === "PESSOA";
  const ModeIcon = people ? LuUsers : LuPackage;
  const [dateLabel, dateValue] = history ? historyDate(freight)
    : [people ? "Embarque previsto" : "Coleta prevista", date(freight.previstoEm)];

  return (
    <li className={`${card} flex min-w-0 flex-col gap-4`}>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-[#e5f2ee] text-[#1D695B]">
            <ModeIcon aria-hidden="true" className="size-6" />
          </span>
          <div className="min-w-0">
            <p className="text-xs text-[#56696e]">
              {people
                ? "Transporte de pessoas"
                : "Transporte de encomendas"}
            </p>
            <h2 className="text-lg font-bold">
              Frete nº {freight.id}
            </h2>
          </div>
        </div>

        <FreightStatus status={freight.situacao} />
      </header>

      <div className="space-y-4 border-y border-[#dfe6e7] py-4">
        <div className="flex min-w-0 items-start gap-3">
          <LuCircle aria-hidden="true" className="mt-1 size-5 shrink-0 text-[#1D695B]" />
          <div className="min-w-0">
            <p className="text-xs text-[#56696e]">Origem</p>
            <p className="font-semibold [overflow-wrap:anywhere]">
              {freight.origem}
            </p>
          </div>
        </div>

        <div className="flex min-w-0 items-start gap-3">
          <LuMapPin aria-hidden="true" className="mt-1 size-5 shrink-0 text-[#1D695B]" />
          <div className="min-w-0">
            <p className="text-xs text-[#56696e]">Destino</p>
            <p className="font-semibold [overflow-wrap:anywhere]">
              {freight.destino}
            </p>
          </div>
        </div>
      </div>

      <div className="grid min-w-0 gap-3 sm:grid-cols-2">
        <div className="min-w-0">
          <p className="text-xs text-[#56696e]">Cliente</p>
          <p className="mt-1 text-sm font-semibold [overflow-wrap:anywhere]">
            {freight.cliente}
          </p>
        </div>
        <div className="min-w-0">
          <p className="text-xs text-[#56696e]">Prestador responsável</p>
          <p className="mt-1 text-sm font-semibold [overflow-wrap:anywhere]">
            {freight.prestador}
          </p>
        </div>
      </div>

      <div className="flex items-start gap-3 rounded-xl bg-[#f4f6f7] p-3">
        <LuCalendarDays aria-hidden="true" className="mt-1 size-5 shrink-0 text-[#1D695B]" />
        <div className="min-w-0">
          <p className="text-xs text-[#56696e]">
            {dateLabel}
          </p>
          <p className="mt-1 text-sm font-semibold">
            {dateValue}
          </p>
        </div>
      </div>

      <Link
        to={route}
        aria-label={`Consultar frete nº ${freight.id}`}
        className={`mt-auto flex min-h-11 items-center justify-center gap-2 rounded-lg bg-[#1D695B] px-4 py-3 text-center text-sm font-semibold text-white hover:bg-[#155247] ${focus}`}
      >
        Consultar frete
        <LuArrowRight aria-hidden="true" className="size-4 shrink-0" />
      </Link>
    </li>
  );
}

function FreightSummary({ freight, history }: {
  freight: Freight;
  history: boolean;
}) {
  const people = freight.modalidade === "PESSOA";
  const ModeIcon = people ? LuUsers : LuPackage;

  return (
    <div className="space-y-5">

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#e5f2ee] text-[#1D695B]">
            <ModeIcon aria-hidden="true" className="size-6" />
          </span>
          <div className="min-w-0">
            <p className="text-xs text-[#56696e]">
              {people
                ? "Transporte de pessoas"
                : "Transporte de encomendas"}
            </p>
            <h3 className="text-xl font-bold">
              Frete nº {freight.id}
            </h3>
          </div>
        </div>
        <FreightStatus status={freight.situacao} />
      </div>

      <div className="grid gap-4 border-y border-[#dfe6e7] py-4 sm:grid-cols-2">
        <div className="flex min-w-0 items-start gap-3">
          <LuCircle aria-hidden="true" className="mt-1 size-5 shrink-0 text-[#1D695B]" />
          <div className="min-w-0">
            <p className="text-xs text-[#56696e]">Origem</p>
            <p className="font-semibold [overflow-wrap:anywhere]">
              {freight.origem}
            </p>
          </div>
        </div>
        <div className="flex min-w-0 items-start gap-3">
          <LuMapPin aria-hidden="true" className="mt-1 size-5 shrink-0 text-[#1D695B]" />
          <div className="min-w-0">
            <p className="text-xs text-[#56696e]">Destino</p>
            <p className="font-semibold [overflow-wrap:anywhere]">
              {freight.destino}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-xl bg-[#f4f6f7] p-4">
        <GridData fields={[
          [people ? "Embarque previsto" : "Coleta prevista",
            date(freight.previstoEm)],
          ["Contratação", date(freight.contratadoEm)],
          ...(history ? [historyDate(freight)] : []),
        ]} />
      </div>

      <div className="space-y-3 border-t border-[#dfe6e7] pt-4">
        <h3 className="font-bold">Partes envolvidas</h3>
        <div className="rounded-xl bg-[#f4f6f7] p-4">
          <GridData fields={[
            ["Cliente", freight.cliente],
            ["Prestador responsável", freight.prestador],
          ]} />
        </div>
      </div>

      <div className="space-y-3 border-t border-[#dfe6e7] pt-4">
        <h3 className="font-bold">Recursos designados</h3>
        <div className="rounded-xl bg-[#f4f6f7] p-4">
          <GridData fields={[
            ["Motorista designado", freight.motorista],
            ["Veículo designado", freight.veiculo],
            ["Placa", freight.placa],
          ]} />
        </div>
      </div>

    </div>
  );
}

export function AdminFreightDetails({ group }: { group: Group }) {
  const { id } = useParams();
  const { key, route, title } = area(group);
  const list = useListQuery(["id", "modalidade", "situacao"]);
  const [page, setPage] = useState(0);
  return <Screen title={`Frete nº ${id}`} nav={key}>
    <Link className={action} to={`${route}${list.query}`}>Voltar a {title.toLocaleLowerCase("pt-BR")}</Link>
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
  return (
    <li className="relative flex min-w-0 items-start gap-3">

      <div className="flex shrink-0 self-stretch flex-col items-center">
        <span className="grid size-9 place-items-center rounded-full bg-[#e5f2ee] text-[#1D695B]">
          <LuCircle aria-hidden="true" className="size-4" />
        </span>
        <span aria-hidden="true" className="mt-1 w-px flex-1 bg-[#dfe6e7]" />
      </div>

      <div className="min-w-0 flex-1 space-y-2 rounded-xl bg-[#f4f6f7] p-4">
        <time
          className="block text-xs font-semibold text-[#1D695B]"
          dateTime={event.registradoEmUtc + (event.horarioUtc ? "Z" : "")}
        >
          {date(event.registradoEmUtc)}{event.horarioUtc ? " (UTC)" : ""}
        </time>
        <p className="font-semibold">
          {events[event.tipo] ?? event.tipo}
        </p>
        <p className="text-sm text-[#56696e] [overflow-wrap:anywhere]">
          Registrado por: {event.autor}
        </p>
      </div>

    </li>
  );
}
