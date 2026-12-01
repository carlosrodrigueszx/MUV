import { AccountNavbar } from "../features/freight-history/components/AccountNavbar";
import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { flushSync } from "react-dom";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { LuArrowRight, LuPlus, LuSearch } from "react-icons/lu";
import litoral from "../assets/viagens/litoral.webp";
import saoPaulo from "../assets/viagens/sao-paulo.webp";
import santos from "../assets/viagens/santos.webp";
import serra from "../assets/viagens/serra.webp";
import { getSession, readRecentSession, type Session } from "../features/auth/api";

import { tripDetails, validateTrip, validarPlanejamentoEncomenda, type PlanejamentoEncomenda, type TripCriteria, type TripNavigationState } from "../features/trip-planning/criteria";

import { CampoOperacional, CamposEncomenda, CamposHorarioColeta } from "../features/trip-planning/CamposFrete";
import { PontoRoteiro } from "../features/trip-planning/PontoRoteiro";
import { Passageiros } from "../features/trip-planning/Passageiros";
import { saveTripDraft } from "../features/trip-planning/draft";

const field = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm placeholder:text-slate-600";
const primary = "inline-flex items-center justify-center gap-2 rounded-lg bg-[#046A52] px-4 py-2.5 text-sm font-semibold text-white cursor-pointer transition-colors hover:bg-[#0e4940] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#176457]";
const label = "grid gap-1 text-sm font-medium";
const helper = "text-xs leading-relaxed text-slate-600";
const modalidades = [
  { valor: "ENCOMENDA", texto: "Encomendas" },
  { valor: "PESSOA", texto: "Passageiros" },
] as const;

const dataFortaleza = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "America/Fortaleza", year: "numeric", month: "2-digit", day: "2-digit",
});

const routes = [
  { name: "São Paulo em boa companhia", detail: "City tour · São Paulo", price: "R$ 540 / grupo", image: saoPaulo },
  { name: "Um dia de mar em Santos", detail: "Litoral · Santos", price: "R$ 780 / grupo", image: santos },
  { name: "Pela serra, sem pressa", detail: "Rota panorâmica", price: "R$ 690 / grupo", image: serra },
];

export default function PlanejarViagem() {
  const navigate = useNavigate();
  const { hash, key, state } = useLocation();
  const [session, setSession] = useState<Session | undefined>(readRecentSession);
  const [sessionError, setSessionError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    getSession(controller.signal).then(account => {
      if (controller.signal.aborted) return;
      if (account) setSession(account);
      else navigate("/entrar", { replace: true });
    }).catch(() => {
      if (!controller.signal.aborted) setSessionError("Não foi possível verificar sua sessão. Recarregue a página.");
    });
    return () => controller.abort();
  }, [navigate]);

  useEffect(() => {
    if (session && hash === "#roteiros") {
      document.getElementById("roteiros")?.scrollIntoView();
    }
  }, [hash, session]);

  if (!session) {
    return <main className="p-6 text-slate-700">
      {sessionError ? <p role="alert">{sessionError}</p> : <p role="status">Verificando sessão…</p>}
    </main>;
  }

  if (!session.passageiro) {
    const destination = session.prestador ? "/prestador"
      : session.motorista ? "/motorista" : "/conta";
    return <Navigate to={destination} replace />;
  }

  const { trip, encomenda, prestadorId } = (state as TripNavigationState | null) ?? {};
  return <TripPlanner key={`${session.id}:${key}`} session={session} sessionError={sessionError}
    trip={trip} encomenda={encomenda} prestadorId={prestadorId} />;
}

function TripPlanner({ session, sessionError, trip, encomenda, prestadorId }: {
  session: Session;
  sessionError: string;
  trip?: TripCriteria;
  encomenda?: PlanejamentoEncomenda;
  prestadorId?: number;
}) {
  const navigate = useNavigate();
  const [modalidade, setModalidade] = useState<(typeof modalidades)[number]["valor"]>(encomenda ? "ENCOMENDA" : "PESSOA");
  const abas = useId();
  const adicionarParada = useRef<HTMLButtonElement>(null);
  const [anuncio, setAnuncio] = useState({ texto: "", versao: 0 });
  const hoje = dataFortaleza.format(new Date());

  function anunciar(texto: string) {
    setAnuncio(atual => ({ texto, versao: atual.versao + 1 }));
  }

  function ativarAba(valor: typeof modalidade) {
    if (valor === modalidade) return;
    setModalidade(valor);
    setPontoAtivo(null);
    setFormError("");
  }

  function navegarAbas(event: KeyboardEvent<HTMLButtonElement>, indice: number) {
    let destino: number;
    switch (event.key) {
      case "ArrowLeft": destino = (indice + modalidades.length - 1) % modalidades.length; break;
      case "ArrowRight": destino = (indice + 1) % modalidades.length; break;
      case "Home": destino = 0; break;
      case "End": destino = modalidades.length - 1; break;
      default: return;
    }
    event.preventDefault();
    const { valor } = modalidades[destino];
    ativarAba(valor);
    document.getElementById(`${abas}-aba-${valor}`)?.focus();
  }
  const pessoa = modalidade === "PESSOA";
  const origem = encomenda?.origin ?? trip?.origin;
  const destino = encomenda?.destination ?? trip?.destination;
  const [formError, setFormError] = useState("");
  const [roundTrip, setRoundTrip] = useState(Boolean(trip?.returnAt));
  const [pontoAtivo, setPontoAtivo] = useState<string | null>(null);
  const [stops, setStops] = useState<Array<{ prefix: string; inicial?: TripCriteria["stops"][number] }>>(() => (trip?.stops ?? []).map((inicial, index) => ({
    prefix: `parada-${index}`, inicial,
  })));
  const proximaParada = useRef(stops.length);

  function alternarPonto(prefix: string) {
    setPontoAtivo(atual => atual === prefix ? null : prefix);
  }

  function focarCampo(campo: HTMLElement | null) {
    const prefix = campo?.closest<HTMLElement>("[data-endereco]")?.dataset.endereco;
    if (prefix) flushSync(() => setPontoAtivo(prefix));
    campo?.focus();
  }
  const [departure, setDeparture] = useState(trip?.departure.split("T")[0] ?? "");
  const [returnDate, setReturnDate] = useState(trip?.returnAt?.split("T")[0] ?? "");
  const [returnTime, setReturnTime] = useState(trip?.returnAt?.split("T")[1] ?? "");

  return <main className="min-h-screen bg-[#f4f6f7] text-slate-900 [&_:focus-visible]:outline-3 [&_:focus-visible]:outline-offset-2 [&_:focus-visible]:outline-[#046A52]">
    <AccountNavbar currentSession={session} fixed={false} />
    {sessionError && <p role="alert" className="px-4 py-2 text-sm text-red-800">{sessionError}</p>}

    <div className="mx-auto grid max-w-[1440px] gap-5 px-4 py-6 sm:px-8 lg:px-12 lg:pt-7">
      <section className="grid overflow-hidden rounded-3xl bg-[#e4f0eb] shadow-[0_4px_20px_#142d251a] md:min-h-[267px] md:grid-cols-[47.6%_52.4%]">
        <div className="px-6 py-7 sm:px-9 sm:py-8">
          <p className="text-[11px] font-bold text-[#00695b]">SEU GRUPO. SEU ROTEIRO. SEU TEMPO.</p>
          <h1 className="mt-3.5 max-w-[440px] text-3xl leading-[1.12] font-bold tracking-[-0.035em] text-[#005447] lg:text-[42px]">Planejar frete</h1>
          <p className="mt-4 text-sm leading-5 text-[#4c626b]">Defina o trajeto e consulte prestadores para transportar passageiros ou encomendas.</p>
        </div>
        <div className="relative h-44 md:h-auto">
          <img src={litoral} alt="" className="absolute inset-0 h-full w-full object-cover" />
        </div>
      </section>

      <div aria-live="polite" aria-atomic="true" className="sr-only"><span key={anuncio.versao}>{anuncio.texto}</span></div>
      <form noValidate className="min-w-0 rounded-2xl border border-slate-200 bg-white shadow-sm [--altura-campo:44px]"
        onInput={() => setFormError("")}
        onSubmit={event => {
          event.preventDefault();
          const form = event.currentTarget;
          const invalido = form.querySelector<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>("input:invalid, textarea:invalid, select:invalid");
          if (invalido) {
            setFormError(invalido.validationMessage);
            focarCampo(invalido);
            return;
          }
          const data = new FormData(form);
          const result = pessoa ? validateTrip(data, roundTrip) : validarPlanejamentoEncomenda(data);
          if (result.error) {
            setFormError(result.error);
            const campo = form.querySelector<HTMLInputElement | HTMLTextAreaElement>(`[name="${result.field}"]`);
            focarCampo(campo);
            return;
          }
          // Keep the submitted criteria on both entries so browser Back also restores them.
          const state: TripNavigationState = { prestadorId };
          if ("trip" in result) {
            state.trip = result.trip;
            saveTripDraft(session.id, result.trip);
          } else if ("encomenda" in result) {
            state.encomenda = result.encomenda;
          }
          navigate("/cliente/planejar-viagem", { replace: true, state });
          navigate("/cliente/prestadores", { state });
        }}>
        <div role="tablist" aria-label="Modalidade" className="grid min-w-0 grid-cols-2 rounded-t-2xl border-b border-slate-200 bg-[#e2f1ed] text-sm text-[#005447]">
          {modalidades.map(({ valor, texto }, indice) =>
            <button key={valor} type="button" role="tab" id={`${abas}-aba-${valor}`}
              aria-selected={modalidade === valor} aria-controls={`${abas}-painel-${valor}`}
              tabIndex={modalidade === valor ? 0 : -1}
              className="min-h-[53px] cursor-pointer px-3 py-2 text-center first:rounded-tl-2xl last:rounded-tr-2xl aria-selected:bg-[#046A52] aria-selected:font-semibold aria-selected:text-white"
              onClick={() => ativarAba(valor)} onKeyDown={event => navegarAbas(event, indice)}>{texto}</button>
          )}
        </div>
        <div role="tabpanel" hidden id={`${abas}-painel-${pessoa ? "ENCOMENDA" : "PESSOA"}`}
          aria-labelledby={`${abas}-aba-${pessoa ? "ENCOMENDA" : "PESSOA"}`} />
        <div role="tabpanel" id={`${abas}-painel-${modalidade}`} aria-labelledby={`${abas}-aba-${modalidade}`}
          className="grid min-w-0 gap-4 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl font-bold">Defina seu roteiro</h2>
            {pessoa && <fieldset className="flex gap-1 rounded-lg bg-slate-100 p-1 text-sm">
              <legend className="sr-only">Tipo de viagem</legend>
              <label className="cursor-pointer inline-flex min-h-11 items-center rounded-md px-3 py-1.5 has-checked:bg-white has-checked:font-semibold has-checked:text-[#176457] has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#046A52]">
                <input className="sr-only" type="radio" name="trajeto" checked={!roundTrip} onChange={() => setRoundTrip(false)} /> Ida
              </label>
              <label className="cursor-pointer inline-flex min-h-11 items-center rounded-md px-3 py-1.5 has-checked:bg-white has-checked:font-semibold has-checked:text-[#176457] has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-[#046A52]">
                <input className="sr-only" type="radio" name="trajeto" checked={roundTrip} onChange={() => setRoundTrip(true)} /> Ida e volta
              </label>
            </fieldset>}
          </div>
          <PontoRoteiro prefix="origem" titulo={pessoa ? "Embarque" : "Coleta"}
            anunciar={anunciar}
            inicial={origem} aberto={pontoAtivo === "origem"} onToggle={() => alternarPonto("origem")} />
          <fieldset hidden={!pessoa} disabled={!pessoa} className="min-w-0">
            <legend className="mb-2 text-sm font-semibold text-slate-600">Paradas</legend>
            <div className="grid gap-2.5">
              {stops.length > 0 && <ul className="grid min-w-0 gap-2.5">
                {stops.map(({ prefix, inicial }, index) => <li key={prefix} className="min-w-0">
                  <input type="hidden" name="paradaEndereco" value={prefix} />
                  <PontoRoteiro prefix={prefix} titulo={`Parada ${index + 1}`} anunciar={anunciar}
                    inicial={inicial}
                    aberto={pontoAtivo === prefix} onToggle={() => alternarPonto(prefix)}
                    onRemover={() => {
                      flushSync(() => setStops(atual => atual.filter(stop => stop.prefix !== prefix)));
                      setPontoAtivo(atual => atual === prefix ? null : atual);
                      anunciar(`Parada ${index + 1} removida.`);
                      adicionarParada.current?.focus();
                    }} />
                </li>)}
              </ul>}
              <button ref={adicionarParada} type="button" disabled={stops.length >= 50}
                className="flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-dashed border-slate-200 bg-slate-50 px-3 py-2 text-left text-sm font-semibold text-[#046A52] hover:bg-[#e2f1ed] focus-visible:outline-2 disabled:cursor-not-allowed disabled:opacity-50"
                onClick={() => {
                  const prefix = `parada-${proximaParada.current++}`;
                  setStops(atual => [...atual, { prefix }]);
                  setPontoAtivo(prefix);
                }}>
                <span className="grid size-6 place-items-center rounded-full bg-[#e2f1ed]"><LuPlus aria-hidden="true" /></span>
                {stops.length ? "Adicionar outra parada" : "Adicionar parada"}
              </button>
            </div>
          </fieldset>
          <PontoRoteiro prefix="destino" titulo="Destino" anunciar={anunciar}
            inicial={destino} aberto={pontoAtivo === "destino"} onToggle={() => alternarPonto("destino")} />
          {!pessoa && <>
            <CamposHorarioColeta inicial={encomenda?.departure} />
            <CamposEncomenda inicial={encomenda?.dadosEncomenda} nomeConta={session.nome} />
          </>}
          {pessoa && <>
            <div className="grid min-w-0 items-start gap-3 min-[720px]:grid-cols-3">
              <CampoOperacional rotulo="Data de ida" type="date" name="dataIda" ajuda="Formato dd/mm/aaaa."
                min={hoje} value={departure} onChange={event => setDeparture(event.target.value)} />
              <CampoOperacional rotulo="Horário de ida" type="time" name="horaIda" ajuda="Horário de Fortaleza (hh:mm)."
                defaultValue={trip?.departure.split("T")[1]} />
              <Passageiros inicial={trip?.passengers} anunciar={anunciar} />
            </div>
            {roundTrip && <div className="grid min-w-0 items-start gap-3 min-[720px]:grid-cols-3">
              <CampoOperacional rotulo="Data de retorno" type="date" name="dataRetorno" ajuda="Formato dd/mm/aaaa."
                value={returnDate} onChange={event => setReturnDate(event.target.value)} min={departure || hoje} />
              <CampoOperacional rotulo="Horário de retorno" type="time" name="horaRetorno" ajuda="Horário de Fortaleza (hh:mm)."
                value={returnTime} onChange={event => setReturnTime(event.target.value)} />
            </div>}
            <label htmlFor="condicoes-viagem" className={label}>
              Condições e detalhes da viagem (opcional)
              <textarea
                id="condicoes-viagem"
                className={field}
                name="condicoes"
                maxLength={4000}
                placeholder="Ex.: bagagem extra ou tempo de espera"
                defaultValue={tripDetails(trip)}
              />
            </label>
          </>}
          {formError && <p role="alert" className="text-sm text-red-700">{formError}</p>}
          <div className="flex flex-wrap items-center justify-between gap-3">
            {pessoa && <p className={helper}>Adicione até 50 paradas. Você define a ordem e o destino final.</p>}
            <button className={`${primary} ml-auto`}><LuSearch aria-hidden="true" /> {pessoa ? "Encontrar meu motorista" : "Encontrar prestadores"}</button>
          </div>
        </div>
      </form>

      <section className="rounded-2xl bg-[#006e5e] p-5 text-white sm:p-7" aria-labelledby="roteiros">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h2 id="roteiros" className="text-xl font-bold">Roteiros prontos para aproveitar</h2>
            <p className="mt-1 text-xs text-white/90">Inspire-se nesses roteiros e personalize o trajeto com suas próprias paradas.</p>
          </div>
          <a href="#pacotes" className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-3 text-xs font-semibold text-[#006e5e] transition-colors hover:bg-[#e2f1eb] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white">
            <LuArrowRight size={16} aria-hidden="true" /> Explorar pacotes
          </a>
        </div>
        <ul id="pacotes" tabIndex={-1} className="mt-7 grid scroll-mt-6 gap-5 md:grid-cols-3">
          {routes.map(route => <li key={route.name} className="flex items-center gap-3.5 rounded-xl border border-[#dfe6e7] bg-white p-3 text-[#1d2d32]">
            <img src={route.image} alt="" loading="lazy" className="h-24 w-24 shrink-0 rounded-lg object-cover md:h-20 md:w-20 lg:h-[108px] lg:w-[116px]" />
            <div className="min-w-0">
              <h3 className="text-sm font-semibold">{route.name}</h3>
              <p className="mt-1.5 text-xs text-[#5c717a]">{route.detail}</p>
              <p className="mt-2 text-base font-bold text-[#006e5e]">{route.price}</p>
            </div>
          </li>)}
        </ul>
      </section>
    </div>
  </main>;
}
