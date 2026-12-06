import { useCallback, useEffect, useRef, useState } from "react";
import { loadAgenda, type Agenda, type AgendaEvents, type Block } from "./api";
import { monthDays, moveMonth, occursOn } from "./dates";

const freshness = 60_000;
const cacheSize = 9;
const emptyMonth: AgendaEvents = { bloqueios: [], viagens: [], negociacoes: [] };
const localDay = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/Fortaleza", year: "numeric", month: "2-digit", day: "2-digit",
});

type CachedMonth = { events: AgendaEvents; loadedAt: number };
type Request = { controller: AbortController; result: Promise<void> };

function rememberMonth(cache: Map<string, CachedMonth>, month: string, entry: CachedMonth) {
  cache.delete(month);
  cache.set(month, entry);
  if (cache.size > cacheSize) {
    const oldest = cache.keys().next();
    if (!oldest.done) cache.delete(oldest.value);
  }
}

export function useAgendaMonths(accountId: number, initialRead: () => Promise<Agenda | null> | undefined) {
  const [todayFallback] = useState(() => localDay.format(new Date()));
  const [query, setQuery] = useState<{ month: string | null }>({ month: null });
  const [months, setMonths] = useState(() => new Map<string, CachedMonth>());
  const [overview, setOverview] = useState<Pick<Agenda, "hoje" | "online" | "proximaViagem">>();
  const [error, setError] = useState<{ query: typeof query; message: string }>();
  const inFlight = useRef(new Map<string | null, Request>());
  const bootstrap = useRef<typeof initialRead | undefined>(initialRead);

  const today = overview?.hoje ?? todayFallback;
  const month = query.month ?? today.slice(0, 7);
  const entry = months.get(month);
  const loadError = error?.query === query ? error.message : "";
  const loading = !entry?.loadedAt && !loadError;

  const cancelReads = useCallback(() => {
    for (const request of inFlight.current.values()) request.controller.abort();
    inFlight.current.clear();
  }, []);

  useEffect(() => cancelReads, [cancelReads]);

  const fetchMonth = useCallback((requested: string | null) => {
    const existing = inFlight.current.get(requested);
    if (existing) return existing.result;

    const controller = new AbortController();
    const result = (async () => {
      const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(10_000)]);
      const warmed = requested === null ? await bootstrap.current?.() : null;
      signal.throwIfAborted();
      const data = warmed?.contaId === accountId ? warmed : await loadAgenda(requested, signal);
      signal.throwIfAborted();
      if (data.contaId !== accountId) throw new Error("Sua sessão mudou. Abra a agenda novamente.");
      if (requested === null) bootstrap.current = undefined;
      const { hoje, online, proximaViagem, bloqueios, viagens, negociacoes } = data;
      const loadedAt = Date.now();
      setOverview({ hoje, online, proximaViagem });
      setMonths(current => {
        const next = new Map(current);
        rememberMonth(next, requested ?? hoje.slice(0, 7), {
          events: { bloqueios, viagens, negociacoes },
          loadedAt,
        });
        return next;
      });
    })().finally(() => {
      if (inFlight.current.get(requested)?.controller === controller) inFlight.current.delete(requested);
    });

    inFlight.current.set(requested, { controller, result });
    return result;
  }, [accountId]);

  const loadedAt = entry?.loadedAt;
  useEffect(() => {
    if (loadedAt && Date.now() - loadedAt < freshness) return;
    let active = true;
    fetchMonth(query.month).catch(error => {
      if (active && error?.name !== "AbortError") setError({
        query,
        message: error instanceof Error && error.name === "Error" ? error.message : "Não foi possível carregar a agenda.",
      });
    });
    return () => { active = false; };
  }, [fetchMonth, loadedAt, query]);

  useEffect(() => {
    if (!loadedAt) return;
    for (const neighbor of [moveMonth(month, -1), moveMonth(month, 1)]) {
      if (Date.now() - (months.get(neighbor)?.loadedAt ?? 0) >= freshness) {
        void fetchMonth(neighbor).catch(() => { /* A navegação pode tentar a consulta novamente. */ });
      }
    }
  }, [fetchMonth, month, loadedAt, months]);

  function updateBlock(id: string, block?: Block, destination = month) {
    cancelReads();
    setMonths(current => {
      const next = new Map(current);
      if (block && !next.has(destination)) {
        rememberMonth(next, destination, { events: emptyMonth, loadedAt: 0 });
      }
      for (const [key, entry] of next) {
        const bloqueios = entry.events.bloqueios.filter(item => item.id !== id);
        if (block && monthDays(key).some(day => occursOn(block, day))) bloqueios.push(block);
        next.set(key, { ...entry, events: { ...entry.events, bloqueios } });
      }
      return next;
    });
  }

  function updateAvailability(online: boolean) {
    cancelReads();
    setOverview(current => current && { ...current, online });
    setMonths(current => new Map(current));
  }

  function setMonth(month: string) {
    const nearby = [month, moveMonth(month, -1), moveMonth(month, 1)];
    for (const [key, request] of inFlight.current) {
      if (key !== null && nearby.includes(key)) continue;
      request.controller.abort();
      inFlight.current.delete(key);
    }
    setQuery({ month });
  }

  return {
    today, month, events: entry?.events ?? emptyMonth, overview, loading, loadError,
    setMonth, retry: () => setQuery({ ...query }), updateBlock, updateAvailability,
  };
}
