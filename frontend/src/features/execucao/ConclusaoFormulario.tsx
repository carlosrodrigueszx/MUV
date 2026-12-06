import { DateTimeInput } from "../../components/ui/DateTimeInput";
import { useRef, useState } from "react";
import { concluirFrete, type Acompanhamento } from "./api";
import { focarAoMontar } from "./foco";

const controle = "h-11 min-w-0 rounded-lg border border-[#dfe6e7] bg-[#f5f7f8] px-3 focus-visible:outline-2 focus-visible:outline-[#17695b]";

const relogioFortaleza = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Fortaleza",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

function agoraEmFortaleza() {
  const partes = Object.fromEntries(relogioFortaleza.formatToParts(new Date())
    .map(({ type, value }) => [type, value]));
  return `${partes.year}-${partes.month}-${partes.day}T${partes.hour}:${partes.minute}`;
}

const painel = "min-w-0 rounded-xl border border-[#dfe6e7] bg-white p-5";
const dataHora = new Intl.DateTimeFormat("pt-BR", {dateStyle: "short", timeStyle: "short"});
const moeda = new Intl.NumberFormat("pt-BR", {style: "currency", currency: "BRL"});

export function ConclusaoFormulario({ dados, onVoltar, onConcluido }: {
  dados: Acompanhamento;
  onVoltar: () => void;
  onConcluido: () => void;
}) {
  const pendente = useRef(false);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState("");
  const encomenda = dados.modalidade === "ENCOMENDA";

  const { resumo, recursos } = dados;
  const trecho = resumo && `${resumo.origem} → ${resumo.destino}`;
  const viagem = resumo?.retorno ? "Ida e volta" : "Somente ida";

  return <section className="space-y-5">
    <header className="space-y-2">
      <h1 tabIndex={-1} ref={focarAoMontar} className="text-3xl font-bold">
        {encomenda ? "Registre a conclusão da entrega" : "Conclua o transporte de pessoas"}
      </h1>
      <p className="text-sm text-[#637479]">
        {[`FR-${dados.freteId}`, encomenda ? "Encomendas" : "Pessoas", trecho,
          encomenda ? recursos?.motorista && `Responsável autorizado: ${recursos.motorista}` : resumo && viagem]
          .filter(Boolean).join(" · ")}
      </p>
    </header>
    <div className="grid items-start gap-5 lg:grid-cols-2">
      <form className={painel + " space-y-4"}
        onSubmit={async event => {
          event.preventDefault();
          if (pendente.current) return;
          const formulario = new FormData(event.currentTarget);
          const valor = (chave: string) => String(formulario.get(chave) ?? "").trim();
          const data = valor("data");
          const horario = valor("horario");
          if (`${data}T${horario}` > agoraEmFortaleza()) {
            setErro("A data e o horário não podem estar no futuro. Use o horário de Fortaleza.");
            return;
          }
          if (encomenda && (!valor("nomeRecebedor") || !valor("identificacaoRecebedor"))) {
            setErro("Informe o nome e a identificação de quem recebeu.");
            return;
          }
          pendente.current = true;
          setEnviando(true);
          setErro("");
          try {
            await concluirFrete(dados.freteId, {
              revisaoDesignacao: dados.revisaoDesignacao,
              cicloExecucaoId: dados.cicloExecucaoId,
              data, horario,
              observacoes: valor("observacoes") || undefined,
              ...(encomenda && {
                nomeRecebedor: valor("nomeRecebedor"),
                identificacaoRecebedor: valor("identificacaoRecebedor"),
              }),
            });
            onConcluido();
          } catch (falha) {
            setErro(falha instanceof TypeError || (falha instanceof DOMException && falha.name === "TimeoutError")
              ? "A conexão com o servidor falhou. Tente novamente para confirmar o registro."
              : falha instanceof Error ? falha.message : "Não foi possível registrar a conclusão.");
          } finally {
            pendente.current = false;
            setEnviando(false);
          }
        }}>
        <fieldset disabled={enviando} className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-3 text-xl font-semibold">
            {encomenda ? "Dados da entrega realizada" : "Registro de conclusão"}
          </legend>
          <label className="grid gap-1 text-sm">
            {encomenda ? "Data da entrega *" : "Data da conclusão *"}
            <DateTimeInput name="data" type="date" className={controle} required />
          </label>
          <label className="grid gap-1 text-sm">
            {encomenda ? "Horário da entrega (Fortaleza) *" : "Horário da conclusão (Fortaleza) *"}
            <DateTimeInput name="horario" type="time" className={controle} required />
          </label>
          {encomenda && <>
            <label className="grid gap-1 text-sm sm:col-span-2">
              Nome de quem recebeu *
              <input name="nomeRecebedor" className={controle} maxLength={128} required />
            </label>
            <label className="grid gap-1 text-sm sm:col-span-2">
              Identificação do recebedor *
              <input name="identificacaoRecebedor" className={controle} maxLength={128} required
                aria-describedby="orientacao-recebedor" />
              <span id="orientacao-recebedor" className="text-sm text-[#637479]">
                Informe um documento que identifique quem recebeu a encomenda.
              </span>
            </label>
          </>}
          <label className="grid gap-1 text-sm sm:col-span-2">
            Observações
            <textarea name="observacoes" className={controle + " h-auto min-h-20 py-2"} rows={3} maxLength={500} />
          </label>
          <label className="flex items-start gap-2 text-sm font-medium sm:col-span-2">
            <input type="checkbox" name="confirmou" required className="mt-0.5 size-4 accent-[#17695b]" />
            {encomenda ? "Confirmo que a entrega foi realizada." : "Confirmo que o transporte foi realizado."}
          </label>
        </fieldset>
        {erro && <p role="alert" tabIndex={-1} ref={focarAoMontar}
          className="rounded-lg border border-red-200 bg-red-50 p-3 text-red-800">{erro}</p>}
        <button disabled={enviando} className="min-h-12 rounded-lg bg-[#17695b] px-4 font-semibold text-white enabled:cursor-pointer enabled:hover:bg-[#12584d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17695b] disabled:opacity-60">
          {enviando ? "Registrando…" : encomenda ? "Confirmar conclusão da entrega" : "Registrar conclusão do frete"}
        </button>
      </form>
      <aside className={painel + " space-y-4"}>
        <h2 className="text-xl font-semibold">{encomenda ? "Resumo do frete" : "Serviço realizado"}</h2>
        {resumo && <>
          <p className="text-xl font-bold">
            {encomenda ? trecho : [resumo.quantidadePessoas != null &&
              `${resumo.quantidadePessoas} ${resumo.quantidadePessoas === 1 ? "passageiro" : "passageiros"}`, viagem]
              .filter(Boolean).join(" · ")}
          </p>
          <ul className="space-y-1 text-sm">
            <li>Cliente: {resumo.cliente}</li>
            <li>Prestador: {resumo.prestador}</li>
            {recursos && <>
              <li>Motorista: {recursos.motorista}</li>
              <li>Veículo: {recursos.veiculo} · {recursos.placa}</li>
            </>}
            {dados.prestadorResponsavel && resumo.valor != null && (
              <li>Valor contratado: {moeda.format(resumo.valor)}</li>
            )}
          </ul>
          {!encomenda && resumo.ida && <section className="rounded-lg bg-[#f5f7f8] p-3 text-sm">
            <h3 className="mb-1 font-semibold">Datas contratadas</h3>
            <p>Ida: {dataHora.format(new Date(resumo.ida))}</p>
            {resumo.retorno && <p>Retorno: {dataHora.format(new Date(resumo.retorno))}</p>}
          </section>}
        </>}
        <div className="space-y-1 rounded-lg bg-[#e3f0ed] p-3 text-sm text-[#124d43]">
          <p className="font-semibold">{encomenda ? "Somente o registro necessário" : "Histórico atualizado após confirmar"}</p>
          <p>{encomenda ? "A data, o horário e o nome do recebedor ficarão disponíveis no histórico."
            : "A conclusão registra o responsável, a data e o horário. As partes serão notificadas."}</p>
        </div>
        <button type="button" disabled={enviando} onClick={onVoltar}
          className="min-h-12 rounded-lg border border-[#dfe6e7] px-4 font-semibold text-[#17695b] enabled:cursor-pointer enabled:hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17695b]">
          Voltar ao acompanhamento
        </button>
      </aside>
    </div>
  </section>;
}
