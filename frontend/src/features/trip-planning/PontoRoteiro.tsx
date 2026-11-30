import { useId, useRef, useState } from "react";
import { LuChevronDown, LuCircleDot, LuMapPin, LuX } from "react-icons/lu";
import { CamposEndereco } from "./CamposFrete";
import { formatarResumoEndereco, lerEndereco, type Endereco } from "./endereco";

export function PontoRoteiro({ prefix, titulo, placeholder, inicial, aberto, numero, onToggle, onRemover }: {
  prefix: string;
  titulo: string;
  placeholder: string;
  inicial?: Endereco | string;
  aberto: boolean;
  numero?: number;
  onToggle: () => void;
  onRemover?: () => void;
}) {
  const id = useId();
  const toggle = useRef<HTMLButtonElement>(null);
  const [resumo, setResumo] = useState(() => formatarResumoEndereco(inicial));
  const Icone = prefix === "origem" ? LuCircleDot : LuMapPin;

  return <div className="grid min-w-0 gap-1.5" data-endereco={prefix}>
    {numero === undefined && <span id={`${id}-titulo`} className="text-sm font-semibold text-slate-600">{titulo}</span>}
    <div className="flex min-w-0 items-center rounded-lg border border-slate-200">
      <button ref={toggle} type="button" aria-expanded={aberto} aria-controls={id}
        aria-labelledby={`${id}-titulo ${id}-resumo`}
        className="flex min-h-11 min-w-0 flex-1 cursor-pointer items-center gap-2.5 rounded-lg px-3 py-2 text-left text-sm hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-[#046A52]"
        onClick={onToggle}>
        {numero !== undefined && <span aria-hidden="true" className="grid size-7 shrink-0 place-items-center rounded-full bg-[#e2f1ed] text-xs font-bold text-[#046A52]">{numero}</span>}
        <span className="grid min-w-0 flex-1 gap-1">
          {numero !== undefined && <span id={`${id}-titulo`} className="text-xs font-semibold text-slate-600">{titulo}</span>}
          <span className="flex min-w-0 items-center gap-2">
            <Icone className="shrink-0 text-slate-500" size={16} aria-hidden="true" />
            <span id={`${id}-resumo`} className={`wrap-anywhere ${resumo ? "text-slate-800" : "text-slate-500"}`}>{resumo || placeholder}</span>
          </span>
        </span>
        <LuChevronDown className={`shrink-0 text-slate-500 ${aberto ? "rotate-180" : ""}`} size={16} aria-hidden="true" />
      </button>
      {onRemover && <button type="button" aria-label={`Remover ${titulo.toLowerCase()}`} onClick={onRemover}
        className="mr-2 grid size-8 shrink-0 cursor-pointer place-items-center rounded-full bg-slate-100 text-slate-600 hover:bg-red-50 hover:text-red-700 focus-visible:outline-2">
        <LuX size={16} aria-hidden="true" />
      </button>}
    </div>
    <div id={id} hidden={!aberto} className="min-w-0">
      <CamposEndereco prefix={prefix} titulo={`Endereço · ${titulo}`} inicial={typeof inicial === "object" ? inicial : undefined}
        onChange={event => {
          const form = event.currentTarget.form;
          if (form) setResumo(formatarResumoEndereco(lerEndereco(new FormData(form), prefix)));
        }} />
      <button type="button" className="mt-2 cursor-pointer rounded-md px-3 py-2 text-sm font-semibold text-[#046A52] hover:bg-[#e2f1ed]"
        onClick={() => { onToggle(); toggle.current?.focus(); }}>Concluir</button>
    </div>
  </div>;
}
