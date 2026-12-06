import {
  LuUsers,
  LuPackage,
  LuCircle,
  LuMapPin,
  LuCalendarDays,
  LuArrowLeft,
} from "react-icons/lu";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { autonomousPortal, hasPortal } from "../auth/portals";
import { useSession } from "../auth/session";
import { FreightCancellationHeader } from "./FreightCancellationHeader";
import { cancelFreight, canCancelFreight, CancellationError, getCancellation, type CancellationDetails } from "./api";

const container = "mx-auto w-full max-w-[1440px] px-[clamp(16px,3.333vw,48px)]";
const card = "min-w-0 rounded-2xl border border-[#dce4e5] bg-white p-5 sm:p-6";
const cardTitle = "text-lg font-semibold leading-7";
const fieldLabel = "block text-xs font-semibold leading-[18px] text-[#56696e]";
const field = "mt-1.5 min-h-11 rounded-lg border border-[#dce4e5] bg-[#f4f6f7] px-3 py-[11px] text-sm leading-5 text-[#1d2d32] [overflow-wrap:anywhere]";
const action = "inline-flex min-h-11 items-center justify-center rounded-lg border px-4 py-2 text-center text-xs font-semibold leading-5";
const secondary = `${action} border-[#dce4e5] bg-white text-[#17695b] hover:bg-[#f4f6f7]`;
const banner = "mt-[22px] rounded-[14px] bg-[#fff3df] p-[15px] text-[13px] leading-5";

const statusLabels: Record<string, string> = {
  AGUARDANDO_DESIGNACAO: "Aguardando designação",
  PRONTO_INICIO: "Pronto para início",
  EM_EXECUCAO: "Em execução",
  INTERROMPIDO: "Interrompido",
  CONCLUIDO: "Concluído",
  CANCELADO: "Cancelado",
  ENCERRADO_SEM_CONCLUSAO: "Encerrado sem conclusão",
};

function CancellationForm({ id }: { id: string }) {
  const { session } = useSession();
  const [params] = useSearchParams();
  const [data, setData] = useState<CancellationDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sessionExpired, setSessionExpired] = useState(false);
  const [reason, setReason] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [refreshWarning, setRefreshWarning] = useState("");
  const sending = useRef(false);
  const pendingRead = useRef(false);
  const lifecycle = useRef<AbortController>(null);

  function showError(cause: unknown, fromRead: boolean) {
    const status = cause instanceof CancellationError ? cause.status : undefined;
    if (status === 401 || (fromRead && (status === 403 || status === 404))) {
      setData(null);
      setReason("");
      setConfirmed(false);
      setSuccess(false);
      setRefreshWarning("");
      setSessionExpired(status === 401);
    }
    if (fromRead && status === 403) {
      setError("Você não tem acesso a este frete.");
    } else if (fromRead && status === 404) {
      setError("Frete não encontrado.");
    } else {
      setError(cause instanceof Error ? cause.message : "Não foi possível concluir a operação. Tente novamente.");
    }
  }

  useEffect(() => {
    const controller = new AbortController();
    lifecycle.current = controller;
    getCancellation(id, controller.signal).then((value) => {
      if (!controller.signal.aborted) setData(value);
    }).catch((cause: unknown) => {
      if (controller.signal.aborted) return;
      if (cause instanceof CancellationError && [401, 403, 404].includes(cause.status)) {
        showError(cause, true);
      } else {
        setRefreshWarning("Não foi possível carregar o frete. Tente consultar novamente.");
      }
    }).finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [id]);

  async function refresh(signal: AbortSignal, afterSubmit = false) {
    if (pendingRead.current) return;
    pendingRead.current = true;
    try {
      const updated = await getCancellation(id, signal);
      if (signal.aborted) return;
      setData(updated);
      setRefreshWarning("");
      if (!afterSubmit || updated.frete.status === "CANCELADO") setError("");
    } catch (cause) {
      if (signal.aborted) return;
      if (cause instanceof CancellationError && [401, 403, 404].includes(cause.status)) {
        showError(cause, true);
      } else {
        setRefreshWarning("Não foi possível consultar a situação atual. Tente consultar novamente.");
      }
    } finally {
      pendingRead.current = false;
    }
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    const signal = lifecycle.current?.signal;
    if (!signal || sending.current || !confirmed || !reason.trim() || !canCancel) return;
    sending.current = true;
    setSubmitting(true);
    setError("");
    try {
      await cancelFreight(id, reason.trim(), signal);
      if (signal.aborted) return;
      setSuccess(true);
      setData((current) => current && { ...current, frete: { ...current.frete, status: "CANCELADO" } });
      await refresh(signal, true);
    } catch (cause) {
      if (signal.aborted) return;
      showError(cause, false);
      if (!(cause instanceof CancellationError && cause.status === 401)) await refresh(signal, true);
    } finally {
      sending.current = false;
      if (!signal.aborted) setSubmitting(false);
    }
  }

  const freight = data?.frete;
  const eligible = freight && canCancelFreight(freight.status);
  const canCancel = eligible && !success && !sessionExpired && !refreshWarning;
  const account = session.status === "authenticated" ? session.account : undefined;
  const requestedPortal = params.get("portal") === "autonomo" ? autonomousPortal : "/prestador";
  const professionalPortal = account && hasPortal(account, requestedPortal)
    ? requestedPortal
    : account && hasPortal(account, autonomousPortal) ? autonomousPortal : "/prestador";
  const portal = data?.autorPapel === "Prestador" ? professionalPortal : "/cliente";
  const back = portal === "/cliente" ? `/cliente/fretes/${id}` : `${portal}/fretes/${id}/execucao`;
  const history = `${portal}/historico`;
  const freightHistory = freight
    ? `${history}?frete=${freight.id}&periodo=${freight.contratadoEm.slice(0, 7)}#freight-details`
    : history;
  const ineligibleMessage = freight?.status === "CANCELADO"
    ? "Consulte abaixo as informações registradas no cancelamento deste frete."
    : "O cancelamento está disponível somente antes do início. Consulte o acompanhamento para ver a situação do frete.";
  return <>
    <FreightCancellationHeader containerClass={container} portal={portal} name={sessionExpired ? undefined : data?.autorNome} />
    <main className={`${container} pb-9 pt-8 lg:pt-[74px]`}>
      <h1 className="mt-4 text-[26px] font-bold leading-tight tracking-tight lg:mt-6 lg:text-3xl lg:leading-10">{freight?.status === "CANCELADO" ? "Frete cancelado" : "Cancelar frete"}</h1>
      {loading && <p role="status" className="mt-6">Carregando frete…</p>}
      {error && <div role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-red-800">{error} {sessionExpired && <Link to="/entrar" className="underline">Entrar</Link>}</div>}
      {success && <p role="status" className="mt-6 rounded-xl bg-[#E5F2EF] p-4 text-[#176A5B]">Frete cancelado com sucesso. O aviso foi registrado nas notificações internas.</p>}
      {refreshWarning && <div role="alert" className="mt-4 rounded-xl bg-amber-50 p-4 text-amber-900">{refreshWarning} <button type="button" className="underline" disabled={submitting} onClick={() => {
        if (lifecycle.current) void refresh(lifecycle.current.signal);
      }}>Consultar novamente</button></div>}
      {data && freight && <>
        <div className="mt-5 space-y-4">

          <Link
            to={freight.status === "CANCELADO" ? freightHistory : back}
            className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-[#17695b] hover:underline"
          >
            <LuArrowLeft aria-hidden="true" className="size-4" />
            {freight.status === "CANCELADO"
              ? "Voltar ao histórico"
              : "Voltar ao acompanhamento"}
          </Link>

          <section className={card} aria-label="Resumo do frete">
            <header className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid size-12 shrink-0 place-items-center rounded-xl bg-[#e5f2ee] text-[#17695b]">
                  {freight.modalidade === "ENCOMENDA"
                    ? <LuPackage aria-hidden="true" className="size-6" />
                    : <LuUsers aria-hidden="true" className="size-6" />}
                </span>

                <div className="min-w-0">
                  <p className="text-xs text-[#56696e]">
                    {freight.modalidade === "ENCOMENDA"
                      ? "Transporte de encomendas"
                      : "Transporte de pessoas"}
                  </p>
                  <h2 className="mt-1 text-xl font-bold">
                    Frete nº {freight.id}
                  </h2>
                </div>
              </div>

              <span className={`rounded-full px-3 py-2 text-xs font-semibold ${
                freight.status === "CANCELADO"
                  ? "bg-red-100 text-red-800"
                  : "bg-[#eff3f4] text-[#41565c]"
              }`}>
                {statusLabels[freight.status] ?? "Situação indisponível"}
              </span>
            </header>

            <div className="mt-5 grid gap-4 border-t border-[#dfe6e7] pt-4 sm:grid-cols-2">

              <div className="flex min-w-0 items-start gap-3">
                <LuCircle aria-hidden="true" className="mt-1 size-5 shrink-0 text-[#17695b]" />
                <div className="min-w-0">
                  <p className="text-xs text-[#56696e]">Origem</p>
                  <p className="mt-1 font-semibold [overflow-wrap:anywhere]">
                    {freight.origem}
                  </p>
                </div>
              </div>

              <div className="flex min-w-0 items-start gap-3">
                <LuMapPin aria-hidden="true" className="mt-1 size-5 shrink-0 text-[#17695b]" />
                <div className="min-w-0">
                  <p className="text-xs text-[#56696e]">Destino</p>
                  <p className="mt-1 font-semibold [overflow-wrap:anywhere]">
                    {freight.destino}
                  </p>
                </div>
              </div>

            </div>

            <div className="mt-5 flex items-start gap-3 border-t border-[#dfe6e7] pt-4">
              <LuCalendarDays aria-hidden="true" className="mt-1 size-5 shrink-0 text-[#17695b]" />
              <div>
                <p className="text-xs text-[#56696e]">
                  {freight.modalidade === "ENCOMENDA"
                    ? "Coleta prevista"
                    : "Embarque previsto"}
                </p>

                <p className="mt-1 text-sm font-semibold">
                  {new Date(freight.dataHoraPretendida).toLocaleString("pt-BR", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                </p>
              </div>
            </div>

          </section>
        </div>
        {eligible ? <div className={banner}>
          <p className="text-sm font-semibold text-[#875b16]">O serviço ainda não começou</p>
          <p className="mt-0.5">O cliente ou o prestador responsável pode cancelar antes do início, com justificativa obrigatória.</p>
        </div> : !success && <p role="status" className={
          freight.status === "CANCELADO"
            ? "mt-5 rounded-xl border border-[#dfe6e7] bg-white p-4 text-sm text-[#41565c]"
            : banner
        }>{ineligibleMessage}</p>}
        <div className="mt-[22px] grid items-start gap-4 md:grid-cols-2 lg:gap-5">
          <section className={card}>
            <h2 className={cardTitle}>{eligible ? "Justificativa do cancelamento" : data.registro ? "Justificativa do cancelamento" : "Cancelamento indisponível"}</h2>
            {eligible ? <form onSubmit={submit} className="mt-3">
              <label className={fieldLabel} htmlFor="justificativa">Justificativa do cancelamento *</label>
              <textarea id="justificativa" name="justificativa" required rows={5} value={reason}
                disabled={submitting} onChange={(event) => setReason(event.target.value)} aria-describedby="reason-help"
                className={`${field} block min-h-32 max-h-80 w-full resize-y overflow-y-auto focus:border-[#17695b] focus:outline-2 focus:outline-offset-2 focus:outline-[#17695b]`} />
              <p id="reason-help" className="mt-3 text-[13px] leading-[18px] text-[#56696e]">O motivo será compartilhado com a outra parte e ficará no histórico.</p>
              <label className="mt-3.5 flex items-start gap-1.5 text-sm font-semibold leading-5">
                <input type="checkbox" checked={confirmed} disabled={submitting} onChange={(event) => setConfirmed(event.target.checked)} className="mt-[3px] size-3.5 shrink-0 accent-[#17695b]" />
                Entendo que este frete será cancelado.
              </label>
              <div className="mt-3 flex flex-wrap items-center justify-end gap-x-4 gap-y-2">
                {!submitting && <Link to={back} className={secondary}>Manter frete</Link>}
                <button type="submit" disabled={!canCancel || submitting || !confirmed || !reason.trim()} className={`${action} border-transparent bg-[#B91C1C] text-white hover:bg-[#991B1B] disabled:cursor-not-allowed disabled:opacity-50`}>{submitting ? "Cancelando…" : "Confirmar cancelamento"}</button>
              </div>
            </form> : <>
              {data.registro && <p className="mt-4 min-h-20 whitespace-pre-wrap rounded-xl bg-[#f4f6f7] p-4 text-sm [overflow-wrap:anywhere]">{data.registro.justificativa}</p>}
              {freight.status === "CANCELADO"
                ? null
                : <Link to={back} className={`${secondary} mt-5`}>Voltar ao acompanhamento</Link>}
            </>}
          </section>
          <section className={card}>
            <h2 className={cardTitle}>Registro do cancelamento</h2>
            <dl className="mt-3 space-y-3.5">
              <div><dt className={fieldLabel}>{data.registro ? "Registrado por" : "Solicitado por"}</dt><dd className={field}>{data.registro?.autor ?? `${data.autorNome} · ${data.autorPapel}`}</dd></div>
              <div><dt className={fieldLabel}>Prestador responsável</dt><dd className={field}>{freight.prestadorNome}</dd></div>
              <div><dt className={fieldLabel}>Data e horário</dt><dd className={field}>{data.registro ? new Date(`${data.registro.dataHora}Z`).toLocaleString("pt-BR") : "Registrados automaticamente na confirmação"}</dd></div>
            </dl>
            <div className="mt-3.5 rounded-[14px] bg-[#e4f1ed] p-[15px] text-[13px] leading-5">
              <p className="text-sm font-semibold text-[#104e43]">Sem aplicação automática de multa</p>
              <p className="mt-0.5">O cancelamento não gera cobrança ou reembolso automático.</p>
            </div>
          </section>
        </div>
      </>}
    </main>
  </>;
}

export default function FreightCancellationPage() {
  const { freteId = "" } = useParams();
  const { session } = useSession();
  const signedOut = session.status === "anonymous" || session.status === "expired";
  return <div className="min-h-screen bg-[#f4f6f7] text-[#1d2d32] [font-family:Inter,'Noto_Sans',Arial,sans-serif]">
    {signedOut ? <>
      <FreightCancellationHeader containerClass={container} portal="/cliente" />
      <main className={container}>
        <p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-red-800">
          Entre na sua conta para consultar o cancelamento. <Link to="/entrar" className="underline">Entrar</Link>
        </p>
      </main>
    </> : <CancellationForm key={freteId} id={freteId} />}
  </div>;
}
