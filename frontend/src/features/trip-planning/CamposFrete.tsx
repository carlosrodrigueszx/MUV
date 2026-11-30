import { DateTimeInput } from "../../components/ui/DateTimeInput";
import { aplicarFormato, formatarCep, formatarTelefone } from "../../components/ui/formInputFormat";
import { LuUsers } from "react-icons/lu";
import { useRef, type ChangeEventHandler, type ComponentProps } from "react";
import { camposEndereco, ufsBrasil, type Endereco } from "./endereco";
import { camposObservacao, medidasEncomenda, type DadosEncomenda } from "./encomenda";

const bloco = "min-w-0 rounded-lg border border-slate-200 p-3";
const campo = "w-full min-w-0 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm";
const rotulo = "grid min-w-0 gap-1 text-sm font-medium";

export function CamposEndereco({ prefix, titulo, inicial, disabled, onChange }: {
  prefix: string;
  titulo: string;
  inicial?: Endereco;
  disabled?: boolean;
  onChange?: ChangeEventHandler<HTMLFieldSetElement>;
}) {
  return <fieldset className={bloco} disabled={disabled} onChange={onChange}>
    <legend className="px-1 text-sm font-semibold">{titulo}</legend>
    <div className="grid grid-cols-6 gap-3">
      {camposEndereco.map(field => <div key={field.key} className={field.width}>
        <label className={rotulo}>
          {field.label}
          {field.key === "uf" ? (
            <select className={campo} name={`${prefix}.uf`} defaultValue={inicial?.uf.toUpperCase() ?? ""} required>
              <option value="">UF</option>
              {ufsBrasil.map(uf => <option key={uf} value={uf}>{uf}</option>)}
            </select>
          ) : (
            <input className={campo} name={`${prefix}.${field.key}`}
              defaultValue={field.key === "cep" ? formatarCep(inicial?.cep ?? "") : inicial?.[field.key]}
              placeholder={`Ex.: ${field.placeholder}`} maxLength={field.maxLength} required={field.key !== "complemento"}
              pattern={"pattern" in field ? field.pattern : undefined}
              inputMode={field.key === "cep" ? "numeric" : undefined}
              onChange={field.key === "cep" ? event => aplicarFormato(event, formatarCep) : undefined} />
          )}
        </label>
        {field.key === "cep" && <a href="https://buscacepinter.correios.com.br/app/endereco/index.php"
          target="_blank" rel="noopener noreferrer" aria-label="Descubra seu CEP nos Correios (abre em nova aba)"
          className="mt-1 inline-block text-xs text-[#176457] hover:underline focus-visible:underline">
          descubra seu cep
        </a>}
      </div>)}
    </div>
  </fieldset>;
}

export function CampoOperacional({ rotulo: titulo, type, ...props }: ComponentProps<"input"> & {
  rotulo: string;
  type: "date" | "time" | "number";
}) {
  const estilo = `${campo} block min-h-11 outline-none focus-visible:border-[#046A52] focus-visible:ring-[3px] focus-visible:ring-[#046A52]/20 disabled:opacity-50`;
  return <label className={rotulo}>{titulo}
    {type === "number" ? <span className="relative min-w-0">
      <LuUsers aria-hidden="true" size={16} className="pointer-events-none absolute inset-y-0 left-3 my-auto -translate-y-px text-slate-500" />
      <input {...props} type={type} data-slot="input" required className={estilo + " pl-9"} />
    </span> : <DateTimeInput {...props} type={type} data-slot="input" required className={estilo} />}
  </label>;
}

export function CamposHorarioColeta({ inicial, disabled }: { inicial?: string; disabled?: boolean }) {
  const [data, hora] = inicial?.split("T") ?? [];
  return <fieldset disabled={disabled} className={`${bloco} grid grid-cols-2 gap-3`}>
    <legend className="px-1 text-sm font-semibold">Agendamento da coleta (horário de Brasília)</legend>
    <CampoOperacional name="partida" type="date" rotulo="Data da coleta" defaultValue={data} />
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
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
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
