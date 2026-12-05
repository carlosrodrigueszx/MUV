import { lazy, Suspense, useEffect, useId, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { LuArrowUpDown, LuBadgeCheck, LuCarFront, LuChevronDown, LuHeart, LuImage, LuRoute, LuUsers } from "react-icons/lu";
import { useDismissDetails } from "../../components/ui/useDismissDetails";
import { getSession, type Session } from "../auth/api";
import { AccountNavbar } from "../freight-history/components/AccountNavbar";
import { EstimativaFrete } from "../freight-estimate/EstimativaFrete";
import { loadMunicipalities, searchProviders, type Municipality, type ProviderSearchResult } from "../provider-search/api";
import { DirectedRequestForm } from "../trip-planning/DirectedRequestForm";
import { ReviewItinerary } from "../trip-planning/ReviewItinerary";
import { readTripDraft } from "../trip-planning/draft";
import { formatarEndereco } from "../trip-planning/endereco";
import type { TripCriteria, TripNavigationState } from "../trip-planning/criteria";
import { vehicleFeatureIcons } from "../vehicles/vehicleFeatureIcons";
import ClientePrestadores from "../../pages/ClientePrestadores";
import { ConsultaItinerarioHttpAdapter, type ConsultaItinerario, type Itinerary } from "./itinerary";
import { features, prepararResultadosVeiculos, type Feature, type Filters,
  type Sort, type VehicleResult } from "./results";

const Percurso = lazy(() => import("../propostas/Percurso").then(module => ({ default: module.Percurso })));
const consultaItinerario: ConsultaItinerario = new ConsultaItinerarioHttpAdapter();

const batchSize = 8;
const ratingOptions = [5, 4.8, 4.5, 4, 3, undefined];
const filterChoice = "flex cursor-pointer items-center gap-2 rounded-md px-2 py-1 hover:bg-[#f0f7f4] has-checked:bg-[#e3f1ed] has-checked:font-semibold has-checked:text-[#17695b]";
const resultsPath = "/cliente/prestadores";
const planningPath = "/cliente/planejar-viagem";
const actionLink = "cursor-pointer text-[#17695b] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2";
const sortLabels = {
  recommended: "Recomendados", distance: "Por distância", price: "Por custo de combustível", rating: "Melhor avaliação",
} satisfies Record<Sort, string>;

const card = "rounded-[14px] border border-[#dbe4e5] bg-white";
const button = "inline-flex cursor-pointer transition-colors hover:border-[#17695b] hover:bg-[#e3f1ed] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17695b] min-h-11 items-center justify-center gap-2 rounded-[9px] border border-[#dbe4e5] bg-white px-3 text-sm font-semibold text-[#17695b]";
const primary = "inline-flex cursor-pointer transition-colors hover:bg-[#125448] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17695b] min-h-11 items-center justify-center rounded-[9px] bg-[#17695b] px-3 text-sm font-semibold text-white";
const muted = "text-sm text-[#536970]";
const pill = "inline-block rounded-full bg-[#e3f1ed] px-3 py-1 text-xs font-semibold text-[#12584d]";
const currency = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });
const dateTime = new Intl.DateTimeFormat("pt-BR", { dateStyle: "medium", timeStyle: "short" });
const money = (value?: number) => value == null ? "Indisponível" : currency.format(value);
const model = ({ marca, modelo }: VehicleResult["vehicle"]) => `${marca} ${modelo}`;
const city = (point: TripCriteria["origin"]) => typeof point === "string" ? point : point.cidade;
const routeTitle = (trip: TripCriteria) => `${city(trip.origin)} → ${city(trip.destination)}`;
const tripType = (trip: TripCriteria) => trip.returnAt ? "Ida e volta" : "Ida";
const passengers = (count: number) => `${count} ${count === 1 ? "passageiro" : "passageiros"}`;

export default function ProviderSearchEntry() {
  const { state } = useLocation();
  const [params] = useSearchParams();
  const navigation = state as TripNavigationState | null;
  return navigation?.trip || (params.has("veiculo") && !navigation?.encomenda)
    ? <PassengerSearch navigation={navigation} />
    : <ClientePrestadores />;
}

function PassengerSearch({ navigation }: { navigation: TripNavigationState | null }) {
  const [session, setSession] = useState<Session | null>();
  const [error, setError] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    getSession(controller.signal).then(account => {
      if (!controller.signal.aborted) setSession(account);
    }).catch(() => {
      if (!controller.signal.aborted) setError(true);
    });
    return () => controller.abort();
  }, []);

  const trip = session?.passageiro ? navigation?.trip ?? readTripDraft(session.id) : undefined;
  return <div className="min-h-screen bg-[#f5f7f8] text-[#1d2d32]">
    <AccountNavbar fixed={false} currentSession={session ?? undefined} />
    {trip && session ? <VehicleSearch key={JSON.stringify([session.id, trip, navigation?.prestadorId])}
      trip={trip} accountId={session.id} providerId={navigation?.prestadorId} />
      : <main className="mx-auto max-w-[1440px] p-6">
        {error ? <p role="alert">Não foi possível recuperar a sessão. Recarregue a página.</p>
          : session === undefined ? <p role="status">Carregando consulta…</p>
          : <Link className={button} to={session ? planningPath : "/entrar"}>
            {session ? "Planejar frete" : "Entrar para consultar o roteiro"}
          </Link>}
      </main>}
  </div>;
}

function VehicleSearch({ trip, accountId, providerId }: { trip: TripCriteria; accountId: number; providerId?: number }) {
  const sortMenuRef = useDismissDetails();
  const [params] = useSearchParams();
  const selectedId = params.get("veiculo");
  const [providers, setProviders] = useState<ProviderSearchResult[]>();
  const [municipalities, setMunicipalities] = useState<Municipality[]>([]);
  const [itinerary, setItinerary] = useState<Itinerary>();
  const [routeLoading, setRouteLoading] = useState(true);
  const [routeError, setRouteError] = useState("");
  const [searchError, setSearchError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [filters, setFilters] = useState<Filters>({ features: [] });
  const [sort, setSort] = useState<Sort>("recommended");
  const [visibleCount, setVisibleCount] = useState(batchSize);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    searchProviders({ modalidade: "PESSOA", quantidadePassageiros: trip.passengers }, signal)
      .then(results => {
        if (!signal.aborted) setProviders(results.filter(provider => providerId == null || provider.id === providerId));
      }).catch((error: unknown) => {
        if (!signal.aborted) setSearchError(error instanceof Error ? error.message : "Falha na consulta.");
      });
    return () => controller.abort();
  }, [trip, providerId, attempt]);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    loadMunicipalities(signal).then(items => {
      if (!signal.aborted) setMunicipalities(items);
    }).catch(() => { /* A busca continua com as cidades das regiões cadastradas. */ });
    consultaItinerario.consultar(trip, signal).then(result => {
      if (!signal.aborted) setItinerary(result);
    }).catch((error: unknown) => {
      if (!signal.aborted && error instanceof Error) setRouteError(error.message);
    }).finally(() => {
      if (!signal.aborted) setRouteLoading(false);
    });
    return () => controller.abort();
  }, [trip]);

  useEffect(() => { window.scrollTo(0, 0); }, [selectedId]);

  const state = { trip, prestadorId: providerId };
  const { results, filteredCount, best, visible, selected } = prepararResultadosVeiculos({
    providers: providers ?? [], municipalities, trip, itinerary, filters, sort, visibleCount, selectedId,
  });
  const retry = () => { setSearchError(""); setAttempt(current => current + 1); };
  const status = searchError ? <div role="alert">{searchError}{" "}
    <button className={button} type="button" onClick={retry}>Tentar novamente</button></div>
    : !providers ? <p role="status">Consultando veículos…</p> : null;

  if (selectedId) return <main className="mx-auto grid max-w-[1440px] gap-6 px-4 py-6 lg:px-12">
    <Link className={`${button} w-fit`} to={resultsPath} state={state}>← Voltar à lista</Link>
    {status ?? (selected
      ? <VehicleDetails key={selected.id} result={selected} state={state} accountId={accountId}
        itinerary={itinerary} routeLoading={routeLoading} routeError={routeError} />
      : <p role="status">Veículo indisponível para este roteiro.</p>)}
  </main>;

  return <main className="mx-auto grid max-w-[1440px] gap-6 px-4 py-6 lg:px-9">
    <header className={`${card} flex flex-wrap items-center justify-between gap-4 p-5`}>
      <div className="flex items-center gap-4">
        <LuRoute className="shrink-0 text-[#17695b]" size={21} />
        <div><h1 className="font-semibold">{routeTitle(trip)}</h1><TripSummary trip={trip} /></div>
      </div>
      <Link className={button} to={planningPath} state={state}>Editar itinerário</Link>
    </header>
    <div className="grid items-start gap-5 md:grid-cols-[190px_minmax(0,1fr)] xl:grid-cols-[198px_minmax(0,1fr)_minmax(290px,31%)]">
      <FilterPanel results={results} filters={filters} onChange={nextFilters => {
        setFilters(nextFilters);
        setVisibleCount(batchSize);
      }} />
      <section className="grid min-w-0 gap-4" aria-label="Veículos disponíveis">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold" aria-live="polite">{providers
            ? `Exibindo ${visible.length} de ${filteredCount} ${filteredCount === 1 ? "veículo disponível" : "veículos disponíveis"}`
            : "Veículos disponíveis"}</h2>
          <details ref={sortMenuRef} className="relative text-xs" onKeyDown={event => {
            if (event.key === "Escape" && event.currentTarget.open) {
              event.currentTarget.open = false;
              event.currentTarget.querySelector("summary")?.focus();
            }
          }}>
            <summary className={`${actionLink} flex list-none items-center gap-2 [&::-webkit-details-marker]:hidden`}>
              <LuArrowUpDown aria-hidden="true" size={14} className="shrink-0" />
              Ordenar: {sortLabels[sort]}
            </summary>
            <div className={`${card} absolute right-0 z-10 mt-2 grid min-w-max gap-1 p-2 shadow-sm`}>
              {(Object.keys(sortLabels) as Sort[]).map(option => <button type="button" key={option}
                aria-pressed={sort === option} className={`${actionLink} rounded px-2 py-2 text-left aria-pressed:bg-[#e3f1ed]`}
                onClick={event => {
                  if (option !== sort) {
                    setSort(option);
                    setVisibleCount(batchSize);
                  }
                  const dropdown = event.currentTarget.closest("details");
                  if (dropdown) {
                    dropdown.open = false;
                    dropdown.querySelector("summary")?.focus();
                  }
                }}>{sortLabels[option]}</button>)}
            </div>
          </details>
        </header>
        {status ?? (visible.length ? <>
          {visible.map(result =>
            <ResultCard key={result.id} result={result} best={best === result.id} state={state} routeLoading={routeLoading} />)}
          {visible.length < filteredCount && <button type="button" className={`${button} justify-self-center`}
            onClick={() => setVisibleCount(count => count + batchSize)}>Carregar mais</button>}
        </> : <p className={`${card} p-5`}>Nenhum veículo encontrado para os filtros selecionados.</p>)}
      </section>
      <div className="md:col-start-2 xl:col-start-auto">
        <RouteSummary trip={trip} itinerary={itinerary} loading={routeLoading} />
      </div>
    </div>
  </main>;
}

function TripSummary({ trip }: { trip: TripCriteria }) {
  return <p className={muted}>{tripType(trip)} · {dateTime.format(new Date(trip.departure))}
    {trip.returnAt && ` · Retorno ${dateTime.format(new Date(trip.returnAt))}`} · {passengers(trip.passengers)}</p>;
}

function FilterPanel({ results, filters, onChange }: { results: VehicleResult[]; filters: Filters; onChange: (filters: Filters) => void;
}) {
  const prices = results.flatMap(({ price }) => price == null ? [] : [price]);
  const low = prices.length ? Math.floor(Math.min(...prices)) : 0;
  const high = prices.length ? Math.ceil(Math.max(...prices)) : 0;
  return <aside className="grid gap-5 text-sm" aria-label="Filtros">
    <div className="flex items-center justify-between">
      <h2 className="text-base font-bold">Filtros</h2>
      <button type="button" className={actionLink} onClick={() =>
        onChange({ features: [] })}>Limpar</button>
    </div>
    <label className="grid gap-2">Distância
      <span className="relative">
        <select className={`min-h-11 w-full cursor-pointer appearance-none rounded-[14px] border py-2.5 pl-3 pr-9 hover:border-[#17695b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17695b] ${filters.maxDistance != null ? "border-[#17695b] bg-[#e3f1ed] text-[#17695b]" : "border-[#dbe4e5] bg-white"}`}
          value={filters.maxDistance ?? ""} aria-describedby="ajuda-distancia"
          onChange={event => onChange({ ...filters, maxDistance: Number(event.target.value) || undefined })}>
          <option value="">Qualquer distância</option>
          {[10, 25, 50, 100].map(km => <option key={km} value={km}>Até {km} km</option>)}
        </select>
        <LuChevronDown aria-hidden="true" size={16}
          className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#536970]" />
      </span>
      <span id="ajuda-distancia" className="text-xs text-[#536970]">Raio aproximado a partir do embarque.</span>
    </label>
    <fieldset className="grid gap-1 border-b border-[#dbe4e5] pb-5">
      <legend className="mb-2 font-semibold">Custo estimado de combustível</legend>
      {prices.length ? <>
        <input aria-label="Custo mínimo de combustível" type="range" className="w-full cursor-pointer accent-[#17695b] disabled:cursor-not-allowed"
          min={low} max={high} step="0.01" value={filters.minPrice ?? low} disabled={low === high}
          onChange={event => onChange({ ...filters, minPrice: Math.min(Number(event.target.value), filters.maxPrice ?? high) })} />
        <input aria-label="Custo máximo de combustível" type="range" className="w-full cursor-pointer accent-[#17695b] disabled:cursor-not-allowed"
          min={low} max={high} step="0.01" value={filters.maxPrice ?? high} disabled={low === high}
          onChange={event => onChange({ ...filters, maxPrice: Math.max(Number(event.target.value), filters.minPrice ?? low) })} />
        <div className="flex justify-between gap-1 text-xs"><output>{money(filters.minPrice ?? low)}</output>
          <output>{money(filters.maxPrice ?? high)}</output></div>
      </> : <p className={muted}>Sem estimativas disponíveis.</p>}
    </fieldset>
    <fieldset className="grid gap-2 border-b border-[#dbe4e5] pb-5">
      <legend className="mb-2 font-semibold">O que não pode faltar</legend>
      {(Object.keys(features) as Feature[]).map(feature => <label key={feature} className={filterChoice}>
        <input type="checkbox" className="cursor-pointer accent-[#17695b]" checked={filters.features.includes(feature)}
          onChange={event => onChange({ ...filters, features: event.target.checked
            ? [...filters.features, feature] : filters.features.filter(item => item !== feature) })} />
        {features[feature]}
      </label>)}
    </fieldset>
    <fieldset>
      <legend className="mb-2 font-semibold">Avaliação do prestador</legend>
      <div className="grid gap-1">
        {ratingOptions.map(rating => <label key={rating ?? "any"} className={filterChoice}>
          <input type="radio" name="avaliacao-prestador" className="cursor-pointer accent-[#17695b]"
            checked={filters.minRating === rating}
            onChange={() => onChange({ ...filters, minRating: rating })} />
          {rating == null ? "Qualquer avaliação"
            : `★ ${rating.toLocaleString("pt-BR", { minimumFractionDigits: 1 })}${rating === 5 ? "" : " ou mais"}`}
        </label>)}
      </div>
    </fieldset>
  </aside>;
}

function ResultCard({ result, best, state, routeLoading }: {
  result: VehicleResult; best: boolean; state: TripNavigationState; routeLoading: boolean;
}) {
  const { provider, vehicle, location, rating, price } = result;
  return <article className={`${card} grid gap-3 p-4 ${best ? "ring-2 ring-inset ring-[#17695b]" : ""}`}>
    {best && <p className={`${pill} w-fit`}>Menor custo de combustível</p>}
    <div className="grid gap-3 sm:grid-cols-[minmax(110px,170px)_minmax(0,1fr)]">
      <VehiclePhoto src={vehicle.fotos?.[0]} alt={model(vehicle)} className="h-32 object-cover" />
      <div className="grid content-start gap-1">
        <h3 className="font-bold">{model(vehicle)}</h3>
        <p className={muted}>{passengers(vehicle.capacidadePassageiros)}
          {vehicle.comodidades?.includes("ar") && " · Ar-condicionado"}</p>
        <p className="flex items-center gap-2 text-sm">
          {vehicle.comodidades?.includes("verificado") && <>
            <LuBadgeCheck aria-hidden="true" className="text-[#17695b]" />
            <span className="sr-only">Motorista verificado</span>
          </>}
          {vehicle.motorista?.nome ?? provider.nome}
        </p>
        {rating != null && <p className={muted}>★ {rating.toLocaleString("pt-BR")}
          {vehicle.motorista?.viagens != null ? ` · ${vehicle.motorista.viagens} viagens`
            : provider.totalAvaliacoes ? ` · ${provider.totalAvaliacoes} avaliações` : ""}</p>}
        {location && <p className={muted}>{location.region.cidade} – {location.region.estado}
          {location.tier === 0 ? " · Cidade de embarque" : location.distance != null
            ? ` · ${Math.round(location.distance)} km aprox. do embarque` : ""}</p>}
        {vehicle.combustivelEPedagiosInclusos && <p className="text-xs text-[#17695b]">Combustível e pedágios inclusos</p>}
      </div>
    </div>
    <footer className="flex flex-wrap items-center justify-between gap-3 border-t border-[#dbe4e5] pt-3">
      <div><p className="text-xs text-[#536970]">{vehicle.tipoCombustivel === "eletrico" ? "Recarga estimada · ida" : "Combustível estimado · ida"}</p>
        <p className={price == null ? "font-semibold" : "text-2xl font-bold"}>{routeLoading ? "Calculando…" : money(price)}</p></div>
      <Link className={best ? primary : button} to={`${resultsPath}?veiculo=${result.id}`} state={state}
        aria-label={`Ver detalhes de ${model(vehicle)}`}>Ver detalhes</Link>
    </footer>
  </article>;
}

function VehiclePhoto({ src, alt, className }: { src?: string; alt: string; className: string }) {
  const [failed, setFailed] = useState(false);
  return src && !failed
    ? <img className={`w-full rounded-xl ${className}`} src={src} alt={alt} onError={() => setFailed(true)} />
    : <div className={`grid place-content-center justify-items-center gap-2 rounded-xl bg-[#e5efec] text-[#17695b] ${className}`}>
      <LuCarFront aria-hidden="true" size={30} /><span className="text-xs">Foto indisponível</span>
    </div>;
}

function RouteSummary({ trip, itinerary, loading }: { trip: TripCriteria; itinerary?: Itinerary; loading: boolean }) {
  const points = [trip.origin, ...trip.stops, trip.destination];
  const route = itinerary?.percurso;
  const segments = route?.segundosPorTrecho;
  const minutes = segments?.length && segments.every(value => value != null)
    ? Math.round(segments.reduce((sum, value) => sum + value, 0) / 60) : null;
  const hasMap = route?.geometria.length || route?.pontos.some(point => point.coordenada);
  return <aside className="grid gap-3" aria-label="Resumo do trajeto">
    {route && hasMap ? <div className="isolate overflow-hidden rounded-[14px]">
      <Suspense fallback={<p role="status" className="p-4">Carregando mapa…</p>}>
        <Percurso dados={{ percursoKm: route.distanciaKm, deslocamentoMinutos: minutes }} rota={route} />
      </Suspense>
    </div> : <section className="rounded-[14px] bg-[#e5efec] p-4" aria-label="Esquema do trajeto">
      <ol className="grid gap-3">
        {points.map((point, index) => <li key={index} className="flex items-center gap-3 text-sm">
          <span className="grid size-6 shrink-0 place-items-center rounded-full bg-[#17695b] font-semibold text-white">
            {index === 0 ? "A" : index === points.length - 1 ? "B" : index}
          </span>{city(point)}
        </li>)}
      </ol>
      <p className={`mt-3 ${muted}`}>{loading ? "Carregando trajeto…" : "Distância e tempo de deslocamento indisponíveis."}</p>
    </section>}
    <section className={`${card} p-4 ${muted}`}>
      <h2 className="font-semibold">Paradas do seu roteiro</h2>
      {trip.stops.length ? <ol className="list-decimal pl-5">
        {trip.stops.map((point, index) => <li key={index}>{formatarEndereco(point)}</li>)}
      </ol> : <p>Sem paradas intermediárias.</p>}
      <p className="mt-3">A disponibilidade para o período precisa ser confirmada pelo prestador. O motorista pode propor ajustes no valor.</p>
    </section>
  </aside>;
}

function VehicleGallery({ photos, name, onClose }: {
  photos: string[]; name: string; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const title = useId();

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal();
  }, []);

  return (
    <dialog ref={dialog} aria-labelledby={title} onClose={onClose}
      className="fixed inset-0 m-auto max-h-[90dvh] w-[calc(100%-2rem)] max-w-5xl overflow-auto rounded-2xl border border-[#dbe4e5] bg-[#f4f7f8] p-5 text-[#1d2d32] shadow-xl backdrop:bg-slate-950/50 sm:p-6">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 id={title} className="text-xl font-bold">Fotos do veículo</h2>
        <button type="button" className={button} onClick={() => dialog.current?.close()}>Fechar</button>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {photos.map((src, index) => <VehiclePhoto key={index} src={src}
          alt={`${name} · Foto ${index + 1}`} className="h-60 object-contain bg-[#e5efec]" />)}
      </div>
    </dialog>
  );
}

function VehicleDetails({ result, state, accountId, itinerary, routeLoading, routeError }: {
  result: VehicleResult; state: TripNavigationState & { trip: TripCriteria }; accountId: number;
  itinerary?: Itinerary; routeLoading: boolean; routeError: string;
}) {
  const { vehicle, provider, price, rating } = result;
  const { trip } = state;
  const storageKey = `muv.saved-vehicle.${accountId}.${result.id}`;
  const [saved, setSaved] = useState(() => {
    try { return localStorage.getItem(storageKey) === "true"; } catch { return false; }
  });
  const [saveError, setSaveError] = useState("");
  const [galleryOpen, setGalleryOpen] = useState(false);
  const photos = vehicle.fotos ?? [];
  const highlights = (["bagageiro", "ar", "cadeirinha", "wifi", "usb"] as const)
    .filter(feature => vehicle.comodidades?.includes(feature));
  const serviceFeatures = (["pets", "fumar"] as const)
    .filter(feature => vehicle.comodidades?.includes(feature));
  return <>
    <header className="flex flex-wrap items-center justify-between gap-4">
      <div>
        <h1 className="text-3xl font-bold">Detalhes do Veículo</h1>
        <p className={`mt-2 ${muted}`}>{[model(vehicle), vehicle.ano, vehicle.cor].filter(Boolean).join(" · ")}
          {" "}<span className={pill}>{provider.nome}</span></p>
      </div>
      <div>
        <button type="button" className={button} aria-pressed={saved} onClick={() => {
          try {
            if (saved) localStorage.removeItem(storageKey);
            else localStorage.setItem(storageKey, "true");
            setSaved(!saved);
            setSaveError("");
          } catch { setSaveError("Não foi possível salvar o veículo neste navegador."); }
        }}><LuHeart fill={saved ? "currentColor" : "none"} />{saved ? "Veículo salvo" : "Salvar veículo"}</button>
        {saveError && <p role="alert" className="text-sm text-red-700">{saveError}</p>}
      </div>
    </header>
    <section aria-label="Fotos do veículo" className="space-y-2">
      <div className={`grid gap-4 ${photos.length > 1 ? "md:grid-cols-[2fr_1fr]" : ""}`}>
        <VehiclePhoto src={photos[0]} alt={`${model(vehicle)} · Foto 1`} className="h-52 object-cover md:h-[295px]" />
        {photos.length > 1 && (
          <div className={`grid gap-4 ${photos.length > 2 ? "grid-cols-2 md:grid-cols-1" : ""}`}>
            {photos.slice(1, 3).map((src, index) => <VehiclePhoto key={index} src={src}
              alt={`${model(vehicle)} · Foto ${index + 2}`}
              className={photos.length > 2 ? "h-[139px] object-cover" : "h-52 object-cover md:h-[295px]"} />)}
          </div>
        )}
      </div>
      {photos.length > 3 && (
        <div className="flex justify-end">
          <button type="button" aria-haspopup="dialog" onClick={() => setGalleryOpen(true)}
            className={`${actionLink} inline-flex min-h-9 items-center gap-2 rounded-md px-2 text-sm font-semibold`}>
            <LuImage size={16} aria-hidden /> Ver mais fotos
          </button>
        </div>
      )}
      {galleryOpen && <VehicleGallery photos={photos} name={model(vehicle)} onClose={() => setGalleryOpen(false)} />}
    </section>
    <div className="grid items-start gap-6 lg:grid-cols-[2fr_minmax(340px,1fr)]">
      <div className="grid gap-5">
        <section className={`${card} flex gap-4 p-6`}>
          {vehicle.motorista?.foto && <img className="size-16 rounded-full object-cover" src={vehicle.motorista.foto} alt="" />}
          <div>
            <h2 className="flex items-center gap-2 text-xl font-bold">
              {vehicle.motorista?.nome ?? provider.nome}
              {vehicle.comodidades?.includes("verificado") && (
                <>
                  <LuBadgeCheck aria-hidden="true" className="shrink-0 text-[#17695b]" />
                  <span className="sr-only">Motorista verificado</span>
                </>
              )}
            </h2>
            <p className={muted}>{vehicle.motorista ? "Motorista do veículo" : "Prestador do serviço"}</p>
            {rating != null && <p className={muted}>★ {rating.toLocaleString("pt-BR")}
              {vehicle.motorista?.viagens != null && ` · ${vehicle.motorista.viagens} viagens`}</p>}
            {vehicle.motorista?.descricao && <p className={`mt-2 ${muted}`}>{vehicle.motorista.descricao}</p>}
          </div>
        </section>
        <ul aria-label="Características do veículo" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <li className={`${card} grid content-start gap-2 p-4 text-xs font-semibold shadow-sm`}>
            <LuUsers size={20} className="text-[#17695b]" aria-hidden />
            {passengers(vehicle.capacidadePassageiros)}
          </li>
          {highlights.map(feature => {
            const Icon = vehicleFeatureIcons[feature];
            return (
              <li key={feature} className={`${card} grid content-start gap-2 p-4 text-xs font-semibold shadow-sm`}>
                <Icon size={20} className="text-[#17695b]" aria-hidden />
                {feature === "cadeirinha" ? "Cadeirinha a combinar" : features[feature]}
              </li>
            );
          })}
        </ul>
        {!!(vehicle.termos?.length || vehicle.combustivelEPedagiosInclusos || serviceFeatures.length) && <section className={`${card} p-6`}>
          <h2 className="text-lg font-bold">Tudo combinado antes de sair</h2>
          <ul className={`mt-3 list-disc space-y-2 pl-5 ${muted}`}>
            {vehicle.combustivelEPedagiosInclusos && <li>Combustível e pedágios inclusos no valor</li>}
            {serviceFeatures.map(feature => {
              const Icon = vehicleFeatureIcons[feature];
              return <li key={feature} className="flex items-center gap-2">
                <Icon size={16} className="text-[#17695b]" aria-hidden /> {features[feature]}
              </li>;
            })}
            {vehicle.termos?.map(term => <li key={term}>{term}</li>)}
          </ul>
        </section>}
      </div>
      <section className={`${card} grid gap-4 p-5 md:p-6`}>
        <ReviewItinerary state={state} />
        <dl className="grid gap-2 border-y border-[#dbe4e5] py-4 text-sm">
          <div className="flex justify-between gap-2"><dt>{vehicle.tipoCombustivel === "eletrico" ? "Recarga estimada · ida" : "Combustível estimado · ida"}</dt><dd>{routeLoading && price == null ? "Calculando…" : money(price)}</dd></div>
          {vehicle.combustivelEPedagiosInclusos && <div className="flex justify-between gap-2"><dt>Combustível e pedágios</dt><dd>Inclusos</dd></div>}
        </dl>
        {routeError && <p className={muted}>{routeError}</p>}
        {itinerary &&
          <div className={muted}><EstimativaFrete estimativa={itinerary.estimativa} /></div>}
        <DirectedRequestForm trip={trip} providerId={provider.id} vehicleId={vehicle.id} usePlannedDetails />
        <p className={`text-center ${muted}`}>O motorista pode aceitar ou enviar uma contraproposta. Não há pagamento pelo aplicativo.</p>
        <p className="rounded-xl bg-[#e3f1ed] p-4 text-sm text-[#12584d]">
          <strong>Você define a rota e negocia o valor</strong><br />
          Confira o roteiro antes de enviar a solicitação ao prestador.
        </p>
      </section>
    </div>
  </>;
}
