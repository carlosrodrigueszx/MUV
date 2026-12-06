export type ExecutionTab =
  | "execucao"
  | "detalhes"
  | "registros";

type Props = {
  ativa: ExecutionTab;
  quantidadeRegistros: number;
  onChange: (aba: ExecutionTab) => void;
};

export function FreightExecutionTabs({
  ativa,
  quantidadeRegistros,
  onChange,
}: Props) {
  const abas: {
    id: ExecutionTab;
    titulo: string;
  }[] = [
    {
      id: "execucao",
      titulo: "Execução",
    },
    {
      id: "detalhes",
      titulo: "Detalhes",
    },
    {
      id: "registros",
      titulo: `Registros (${quantidadeRegistros})`,
    },
  ];

  return (
    <nav
      aria-label="Seções do frete"
      className="mt-5 grid grid-cols-3 rounded-xl border border-[#dfe6e7] bg-white px-2"
    >
      {abas.map(aba => (
        <button
          key={aba.id}
          type="button"
          aria-pressed={ativa === aba.id}
          onClick={() => onChange(aba.id)}
          className={`relative min-h-14 min-w-0 cursor-pointer border-b-[3px] px-1 py-3 text-center text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#17695b] sm:px-4 sm:text-sm ${
            ativa === aba.id
              ? "border-[#17695b] text-[#17695b]"
              : "border-transparent text-[#637479] hover:bg-[#f5f7f8] hover:text-[#17695b]"
          }`}
        >
          {aba.titulo}
        </button>
      ))}
    </nav>
  );
}
