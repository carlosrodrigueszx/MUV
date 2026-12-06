import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { LuArrowRight, LuPlus, LuShieldCheck } from "react-icons/lu";
import type { Session } from "../auth/api";
import { ProviderLayout } from "../../components/layout/ProviderLayout";
import { AccountNavbar } from "../freight-history/components/AccountNavbar";
import { RegionSelector } from "./RegionSelector";
import { AdminLayout } from "./AdminLayout";
import { getProfiles, getAccountDetails, getProfessionalData, requestAuthorization, updateRegions } from "./api";
import type { AccountProfiles, Authorization, Region } from "./types";

import { autonomousPortal } from "../auth/portals";
import { useContextoMotorista } from "../execucao/useContextoMotorista";
import { usePortalHome, useSession } from "../auth/session";
import { Credentials, PersonalDetails, ProfessionalDetails } from "./AccountDetails";
import { profiles, type Profile } from "../registration/data";
import "../registration/registration.css";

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

const tabs = [
  { key: "dados-pessoais", label: "Dados pessoais" },
  { key: "meus-perfis", label: "Meus perfis" },
  { key: "seguranca", label: "Segurança" },
] as const;
type Tab = typeof tabs[number]["key"];
type Editor = { profile: Exclude<Profile, "CLIENTE">; operation: "add" | "edit" };

function tabFromHash(hash: string): Tab {
  if (hash === "#dados-pessoais") return "dados-pessoais";
  if (hash === "#seguranca" || hash === "#credenciais") return "seguranca";
  return "meus-perfis";
}

function AccountSkeleton() {
  return <div role="status" aria-busy="true" className="space-y-3">
    <span className="sr-only">Carregando dados da conta…</span>
    <div aria-hidden="true" className="h-16 rounded-xl bg-emerald-950/5 motion-safe:animate-pulse" />
    <div aria-hidden="true" className="h-20 rounded-xl bg-emerald-950/5 motion-safe:animate-pulse" />
  </div>;
}

function AccountFrame({ account, children }: { account?: Session; children: React.ReactNode }) {
  const portal = usePortalHome();
  const professional = account && (portal === "/motorista" || portal === "/prestador" || portal === autonomousPortal);
  const administrative = account && portal === "/admin/prestadores";
  const content = <div className="auth-layout reg-compact !block !min-h-0 !bg-transparent">
    <div className={`mx-auto w-full min-w-0 max-w-5xl ${professional || administrative ? "" : "px-4 py-6 sm:px-8 sm:py-9"}`}>
      <h1 className="!max-w-none !text-left">Minha conta</h1>
      {account && <div className="mb-5 mt-4 flex items-center gap-3">
        <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-[#e2f0ec] font-bold text-[#1D695B]">
          {account.nome.trim().split(/\s+/).slice(0, 2).map(part => part[0]).join("").toUpperCase()}
        </span>
        <div className="min-w-0 break-words leading-tight">
          <strong className="block font-semibold">{account.nome}</strong>
          <span className="text-sm text-[#53636A]">Titular da conta</span>
        </div>
      </div>}
      {children}
    </div>
  </div>;
  if (professional) return <ProviderLayout pageTitle="Minha conta" activeNavKey="" isOnline={null}
    activePortal={portal} currentSession={account} organizationName={account.nome}>{content}</ProviderLayout>;
  if (administrative) return <AdminLayout pageTitle="Minha conta" activeNavKey="" account={account}>
    {content}
  </AdminLayout>;

  return <div className="min-h-screen bg-[#f5f8f7]">
    {account && <AccountNavbar currentSession={account} fixed={false} showDriverSignup />}
    <main>{content}</main>
  </div>;
}

function AccountTabs({ tab, select, id }: { tab: Tab; select: (tab: Tab) => void; id: string }) {
  function move(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const next = { ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowRight: (index + 1) % tabs.length, Home: 0, End: tabs.length - 1 }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    document.getElementById(`${id}-${tabs[next].key}`)?.focus();
  }

  return <div role="tablist" aria-label="Minha conta" className="mb-4 flex gap-1 border-b border-[#d8e2e5] sm:gap-3">
    {tabs.map(({ key, label }, index) => <button key={key} id={`${id}-${key}`} type="button" role="tab"
      aria-selected={tab === key} aria-controls={`${id}-painel-${key}`} tabIndex={tab === key ? 0 : -1}
      onKeyDown={event => move(event, index)} onClick={() => select(key)}
      className={`min-h-11 cursor-pointer rounded-t-lg border-b-2 px-2 text-sm font-semibold sm:px-4 ${tab === key
        ? "border-[#1D695B] bg-[#e2f0ec] text-[#174F45]" : "border-transparent text-[#53636A] hover:bg-white"}`}>
      {label}
    </button>)}
  </div>;
}

function useAccountData<T>(enabled: boolean, load: (signal?: AbortSignal) => Promise<T>) {
  const [value, setValue] = useState<T>();
  const [error, setError] = useState("");
  const navigate = useNavigate();
  useEffect(() => {
    if (!enabled || value !== undefined || error) return;
    const controller = new AbortController();
    void Promise.resolve().then(() => {
      controller.signal.throwIfAborted();
      return load(controller.signal);
    }).then(result => {
      if (!controller.signal.aborted) setValue(result);
    }).catch(failure => {
      if (controller.signal.aborted) return;
      if (failure instanceof Error && failure.message === "SESSION_REQUIRED") navigate("/entrar", { replace: true });
      else setError(failure instanceof Error ? failure.message : "Não foi possível carregar os dados.");
    });
    return () => controller.abort();
  }, [enabled, value, error, load, navigate]);
  return { value, setValue, error, retry: () => setError("") };
}

function LoadError({ error, retry }: { error: string; retry: () => void }) {
  return <div className="space-y-2">
    <p role="alert" className="text-sm text-red-800">{error}</p>
    <button className={secondary} type="button" onClick={retry}>Tentar novamente</button>
  </div>;
}

export function AccountProfilesPage() {
  const { session, check } = useSession();
  const navigate = useNavigate();
  const { hash } = useLocation();
  const id = useId();
  if (session.status === "anonymous" || session.status === "expired") return <Navigate replace to="/entrar" />;
  if (session.status === "authenticated") return <AuthenticatedAccount key={session.account.id} account={session.account} id={id} />;
  const tab = tabFromHash(hash);
  return <AccountFrame>
    <AccountTabs tab={tab} select={value => navigate(`#${value}`)} id={id} />
    <div role="tabpanel" id={`${id}-painel-${tab}`} aria-labelledby={`${id}-${tab}`}>
      {session.status === "unavailable"
        ? <LoadError error="Não foi possível verificar sua sessão." retry={() => { void check(); }} />
        : <AccountSkeleton />}
    </div>
    {tabs.filter(item => item.key !== tab).map(({ key }) => <div key={key} role="tabpanel" hidden
      id={`${id}-painel-${key}`} aria-labelledby={`${id}-${key}`} />)}
  </AccountFrame>;
}

function AuthenticatedAccount({ account, id }: { account: Session; id: string }) {
  const navigate = useNavigate();
  const { hash } = useLocation();
  const home = usePortalHome();
  const { check } = useSession();
  const tab = tabFromHash(hash);
  const [editor, setEditor] = useState<Editor>();
  const [showAdd, setShowAdd] = useState(false);
  const addOpen = showAdd || hash === "#seja-motorista";
  const [openDetails, setOpenDetails] = useState<Profile>();
  const [notice, setNotice] = useState("");
  const editorReturn = useRef<HTMLElement | null>(null);
  const details = useAccountData(tab === "dados-pessoais", getAccountDetails);
  const profileData = useAccountData(tab === "meus-perfis", getProfiles);
  const professional = useAccountData(tab === "meus-perfis" && openDetails !== undefined, getProfessionalData);
  const data = profileData.value;
  const motoristaVinculado = useContextoMotorista(tab === "meus-perfis" && account.motorista ? account.id : undefined);
  const active = home === "/prestador" ? "EMPRESA" : home === autonomousPortal ? "AUTONOMO"
    : home === "/motorista" ? "MOTORISTA_VINCULADO" : "CLIENTE";

  const entries = [
    ...(data?.clienteAtivo ? [{ key: "CLIENTE" as const, to: "/cliente/planejar-viagem" }] : []),
    ...(data?.prestador?.tipo === "EMPRESA" ? [{ key: "EMPRESA" as const, to: "/prestador" }] : []),
    ...(data?.prestador?.tipo === "AUTONOMO" ? [{ key: "AUTONOMO" as const, to: autonomousPortal }] : []),
    ...(account.motorista
      ? [{ key: "MOTORISTA_VINCULADO" as const, to: motoristaVinculado === "autorizado" ? "/motorista" : undefined }] : []),
  ];
  const allowed: Editor["profile"][] = data?.clienteAtivo ? [
    ...(!data.prestador ? ["AUTONOMO", "EMPRESA"] as const : []),
    ...(!account.motorista ? ["MOTORISTA_VINCULADO"] as const : []),
  ] : [];

  function selectTab(value: Tab) {
    if (value === tab) return;
    setEditor(undefined);
    navigate(`#${value}`);
  }

  function openEditor(value: Editor) {
    editorReturn.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setNotice("");
    setEditor(value);
  }

  function closeEditor() {
    setEditor(undefined);
    requestAnimationFrame(() => {
      if (editorReturn.current?.isConnected) editorReturn.current.focus();
      else document.getElementById(`${id}-meus-perfis`)?.focus();
    });
  }

  useEffect(() => {
    if (editor) document.getElementById("professional-editor-title")?.focus();
  }, [editor]);

  function professionalFor(profile: Profile) {
    const value = professional.value;
    if (!value) return;
    if (profile === "EMPRESA" && value.empresa) return { ...value, habilitacao: null };
    if (profile !== "EMPRESA" && profile !== "CLIENTE" && value.habilitacao) {
      return { ...value, empresa: null, modalidades: value.empresa ? [] : value.modalidades };
    }
  }

  async function refreshProfessional() {
    if (!editor) return;
    const adding = editor.operation === "add";
    const [newProfessional, newProfiles] = await Promise.all([
      getProfessionalData(),
      adding ? getProfiles() : Promise.resolve(undefined),
      adding ? check() : Promise.resolve(undefined),
    ]);
    professional.setValue(newProfessional);
    if (newProfiles) profileData.setValue(newProfiles);
    setOpenDetails(editor.profile);
    setShowAdd(false);
    if (hash === "#seja-motorista") navigate("#meus-perfis", { replace: true });
    setNotice(adding ? "Perfil adicionado à sua conta." : "Dados profissionais atualizados.");
    closeEditor();
  }

  return <AccountFrame account={account}>
    <AccountTabs tab={tab} select={selectTab} id={id} />
    <div role="tabpanel" id={`${id}-painel-${tab}`} aria-labelledby={`${id}-${tab}`} tabIndex={0}
      className="min-w-0 space-y-4">
      {tab === "dados-pessoais" && <div className="rounded-xl border border-[#d8e2e5] bg-white p-4 sm:p-6">
        {details.error ? <LoadError {...details} /> : details.value
          ? <PersonalDetails account={details.value} refresh={async () => details.setValue(await getAccountDetails())} />
          : <AccountSkeleton />}
      </div>}
      {tab === "seguranca" && <div className="rounded-xl border border-[#d8e2e5] bg-white p-4 sm:p-6"><Credentials /></div>}
      {tab === "meus-perfis" && <>
        {notice && <p role="status" className="rounded-lg bg-[#e1f1ec] px-4 py-3 text-sm text-[#155c50]">{notice}</p>}
        {profileData.error ? <LoadError {...profileData} /> : !data ? <AccountSkeleton /> : editor
          ? <div className="rounded-xl border border-[#d8e2e5] bg-white p-4 sm:p-6">
            <ProfessionalDetails key={editor.profile} profile={editor.profile} name={account.nome}
              data={editor.operation === "edit" ? professionalFor(editor.profile) : undefined}
              cancel={closeEditor} refresh={refreshProfessional} />
          </div>
          : <>
            {account.administrador && <Link className={`${secondary} inline-flex items-center gap-2`} to="/admin/prestadores">
              <LuShieldCheck aria-hidden /> Acessar administração
            </Link>}
            {entries.map(({ key, to }) => {
              const { Icon, text, title } = profiles[key];
              const professionalData = professionalFor(key);
              const detailsId = `${id}-profissional-${key}`;
              const isOpen = key === openDetails;
              return <article key={key} className="rounded-xl border border-[#d8e2e5] bg-white p-4 sm:p-5">
                <div className="flex min-w-0 items-start gap-3">
                  <span className="reg-card-icon shrink-0"><Icon aria-hidden /></span>
                  <div className="min-w-0 flex-1"><h2 className="font-semibold">{title}</h2>
                    <p className="text-sm text-[#53636A]">{text}</p></div>
                  {to && active === key && <span className="shrink-0 rounded-full bg-[#e2f0ec] px-2.5 py-1 text-xs font-semibold text-[#155c50]">Perfil ativo</span>}
                </div>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 border-t border-[#e2eae8] pt-2">
                  {key !== "CLIENTE" && <button type="button" className="min-h-11 cursor-pointer text-sm font-semibold text-[#1D695B] hover:underline"
                    aria-expanded={isOpen} aria-controls={detailsId}
                    onClick={() => setOpenDetails(isOpen ? undefined : key)}>Dados profissionais</button>}
                  {key === "MOTORISTA_VINCULADO" && !to && <span role="status" className="text-sm text-[#53636A]">
                    {motoristaVinculado === "negado" ? "Nenhum vínculo empresarial verificado."
                      : motoristaVinculado === "indisponivel" ? "Não foi possível confirmar o vínculo empresarial."
                      : "Verificando vínculo empresarial…"}
                  </span>}
                  {to && <Link to={to} aria-label={`Acessar perfil: ${title}`}
                    className="ml-auto inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#1D695B] hover:underline">
                    Acessar perfil <LuArrowRight aria-hidden />
                  </Link>}
                </div>
                <div id={detailsId} hidden={!isOpen}>
                  {isOpen && (professional.error ? <LoadError {...professional} />
                    : professional.value === undefined ? <AccountSkeleton />
                    : professionalData && key !== "CLIENTE" ? <ProfessionalDetails profile={key} data={professionalData}
                      refresh={refreshProfessional} onEdit={() => openEditor({ profile: key, operation: "edit" })} />
                    : <p className="text-sm text-[#53636A]">Nenhum dado profissional cadastrado nesta conta.</p>)}
                </div>
                {data.prestador && data.prestador.tipo === key && <ProfileAuthorizations
                  profile={data.prestador} update={profileData.setValue} openInitially={hash === "#area-do-prestador"} />}
              </article>;
            })}
            {allowed.length > 0 && <section id="seja-motorista" className="space-y-3">
              <button type="button" className="flex min-h-12 w-full cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#1D695B] bg-white px-4 py-2 text-sm font-semibold text-[#1D695B] hover:bg-[#e2f0ec]"
                aria-expanded={addOpen} aria-controls={`${id}-adicionar`}
                onClick={() => {
                  setShowAdd(!addOpen);
                  if (hash === "#seja-motorista") navigate("#meus-perfis", { replace: true });
                }}><LuPlus aria-hidden /> Adicionar perfil profissional</button>
              <div id={`${id}-adicionar`} hidden={!addOpen}>
                <div className="grid gap-2 sm:grid-cols-3">
                  {allowed.map(profile => <button type="button" className={secondary} key={profile}
                    onClick={() => openEditor({ profile, operation: "add" })}>Cadastrar {profiles[profile].title.toLocaleLowerCase("pt-BR")}</button>)}
                </div>
              </div>
            </section>}
          </>}
      </>}
    </div>
    {tabs.filter(item => item.key !== tab).map(({ key }) => <div key={key} role="tabpanel" hidden
      id={`${id}-painel-${key}`} aria-labelledby={`${id}-${key}`} />)}
  </AccountFrame>;
}

function ProfileAuthorizations({ profile, update, openInitially }: {
  profile: NonNullable<AccountProfiles["prestador"]>;
  update: (data: AccountProfiles) => void;
  openInitially: boolean;
}) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(openInitially);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const id = useId();
  const existing = new Set(profile.autorizacoes.map(item => item.modalidade));
  const people = !existing.has("PESSOA");
  const packages = !existing.has("ENCOMENDA");
  const canRequest = people || packages;

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    setError(""); setNotice(""); setBusy(true);
    try {
      const regioes = parseRegions(String(form.get("regioes") ?? ""));
      if (canRequest) {
        const modalidades = [form.get("pessoas") && "PESSOA", form.get("encomendas") && "ENCOMENDA"].filter(Boolean);
        if (!modalidades.length) throw new Error("Selecione ao menos uma modalidade ainda não solicitada.");
        update(await requestAuthorization({ tipo: profile.tipo, regioes, modalidades }));
        setNotice("Solicitação enviada para análise.");
      } else {
        update(await updateRegions(regioes));
        setNotice("Regiões atualizadas.");
      }
    } catch (failure) {
      if (failure instanceof Error && failure.message === "SESSION_REQUIRED") navigate("/entrar", { replace: true });
      else setError(failure instanceof Error ? failure.message : "Não foi possível atualizar.");
    } finally { setBusy(false); }
  }

  return <section id="area-do-prestador" className="mt-2 space-y-3 rounded-lg bg-[#f5f8f7] p-3 sm:p-4">
    <h3 className="text-sm font-semibold">Autorizações</h3>
    {profile.autorizacoes.length ? <div className="grid gap-2 sm:grid-cols-2">{profile.autorizacoes.map(statusCard)}</div>
      : <p className="text-sm text-[#53636A]">Nenhuma modalidade solicitada.</p>}
    {notice && <p role="status" className="text-sm text-[#155c50]">{notice}</p>}
    <button type="button" className="min-h-11 cursor-pointer text-sm font-semibold text-[#1D695B] hover:underline"
      aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
      {canRequest ? "Solicitar autorização" : "Editar regiões atendidas"}
    </button>
    <div id={id} hidden={!open}>
      <form className="space-y-3" onSubmit={submit}>
        <RegionSelector name="regioes" initialRegions={profile.regioes}
          key={JSON.stringify(profile.regioes)} />
        {canRequest && <fieldset className="flex flex-wrap gap-3 text-sm">
          <legend className="sr-only">Modalidades</legend>
          {people && <label><input type="checkbox" name="pessoas" className="mr-2 accent-[#1D695B]" />Frete de pessoas</label>}
          {packages && <label><input type="checkbox" name="encomendas" className="mr-2 accent-[#1D695B]" />Frete de encomendas</label>}
        </fieldset>}
        {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
        <button className={primary} disabled={busy}>{busy ? "Enviando…" : canRequest ? "Enviar solicitação" : "Atualizar regiões"}</button>
      </form>
    </div>
  </section>;
}
