import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { LuArrowRight, LuShieldCheck } from "react-icons/lu";
import { AccountMenu } from "../auth/AccountMenu";
import { getProfiles, getAccountDetails, getProfessionalData, requestAuthorization, updateRegions } from "./api";
import type { AccountProfiles, Authorization, Region, ProfessionalData } from "./types";

import { Brand } from "../auth/components";
import { usePortalHome, useSession } from "../auth/session";
import { Credentials, PersonalDetails, ProfessionalDetails, type AccountDetails } from "./AccountDetails";
import { profiles, type Profile } from "../registration/data";
import "../registration/registration.css";

const input = "w-full rounded-lg border border-[#d8e2e5] bg-[#f5f7f8] px-3 py-3 text-sm outline-none focus:border-[#17695b]";
const primary = "cursor-pointer rounded-lg bg-[#17695b] px-4 py-3 text-sm font-semibold text-white hover:bg-[#115448] disabled:cursor-not-allowed disabled:opacity-60";
const secondary = "cursor-pointer rounded-lg border border-[#d8e2e5] bg-white px-4 py-3 text-sm font-semibold text-[#17695b] hover:bg-[#f5f7f8]";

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
  const { hash } = useLocation();
  const dialog = useRef<HTMLDialogElement>(null);
  const [selected, setSelected] = useState<Profile>();
  const { session, check } = useSession();
  const [editor, setEditor] = useState<{ profile: Profile; operation: "add" | "edit" }>();
  const home = usePortalHome();
  const [person, setPerson] = useState<AccountDetails>();
  const [data, setData] = useState<AccountProfiles>();
  const [professional, setProfessional] = useState<ProfessionalData | null>(null);
  const [professionalError, setProfessionalError] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([getProfiles(), getAccountDetails()]).then(([profile, details]) => {
      if (!active) return;
      setData(profile);
      setPerson(details);
      return getProfessionalData().then(details => {
        if (active) setProfessional(details);
      }).catch(() => {
        if (active) setProfessionalError("Não foi possível carregar seus dados profissionais.");
      });
    }).catch(failure => {
      if (!active) return;
      if (failure instanceof Error && failure.message === "SESSION_REQUIRED") navigate("/entrar", { replace: true });
      else setError(failure instanceof Error ? failure.message : "Não foi possível carregar a conta.");
    });
    return () => { active = false; };
  }, [navigate]);

  useEffect(() => {
    if (!person) return;
    if (["#credenciais", "#seja-motorista", "#area-do-prestador"].includes(hash)) {
      document.getElementById(hash.slice(1))?.scrollIntoView();
    }
  }, [hash, person]);

  useEffect(() => {
    if (editor) document.getElementById("professional-editor-title")?.focus();
  }, [editor]);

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
        tipo: data?.prestador?.tipo,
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

  if (session.status === "anonymous" || session.status === "expired") return <Navigate replace to="/entrar" />;
  if (session.status === "unavailable") return <main className="mx-auto max-w-lg p-8">
    <p role="alert">Não foi possível verificar sua sessão.</p>
    <button type="button" className={secondary} onClick={() => void check()}>Tentar novamente</button>
  </main>;
  if (session.status === "checking" || (!data && !error)) return <main className="grid min-h-screen place-items-center bg-[#f5f7f8]"><p role="status">Carregando sua conta…</p></main>;

  async function refreshProfessional() {
    const [profile, details, account] = await Promise.all([getProfiles(), getProfessionalData(), getAccountDetails(), check()]);
    setData(profile);
    setProfessional(details);
    setPerson(account);
  }

  const active = home === "/prestador" ? "EMPRESA" : home === "/motorista"
    ? data?.prestador?.tipo === "AUTONOMO" ? "AUTONOMO" : "MOTORISTA_VINCULADO" : "CLIENTE";
  const entries = [
    ...(data?.clienteAtivo ? [{ key: "CLIENTE" as const, to: "/cliente/planejar-viagem" }] : []),
    ...(data?.prestador?.tipo === "EMPRESA" ? [{ key: "EMPRESA" as const, to: "/prestador" }] : []),
    ...(data?.prestador?.tipo === "AUTONOMO" ? [{ key: "AUTONOMO" as const, to: "/motorista" }] : []),
    ...(person?.motorista && data?.prestador?.tipo !== "AUTONOMO"
      ? [{ key: "MOTORISTA_VINCULADO" as const, to: "/motorista" }] : []),
  ];

  const companyDetails = professional?.empresa ? { ...professional, habilitacao: null } : undefined;
  const licenseDetails = professional?.habilitacao
    ? { ...professional, empresa: null, modalidades: professional.empresa ? [] : professional.modalidades } : undefined;
  const licenseProfile = data?.prestador?.tipo === "AUTONOMO" ? "AUTONOMO" : "MOTORISTA_VINCULADO";

  return <div className="auth-layout reg-compact">
    <header className="auth-mobile"><div className="flex items-center justify-between gap-4"><Brand />
      <AccountMenu session={session.status === "authenticated" ? session.account : undefined} />
    </div></header>
    {editor ? <main className="mx-auto w-full max-w-[66rem] min-w-0 px-5 py-10">
      <ProfessionalDetails key={editor.profile} profile={editor.profile} name={person?.nome}
        data={editor.operation === "edit" ? editor.profile === "EMPRESA" ? companyDetails : licenseDetails : undefined}
        cancel={() => setEditor(undefined)}
        refresh={async () => {
          await refreshProfessional();
          setNotice(editor.operation === "add" ? "Perfil adicionado à sua conta." : "Dados profissionais atualizados.");
          setEditor(undefined);
        }} />
    </main> :     <main className="mx-auto w-full max-w-[72rem] min-w-0 px-5 py-10">
      <h1 className="!text-left !max-w-none">Minha conta</h1>
      <p className="mt-3 text-[#53636A]">Gerencie seus dados pessoais e os perfis da sua conta MUV.</p>
      {person && <div className="mt-7 flex items-center gap-4 border-b border-[#d8e2e5] pb-4">
        <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-full bg-[#e2f0ec] font-bold text-[#1D695B]">
          {person.nome.split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase()}
        </span>
        <div className="min-w-0 break-words"><strong className="block text-xl">{person.nome}</strong>Titular da conta</div>
      </div>}
      {error && <p role="alert" className="mt-5 rounded-lg bg-red-50 p-3 text-sm text-red-800">{error}</p>}
      {professionalError && <p role="alert" className="mt-5 text-sm text-red-800">{professionalError}</p>}
      {notice && <p role="status" className="mt-5 rounded-lg bg-[#e1f1ec] p-3 text-sm text-[#155c50]">{notice}</p>}
      {data?.administrador && <section className="mt-7 overflow-hidden rounded-2xl border border-[#17695b] bg-[#104e43] p-6 text-white shadow-lg sm:p-7">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-white/15"><LuShieldCheck aria-hidden size={25}/></span>
            <div>
              <span className="inline-flex rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-bold tracking-wide">ACESSO RESTRITO</span>
              <h2 className="mt-3 text-2xl font-bold">Área de administração</h2>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#d7ebe5]">Analise solicitações e decida as autorizações de empresas e prestadores autônomos por modalidade.</p>
            </div>
          </div>
          <Link className="inline-flex min-h-12 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-lg bg-white px-5 text-sm font-bold text-[#104e43] transition hover:bg-[#e5f2ee]" to="/admin/prestadores">
            Acessar administração <LuArrowRight aria-hidden size={17}/>
          </Link>
        </div>
      </section>}
      <div className="mt-6 grid min-w-0 gap-8 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-12">
        <div className="min-w-0 space-y-6">
          {person && <PersonalDetails account={person} refresh={async () => setPerson(await getAccountDetails())} />}
          {person && <Credentials />}
          <section id="seja-motorista" className="space-y-3 border-l-[3px] border-[#1D695B] bg-[#f3f6f5] p-5">
            <h2 className="text-xl font-bold">Perfis profissionais</h2>
            <p className="text-sm">Cadastre uma atuação ou solicite autorização na sua conta.</p>
            <a className={primary+" inline-block"} href="#area-do-prestador">Área do prestador</a>
            {data?.clienteAtivo && <div className="flex flex-wrap gap-2">
              {!data.prestador && <><button type="button" className={secondary} onClick={() => setEditor({ profile: "AUTONOMO", operation: "add" })}>Cadastrar prestador autônomo</button>
                <button type="button" className={secondary} onClick={() => setEditor({ profile: "EMPRESA", operation: "add" })}>Cadastrar empresa</button></>}
              {!person?.motorista && <button type="button" className={secondary}
                onClick={() => setEditor({ profile: "MOTORISTA_VINCULADO", operation: "add" })}>Cadastrar motorista vinculado</button>}
            </div>}
          </section>
        </div>
        <div className="min-w-0 space-y-5">
          <h2 className="text-xl font-bold text-[#174F45]">Meus perfis</h2>
          {entries.map(({ key, to }) => {
            const { Icon, text, title } = profiles[key];
            return <Link key={key} to={to} className={`flex flex-wrap items-center gap-3 rounded-xl border p-5 ${active === key ? "border-[#1D695B]" : "border-[#d8e2e5]"}`}>
              <span className="reg-card-icon"><Icon aria-hidden="true" /></span>
              <span className="min-w-0 flex-1"><strong>{title}</strong><span className="block text-sm text-[#53636A]">{text}</span></span>
              {active === key && <span className="rounded-full bg-[#e2f0ec] px-3 py-1 text-sm">Perfil ativo</span>}
            </Link>;
          })}
          {entries.length > 1 && <>
            <button type="button" className={secondary+" w-full"} onClick={() => { setSelected(undefined); dialog.current?.showModal(); }}>Trocar perfil</button>
            <dialog ref={dialog} aria-labelledby="account-switch-title"
              className="m-auto max-h-[85dvh] w-[min(calc(100%-2rem),32rem)] max-w-full overflow-auto rounded-xl border border-[#d8e2e5] bg-white p-5 text-[#1d2d32] backdrop:bg-black/50">
              <h2 id="account-switch-title" className="text-xl font-bold">Trocar perfil</h2>
              <p className="mt-2 text-sm">Perfil em uso: {profiles[active].title}</p>
              <form className="mt-4 space-y-4" onSubmit={event => {
                event.preventDefault();
                const choice = entries.find(entry => entry.key === selected);
                if (choice) { dialog.current?.close(); navigate(choice.to); }
              }}>
                <fieldset className="space-y-2"><legend className="mb-2 font-semibold">Perfis disponíveis</legend>
                  {entries.map(({ key }) => <label key={key} className="flex cursor-pointer items-center gap-3 rounded-lg border border-[#d8e2e5] p-3">
                    <input type="radio" name="perfil" checked={key === selected} onChange={() => setSelected(key)} className="accent-[#1D695B]" />
                    <span>{profiles[key].title}</span>
                  </label>)}
                </fieldset>
                <div className="flex flex-wrap justify-end gap-2">
                  <button type="button" className={secondary} onClick={() => dialog.current?.close()}>Cancelar</button>
                  <button className={primary} disabled={!selected || selected === active}>Confirmar perfil</button>
                </div>
              </form>
            </dialog>
          </>}
          {companyDetails && <ProfessionalDetails data={companyDetails} profile="EMPRESA" refresh={refreshProfessional}
            onEdit={() => setEditor({ profile: "EMPRESA", operation: "edit" })} />}
          {licenseDetails && <ProfessionalDetails data={licenseDetails} profile={licenseProfile} refresh={refreshProfessional}
            onEdit={() => setEditor({ profile: licenseProfile, operation: "edit" })} />}
        </div>
      </div>
      <div id="area-do-prestador" className="mt-8 grid min-w-0 gap-5 lg:grid-cols-2">
        <div className="min-w-0 space-y-5">
          {data?.prestador && (missing.people || missing.packages) && <section className="rounded-2xl border border-[#d8e2e5] bg-white p-6"><h2 className="text-xl font-bold">Atuar como prestador</h2>
            <form className="mt-5 space-y-4" onSubmit={submit}>
              <label className="block text-xs font-semibold text-[#637479]">Regiões atendidas<input name="regioes" required className={`${input} mt-2`} defaultValue={data?.prestador?.regioes.map(r => `${r.cidade}/${r.estado}`).join("; ")} placeholder="Fortaleza/CE; Caucaia/CE"/><span className="mt-1 block font-normal">Informe Cidade/UF e separe regiões por ponto e vírgula.</span></label>
              <div className="flex flex-wrap gap-5 text-sm font-semibold">{missing.people && <label className="cursor-pointer"><input className="mr-2 cursor-pointer accent-[#17695b]" type="checkbox" name="pessoas"/>Frete de pessoas</label>}{missing.packages && <label className="cursor-pointer"><input className="mr-2 cursor-pointer accent-[#17695b]" type="checkbox" name="encomendas"/>Frete de encomendas</label>}</div>
              <p className="text-xs text-[#637479]">Cada modalidade passa por análise independente. O cadastro não libera propostas.</p><button className={primary} disabled={busy}>{busy ? "Enviando…" : "Solicitar autorização"}</button>
            </form></section>}
          {data?.prestador && !(missing.people || missing.packages) && <section className="rounded-2xl border border-[#d8e2e5] bg-white p-6"><h2 className="text-xl font-bold">Regiões atendidas</h2><form className="mt-4 space-y-4" onSubmit={saveRegions}><input name="regioes" className={input} defaultValue={data.prestador.regioes.map(r => `${r.cidade}/${r.estado}`).join("; ")}/><button className={secondary} disabled={busy}>Atualizar regiões</button></form></section>}
        </div>
      <div className="space-y-5"><section className="rounded-2xl border border-[#d8e2e5] bg-white p-6"><h2 className="text-xl font-bold">Minhas autorizações</h2><div className="mt-5 space-y-4">{data?.prestador?.autorizacoes.length ? data.prestador.autorizacoes.map(statusCard) : <p className="rounded-xl bg-[#f5f7f8] p-4 text-sm text-[#637479]">Nenhuma modalidade solicitada.</p>}</div>{data?.prestador?.autorizacoes.some(item => item.situacao === "APROVADO") && <Link className={`${primary} mt-5 inline-block`} to={data.prestador.tipo === "AUTONOMO" ? "/motorista" : "/prestador"}>{data.prestador.tipo === "AUTONOMO" ? "Acessar como motorista" : "Acessar como prestador"}</Link>}<div className="mt-4 rounded-xl bg-[#e1f1ec] p-4 text-sm"><strong className="text-[#155c50]">Sem duplicar cadastros</strong><p className="mt-1">A autorização adiciona permissões à sua conta atual. Não é necessário criar outra senha.</p></div></section>
        </div>
      </div>
    </main>}
    <footer className="auth-footer">MUV</footer>
  </div>;
}

