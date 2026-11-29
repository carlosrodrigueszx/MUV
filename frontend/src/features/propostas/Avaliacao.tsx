import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { LuCheck, LuSend, LuShieldCheck, LuX } from "react-icons/lu";
import { ProviderLayout } from "../../components/layout/ProviderLayout";
import { ConflitoProposta, ReferenciaPropostaAlterada, avaliar, enviar, obterPercurso, type Rota, type Avaliacao } from "./api";
import { getSession } from "../auth/api";
import { EstimativaFrete } from "../freight-estimate/EstimativaFrete";
import { duracao } from "./duracao";

const Percurso = lazy(() => import("./Percurso").then(modulo => ({ default: modulo.Percurso })));

const reais = (valor: number) =>
  valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
const horario = (data: string) =>
  new Date(data).toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
const excede = (valor: number, limite: number | null | undefined) =>
  limite != null && Number.isFinite(valor) && Math.round(valor * 100) > Math.round(limite * 100);

const cardStyle = "rounded-2xl border border-[#dfe6e7] shadow-[0_4px_12px_#1d2d320d]";
const rowStyle = "flex items-center justify-between gap-[0.8rem]";
const buttonStyle = "inline-flex cursor-pointer items-center justify-center gap-[0.45rem] rounded-lg border border-[#dfe6e7] px-4 py-[0.7rem] text-[0.85rem] font-semibold disabled:cursor-default disabled:opacity-55";

// As classes rf-* permanecem apenas como seletores dos testes de sistema.
type Acao = "MANTER" | "AJUSTAR" | "RECUSAR";

export default function PaginaAvaliacao() {
  const { id = "" } = useParams();
  return <Detalhe key={id} id={id} />;
}

function Detalhe({ id }: { id: string }) {
  const [dados, setDados] = useState<Avaliacao>();
  const [rota, setRota] = useState<Rota | null>();
  const [prestador, setPrestador] = useState("");
  const [erro, setErro] = useState("");

  const [acao, setAcao] = useState<Acao>("AJUSTAR");
  const [preco, setPreco] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const trava = useRef(false);
  const tentativa = useRef({ corpo: "", chave: "" });
  const [modalAberto, setModalAberto] = useState(false);
  const modal = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const controller = new AbortController();
    avaliar(id, controller.signal)
      .then(detalhe => {
        setDados(detalhe);
        obterPercurso(id, controller.signal).then(setRota).catch(() => {
          if (!controller.signal.aborted) setRota(null);
        });
      })
      .catch((e) => {
        if (!controller.signal.aborted) setErro(e.message);
      });
    getSession(controller.signal)
      .then((s) => setPrestador(s?.nome ?? ""))
      .catch(() => {
        if (!controller.signal.aborted) setErro("Não foi possível carregar o perfil do prestador.");
      });
    return () => controller.abort();
  }, [id]);

  function abrir(tipo: Acao) {
    setAcao(tipo);
    setMensagem("");
    setPreco("");
    setErro("");

    setModalAberto(true);
    modal.current?.showModal();
  }
  const numero = /^\d+(?:[.,]\d{1,2})?$/.test(preco)
    ? Number(preco.replace(",", "."))
    : NaN;
  const limiteProposta = rota?.limiteProposta;
  const teto = limiteProposta?.teto;
  const semTetoCalculado = limiteProposta?.ativo === true && teto == null;
  const ajusteAcimaDoTeto = excede(numero, teto);
  const ofertaAcimaDoTeto = excede(dados?.valorCliente ?? NaN, teto);
  const erroTeto = semTetoCalculado
    ? `Envio indisponível enquanto o teto não puder ser calculado. ${limiteProposta?.motivo ?? ""}`
    : null;

  async function confirmar(tipo: Acao) {
    if (!dados || trava.current) return;
    setErro("");

    if (tipo !== "MANTER" && !mensagem.trim()) {
      setErro("Informe a justificativa.");
      return;
    }
    if (tipo === "AJUSTAR" && !(numero > 0)) {
      setErro("Informe um valor positivo com até duas casas decimais.");
      return;
    }
    if (tipo !== "RECUSAR" && (semTetoCalculado || (tipo === "AJUSTAR" ? ajusteAcimaDoTeto : ofertaAcimaDoTeto))) {
      setErro(erroTeto ?? (teto != null ? `Informe um valor de até ${reais(teto)}.` : ""));
      return;
    }
    const corpo = {
      tipo,
      versaoEstimativa: limiteProposta?.versao,
      valorRevisado: dados.valorCliente,
      condicoesRevisadas: dados.condicoesCliente,
      novoValor: tipo === "AJUSTAR" ? numero : null,
      justificativa: tipo === "MANTER" ? null : mensagem.trim(),
    };
    const serializado = JSON.stringify(corpo);
    if (tentativa.current.corpo !== serializado)
      tentativa.current = { corpo: serializado, chave: crypto.randomUUID() };
    trava.current = true;
    setOcupado(true);
    try {
      await enviar(
        id,
        tipo === "RECUSAR",
        tipo === "RECUSAR"
          ? { justificativa: mensagem.trim() }
          : { ...corpo, chaveEnvio: tentativa.current.chave },
      );
      if (tipo === "RECUSAR")
        setDados({ ...dados, justificativaRecusa: mensagem.trim() });
      else setDados({ ...dados, propostaEnviada: true });
      window.dispatchEvent(new Event("muv:solicitacao-respondida"));
      modal.current?.close();
    } catch (e) {
      if (e instanceof ReferenciaPropostaAlterada) {
        const atualizada = await obterPercurso(id).catch(() => undefined);
        if (atualizada) setRota(atualizada);
      }
      if (e instanceof ConflitoProposta) {
        const atual = await avaliar(id).catch(() => undefined);
        if (atual?.propostaEnviada) {
          setDados(atual);
          modal.current?.close();
          return;
        }
      }
      setErro(e instanceof Error ? e.message : "Falha no envio.");
    } finally {
      trava.current = false;
      setOcupado(false);
    }
  }

  const limiar = rota?.estimativa?.limiarAlerta;
  const estimado = rota?.estimativa?.valorEstimado;
  const acimaDoAlerta = excede(numero, limiar);
  const pessoa = dados?.modalidade === "PESSOA";
  const bloqueado = ocupado || dados?.status !== "ABERTA";
  const diferenca =
    dados?.valorCliente != null && Number.isFinite(numero)
      ? numero - dados.valorCliente
      : null;
  return (
    <div className="rf007 [&_main]:text-[#1d2d32] max-[850px]:[&_main]:p-4 max-[850px]:[&_header]:p-4">
      <ProviderLayout
        pageTitle="Avaliar solicitação"
        activeNavKey="requests"
        organizationName={prestador}
        profileLabel="Prestador"
        isOnline={null}
      >
        {erro && !modalAberto && <p role="alert" className="py-[0.6rem] text-[0.82rem] text-[#a62d37]">{erro}</p>}
        {!dados && !erro && <p role="status" className="text-[0.82rem] text-[#637479]">Carregando solicitação…</p>}
        {dados && (
          <>
            <small className="text-[0.82rem] text-[#637479]">Solicitações / {dados.id} / Avaliar itinerário</small>
            <h1 className="mt-[1.4rem] mb-1 text-[1.9rem] font-bold">
              {dados.id} · {pessoa ? "Pessoas" : "Encomendas"}
            </h1>
            <p className="text-[0.82rem] text-[#637479]">
              Revise o trajeto e os detalhes antes de responder a{" "}
              {dados.cliente}.
            </p>
            <div className="rf-grade mt-[1.4rem] grid grid-cols-2 gap-[1.4rem] max-[850px]:grid-cols-1 max-[850px]:gap-0 [&>div]:min-w-0">
              <div>
                <section className={`${cardStyle} mb-5 bg-white p-[1.45rem]`}>
                  <div className="rf-pessoa flex items-center gap-[0.8rem]">
                    <span aria-hidden="true" className="grid size-11 shrink-0 place-items-center rounded-full bg-[#e5f2ee] font-[650] text-[#17695b]">
                      {dados.cliente
                        .split(/\s+/)
                        .filter(Boolean)
                        .slice(0, 2)
                        .map((s) => s[0])
                        .join("")}
                    </span>
                    <strong>{dados.cliente}</strong>
                  </div>
                  <hr className="my-[1.3rem] border-0 border-t border-[#dfe6e7]" />
                  <div className={`rf-linha ${rowStyle} [&_b]:block`}>
                    <div>
                      <small className="text-[0.82rem] text-[#637479]">DATA DA VIAGEM</small>
                      <b>
                        {new Date(dados.partida).toLocaleDateString("pt-BR")}
                      </b>
                      {dados.retornoPrevisto && <small className="text-[0.82rem] text-[#637479]">
                        Retorno: {new Date(dados.retornoPrevisto).toLocaleString("pt-BR")}
                      </small>}
                    </div>
                    <div>
                      <small className="text-[0.82rem] text-[#637479]">{pessoa ? "GRUPO E MODALIDADE" : "VOLUMES"}</small>
                      <b>
                        {pessoa
                          ? `${dados.passageiros} ${dados.passageiros === 1 ? "pessoa" : "pessoas"}`
                          : dados.volumes}
                      </b>
                    </div>
                  </div>
                </section>
                <section className={`${cardStyle} mb-5 bg-white p-[1.45rem]`}>
                  <h2 className="text-[1.12rem] font-[650]">O caminho planejado</h2>
                  <ol className="rf-itinerario mt-5">
                    {(rota?.pontos ?? [
                      { endereco: dados.origem, horario: dados.partida },
                      ...dados.paradas,
                      { endereco: dados.destino, horario: null },
                    ]).map((p, i) => (
                      <li key={i} className="relative grid grid-cols-[4rem_10px_minmax(0,1fr)] gap-x-3 pb-[1.8rem] text-sm last:pb-0 not-last:after:absolute not-last:after:top-4 not-last:after:bottom-[-4px] not-last:after:left-[calc(4rem+0.75rem+4px)] not-last:after:w-0.5 not-last:after:bg-[#dfe6e7] not-last:after:content-['']">
                        {p.horario ? <time dateTime={p.horario} className="text-[#637479] tabular-nums [&_small]:block">
                          {horario(p.horario)}
                          {p.horario.slice(0, 10) !== dados.partida.slice(0, 10) &&
                            <small className="text-[0.82rem] text-[#637479]">{new Date(p.horario).toLocaleDateString("pt-BR")}</small>}
                        </time> : <small className="text-[0.82rem] text-[#637479]">{rota === undefined ? "Calculando…" : "Sem previsão"}</small>}
                        <i aria-hidden="true" className={`mt-[5px] size-2.5 rounded-full border-2 border-[#17695b] ${i === 0 ? "bg-[#17695b]" : "bg-white"}`} />
                        <strong className="font-semibold [overflow-wrap:anywhere]">{p.endereco}
                          {rota && !rota.pontos[i].coordenada && <small className="block text-[0.82rem] text-[#637479]">Localização indisponível</small>}
                        </strong>
                      </li>
                    ))}
                  </ol>
                  {pessoa && dados.bagagens && (
                    <p className="text-[0.82rem] text-[#637479]">Bagagens · {dados.bagagens}</p>
                  )}
                  {!pessoa && (
                    <>
                      <p className="text-[0.82rem] text-[#637479]">Peso · {dados.pesoKg} kg</p>
                      {dados.coleta && <p className="text-[0.82rem] text-[#637479]">Coleta · {dados.coleta}</p>}
                      {dados.entrega && <p className="text-[0.82rem] text-[#637479]">Entrega · {dados.entrega}</p>}
                    </>
                  )}
                </section>
              </div>
              <div>
                <Suspense fallback={<section className={`${cardStyle} p-[1.45rem] rf-mapa relative mb-5 flex aspect-[557/367] min-h-[300px] w-full min-w-0 items-center overflow-hidden bg-[#e6eee9] text-[#165648]`}>Carregando mapa…</section>}>
                  <Percurso dados={dados} rota={rota} />
                </Suspense>
                <section className={`${cardStyle} mb-5 bg-white p-[1.45rem]`}>
                  <small className="text-[0.82rem] text-[#637479]">Proposta do cliente</small>
                  <h2 className="rf-preco text-[2rem] font-[750]">
                    {dados.valorCliente != null
                      ? reais(dados.valorCliente)
                      : "Valor indisponível"}
                  </h2>
                  <hr className="my-[1.3rem] border-0 border-t border-[#dfe6e7]" />
                  <div className="rf-metricas flex justify-between gap-4 not-empty:mb-4 not-empty:border-b not-empty:border-[#dfe6e7] not-empty:pb-[1.2rem] [&_small]:block">
                    {dados.percursoKm != null && (
                      <div>
                        <b>{dados.percursoKm.toLocaleString("pt-BR")} km</b>
                        <small className="text-[0.82rem] text-[#637479]">Percurso total</small>
                      </div>
                    )}
                    {dados.deslocamentoMinutos != null && (
                      <div>
                        <b>{duracao(dados.deslocamentoMinutos)}</b>
                        <small className="text-[0.82rem] text-[#637479]">Deslocamento</small>
                      </div>
                    )}
                    {dados.duracaoMinutos != null && (
                      <div>
                        <b>{duracao(dados.duracaoMinutos)}</b>
                        <small className="text-[0.82rem] text-[#637479]">Saída até a chegada</small>
                      </div>
                    )}
                  </div>
                  {rota?.estimativa
                    ? <EstimativaFrete estimativa={rota.estimativa} />
                    : <p className="text-[0.82rem] text-[#637479]">{rota === undefined ? "Carregando estimativa…" : "Valor estimado indisponível."}</p>}
                  {teto != null && <p className="text-[0.82rem] text-[#637479]">Máximo permitido · {reais(teto)}</p>}
                  {ofertaAcimaDoTeto && <p className="text-[0.82rem] text-[#637479]">A oferta do cliente ultrapassa o máximo. Envie outro valor dentro do limite.</p>}
                  {erroTeto && <p role="status" className="text-[0.82rem] text-[#637479]">{erroTeto}</p>}
                  {!ofertaAcimaDoTeto && excede(dados.valorCliente ?? NaN, limiar) && limiar != null
                    && <p className="text-[0.82rem] text-[#637479]">A oferta do cliente está acima do limiar de referência de {reais(limiar)}.</p>}
                  <p className="text-[0.82rem] text-[#637479]">{dados.condicoesCliente}</p>
                  <aside className="mt-5 flex items-center gap-[0.6rem] rounded-[10px] bg-[#e6f3ee] p-4 text-[0.85rem] text-[#17695b]">
                    <LuShieldCheck /> Considere a espera e os pedidos especiais.
                  </aside>
                </section>
              </div>
            </div>
            {dados.propostaEnviada ? <p className={`rf-barra ${rowStyle} text-[0.82rem] text-[#637479] max-[850px]:flex-wrap`} role="status">Proposta enviada ao cliente.</p> : <section className={`rf-barra ${cardStyle} bg-white p-[1.45rem] ${rowStyle} max-[850px]:flex-wrap`}>
              <p className="text-[0.82rem] text-[#637479]">Sua resposta será enviada a {dados.cliente}.</p>
              <div className={`rf-acoes ${rowStyle} max-[850px]:flex-wrap`}>
                <button
                  className={`${buttonStyle} rf-recusar bg-[#fbeeed] text-[#aa3439]`}
                  disabled={bloqueado}
                  onClick={() => abrir("RECUSAR")}
                >
                  Recusar
                </button>
                <button className={`${buttonStyle} bg-white text-[#17695b]`} disabled={bloqueado || semTetoCalculado} onClick={() => abrir("AJUSTAR")}>
                  Fazer contraproposta
                </button>
                <button
                  className={`${buttonStyle} rf-principal bg-[#17695b] text-white`}
                  disabled={
                    bloqueado ||
                    semTetoCalculado ||
                    ofertaAcimaDoTeto ||
                    dados.valorCliente == null ||
                    !dados.condicoesCliente?.trim()
                  }
                  onClick={() => confirmar("MANTER")}
                >
                  <LuCheck /> Aceitar
                  {dados.valorCliente != null &&
                    " por " + reais(dados.valorCliente)}
                </button>
              </div>
            </section>
            }
            {dados.status !== "ABERTA" && (
              <p role="status" className="text-[0.82rem] text-[#637479]">Solicitação encerrada.</p>
            )}
            {!dados.propostaEnviada && dados.justificativaRecusa && (
              <p role="status" className="text-[0.82rem] text-[#637479]">
                Proposta recusada · {dados.justificativaRecusa}
              </p>
            )}

            <dialog
              className={`${cardStyle} bg-white m-auto max-h-[92dvh] w-[min(636px,94vw)] p-8 backdrop:bg-[#142f37ad] max-[850px]:p-4`}
              ref={modal}
              aria-labelledby="rf-titulo"
              onCancel={(e) => {
                if (ocupado) e.preventDefault();
              }}
              onClose={() => {
                setModalAberto(false);
                setErro("");
              }}
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void confirmar(acao);
                }}
              >
                <div className={`rf-linha ${rowStyle} [&_b]:block`}>
                  <small className="rounded-full bg-[#eff3f4] px-3 py-[5px] text-[11px] font-semibold text-[#637479]">SOLICITAÇÃO {dados.id}</small>
                  <button
                    type="button"
                    aria-label="Fechar"
                    className="inline-flex cursor-pointer items-center justify-center rounded-lg bg-white p-[6px] text-lg text-[#17695b] disabled:cursor-default disabled:opacity-55"
                    disabled={ocupado}
                    onClick={() => modal.current?.close()}
                  >
                    <LuX />
                  </button>
                </div>
                <h2 id="rf-titulo" className="mt-4 text-[1.6rem] font-[650] text-[#1d2d32]">
                  {acao === "RECUSAR"
                    ? "Recusar proposta"
                    : "Vamos combinar um novo valor"}
                </h2>
                <p className="text-[0.82rem] text-[#637479]">
                  {acao === "RECUSAR"
                    ? "Explique o motivo da recusa a "
                    : "Envie uma proposta clara para "}
                  {dados.cliente}.<br />
                  {dados.origem} → {dados.destino} ·{" "}
                  {new Date(dados.partida).toLocaleDateString("pt-BR")}
                </p>
                {acao === "AJUSTAR" && (
                  <>
                    <div className={`rf-oferta ${rowStyle} my-[1.4rem] rounded-lg bg-[#f5f7f8] p-4`}>
                      <small className="text-[0.82rem] text-[#637479]">Proposta do cliente</small>
                      <strong>
                        {dados.valorCliente == null
                          ? "Indisponível"
                          : reais(dados.valorCliente)}
                      </strong>
                    </div>
                    <label className="mt-4 grid gap-[0.4rem] text-[0.85rem] font-semibold">
                      Novo valor do fretamento *
                      <input
                        className="w-full rounded-lg border border-[#bacacd] p-[0.85rem]"
                        inputMode="decimal"
                        required
                        value={preco}
                        aria-invalid={ajusteAcimaDoTeto}
                        aria-describedby={teto != null ? "rf-teto-proposta" : undefined}
                        onChange={(e) => setPreco(e.target.value)}
                      />
                    </label>
                    {teto != null && <p id="rf-teto-proposta" role="status" className="text-[0.82rem] text-[#637479]">
                      {ajusteAcimaDoTeto ? `Valor acima do máximo permitido de ${reais(teto)}.` : `Máximo permitido · ${reais(teto)}`}
                    </p>}
                    {erroTeto && <p role="status" className="text-[0.82rem] text-[#637479]">{erroTeto}</p>}
                    <small className="text-[0.82rem] text-[#637479]">
                      Inclua combustível, pedágios e seus adicionais.
                    </small>
                  </>
                )}
                <label className="mt-4 grid gap-[0.4rem] text-[0.85rem] font-semibold">
                  Justificativa para o cliente *
                  <textarea
                    className="min-h-24 w-full rounded-lg border border-[#bacacd] p-[0.85rem]"
                    required
                    maxLength={acao === "AJUSTAR" ? 500 : undefined}
                    value={mensagem}
                    onChange={(e) => setMensagem(e.target.value)}
                  />
                </label>
                {acao === "AJUSTAR" && (
                  <>
                    <small className="text-[0.82rem] text-[#637479]">{mensagem.length}/500</small>
                    {estimado != null && Number.isFinite(numero) && numero > 0 && (
                      <p className="text-[0.82rem] text-[#637479]">Diferença em relação ao valor estimado · {reais(numero - estimado)}</p>
                    )}
                    {limiar != null && !ajusteAcimaDoTeto && (
                      <p role="status" className="text-[0.82rem] text-[#637479]">{acimaDoAlerta
                        ? `Valor acima do limiar de referência de ${reais(limiar)}. Explique os custos adicionais na justificativa.`
                        : `Limiar de alerta · ${reais(limiar)}`}</p>
                    )}
                    {diferenca != null && (
                      <div className={`rf-linha ${rowStyle} [&_b]:block`}>
                        <small className="text-[0.82rem] text-[#637479]">Ajuste em relação à proposta do cliente</small>
                        <strong>
                          {diferenca > 0 ? "+ " : ""}{reais(diferenca)} ·{" "}
                          {(
                            (diferenca / dados.valorCliente!) *
                            100
                          ).toLocaleString("pt-BR", {
                            maximumFractionDigits: 1,
                          })}
                          %
                        </strong>
                      </div>
                    )}
                    <aside className="mt-5 flex items-center gap-[0.6rem] rounded-[10px] bg-[#e6f3ee] p-4 text-[0.85rem] text-[#17695b]">
                      <LuShieldCheck /><div><strong>O itinerário não será alterado</strong><p className="text-[0.82rem] text-[#637479]">O cliente poderá avaliar sua proposta antes de confirmar a contratação.</p></div>
                    </aside>
                  </>
                )}
                {erro && <p role="alert" className="py-[0.6rem] text-[0.82rem] text-[#a62d37]">{erro}</p>}
                <div className={`rf-acoes ${rowStyle} mt-6 border-t border-[#dfe6e7] pt-4 max-[850px]:flex-wrap [&_button]:flex-1`}>
                  <button
                    className={`${buttonStyle} bg-white text-[#17695b]`}
                    type="button"
                    disabled={ocupado}
                    onClick={() => modal.current?.close()}
                  >
                    Voltar à avaliação
                  </button>
                  <button disabled={ocupado || (acao === "AJUSTAR" && (ajusteAcimaDoTeto || semTetoCalculado))}
                    className={`${buttonStyle} rf-principal bg-[#17695b] text-white`}>
                    <LuSend />
                    {acao === "RECUSAR"
                      ? "Confirmar recusa"
                      : "Enviar contraproposta"}
                  </button>
                </div>
              </form>
            </dialog>
          </>
        )}
        {!dados && erro && <Link to="/conta">Voltar à conta</Link>}
      </ProviderLayout>
    </div>
  );
}
