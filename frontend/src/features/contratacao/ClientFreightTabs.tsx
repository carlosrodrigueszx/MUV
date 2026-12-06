export type ClientFreightTab =
  | "acompanhamento"
  | "detalhes"
  | "registros";

type Props = {
  ativa: ClientFreightTab;
  onChange: (aba: ClientFreightTab) => void;
};

const abas: {
  id: ClientFreightTab;
  titulo: string;
}[] = [
  { id: "acompanhamento", titulo: "Acompanhamento" },
  { id: "detalhes", titulo: "Detalhes" },
  { id: "registros", titulo: "Registros" },
];

export function ClientFreightTabs({ ativa, onChange }: Props) {
  return (
    <nav
      aria-label="Seções do frete"
      className="grid grid-cols-3 rounded-xl border border-[#dfe6e7] bg-white px-2"
    >
      {abas.map(aba => (
        <button
          key={aba.id}
          type="button"
          aria-pressed={ativa === aba.id}
          onClick={() => onChange(aba.id)}
          className={`min-h-14 min-w-0 cursor-pointer border-b-[3px] px-1 py-3 text-center text-[11px] font-semibold transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#17695b] sm:px-4 sm:text-sm ${
            ativa === aba.id
              ? "border-[#17695b] text-[#17695b]"
              : "border-transparent text-[#637479] hover:bg-[#f5f7f8]"
          }`}
        >
          {aba.titulo}
        </button>
      ))}
    </nav>
  );
}
