import { useId, useRef, useState } from "react";
import { LuUsers } from "react-icons/lu";
import { MAX_PASSAGEIROS, MIN_PASSAGEIROS, ajustarPassageiros } from "./passageirosLimites";

export function Passageiros({ inicial = MIN_PASSAGEIROS, anunciar }: {
  inicial?: number;
  anunciar: (mensagem: string) => void;
}) {
  const id = useId();
  const entrada = useRef<HTMLInputElement>(null);
  const [valor, setValor] = useState(String(inicial));
  const quantidade = Number(valor);
  function ajustar(delta: number) {
    const novo = ajustarPassageiros(quantidade, delta);
    setValor(String(novo));
    if (novo === MIN_PASSAGEIROS || novo === MAX_PASSAGEIROS) entrada.current?.focus();
    anunciar(novo === 1 ? "1 passageiro." : `${novo} passageiros.`);
  }

  const botao = "grid h-full min-w-8 cursor-pointer place-items-center rounded-md px-1 text-lg font-semibold text-[#046A52] disabled:cursor-not-allowed disabled:opacity-50";
  return <div className="grid min-w-0 content-start gap-1">
    <label htmlFor={id} className="text-sm font-medium">Passageiros</label>
    <div className="flex h-[var(--altura-campo)] min-w-0 items-center gap-1 rounded-lg border border-slate-300 bg-white px-1 focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-[#046A52]">
      <button type="button" className={botao} aria-label="Diminuir passageiros" aria-controls={id}
        disabled={quantidade <= MIN_PASSAGEIROS} onClick={() => ajustar(-1)}>−</button>
      <LuUsers aria-hidden="true" size={16} className="shrink-0 text-slate-600" />
      <input ref={entrada} id={id} name="passageiros" type="number" inputMode="numeric" required
        min={MIN_PASSAGEIROS} max={MAX_PASSAGEIROS} value={valor} aria-describedby={`${id}-ajuda`}
        onChange={event => setValor(event.target.value)}
        className="h-full w-full min-w-0 appearance-none rounded-sm px-0.5 text-center text-sm [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none" />
      <button type="button" className={botao} aria-label="Aumentar passageiros" aria-controls={id}
        disabled={quantidade >= MAX_PASSAGEIROS} onClick={() => ajustar(1)}>+</button>
    </div>
    <p id={`${id}-ajuda`} className="text-xs text-slate-600">
      De {MIN_PASSAGEIROS} a {MAX_PASSAGEIROS.toLocaleString("pt-BR")} passageiros.
    </p>
  </div>;
}
