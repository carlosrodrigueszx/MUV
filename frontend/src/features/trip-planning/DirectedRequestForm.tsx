import { useId, useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { EstimativaFrete, type Estimativa } from "../freight-estimate/EstimativaFrete";
import { tripDetails, type PlanejamentoEncomenda, type TripCriteria } from "./criteria";
import { CamposEndereco, CamposEncomenda, CamposHorarioColeta } from "./CamposFrete";
import { campoEnderecoInvalido, enderecoApi, lerEndereco } from "./endereco";
import { campoEncomendaInvalido, encomendaApi, lerEncomenda, lerHorarioColeta } from "./encomenda";

type RequestProps = { providerId: number; usePlannedDetails?: boolean } & (
  | { trip: TripCriteria; vehicleId: number; encomenda?: never }
  | { trip?: never; vehicleId?: never; encomenda?: PlanejamentoEncomenda }
);

export function DirectedRequestForm({ trip, providerId, vehicleId, encomenda, usePlannedDetails = false }: RequestProps) {
  const attempt = useRef<{ payload: string; key: string } | undefined>(undefined);
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [estimativa, setEstimativa] = useState<Estimativa>();
  const [consultando, setConsultando] = useState(false);
  const revisaoEnderecos = useRef(0);
  const [error, setError] = useState("");
  const navigate = useNavigate();
  const proposalTitle = useId();
  const proposal = useRef<HTMLDialogElement>(null);
  const [sendingProposal, setSendingProposal] = useState(false);
  const points = [
    { label: "Local de coleta (origem)", value: trip?.origin ?? encomenda?.origin },
    ...(trip?.stops ?? []).map((value, index) => ({ label: `Parada ${index + 1}`, value })),
    { label: trip ? "Destino" : "Entrega", value: trip?.destination ?? encomenda?.destination },
  ];

  function lerEnderecos(form: HTMLFormElement) {
    const data = new FormData(form);
    const addresses = [];
    for (const [index, { label, value }] of points.entries()) {
      const address = usePlannedDetails ? value : lerEndereco(data, String(index));
      if (!address || typeof address === "string") {
        setError(`Complete o endereço em ${label} ao revisar os detalhes.`);
        return;
      }
      const field = campoEnderecoInvalido(address);
      if (field) {
        const guidance = usePlannedDetails ? " Use Revisar detalhes para editar o roteiro." : "";
        setError(`Confira o campo ${field.label} em ${label}.${guidance}`);
        (form.elements.namedItem(`${index}.${field.key}`) as HTMLInputElement | null)?.focus();
        return;
      }
      addresses.push(enderecoApi(address));
    }
    return addresses;
  }

  async function consultarEstimativa(form: HTMLFormElement | null) {
    if (!form?.reportValidity() || consultando) return;
    const revisao = revisaoEnderecos.current;
    const addresses = lerEnderecos(form);
    if (!addresses) return;
    setConsultando(true);
    setError("");
    try {
      const csrf = await fetch("/api/auth/csrf", { cache: "no-store" });
      if (!csrf.ok) throw new Error();
      const { headerName, token } = await csrf.json() as { headerName: string; token: string };
      const response = await fetch("/api/cliente/solicitacoes?estimativa", {
        method: "POST",
        headers: { "Content-Type": "application/json", [headerName]: token },
        body: JSON.stringify({ origem: addresses[0], destino: addresses.at(-1), paradas: addresses.slice(1, -1) }),
      });
      if (!response.ok) throw new Error();
      const resultado = await response.json() as Estimativa;
      if (revisaoEnderecos.current === revisao) setEstimativa(resultado);
    } catch {
      if (revisaoEnderecos.current === revisao) setError("Não foi possível consultar a estimativa do frete.");
    } finally {
      setConsultando(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    const withProposal = data.has("valorProposta");
    setSendingProposal(withProposal);
    const addresses = lerEnderecos(form);
    if (!addresses) return;
    const partida = trip?.departure ?? (usePlannedDetails ? encomenda?.departure ?? "" : lerHorarioColeta(data));
    const dadosEncomenda = trip ? undefined : (usePlannedDetails ? encomenda?.dadosEncomenda : lerEncomenda(data));
    if (dadosEncomenda) {
      const campo = campoEncomendaInvalido(dadosEncomenda);
      if (campo || !(new Date(`${partida}-03:00`).getTime() > Date.now())) {
        setError(campo ? "Confira os dados obrigatórios da encomenda." : "Informe uma data e um horário de coleta futuros.");
        (form.elements.namedItem(campo ?? "partida") as HTMLInputElement | null)?.focus();
        return;
      }
    }
    const condicoes = withProposal ? String(data.get("condicoesProposta") ?? "").trim() : tripDetails(trip);
    const valor = withProposal ? Number(String(data.get("valorProposta")).replace(",", ".")) : undefined;
    if (withProposal && (!condicoes || !valor || valor <= 0)) {
      setError("Informe um valor positivo e descreva as condições da proposta.");
      return;
    }
    const body = dadosEncomenda ? {
      prestadorId: providerId, partida, origem: addresses[0], destino: addresses[1],
      ...encomendaApi(dadosEncomenda),
    } : {
      prestadorId: providerId, veiculoId: vehicleId, passageiros: trip?.passengers,
      partida, retorno: trip?.returnAt, origem: addresses[0],
      destino: addresses.at(-1), paradas: addresses.slice(1, -1),
      condicoes, valor,
    };
    const payload = JSON.stringify(body);
    if (attempt.current?.payload !== payload) attempt.current = { payload, key: crypto.randomUUID() };
    pending.current = true;
    setBusy(true);
    setError("");
    try {
      const csrf = await fetch("/api/auth/csrf", { cache: "no-store" });
      if (!csrf.ok) throw new Error("Não foi possível verificar a sessão.");
      const { headerName, token } = await csrf.json() as { headerName: string; token: string };
      const response = await fetch(trip ? "/api/cliente/solicitacoes" : "/api/cliente/solicitacoes/encomendas", {
        method: "POST",
        headers: { "Content-Type": "application/json", [headerName]: token },
        body: JSON.stringify({ ...body, chave: attempt.current.key }),
      });
      const result = await response.json().catch(() => null) as { id?: number; detail?: string } | null;
      if (!response.ok || !result?.id) {
        const mensagens: Record<number, string> = {
          400: "Confira a data de coleta, os endereços e os dados obrigatórios da solicitação.",
          401: "Sua sessão terminou. Entre novamente para enviar a solicitação.",
          403: "O envio exige uma sessão válida de cliente. Entre novamente na sua conta.",
          409: "A disponibilidade do prestador mudou. Volte à busca e selecione um prestador elegível.",
        };
        throw new Error(result?.detail || mensagens[response.status]
          || "O servidor não confirmou o envio. Confira Meus fretes antes de tentar novamente.");
      }
      proposal.current?.close();
      navigate(`/cliente/historico?propostas=ativas&solicitacao=${result.id}`, {
        replace: true,
        state: { sentRequestId: `SL-${result.id}` },
      });
    } catch (failure) {
      setError(failure instanceof TypeError
        ? "A conexão com o servidor falhou. Tente novamente para confirmar o envio."
        : failure instanceof Error ? failure.message : "Não foi possível enviar a solicitação.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  if (usePlannedDetails) {
    const action = "min-h-11 rounded-[9px] px-3 text-sm font-semibold transition-colors enabled:cursor-pointer disabled:cursor-not-allowed disabled:opacity-60";
    const primary = `${action} bg-[#17695b] text-white enabled:hover:bg-[#125448]`;
    const secondary = `${action} border border-[#dbe4e5] text-[#17695b] enabled:hover:border-[#17695b] enabled:hover:bg-[#e3f1ed]`;
    return <div className="grid gap-3">
      <form onSubmit={submit} className="grid gap-2">
        <button className={primary} disabled={busy}>{busy && !sendingProposal ? "Enviando…" : "Solicitar ao prestador"}</button>
        {error && !sendingProposal && <p role="alert" className="text-sm text-red-700">{error}</p>}
      </form>
      {trip && <>
        <button type="button" className={secondary} disabled={busy} onClick={() => {
          setError("");
          proposal.current?.showModal();
        }}>Enviar proposta</button>
        <dialog ref={proposal} aria-labelledby={proposalTitle}
          className="fixed inset-0 m-auto max-h-[85vh] w-[calc(100%-2rem)] max-w-lg overflow-auto rounded-2xl bg-white p-6 text-[#1d2d32] backdrop:bg-black/50"
          onCancel={event => { if (busy) event.preventDefault(); }}
          onClose={() => {
            setError("");
            setSendingProposal(false);
          }}>
          <form onSubmit={submit} className="grid gap-4">
            <h3 id={proposalTitle} className="text-xl font-bold">Enviar proposta</h3>
            <p className="text-sm text-[#536970]">Sugira um valor total para o frete e descreva suas condições. O prestador pode aceitar ou enviar uma contraproposta. O pagamento é combinado diretamente com o prestador.</p>
            <label className="grid gap-1 text-sm font-semibold">Valor total (R$)
              <input name="valorProposta" inputMode="decimal" pattern="[0-9]{1,11}([,.][0-9]{1,2})?" required
                placeholder="Ex.: 680,00" disabled={busy} className="rounded-lg border border-[#dbe4e5] p-3 font-normal" />
            </label>
            <label className="grid gap-1 text-sm font-semibold">Condições da proposta
              <textarea name="condicoesProposta" required maxLength={4000} defaultValue={tripDetails(trip)}
                placeholder="Ex.: valor total com pedágios inclusos" disabled={busy}
                className="rounded-lg border border-[#dbe4e5] p-3 font-normal" />
            </label>
            {error && sendingProposal && <p role="alert" className="text-sm text-red-700">{error}</p>}
            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" className={secondary} disabled={busy} onClick={() => proposal.current?.close()}>Cancelar</button>
              <button className={primary} disabled={busy}>{busy ? "Enviando…" : "Enviar proposta"}</button>
            </div>
          </form>
        </dialog>
      </>}
    </div>;
  }

  return <form onSubmit={submit} className="mt-4 grid gap-4">
    {!trip && <CamposHorarioColeta inicial={encomenda?.departure} disabled={busy} />}
    {points.map(({ label, value }, index) => <CamposEndereco key={label} prefix={String(index)}
      titulo={typeof value === "string" ? `${label} — ${value}` : label}
      inicial={typeof value === "object" ? value : undefined} disabled={busy}
      onChange={() => {
        revisaoEnderecos.current += 1;
        setEstimativa(undefined);
      }} />)}
    {!trip && <CamposEncomenda inicial={encomenda?.dadosEncomenda} disabled={busy} />}
    <p className="text-xs text-slate-600">O complemento fica disponível apenas durante o planejamento e a revisão.</p>
    {trip && !usePlannedDetails && <div className="grid gap-2 text-sm">
      <button type="button" disabled={busy || consultando} className="w-fit rounded-md border px-3 py-2 transition-colors enabled:cursor-pointer enabled:hover:bg-[#e3f1ed] disabled:cursor-not-allowed"
        onClick={event => void consultarEstimativa(event.currentTarget.form)}>
        {consultando ? "Calculando…" : "Consultar valor estimado"}
      </button>
      {estimativa && <EstimativaFrete estimativa={estimativa} />}
    </div>}
    {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    <button disabled={busy} className="w-fit cursor-pointer rounded-lg bg-[#17695b] px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-60">
      {busy ? "Enviando…" : "Enviar solicitação direcionada"}
    </button>
  </form>;
}
