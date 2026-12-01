import { useId, useRef, useState } from "react";
import { LuMapPin, LuX } from "react-icons/lu";
import { ComboboxEndereco } from "../trip-planning/ComboboxEndereco";
import { buscarCidades, type Municipio } from "../trip-planning/consultasEndereco";
import type { Region } from "./types";

const field = "min-h-11 w-full rounded-lg border border-[#d8e2e5] bg-[#f5f7f8] px-3 py-3 text-sm outline-none focus:border-[#17695b]";

function key(region: Region) {
  return `${region.cidade.toLocaleLowerCase("pt-BR")}|${region.estado}`;
}

export function RegionSelector({ name, initialRegions = [] }: { name: string; initialRegions?: Region[] }) {
  const id = useId();
  const [query, setQuery] = useState("");
  const [options, setOptions] = useState<Municipio[]>([]);
  const [regions, setRegions] = useState<Region[]>(initialRegions);
  const [message, setMessage] = useState("");
  const searchVersion = useRef(0);

  function closeOptions() {
    searchVersion.current++;
    setOptions([]);
  }

  async function search(value: string) {
    const version = ++searchVersion.current;
    setOptions([]);
    setMessage("");
    if (!value.trim()) return;
    try {
      const results = await buscarCidades(value);
      if (version !== searchVersion.current) return;
      setOptions(results);
      setMessage(results.length
        ? `${results.length} sugestões. Use as setas para navegar.`
        : "Nenhuma cidade encontrada.");
    } catch {
      if (version === searchVersion.current) setMessage("Não foi possível buscar cidades agora.");
    }
  }

  function add(item: Municipio) {
    const region = { cidade: item["municipio-nome"], estado: item["UF-sigla"] };
    setRegions(current => current.some(existing => key(existing) === key(region)) ? current : [...current, region]);
    setQuery("");
    setMessage(`${region.cidade}/${region.estado} adicionada às regiões atendidas.`);
  }

  function remove(region: Region) {
    setRegions(current => current.filter(item => key(item) !== key(region)));
    setMessage(`${region.cidade}/${region.estado} removida das regiões atendidas.`);
  }

  return <fieldset className="min-w-0 space-y-3">
    <legend className="text-xs font-semibold text-[#637479]">Regiões atendidas</legend>
    <div>
      <label id={`${id}-rotulo`} htmlFor={id} className="mb-2 block text-xs text-[#637479]">
        Cidade ou município
      </label>
      <ComboboxEndereco id={id} className={field} value={query} opcoes={options}
        placeholder="Digite para buscar, por exemplo: Fortaleza"
        fechar={closeOptions}
        apresentar={item => <><strong>{item["municipio-nome"]}</strong>/{item["UF-sigla"]}</>}
        onChange={event => {
          setQuery(event.target.value);
          void search(event.target.value);
        }}
        selecionar={add} />
      <p className="mt-1 text-xs text-[#637479]">Escolha uma sugestão para adicionar a cidade e o estado.</p>
    </div>
    <input type="hidden" name={name} value={regions.map(region => `${region.cidade}/${region.estado}`).join("; ")} />
    {regions.length > 0 ? <ul aria-label="Regiões selecionadas" className="flex flex-wrap gap-2">
      {regions.map(region => <li key={key(region)} className="inline-flex min-h-10 items-center gap-2 rounded-full bg-[#e1f1ec] px-3 py-2 text-sm font-semibold text-[#155c50]">
        <LuMapPin aria-hidden size={15}/>
        {region.cidade}/{region.estado}
        <button type="button" onClick={() => remove(region)} aria-label={`Remover ${region.cidade}/${region.estado}`}
          className="grid size-6 cursor-pointer place-items-center rounded-full hover:bg-[#c7e5dc] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#17695b]">
          <LuX aria-hidden size={15}/>
        </button>
      </li>)}
    </ul> : <p className="rounded-lg bg-[#f5f7f8] p-3 text-sm text-[#637479]">Nenhuma região adicionada.</p>}
    <p className="sr-only" role="status" aria-live="polite">{message}</p>
  </fieldset>;
}
