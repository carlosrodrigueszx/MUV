import { useCallback, useEffect, useRef, useState } from "react";
import { Navigate } from "react-router-dom";
import { ProviderLayout } from "../components/layout/ProviderLayout";
import type { Session } from "../features/auth/api";
import { autonomousPortal } from "../features/auth/portals";
import { useSession } from "../features/auth/session";
import { AgendaCalendar } from "../features/driver-agenda/AgendaCalendar";
import { BlockEditor } from "../features/driver-agenda/BlockEditor";
import { NextTrip } from "../features/driver-agenda/NextTrip";
import { loadAgenda, removeBlock, saveBlock, setAvailability, type Agenda, type BlockPayload } from "../features/driver-agenda/api";
import { occursOn, type AgendaPortal } from "../features/driver-agenda/dates";
import { useAgendaMonths } from "../features/driver-agenda/useAgendaMonths";

type Selection = { day: string; block?: string };

function DriverAgenda({ account, initialRead, portal }: { account: Session; initialRead: () => Promise<Agenda | null> | undefined; portal: AgendaPortal }) {
  const { month, today, events, overview, loading, loadError, setMonth, retry, updateBlock, updateAvailability } =
    useAgendaMonths(account.id, initialRead);
  const [selection, setSelection] = useState<Selection>();
  const [pending, setPending] = useState(false);
  const [mutationError, setMutationError] = useState("");
  const [removed, setRemoved] = useState(false);
  const editor = useRef<HTMLDivElement>(null);

  const day = selection?.day ?? today;
  const fullDay = events.bloqueios.find(item => !item.inicio && occursOn(item, day));
  const block = events.bloqueios.find(item => item.id === selection?.block) ?? fullDay
    ?? (!selection ? events.bloqueios.find(item => occursOn(item, day)) : undefined);
  const busy = pending || loading || !!loadError;

  function select(day: string, block?: string) {
    setSelection({ day, block });
    setMutationError("");
    setRemoved(false);
  }

  function navigateMonth(month: string) {
    select(`${month}-01`);
    setMonth(month);
  }

  async function change(operation: () => Promise<void>, completed: () => void) {
    if (busy) return;
    setPending(true);
    setMutationError("");
    setRemoved(false);
    try {
      await operation();
      completed();
      window.dispatchEvent(new Event("muv:agenda-atualizada"));
    } catch (failure) {
      setMutationError(failure instanceof Error && failure.name === "Error"
        ? failure.message : "Não foi possível atualizar a agenda. Tente novamente.");
    } finally {
      setPending(false);
    }
  }

  async function save(id: string, payload: BlockPayload, isNew: boolean) {
    await change(() => saveBlock(id, payload, isNew), () => {
      const saved = { ...payload, id };
      const selectedDay = occursOn(saved, day) ? day : payload.data;
      const destination = selectedDay.slice(0, 7);
      updateBlock(id, saved, destination);
      setSelection({ day: selectedDay, block: id });
      if (destination !== month) setMonth(destination);
    });
  }

  async function remove(id: string) {
    await change(() => removeBlock(id), () => {
      updateBlock(id);
      setSelection({ day });
      setRemoved(true);
    });
  }

  function focusEditor() {
    requestAnimationFrame(() => {
      const input = editor.current?.querySelector("input");
      input?.focus({ preventScroll: true });
      input?.scrollIntoView({ block: "nearest" });
    });
  }

  return (
    <ProviderLayout pageTitle="Agenda" activeNavKey="agenda" currentSession={account}
      activePortal={portal} organizationName={account.nome} showRequestShortcut={false}
      isOnline={overview?.online ?? null} onlinePending={busy}
      onOnlineChange={online => void change(() => setAvailability(online), () => {
        updateAvailability(online);
      })}>
      <div className="mx-auto max-w-7xl space-y-6">
        <header>
          <h1 className="text-2xl leading-tight font-bold sm:text-[30px]">Sua agenda, no seu ritmo</h1>
          <p className="mt-2 text-[13px] text-[#637479]">Organize viagens e reserve tempo para o que importa.</p>
        </header>
        {loadError && (
          <div role="alert" className="rounded-xl border border-red-200 bg-white p-4 text-sm text-red-700">
            {loadError} <button type="button" className="font-semibold underline"
              onClick={retry}>Tentar novamente</button>
          </div>
        )}
        {mutationError && (
          <p role="alert" className="rounded-xl border border-red-200 bg-white p-4 text-sm text-red-700">{mutationError}</p>
        )}
        <div className="grid items-start gap-6 min-[1190px]:grid-cols-[minmax(0,1fr)_336px]">
          <AgendaCalendar portal={portal} month={month} today={today} agenda={events} selectedDay={day} selectedBlock={block?.id}
            onMonth={navigateMonth} onDay={select} onEditBlock={(date, id) => {
              select(date, id);
              focusEditor();
            }} removed={removed} busy={pending} loading={loading} />
          <div ref={editor} className="min-w-0 space-y-5">
            <BlockEditor key={`${day}:${block?.id ?? "new"}:${block?.data}:${block?.inicio}:${block?.fim}:${block?.motivo}:${block?.semanal}`}
              day={day} block={block} blocks={events.bloqueios} busy={busy} onSave={save} onRemove={remove} />
            {overview && <NextTrip portal={portal} trip={overview.proximaViagem} />}
          </div>
        </div>
      </div>
    </ProviderLayout>
  );
}

export default function DriverAgendaPage({ portal = "/motorista" }: { portal?: typeof autonomousPortal | "/motorista" }) {
  const { session, check } = useSession();
  const [bootstrapWhileChecking] = useState(session.status === "checking");
  const bootstrap = useRef<{ startedAt: number; result: Promise<Agenda | null> }>(undefined);
  const initialRead = useCallback(() => {
    const pending = bootstrap.current;
    if (pending && Date.now() - pending.startedAt < 10_000) return pending.result;
  }, []);

  useEffect(() => {
    if (!bootstrapWhileChecking) return;
    const controller = new AbortController();
    const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(5_000)]);
    bootstrap.current = { startedAt: Date.now(), result: loadAgenda(null, signal).catch(() => null) };
    return () => controller.abort();
  }, [bootstrapWhileChecking]);

  if (session.status === "expired" || session.status === "anonymous") return <Navigate to="/entrar" replace />;
  if (session.status === "unavailable") {
    return <main className="mx-auto max-w-xl p-6">
      <p role="alert">Não foi possível verificar sua sessão.</p>
      <button type="button" className="mt-2 font-semibold text-[#17695b] underline" onClick={() => void check()}>Tentar novamente</button>
    </main>;
  }
  if (session.status !== "authenticated") return <p role="status" className="p-6">Verificando sessão…</p>;
  const { account } = session;
  if (!(account.motorista || (account.prestador && !account.empresa))) return <Navigate to="/conta" replace />;
  return <DriverAgenda key={account.id} account={account} initialRead={initialRead} portal={portal} />;
}
