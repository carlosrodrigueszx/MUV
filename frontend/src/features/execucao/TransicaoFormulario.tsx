import { useRef, useState } from "react";
import { focarAoMontar } from "./foco";
import { FormularioExecucao, type DadosFormulario } from "./FormularioExecucao";
import {
  type Acompanhamento, type AcaoTransicao, type ComandoInicio, type ComandoTransicao, type TransicaoConfirmada,
  ErroTransicao, registrarTransicao,
} from "./api";

type Props = {
  contexto: Acompanhamento;
  acao: AcaoTransicao;
  onConfirmada: (resultado: TransicaoConfirmada) => void;
  onVoltar: () => void;
  rascunho?: DadosFormulario;
  onAtualizar: (dados?: DadosFormulario) => void;
};

export function TransicaoFormulario({ contexto, acao, onConfirmada, onVoltar, onAtualizar, rascunho }: Props) {
  const tentativa = useRef<ComandoInicio | ComandoTransicao | null>(null);
  const [somenteReenvio, setSomenteReenvio] = useState(false);
  const [exigeAtualizacao, setExigeAtualizacao] = useState(false);

  const [enviandoInicio, setEnviandoInicio] = useState(false);
  const [erroInicio, setErroInicio] = useState("");
  const inicioEmCurso = useRef(false);

  async function confirmar(dados?: DadosFormulario) {
    const selecionada = dados?.acao ?? acao;
    const base = () => ({
      chaveOperacao: crypto.randomUUID(),
      estadoEsperado: contexto.estado,
      revisaoDesignacao: contexto.revisaoDesignacao,
    });
    if (acao === "INICIO") {
      tentativa.current ??= base();
    } else {
      if (!dados) return;
      const usaCiclo = selecionada === "INTERRUPCAO"
        || (selecionada === "OCORRENCIA" && contexto.estado === "EM_EXECUCAO");
      const referencia = usaCiclo ? contexto.cicloExecucaoId : contexto.interrupcaoId;
      if (referencia == null || exigeAtualizacao) return;
      tentativa.current ??= {
        ...base(),
        ...(usaCiclo
          ? { cicloExecucaoId: referencia, localOcorrencia: dados.localOcorrencia }
          : selecionada === "OCORRENCIA"
            ? { interrupcaoId: referencia, localOcorrencia: dados.localOcorrencia }
            : { interrupcaoId: referencia, confirmou: dados.confirmou, situacaoEncomenda: dados.situacaoEncomenda }),
        ...(selecionada === "OCORRENCIA" ? { descricao: dados.texto } : { justificativa: dados.texto }),
      };
    }
    let resultado: TransicaoConfirmada;
    try {
      resultado = await registrarTransicao(contexto.freteId, selecionada, tentativa.current);
    } catch (erro) {
      if (erro instanceof ErroTransicao && [400, 401, 403, 404, 409].includes(erro.status)) {
        tentativa.current = null;
        setSomenteReenvio(false);
        setExigeAtualizacao(erro.status !== 400);
        throw erro;
      }
      setSomenteReenvio(true);
      throw new Error("Não foi possível confirmar o resultado da operação. Tente novamente para verificar o mesmo registro.", {
        cause: erro,
      });
    }
    onConfirmada(resultado);
  }

  if (acao === "INICIO") {
    async function iniciar() {
      if (inicioEmCurso.current || exigeAtualizacao) return;
      inicioEmCurso.current = true;
      setEnviandoInicio(true);
      try {
        await confirmar();
      } catch (erro) {
        setErroInicio(erro instanceof Error ? erro.message : "Não foi possível confirmar.");
      } finally {
        inicioEmCurso.current = false;
        setEnviandoInicio(false);
      }
    }
    return (
      <section className="space-y-4 rounded-xl border border-[#dfe6e7] bg-white p-5">
        <h1 ref={focarAoMontar} tabIndex={-1} className="text-2xl font-bold">{exigeAtualizacao ? "Confirmação recusada" : "Iniciar execução"}</h1>
        <p>Frete nº {contexto.freteId}{!exigeAtualizacao && " · Após confirmar, o frete ficará em execução."}</p>
        {!exigeAtualizacao && <p>A data e a hora serão registradas automaticamente ao confirmar.</p>}
        {erroInicio && <p ref={focarAoMontar} tabIndex={-1} role="alert"
          className="rounded-lg bg-[#fff2dd] p-3 text-[#172b35]">{exigeAtualizacao && "A operação não foi realizada. "}{erroInicio}</p>}
        <div className="flex flex-wrap gap-2">
          <button type="button" className="min-h-11 rounded-lg bg-[#17695b] px-3 py-2 font-semibold text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17695b] disabled:opacity-60"
            disabled={enviandoInicio} onClick={exigeAtualizacao ? () => onAtualizar() : iniciar}>
            {exigeAtualizacao ? "Atualizar acompanhamento" : enviandoInicio ? "Confirmando…" : somenteReenvio ? "Tentar novamente" : "Confirmar início"}
          </button>
          <button type="button" className="min-h-11 rounded-lg border border-[#dfe6e7] px-3 py-2 font-semibold text-[#17695b] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17695b] disabled:opacity-60"
            disabled={enviandoInicio} onClick={onVoltar}>Voltar ao acompanhamento</button>
        </div>
      </section>
    );
  }
  return (
    <FormularioExecucao
      contexto={contexto}
      acaoInicial={acao}
      rascunho={rascunho}
      somenteReenvio={somenteReenvio}
      onAtualizar={exigeAtualizacao ? onAtualizar : undefined}
      onConfirmar={confirmar}
      onVoltar={onVoltar}
    />
  );
}
