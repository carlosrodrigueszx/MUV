import { DateTimeInput } from "../../components/ui/DateTimeInput";
import { aplicarFormato, formatarTelefone } from "../../components/ui/formInputFormat";
import { useId, useRef, type ComponentProps } from "react";
import { camposObservacao, medidasEncomenda, type DadosEncomenda } from "./encomenda";

const bloco = "min-w-0 rounded-lg border border-slate-200 p-3";
const campo = "w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm placeholder:text-slate-600";
const rotulo = "grid min-w-0 gap-1 text-sm font-medium";

export { CamposEndereco } from "./CamposEndereco";

export function CampoOperacional({ rotulo: titulo, type, ajuda, ...props }: ComponentProps<"input"> & {
  rotulo: string;
  type: "date" | "time";
  ajuda?: string;
}) {
  const id = useId();
  const orientacao = ajuda ?? (type === "time" ? "Horário de Brasília. Clique no relógio para escolher o horário." : undefined);
  const estilo = `${campo} block h-[var(--altura-campo,44px)]`;
  return <div className={rotulo}>
    <label htmlFor={id}>{titulo}</label>
    <DateTimeInput {...props} id={id} type={type} orientacaoTexto={orientacao} data-slot="input" required className={estilo} />
  </div>;
}

export function CamposHorarioColeta({ inicial, disabled }: { inicial?: string; disabled?: boolean }) {
  const [data, hora] = inicial?.split("T") ?? [];
  return <fieldset disabled={disabled} className={`${bloco} grid gap-3 min-[720px]:grid-cols-2`}>
    <legend className="px-1 text-sm font-semibold">Agendamento da coleta</legend>
    <CampoOperacional name="partida" type="date" rotulo="Data da coleta" ajuda="Formato dd/mm/aaaa." defaultValue={data} />
    <CampoOperacional name="horaColeta" type="time" rotulo="Horário da coleta" defaultValue={hora} />
  </fieldset>;
}

export function CamposEncomenda({ inicial, disabled, nomeConta }: {
  inicial?: DadosEncomenda;
  disabled?: boolean;
  nomeConta?: string;
}) {
  const remetente = useRef<HTMLInputElement>(null);
  return <fieldset className={`${bloco} grid gap-3`} disabled={disabled}>
    <legend className="px-1 text-sm font-semibold">Dados da Encomenda</legend>
    <div className="grid gap-3 sm:grid-cols-[2fr_1fr]">
      <label className={rotulo}>Descrição dos itens
        <input className={campo} name="descricao" placeholder="Ex.: livros em caixas" maxLength={235}
          defaultValue={inicial?.descricao} required />
      </label>
      <label className={rotulo}>Quantidade de volumes
        <input className={campo} name="quantidade" placeholder="Ex.: 2" type="number" min="1" max="2147483647"
          defaultValue={inicial?.quantidade} required />
      </label>
    </div>
    <div className="grid gap-3 min-[720px]:grid-cols-2 lg:grid-cols-4">
      {medidasEncomenda.map(({ key, label, max, placeholder }) => <label className={rotulo} key={key}>{label}
        <input className={campo} name={key} type="number" min="0.01" max={max} step="0.01"
          placeholder={`Ex.: ${placeholder}`} defaultValue={inicial?.[key]} required />
      </label>)}
    </div>
    <div className="grid gap-3 lg:grid-cols-2">
      {(["coleta", "entrega"] as const).map(tipo => <fieldset key={tipo} className={`${bloco} grid gap-3 sm:grid-cols-2`}>
        <legend className="px-1 text-sm font-semibold">{tipo === "coleta" ? "Remetente" : "Destinatário"}</legend>
        {tipo === "coleta" && nomeConta && <button type="button"
          className="w-fit text-sm font-medium text-[#176457] hover:underline focus-visible:underline sm:col-span-2"
          onClick={() => {
            if (remetente.current) {
              remetente.current.value = nomeConta.slice(0, 100);
              remetente.current.focus();
            }
          }}>
          Usar o nome da minha conta
        </button>}
        <label className={rotulo}>Nome
          <input className={campo} name={`${tipo}.nome`} placeholder="Ex.: Ana Silva" maxLength={100}
            ref={tipo === "coleta" ? remetente : undefined} autoComplete={tipo === "coleta" ? "section-remetente name" : "off"}
            defaultValue={inicial?.[tipo].nome} required />
        </label>
        <label className={rotulo}>{tipo === "coleta" ? "Telefone" : "Telefone principal"}
          <input className={campo} name={`${tipo}.telefone`} placeholder="Ex.: (85) 99999-0000" type="tel" maxLength={20}
            autoComplete={tipo === "coleta" ? "section-remetente tel" : "off"} defaultValue={formatarTelefone(inicial?.[tipo].telefone ?? "")}
            onChange={event => aplicarFormato(event, formatarTelefone)} required />
        </label>
        <label className={`${rotulo} sm:col-span-2`}>
          {tipo === "coleta" ? "Observação de coleta (opcional)" : "Observação de entrega (opcional)"}
          <textarea className={campo} name={camposObservacao[tipo]}
            placeholder={tipo === "coleta" ? "Ex.: retirar na recepção a partir das 9h" : "Ex.: deixar na portaria se ninguém atender"}
            maxLength={255} defaultValue={inicial?.[tipo].instrucoes} rows={2} />
        </label>
      </fieldset>)}
    </div>
  </fieldset>;
}
