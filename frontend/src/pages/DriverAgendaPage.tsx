import { useEffect, useMemo, useState } from "react";
import { Navigate } from "react-router-dom";
import { LuCalendarDays, LuClock3, LuMapPin } from "react-icons/lu";
import { ProviderLayout } from "../components/layout/ProviderLayout";
import { getSession, readRecentSession, type Session } from "../features/auth/api";

type AgendaItem = {
  departure: string;
  origin: string;
  destination: string;
};

type Overview = {
  upcoming: AgendaItem[];
};

const dayFormatter = new Intl.DateTimeFormat("pt-BR", {
  weekday: "long",
  day: "2-digit",
  month: "long",
  year: "numeric",
});
const timeFormatter = new Intl.DateTimeFormat("pt-BR", {
  hour: "2-digit",
  minute: "2-digit",
});

export default function DriverAgendaPage() {
  const [session, setSession] = useState<Session | null | undefined>(readRecentSession);
  const [items, setItems] = useState<AgendaItem[]>();
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    getSession(controller.signal).then(account => {
      if (!controller.signal.aborted) setSession(account);
    }).catch(() => {
      if (!controller.signal.aborted) setError("Não foi possível confirmar a sessão.");
    });
    return () => controller.abort();
  }, []);

  const allowed = session?.motorista || (session?.prestador && !session.empresa);

  useEffect(() => {
    if (!allowed) return;
    const controller = new AbortController();
    fetch("/api/auth/visao-geral?portal=MOTORISTA", {
      signal: controller.signal,
      cache: "no-store",
    }).then(async response => {
      if (!response.ok) throw new Error();
      return response.json() as Promise<Overview>;
    }).then(data => {
      if (!controller.signal.aborted) setItems(data.upcoming);
    }).catch(() => {
      if (!controller.signal.aborted) setError("Não foi possível carregar a agenda.");
    });
    return () => controller.abort();
  }, [allowed]);

  const groups = useMemo(() => {
    const grouped = new Map<string, AgendaItem[]>();
    for (const item of items ?? []) {
      const key = item.departure.slice(0, 10);
      grouped.set(key, [...(grouped.get(key) ?? []), item]);
    }
    return [...grouped.entries()];
  }, [items]);

  if (session === null) return <Navigate to="/entrar" replace />;
  if (session && !allowed) return <Navigate to="/conta" replace />;

  return (
    <ProviderLayout pageTitle="Agenda" activeNavKey="agenda" isOnline={null}
      organizationName={session?.nome} profileLabel="Motorista"
      portalLabel="PORTAL DO MOTORISTA" areaLabel="Área do motorista">
      <main className="mx-auto max-w-7xl space-y-5">
        <header>
          <p className="text-xs font-semibold text-[#17695b]">PRÓXIMOS COMPROMISSOS</p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight sm:text-3xl">Sua agenda</h1>
          <p className="mt-2 text-sm text-slate-600">
            Consulte seus próximos fretes pela data e pelo horário previsto de saída.
          </p>
        </header>

        {error && <p role="alert" className="rounded-2xl border border-red-200 bg-white p-5 text-sm text-red-700">{error}</p>}
        {!items && !error && <p role="status">Carregando agenda…</p>}
        {items?.length === 0 && (
          <section className="rounded-2xl border border-[#dfe6e7] bg-white p-6 shadow-sm">
            <LuCalendarDays aria-hidden size={24} className="text-[#17695b]" />
            <h2 className="mt-3 font-bold">Nenhum compromisso futuro</h2>
            <p className="mt-1 text-sm text-slate-600">Os próximos fretes designados aparecerão aqui.</p>
          </section>
        )}

        {groups.map(([day, dayItems]) => (
          <section key={day} className="rounded-2xl border border-[#dfe6e7] bg-white p-5 shadow-sm">
            <h2 className="capitalize font-bold text-[#155c50]">
              {dayFormatter.format(new Date(`${day}T12:00:00`))}
            </h2>
            <ul className="mt-3 divide-y divide-slate-100">
              {dayItems.map((item, index) => (
                <li key={`${item.departure}-${index}`} className="flex flex-wrap items-center gap-4 py-4">
                  <div className="flex min-w-24 items-center gap-2 font-semibold text-[#17695b]">
                    <LuClock3 aria-hidden size={17} />
                    <time dateTime={item.departure}>{timeFormatter.format(new Date(item.departure))}</time>
                  </div>
                  <div className="flex items-center gap-2 text-sm font-semibold">
                    <LuMapPin aria-hidden size={17} className="shrink-0 text-slate-500" />
                    <span>{item.origin} → {item.destination}</span>
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </main>
    </ProviderLayout>
  );
}
