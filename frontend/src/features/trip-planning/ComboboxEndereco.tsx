import { useState, type ComponentProps, type ReactNode, type Ref } from "react";

type Props<T> = ComponentProps<"input"> & {
  id: string;
  inputRef?: Ref<HTMLInputElement>;
  opcoes: T[];
  selecionar: (item: T) => void;
  apresentar: (item: T) => ReactNode;
  fechar: () => void;
};

export function ComboboxEndereco<T>({ id, inputRef, opcoes, selecionar, apresentar, fechar, onChange, ...props }: Props<T>) {
  const [ativo, setAtivo] = useState(-1);
  const lista = `${id}-lista`;
  const aberto = opcoes.length > 0;
  function encerrar() {
    setAtivo(-1);
    fechar();
  }
  function escolher(item: T) {
    encerrar();
    selecionar(item);
  }

  return <div className="relative min-w-0">
    <input {...props} id={id} ref={inputRef} role="combobox" autoComplete="off"
      aria-autocomplete="list" aria-expanded={aberto} aria-controls={lista}
      aria-activedescendant={aberto && opcoes[ativo] ? `${lista}-${ativo}` : undefined}
      onBlur={encerrar}
      onChange={evento => {
        setAtivo(-1);
        onChange?.(evento);
      }}
      onKeyDown={evento => {
        if (evento.key === "Escape") {
          encerrar();
        } else if (aberto && (evento.key === "ArrowDown" || evento.key === "ArrowUp")) {
          evento.preventDefault();
          const proximo = evento.key === "ArrowDown"
            ? (ativo + 1) % opcoes.length
            : (ativo <= 0 ? opcoes.length - 1 : ativo - 1);
          setAtivo(proximo);
          document.getElementById(`${lista}-${proximo}`)?.scrollIntoView({ block: "nearest" });
        } else if (evento.key === "Enter") {
          evento.preventDefault();
          if (aberto && opcoes[ativo]) escolher(opcoes[ativo]);
        }
      }} />
    <ul id={lista} role="listbox" aria-labelledby={`${id}-rotulo`} hidden={!aberto}
      className="absolute z-10 mt-1 max-h-60 w-full overflow-auto rounded-lg border border-slate-300 bg-white shadow-md">
      {opcoes.map((item, index) => <li key={index} id={`${lista}-${index}`} role="option"
        aria-selected={index === ativo}
        className="min-h-11 cursor-pointer px-3 py-2 text-sm wrap-anywhere hover:bg-[#e2f1ed] aria-selected:bg-[#e2f1ed]"
        onMouseDown={evento => evento.preventDefault()} onClick={() => escolher(item)}>
        {apresentar(item)}
      </li>)}
    </ul>
  </div>;
}
