import { DateTimeInput } from "../../components/ui/DateTimeInput";
import { type FormEvent, useRef, useState } from "react";
import { focarAoMontar } from "./foco";
import type { AcaoExecucao, Acompanhamento } from "./api";

type AcaoFormulario = Exclude<AcaoExecucao, "INICIO">;

const rotulos = {
  OCORRENCIA: {
    titulo: "Registre uma ocorrência", texto: "Descrição da ocorrência",
    efeito: "O frete permanece em execução.", confirmar: "Registrar ocorrência",
    voltar: "Voltar sem registrar", aceite: null,
  },
  INTERRUPCAO: {
    titulo: "Registre uma ocorrência", texto: "Justificativa obrigatória",
    efeito: "A situação mudará para Interrompido.", confirmar: "Registrar e interromper execução",
    voltar: "Voltar sem registrar", aceite: null,
  },
  RETOMADA: {
    titulo: "Retome a execução com segurança", texto: "Justificativa da retomada",
    efeito: "Após confirmar: Em execução", confirmar: "Confirmar retomada",
    voltar: "Voltar ao acompanhamento", aceite: "Confirmo que é possível prosseguir com o serviço.",
  },
  ENCERRAMENTO_SEM_CONCLUSAO: {
    titulo: "Encerre sem marcar como concluído", texto: "Justificativa obrigatória",
    efeito: "Esta ação não é uma conclusão",
    confirmar: "Encerrar sem conclusão",
    voltar: "Voltar e manter interrompido", aceite: "Confirmo que o frete não foi concluído.",
  },
} satisfies Record<AcaoFormulario, {
  titulo: string; texto: string; efeito: string; confirmar: string; voltar: string; aceite: string | null;
}>;

export type DadosFormulario = {
  acao: AcaoFormulario;
  texto: string;
  data: string;
  horario: string;
  confirmou: boolean;
  situacaoEncomenda?: string;
  localOcorrencia?: string;
};

type Props = {
  contexto: Acompanhamento;
  acaoInicial: AcaoFormulario;
  onConfirmar: (dados: DadosFormulario) => Promise<void>;
  onVoltar: () => void;
  somenteReenvio?: boolean;
  rascunho?: DadosFormulario;
  onAtualizar?: (dados: DadosFormulario) => void;
};

const campo = "w-full rounded-lg border border-[#dfe6e7] bg-[#f5f7f8] p-2 text-sm";

export function FormularioExecucao({
  contexto, acaoInicial, onConfirmar, onVoltar, somenteReenvio = false, onAtualizar, rascunho,
}: Props) {
  const [acao, setAcao] = useState(acaoInicial);
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const formulario = useRef<HTMLFormElement>(null);
  const envioEmCurso = useRef(false);
  const textos = rotulos[acao];
  const interrompido = acao === "RETOMADA" || acao === "ENCERRAMENTO_SEM_CONCLUSAO";
  const ocorrenciaEmInterrupcao = acao === "OCORRENCIA" && contexto.estado === "INTERROMPIDO";
  const encerramento = acao === "ENCERRAMENTO_SEM_CONCLUSAO";
  const exigeAtualizacao = Boolean(onAtualizar);
  const voltar = exigeAtualizacao || somenteReenvio ? "Voltar ao acompanhamento" : textos.voltar;
  const interrupcao = contexto.eventos.find((evento) => evento.id === contexto.interrupcaoId);

  function dadosDoFormulario(form: HTMLFormElement): DadosFormulario {
    const campos = new FormData(form);
    const situacao = String(campos.get("situacaoEncomenda") ?? "");
    return {
      acao, texto: String(campos.get("texto") ?? ""), data: String(campos.get("data") ?? ""),
      horario: String(campos.get("horario") ?? ""), confirmou: campos.has("confirmou"),
      situacaoEncomenda: situacao.trim() ? situacao : undefined,
      localOcorrencia: String(campos.get("localOcorrencia") ?? "").trim() || undefined,
    };
  }

  async function confirmar(evento: FormEvent<HTMLFormElement>) {
    evento.preventDefault();
    if (envioEmCurso.current || onAtualizar) return;
    const dados = dadosDoFormulario(evento.currentTarget);
    if (/^\p{White_Space}*$/u.test(dados.texto)) {
      setErro(`Preencha o campo ${textos.texto.toLocaleLowerCase("pt-BR")}.`);
      return;
    }
    envioEmCurso.current = true;
    setEnviando(true);
    setErro(null);
    try {
      await onConfirmar(dados);
    } catch (falha: unknown) {
      setErro(falha instanceof Error ? falha.message : "Não foi possível confirmar.");
    } finally {
      envioEmCurso.current = false;
      setEnviando(false);
    }
  }

  const atualizarAcompanhamento = onAtualizar && (
    <button type="button" onClick={() => formulario.current && onAtualizar(dadosDoFormulario(formulario.current))}
      className="block min-h-11 rounded-sm font-semibold text-[#17695b] underline focus-visible:outline-2 focus-visible:outline-offset-2">
      Atualizar acompanhamento
    </button>
  );

  return (
    <>
      <h1 tabIndex={-1} ref={focarAoMontar} className="text-2xl font-bold">{exigeAtualizacao ? "Confirmação recusada" : textos.titulo}</h1>
      <p className="mt-2 text-sm text-[#637479]">
        FR-{contexto.freteId}
        {!exigeAtualizacao && <>
          {" · "}{interrompido || ocorrenciaEmInterrupcao ? "Interrompido" : "Em execução"}
          {!interrompido && ` · Usuário autorizado: ${contexto.usuarioAutenticado}`}
          {encerramento && " · Use esta opção se não for possível retomar o serviço."}
          {acao === "RETOMADA" && interrupcao?.horarioRegistro && ` desde ${new Intl.DateTimeFormat("pt-BR", {
            dateStyle: "medium", timeStyle: "short", timeZone: "UTC",
          }).format(new Date(interrupcao.horarioRegistro))} UTC`}
        </>}
      </p>
      <div className="mt-5 grid gap-4 lg:grid-cols-2">
        <form ref={formulario} className="min-w-0 space-y-4 rounded-xl border border-[#dfe6e7] bg-white p-5" onSubmit={confirmar}>
          <h2 className="text-lg font-semibold">{encerramento ? "Motivo do encerramento" : interrompido ? "Registro de retomada" : "O que aconteceu?"}</h2>
          {ocorrenciaEmInterrupcao && !exigeAtualizacao && (
            <p className="rounded-lg bg-[#e5f2ee] p-3 text-sm text-[#104e43]">
              <strong>O frete permanece interrompido.</strong>
            </p>
          )}
          {!interrompido && !ocorrenciaEmInterrupcao && (
            <>
            <label className="block text-sm font-medium">
              Tipo de registro *
              <select name="tipo" required className={campo} value={acao} disabled={enviando || somenteReenvio || Boolean(onAtualizar)} onChange={(evento) => {
                setAcao(evento.target.value === "INTERRUPCAO" ? "INTERRUPCAO" : "OCORRENCIA");
                setErro(null);
              }}>
                <option disabled={!contexto.acoesElegiveis.includes("OCORRENCIA")} value="OCORRENCIA">Ocorrência sem interrupção</option>
                <option disabled={!contexto.acoesElegiveis.includes("INTERRUPCAO")} value="INTERRUPCAO">Interrupção da execução</option>
              </select>
            </label>
            {!exigeAtualizacao && <p className="text-xs text-[#637479]">Retomada e encerramento sem conclusão ficam disponíveis quando o frete está interrompido.</p>}
            </>
          )}
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-medium">Data * <DateTimeInput className={campo} name="data" defaultValue={rascunho?.data} type="date" required disabled={enviando} readOnly={somenteReenvio} /></label>
            <label className="block text-sm font-medium">Horário * <DateTimeInput className={campo} name="horario" defaultValue={rascunho?.horario} type="time" required disabled={enviando} readOnly={somenteReenvio} /></label>
          </div>
          <label className="block text-sm font-medium">
            {textos.texto} *
            <textarea className={campo} name="texto" defaultValue={rascunho?.texto} required rows={3} disabled={enviando} readOnly={somenteReenvio} />
          </label>
          {!interrompido && <label className="block text-sm font-medium">
            Local da ocorrência
            <input name="localOcorrencia" className={campo} defaultValue={rascunho?.localOcorrencia}
              disabled={enviando} readOnly={somenteReenvio} />
          </label>}
          {acao === "RETOMADA" && !exigeAtualizacao && contexto.recursos && (
            <div className="rounded-lg bg-[#e5f2ee] p-3 text-sm">
              <p className="font-medium">Recursos confirmados</p>
              <p>{contexto.recursos.motorista} · {contexto.recursos.veiculo} · {contexto.recursos.placa} · Compatíveis com {contexto.modalidade === "ENCOMENDA" ? "encomendas" : "transporte de pessoas"}</p>
            </div>
          )}
          {acao === "ENCERRAMENTO_SEM_CONCLUSAO" && contexto.modalidade === "ENCOMENDA" && (
            <label className="block text-sm font-medium">
              Situação da encomenda (opcional)
              <textarea className={campo} name="situacaoEncomenda" defaultValue={rascunho?.situacaoEncomenda} rows={2}
                disabled={enviando} readOnly={somenteReenvio} />
            </label>
          )}
          {textos.aceite && (
            <label className="flex items-start gap-2 text-sm">
              <input name="confirmou" type="checkbox" required disabled={enviando || somenteReenvio} />
              {textos.aceite}
            </label>
          )}
          {erro && <p ref={focarAoMontar} tabIndex={-1} role="alert" className="text-sm text-red-700">{exigeAtualizacao && "A operação não foi realizada. "}{erro}</p>}
          {atualizarAcompanhamento}
          <div className={ocorrenciaEmInterrupcao ? "flex flex-wrap items-center gap-2" : undefined}>
            <button type="submit" disabled={enviando || Boolean(onAtualizar)} className={
              `min-h-11 rounded-lg px-3 py-2 text-sm font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60 ${acao === "ENCERRAMENTO_SEM_CONCLUSAO" ? "bg-[#a63c3c] focus-visible:outline-[#a63c3c]" : "bg-[#17695b] focus-visible:outline-[#17695b]"}`
            }>
              {enviando ? "Confirmando…" : somenteReenvio ? "Tentar novamente" : textos.confirmar}
            </button>
            {ocorrenciaEmInterrupcao && (
              <button type="button" disabled={enviando} onClick={onVoltar}
                className="min-h-11 rounded-lg border border-[#dfe6e7] px-3 py-2 text-sm font-semibold text-[#17695b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17695b] disabled:opacity-60">
                {voltar}
              </button>
            )}
          </div>
        </form>
        <aside className="min-w-0 space-y-3 self-start rounded-xl border border-[#dfe6e7] bg-white p-5 text-sm">
          <h2 className="font-semibold">{
            exigeAtualizacao ? "Contexto do frete" : acao === "RETOMADA" ? "Interrupção em aberto"
              : acao === "ENCERRAMENTO_SEM_CONCLUSAO" ? "Revise antes de confirmar" : "Efeito deste registro"
          }</h2>
          {exigeAtualizacao && <p>Atualize o acompanhamento para consultar a situação e as ações disponíveis.</p>}
          {acao === "RETOMADA" && !exigeAtualizacao && interrupcao && (
            <div className="break-words rounded-lg bg-[#f5f7f8] p-3">
              {interrupcao.horarioRegistro && (
                <p>Horário do registro: <time dateTime={interrupcao.horarioRegistro}>{
                  new Intl.DateTimeFormat("pt-BR", {
                    dateStyle: "short", timeStyle: "short", timeZone: "UTC",
                  }).format(new Date(interrupcao.horarioRegistro))
                } UTC</time></p>
              )}
              <p className="font-medium">{interrupcao.justificativa}</p>
              <p>Por {interrupcao.autor}</p>
            </div>
          )}
          {!ocorrenciaEmInterrupcao && !exigeAtualizacao && (
            <p className={`rounded-lg p-3 ${acao === "INTERRUPCAO" || acao === "ENCERRAMENTO_SEM_CONCLUSAO" ? "bg-[#fff2dd]" : "bg-[#e5f2ee]"}`}>
              <strong className="block">{textos.efeito}</strong>
              {acao === "INTERRUPCAO" && "O motorista e o veículo atualmente designados serão mantidos. A interrupção não cancela nem conclui o frete."}
              {encerramento && "O histórico registrará o encerramento sem conclusão, com o motivo e o responsável."}
              {acao === "RETOMADA" && "A retomada e sua justificativa serão adicionadas ao histórico."}
            </p>
          )}
          {!interrompido && !exigeAtualizacao && <p>O registro preserva autor, data, horário e {acao === "OCORRENCIA" ? "descrição" : "justificativa"} no histórico. O serviço não será marcado como concluído.</p>}
          {encerramento && !exigeAtualizacao && <p>Nenhuma entrega será registrada como realizada.</p>}
          {encerramento && !exigeAtualizacao && (
            <div className="rounded-lg bg-[#f5f7f8] p-3">
              <p className="font-medium">Responsável pelo registro</p>
              <p>{contexto.usuarioAutenticado}</p>
            </div>
          )}
          {!interrompido && !exigeAtualizacao && contexto.recursos && (
            <div className="rounded-lg bg-[#f5f7f8] p-3">
              <p className="font-medium">Recursos atuais</p>
              <p>{contexto.recursos.motorista}</p>
              <p>{contexto.recursos.veiculo} · {contexto.recursos.placa}</p>
            </div>
          )}
          {!ocorrenciaEmInterrupcao && (
            <button type="button" disabled={enviando} onClick={onVoltar} className="min-h-11 rounded-lg border border-[#dfe6e7] px-3 py-2 font-semibold text-[#17695b] focus-visible:outline-2 focus-visible:outline-offset-2 disabled:opacity-60">
              {voltar}
            </button>
          )}
        </aside>
      </div>
    </>
  );
}
