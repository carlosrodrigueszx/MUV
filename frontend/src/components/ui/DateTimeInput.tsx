import { useId, type ComponentProps } from "react";

export function DateTimeInput({ type, "aria-describedby": descricao, orientacaoTexto, ...props }: ComponentProps<"input"> & {
  type: "date" | "time";
  orientacaoTexto?: string;
}) {
  const orientacao = useId();
  return <>
    <input {...props} type={type} aria-describedby={descricao ? `${descricao} ${orientacao}` : orientacao} />
    <span id={orientacao} className="block text-xs font-normal text-slate-600">
      {orientacaoTexto ?? (type === "time" ? "Clique no relógio para escolher as horas." : "Clique no calendário para escolher a data.")}
    </span>
  </>;
}
