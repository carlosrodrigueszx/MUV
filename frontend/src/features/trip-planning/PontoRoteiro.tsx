import { useId, useLayoutEffect, useRef, useState } from "react";
import { LuChevronDown, LuCircleDot, LuMapPin, LuX } from "react-icons/lu";
import { CamposEndereco } from "./CamposEndereco";
import { formatarResumoEndereco, type Endereco } from "./endereco";

export function PontoRoteiro({ prefix, titulo, inicial, aberto, onToggle, onRemover, anunciar }: {
  prefix: string;
  titulo: string;
  inicial?: Endereco | string;
  aberto: boolean;
  onToggle: () => void;
  onRemover?: () => void;
  anunciar: (mensagem: string) => void;
}) {
  const id = useId();
  const toggle = useRef<HTMLButtonElement>(null);
  const painel = useRef<HTMLDivElement>(null);
  const [resumo, setResumo] = useState(() => formatarResumoEndereco(inicial));
  const assunto = titulo.toLowerCase();
  const Icone = prefix === "origem" ? LuCircleDot : LuMapPin;

  useLayoutEffect(() => {
    if (aberto) painel.current?.querySelector("input")?.focus();
  }, [aberto]);

  return <div className="grid min-w-0 gap-1.5" data-endereco={prefix}>
    <span className="text-sm font-semibold text-slate-700">{titulo}</span>
    <div className="flex min-w-0 items-center rounded-lg border border-slate-300">
      <button ref={toggle} type="button" aria-expanded={aberto} aria-controls={id}
        className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-50"
        onClick={onToggle}>
        <Icone className="shrink-0 text-slate-600" size={16} aria-hidden="true" />
        <span className="grid min-w-0 flex-1 gap-0.5 wrap-anywhere text-slate-700">
          {resumo ? <span><span className="sr-only">{titulo}: </span>{resumo}</span> : <span>Informar endereço de {assunto}</span>}
          {!aberto && <span className="text-xs text-slate-600">Clique aqui para editar</span>}
        </span>
        <LuChevronDown className={`shrink-0 text-slate-600 ${aberto ? "rotate-180" : ""}`} size={16} aria-hidden="true" />
      </button>
      {onRemover && <button type="button" aria-label={`Remover ${assunto}`} onClick={onRemover}
        className="mr-1 grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-slate-600 hover:bg-red-50 hover:text-red-700">
        <LuX size={16} aria-hidden="true" />
      </button>}
    </div>
    <div id={id} ref={painel} hidden={!aberto} className="min-w-0">
      <CamposEndereco prefix={prefix} titulo={`Endereço de ${assunto}`} inicial={typeof inicial === "object" ? inicial : undefined}
        anunciar={anunciar} confirmar={{
          rotulo: `Confirmar endereço de ${assunto}`,
          onConfirmar: endereco => {
            const rua = [endereco.logradouro, endereco.numero].join(", ");
            const resumo = `${rua} – ${endereco.bairro}, ${endereco.cidade}/${endereco.uf}`;
            setResumo(resumo);
            onToggle();
            toggle.current?.focus();
            anunciar(`Endereço confirmado: ${resumo}`);
          },
        }} />
    </div>
  </div>;
}
