import { useEffect, useMemo, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LuBell, LuChevronDown, LuRoute } from "react-icons/lu";
import { getProfiles, requestAuthorization, updateRegions } from "./api";
import type { AccountProfiles, Authorization, Region } from "./types";

const input = "w-full rounded-lg border border-[#d8e2e5] bg-[#f5f7f8] px-3 py-3 text-sm outline-none focus:border-[#17695b]";
const primary = "rounded-lg bg-[#17695b] px-4 py-3 text-sm font-semibold text-white hover:bg-[#115448] disabled:cursor-not-allowed disabled:opacity-60";
const secondary = "rounded-lg border border-[#d8e2e5] bg-white px-4 py-3 text-sm font-semibold text-[#17695b] hover:bg-[#f5f7f8]";

function formatDate(value: string | null) {
  return value ? new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeStyle: "short" }).format(new Date(value)) : "";
}

function statusCard(item: Authorization) {
  const style = item.situacao === "APROVADO" ? "bg-[#e1f1ec] text-[#155c50]" : item.situacao === "REJEITADO" ? "bg-red-50 text-red-800" : "bg-[#fff1d9] text-[#9a6418]";
  const title = item.situacao === "APROVADO" ? "Autorizado" : item.situacao === "REJEITADO" ? "Rejeitado" : "Em análise";
  return <div key={item.id} className={`rounded-xl p-4 ${style}`}>
    <strong className="block text-sm">{item.modalidade === "PESSOA" ? "Pessoas" : "Encomendas"} · {title}</strong>
    <p className="mt-1 text-xs">Solicitado em {formatDate(item.solicitadaEm)}.</p>
    {item.decididaEm && <p className="mt-1 text-xs">Decisão em {formatDate(item.decididaEm)}.</p>}
    {item.justificativa && <p className="mt-2 text-xs">{item.justificativa}</p>}
  </div>;
}

function parseRegions(value: string): Region[] {
  const unique = new Map<string, Region>();
  value.split(/[;\n]/).map(part => part.trim()).filter(Boolean).forEach(part => {
    const match = part.match(new RegExp("^(.+?)(?:,|/|-)\\s*([A-Za-z]{2})$"));
    if (!match) throw new Error(`Região inválida: “${part}”. Use Cidade/UF e separe por ponto e vírgula.`);
    const region = { cidade: match[1].trim(), estado: match[2].toUpperCase() };
    unique.set(`${region.cidade.toLocaleLowerCase("pt-BR")}|${region.estado}`, region);
  });
  if (!unique.size) throw new Error("Informe ao menos uma região no formato Cidade/UF.");
  return [...unique.values()];
}

export function AccountProfilesPage() {
  const navigate = useNavigate();
  const [data, setData] = useState<AccountProfiles>();
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [type, setType] = useState<"AUTONOMO" | "EMPRESA">("AUTONOMO");

  useEffect(() => {
    getProfiles().then(setData).catch(failure => {
      if (failure instanceof Error && failure.message === "SESSION_REQUIRED") navigate("/entrar", { replace: true });
      else setError(failure instanceof Error ? failure.message : "Não foi possível carregar a conta.");
    });
  }, [navigate]);

  const missing = useMemo(() => {
    const existing = new Set(data?.prestador?.autorizacoes.map(item => item.modalidade) ?? []);
    return { people: !existing.has("PESSOA"), packages: !existing.has("ENCOMENDA") };
  }, [data]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    setError(""); setNotice(""); setBusy(true);
    try {
      const regioes = parseRegions(String(form.get("regioes") ?? ""));
      const modalidades = [form.get("pessoas") && "PESSOA", form.get("encomendas") && "ENCOMENDA"].filter(Boolean);
      if (!modalidades.length) throw new Error("Selecione ao menos uma modalidade ainda não solicitada.");
      const payload = {
        tipo: data?.prestador?.tipo ?? type,
        cpf: form.get("cpf") || null, cnh: form.get("cnh") || null, categoriaCnh: form.get("categoriaCnh") || null,
        cnpj: form.get("cnpj") || null, razaoSocial: form.get("razaoSocial") || null, nomeFantasia: form.get("nomeFantasia") || null,
        regioes, modalidades,
      };
      const updated = await requestAuthorization(payload);
      setData(updated); setNotice("Solicitação enviada para análise.");
      element.reset();
    } catch (failure) {
      if (failure instanceof Error && failure.message === "SESSION_REQUIRED") navigate("/entrar", { replace: true });
      else setError(failure instanceof Error ? failure.message : "Não foi possível enviar a solicitação.");
    } finally { setBusy(false); }
  }

  async function saveRegions(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); setError(""); setNotice(""); setBusy(true);
    try {
      const form = new FormData(event.currentTarget);
      setData(await updateRegions(parseRegions(String(form.get("regioes") ?? ""))));
      setNotice("Regiões atualizadas.");
    } catch (failure) { setError(failure instanceof Error ? failure.message : "Não foi possível atualizar."); }
    finally { setBusy(false); }
  }

  if (!data && !error) return <main className="grid min-h-screen place-items-center bg-[#f5f7f8]"><p role="status">Carregando sua conta…</p></main>;

  return <div className="min-h-screen bg-[#f5f7f8] text-[#1d2d32]">
    <header className="border-b border-[#dfe6e7] bg-white"><div className="mx-auto flex h-20 max-w-[1344px] items-center justify-between px-5">
      <Link to="/" className="flex items-center gap-2 text-2xl font-bold text-[#104e43]"><span className="grid size-8 place-items-center rounded-lg bg-[#17695b] text-white"><LuRoute size={19}/></span>MUV</Link>
      <nav className="hidden gap-9 text-sm text-[#637479] md:flex"><Link to="/cliente/planejar-viagem">Solicitar frete</Link><Link to="/cliente/prestadores">Prestadores</Link><Link to="/cliente/historico">Meus fretes</Link></nav>
      <div className="flex items-center gap-5 text-sm"><span className="hidden text-[#637479] sm:inline">Trocar perfil</span><LuBell/><span className="grid size-9 place-items-center rounded-full bg-[#e5f2ee] text-xs font-semibold text-[#17695b]">{data?.nome.split(" ").map(part => part[0]).slice(0,2).join("")}</span><LuChevronDown/></div>
    </div></header>
    <main className="mx-auto max-w-[1344px] px-5 py-10">
      <h1 className="text-3xl font-bold">Sua conta, seus perfis</h1><p className="mt-6 text-sm text-[#637479]">Use o mesmo acesso para contratar serviços e prestar fretes quando autorizado.</p>
      <Link className={`${secondary} mt-4 inline-block`} to="/conta/acessos">Gerenciar acessos da conta</Link>
      {error && <p role="alert" className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {notice && <p role="status" className="mt-5 rounded-lg bg-[#e1f1ec] p-3 text-sm text-[#155c50]">{notice}</p>}
      <div className="mt-7 grid gap-5 lg:grid-cols-2">
        <div className="space-y-5">
          <section className="rounded-2xl border border-[#d8e2e5] bg-white p-6"><h2 className="text-xl font-bold">Conta de {data?.nome}</h2><label className="mt-5 block text-xs font-semibold text-[#637479]">E-mail de acesso<input className={`${input} mt-2`} value={data?.email ?? ""} readOnly/></label><h3 className={`mt-5 font-semibold ${data?.clienteAtivo ? "text-[#17695b]" : "text-[#637479]"}`}>Perfil de cliente {data?.clienteAtivo ? "ativo" : "não cadastrado"}</h3>{data?.clienteAtivo ? <><p className="mt-3 text-sm">Você pode pesquisar prestadores, enviar solicitações e acompanhar seus fretes.</p><Link className={`${primary} mt-5 inline-block`} to="/cliente/planejar-viagem">Acessar como cliente</Link></> : <p className="mt-3 text-sm text-[#637479]">Esta conta não possui perfil de cliente.</p>}</section>
          {(missing.people || missing.packages) && <section className="rounded-2xl border border-[#d8e2e5] bg-white p-6"><h2 className="text-xl font-bold">Atuar como prestador</h2>
            <form className="mt-5 space-y-4" onSubmit={submit}>
              {!data?.prestador && <><label className="block text-xs font-semibold text-[#637479]">Tipo de prestador<select className={`${input} mt-2`} value={type} onChange={event => setType(event.target.value as typeof type)}><option value="AUTONOMO">Autônomo</option><option value="EMPRESA">Empresa</option></select></label>
                {type === "AUTONOMO" ? <div className="grid gap-4 sm:grid-cols-3"><label className="text-xs font-semibold text-[#637479]">CPF<input name="cpf" required maxLength={14} className={`${input} mt-2`}/></label><label className="text-xs font-semibold text-[#637479]">Registro da CNH<input name="cnh" required pattern="[0-9]{11}" maxLength={11} className={`${input} mt-2`}/></label><label className="text-xs font-semibold text-[#637479]">Categoria<select name="categoriaCnh" required className={`${input} mt-2`}><option value="">Selecione</option>{["A","B","C","D","E","AB","AC","AD","AE"].map(value => <option key={value}>{value}</option>)}</select></label></div>
                : <div className="grid gap-4 sm:grid-cols-2"><label className="text-xs font-semibold text-[#637479]">Razão social<input name="razaoSocial" required maxLength={255} className={`${input} mt-2`}/></label><label className="text-xs font-semibold text-[#637479]">Nome fantasia<input name="nomeFantasia" required maxLength={255} className={`${input} mt-2`}/></label><label className="text-xs font-semibold text-[#637479] sm:col-span-2">CNPJ<input name="cnpj" required maxLength={18} className={`${input} mt-2`}/></label></div>}</>}
              <label className="block text-xs font-semibold text-[#637479]">Regiões atendidas<input name="regioes" required className={`${input} mt-2`} defaultValue={data?.prestador?.regioes.map(r => `${r.cidade}/${r.estado}`).join("; ")} placeholder="Fortaleza/CE; Caucaia/CE"/><span className="mt-1 block font-normal">Informe Cidade/UF e separe regiões por ponto e vírgula.</span></label>
              <div className="flex flex-wrap gap-5 text-sm font-semibold">{missing.people && <label><input className="mr-2 accent-[#17695b]" type="checkbox" name="pessoas"/>Frete de pessoas</label>}{missing.packages && <label><input className="mr-2 accent-[#17695b]" type="checkbox" name="encomendas"/>Frete de encomendas</label>}</div>
              <p className="text-xs text-[#637479]">Cada modalidade passa por análise independente. O cadastro não libera propostas.</p><button className={primary} disabled={busy}>{busy ? "Enviando…" : "Solicitar autorização"}</button>
            </form></section>}
          {data?.prestador && !(missing.people || missing.packages) && <section className="rounded-2xl border border-[#d8e2e5] bg-white p-6"><h2 className="text-xl font-bold">Regiões atendidas</h2><form className="mt-4 space-y-4" onSubmit={saveRegions}><input name="regioes" className={input} defaultValue={data.prestador.regioes.map(r => `${r.cidade}/${r.estado}`).join("; ")}/><button className={secondary} disabled={busy}>Atualizar regiões</button></form></section>}
        </div>
      <div className="space-y-5"><section className="rounded-2xl border border-[#d8e2e5] bg-white p-6"><h2 className="text-xl font-bold">Minhas autorizações</h2><div className="mt-5 space-y-4">{data?.prestador?.autorizacoes.length ? data.prestador.autorizacoes.map(statusCard) : <p className="rounded-xl bg-[#f5f7f8] p-4 text-sm text-[#637479]">Nenhuma modalidade solicitada.</p>}</div>{data?.prestador?.autorizacoes.some(item => item.situacao === "APROVADO") && <Link className={`${primary} mt-5 inline-block`} to="/prestador/historico">Acessar como prestador</Link>}<div className="mt-4 rounded-xl bg-[#e1f1ec] p-4 text-sm"><strong className="text-[#155c50]">Sem duplicar cadastros</strong><p className="mt-1">A autorização adiciona permissões à sua conta atual. Não é necessário criar outra senha.</p></div></section>
          {data?.administrador && <section className="rounded-2xl border border-[#d8e2e5] bg-white p-6"><h2 className="text-xl font-bold">Administração</h2><p className="mt-3 text-sm">Analise solicitações de autorização por modalidade.</p><Link className={`${secondary} mt-5 inline-block`} to="/admin/prestadores">Autorizar prestadores</Link></section>}
        </div>
      </div>
    </main>
  </div>;
}

