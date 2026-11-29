import { useEffect, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { LuLayoutDashboard, LuShieldCheck } from "react-icons/lu";
import { ProviderLayout } from "../../components/layout/ProviderLayout";
import { decideAuthorization, getAdminDetail, getAdminList } from "./api";
import type { AdminDetail, AdminItem } from "./types";

const input = "w-full rounded-lg border border-[#d8e2e5] bg-[#f5f7f8] px-3 py-3 text-sm outline-none focus:border-[#17695b]";
const primary = "cursor-pointer rounded-lg bg-[#17695b] px-4 py-3 text-sm font-semibold text-white hover:bg-[#115448] disabled:cursor-not-allowed disabled:opacity-60";

function formatDate(value: string) { return new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)); }

export function AdminProviderAuthorizationPage() {
  const navigate = useNavigate();
  const [items, setItems] = useState<AdminItem[]>([]);
  const [selected, setSelected] = useState<AdminDetail>();
  const [filters, setFilters] = useState({ termo: "", modalidade: "", situacao: "PENDENTE" });
  const [justification, setJustification] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  function handleFailure(failure: unknown) {
    if (failure instanceof Error && failure.message === "SESSION_REQUIRED") navigate("/entrar", { replace: true });
    else setError(failure instanceof Error ? failure.message : "Não foi possível carregar as autorizações.");
  }
  async function load(next = filters) {
    setError("");
    try {
      const page = await getAdminList(next); setItems(page.itens);
      if (selected && !page.itens.some(item => item.id === selected.autorizacao.id)) setSelected(undefined);
    } catch (failure) { handleFailure(failure); }
  }
  useEffect(() => {
    getAdminList({ termo: "", modalidade: "", situacao: "PENDENTE" })
      .then(page => setItems(page.itens))
      .catch(failure => {
        if (failure instanceof Error && failure.message === "SESSION_REQUIRED") navigate("/entrar", { replace: true });
        else setError(failure instanceof Error ? failure.message : "Não foi possível carregar as autorizações.");
      });
  }, [navigate]);

  async function choose(item: AdminItem) {
    setError(""); setNotice(""); setJustification("");
    try { setSelected(await getAdminDetail(item.id)); } catch (failure) { handleFailure(failure); }
  }
  async function filter(event: FormEvent) { event.preventDefault(); await load(filters); }
  async function decide(decision: "APROVADO" | "REJEITADO") {
    if (!selected || !justification.trim()) { setError("Informe a justificativa da decisão."); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      const updated = await decideAuthorization(selected.autorizacao.id, decision, justification.trim());
      setSelected(updated); setNotice(decision === "APROVADO" ? "Autorização concedida." : "Solicitação rejeitada.");
      await load(filters);
    } catch (failure) { handleFailure(failure); } finally { setBusy(false); }
  }

  const nav = [{ key: "overview", label: "Visão geral", to: "/admin/prestadores", icon: LuLayoutDashboard }, { key: "authorizations", label: "Autorizações", to: "/admin/prestadores", icon: LuShieldCheck }];
  return <ProviderLayout pageTitle="Autorizar prestadores" activeNavKey="authorizations" navItems={nav} portalLabel="ADMINISTRAÇÃO" areaLabel="Administração" organizationName="Administração MUV" profileLabel="Administrador" isOnline={null} passengerPortalHref="/conta">
    <h1 className="text-3xl font-bold">Autorizações de prestadores</h1><p className="mt-6 text-sm text-[#637479]">Analise pessoas e encomendas separadamente para cada autônomo ou empresa.</p>
    {error && <p role="alert" className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}{notice && <p role="status" className="mt-5 rounded-lg bg-[#e1f1ec] p-3 text-sm text-[#155c50]">{notice}</p>}
    <section className="mt-7 rounded-2xl border border-[#d8e2e5] bg-white p-6"><h2 className="text-xl font-bold">Solicitações de autorização</h2><form className="mt-5 grid gap-4 md:grid-cols-4" onSubmit={filter}><label className="text-xs font-semibold text-[#637479]">Prestador<input className={`${input} mt-2`} value={filters.termo} onChange={e => setFilters({...filters, termo:e.target.value})} placeholder="Buscar por nome, CPF ou CNPJ"/></label><label className="text-xs font-semibold text-[#637479]">Modalidade<select className={`${input} mt-2 cursor-pointer`} value={filters.modalidade} onChange={e => setFilters({...filters, modalidade:e.target.value})}><option value="">Todas</option><option value="PESSOA">Pessoas</option><option value="ENCOMENDA">Encomendas</option></select></label><label className="text-xs font-semibold text-[#637479]">Situação<select className={`${input} mt-2 cursor-pointer`} value={filters.situacao} onChange={e => setFilters({...filters, situacao:e.target.value})}><option value="">Todas</option><option value="PENDENTE">Pendentes</option><option value="APROVADO">Aprovadas</option><option value="REJEITADO">Rejeitadas</option></select></label><button className={`${primary} self-end`}>Filtrar</button></form>
      <div className="mt-5 divide-y divide-[#dfe6e7]">{items.length ? items.map(item => <button key={item.id} onClick={() => void choose(item)} className={`block w-full cursor-pointer p-4 text-left hover:bg-[#f5f7f8] ${selected?.autorizacao.id===item.id ? "bg-[#e5f2ee]" : ""}`}><strong>{item.prestador} · {item.tipo === "AUTONOMO" ? "Autônomo" : "Empresa"} · {item.documentoMascarado}</strong><p className="mt-1 text-sm text-[#637479]">{item.modalidade === "PESSOA" ? "Pessoas" : "Encomendas"} · {item.situacao} · solicitado em {formatDate(item.solicitadaEm)}</p><p className="mt-1 text-xs text-[#637479]">{item.regioes.map(r => `${r.cidade}/${r.estado}`).join(" · ") || "Sem regiões informadas"}</p></button>) : <p className="p-5 text-sm text-[#637479]">Nenhuma solicitação encontrada.</p>}</div>
    </section>
    {selected && <div className="mt-6 grid gap-5 lg:grid-cols-2"><section className="rounded-2xl border border-[#d8e2e5] bg-white p-6"><h2 className="text-xl font-bold">Transporte de {selected.autorizacao.modalidade === "PESSOA" ? "pessoas" : "encomendas"}</h2><div className={`mt-5 rounded-xl p-4 ${selected.autorizacao.situacao === "APROVADO" ? "bg-[#e1f1ec]" : selected.autorizacao.situacao === "REJEITADO" ? "bg-red-50" : "bg-[#fff1d9]"}`}><strong>{selected.autorizacao.situacao === "PENDENTE" ? "Aguardando análise" : selected.autorizacao.situacao === "APROVADO" ? "Autorização concedida" : "Autorização rejeitada"}</strong><p className="mt-1 text-sm">Esta decisão não altera a outra modalidade.</p></div>{selected.autorizacao.situacao === "PENDENTE" && <><label className="mt-5 block text-xs font-semibold text-[#637479]">Justificativa da decisão *<textarea className={`${input} mt-2 min-h-24`} maxLength={1000} value={justification} onChange={e => setJustification(e.target.value)}/></label><div className="mt-4 flex gap-4"><button className={primary} disabled={busy} onClick={() => void decide("APROVADO")}>Aprovar {selected.autorizacao.modalidade === "PESSOA" ? "pessoas" : "encomendas"}</button><button className="cursor-pointer rounded-lg bg-[#bd4545] px-4 py-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60" disabled={busy} onClick={() => void decide("REJEITADO")}>Rejeitar</button></div><p className="mt-3 text-xs text-[#637479]">A decisão será registrada com responsável, data e horário.</p></>}</section>
      <section className="rounded-2xl border border-[#d8e2e5] bg-white p-6"><h2 className="text-xl font-bold">Histórico de decisões</h2><div className="mt-5 space-y-3">{selected.historico.length ? selected.historico.map(event => <div className="rounded-xl bg-[#f5f7f8] p-4 text-sm" key={event.id}><strong>{event.situacaoNova}</strong><p className="mt-1 text-[#637479]">{formatDate(event.dataHora)} · {event.autor}</p>{event.justificativa && <p className="mt-2">{event.justificativa}</p>}</div>) : <p className="text-sm text-[#637479]">Nenhum evento registrado.</p>}</div></section></div>}
  </ProviderLayout>;
}

