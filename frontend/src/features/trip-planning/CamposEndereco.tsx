import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { formatarCep } from "../../components/ui/formInputFormat";
import { ComboboxEndereco } from "./ComboboxEndereco";
import { buscarCep, buscarCidades, buscarRuas, type Municipio, type ViaCep } from "./consultasEndereco";
import { campoEnderecoInvalido, formatarResumoEndereco, lerEndereco, ufsBrasil, type Endereco } from "./endereco";

const campo = "min-h-11 w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm placeholder:text-slate-600";
const falha = "Não foi possível buscar sugestões agora";
const ajudaRua = "Digite ao menos 3 letras; escolha uma sugestão para preencher CEP e bairro.";
const nada = () => {};

export function CamposEndereco({
  prefix, titulo, inicial, disabled, onChange, anunciar = nada, confirmar,
  onCamposChange, errosExternos, limites,
}: {
  prefix: string;
  titulo: string;
  inicial?: Endereco;
  disabled?: boolean;
  onChange?: () => void;
  onCamposChange?: (campos: Partial<Endereco>) => void;
  errosExternos?: Partial<Record<keyof Endereco, string>>;
  limites?: Partial<Record<keyof Endereco, number>>;
  anunciar?: (mensagem: string) => void;
  confirmar?: { rotulo: string; onConfirmar: (endereco: Endereco) => void };
}) {
  const uid = useId();
  const id = (key: keyof Endereco) => `${prefix}-${uid}-${key}`;
  const nome = (key: keyof Endereco) => `${prefix}.${key}`;
  const [endereco, setEndereco] = useState<Endereco>(() => inicial
    ? { ...inicial, cep: formatarCep(inicial.cep), uf: inicial.uf.toUpperCase() }
    : { cidade: "", uf: "", cep: "", numero: "", logradouro: "", bairro: "", complemento: "" });
  const [semNumero, setSemNumero] = useState(inicial?.numero === "S/N");
  const [erros, setErros] = useState<Partial<Record<keyof Endereco, string>>>({});
  const [erroCep, setErroCep] = useState("");
  const [avisoRua, setAvisoRua] = useState("");
  const [cidades, setCidades] = useState<Municipio[]>([]);
  const [ruas, setRuas] = useState<ViaCep[]>([]);
  const buscaCidade = useRef(0);
  const buscaRua = useRef<AbortController | null>(null);
  const buscaCep = useRef<AbortController | null>(null);
  const logradouro = useRef<HTMLInputElement>(null);
  const numero = useRef<HTMLInputElement>(null);
  const cep = useRef<HTMLInputElement>(null);
  const bloco = useRef<HTMLFieldSetElement>(null);

  useEffect(() => () => {
    buscaCidade.current++;
    buscaRua.current?.abort();
    buscaCep.current?.abort();
  }, []);

  function atualizar(campos: Partial<Endereco>) {
    setEndereco(atual => ({ ...atual, ...campos }));
    setErros(atual => {
      const proximos = { ...atual };
      for (const chave of Object.keys(campos) as (keyof Endereco)[]) delete proximos[chave];
      return proximos;
    });
    onCamposChange?.(campos);
    onChange?.();
  }

  function fecharCidades() {
    buscaCidade.current++;
    setCidades([]);
  }

  function fecharRuas() {
    buscaRua.current?.abort();
    setRuas([]);
  }

  function cancelarCep() {
    if (!buscaCep.current) return;
    buscaCep.current.abort();
    buscaCep.current = null;
    cep.current?.setCustomValidity("");
  }

  function quantidade(total: number) {
    anunciar(total ? `${total} sugestões. Use as setas para navegar.` : "Nenhuma sugestão encontrada.");
  }

  async function consultarCidades(texto: string) {
    fecharCidades();
    if (!texto.trim()) return;
    const versao = buscaCidade.current;
    try {
      const opcoes = await buscarCidades(texto);
      if (versao !== buscaCidade.current) return;
      setCidades(opcoes);
      quantidade(opcoes.length);
    } catch {
      if (versao === buscaCidade.current) anunciar(falha);
    }
  }

  function consultarRuas(texto: string) {
    fecharRuas();
    setAvisoRua("");
    if (texto.trim().length < 3) return;
    if (!endereco.uf || endereco.cidade.trim().length < 3) {
      const aviso = "Informe a cidade e a UF primeiro";
      setAvisoRua(aviso);
      anunciar(aviso);
      return;
    }
    const controller = new AbortController();
    buscaRua.current = controller;
    const timer = window.setTimeout(async () => {
      try {
        const opcoes = await buscarRuas(endereco.uf, endereco.cidade, texto, controller.signal);
        if (controller.signal.aborted) return;
        setRuas(opcoes);
        quantidade(opcoes.length);
      } catch {
        if (!controller.signal.aborted) anunciar(falha);
      }
    }, 300);
    controller.signal.addEventListener("abort", () => window.clearTimeout(timer), { once: true });
  }

  function preencher(item: ViaCep, porCep = false) {
    const campos = {
      cep: formatarCep(item.cep), logradouro: item.logradouro, bairro: item.bairro,
      cidade: item.localidade, uf: item.uf,
      ...(porCep && item.complemento && !endereco.complemento ? { complemento: item.complemento } : {}),
    };
    if (porCep) {
      // CEPs gerais podem retornar apenas município e UF.
      if (!campos.logradouro) campos.logradouro = endereco.logradouro;
      if (!campos.bairro) campos.bairro = endereco.bairro;
    }
    atualizar(campos);
    anunciar(`Endereço preenchido: ${formatarResumoEndereco({ ...endereco, ...campos })}`);
  }

  async function consultarCep(texto: string) {
    cancelarCep();
    cep.current?.setCustomValidity("");
    setErroCep("");
    fecharRuas();
    fecharCidades();
    const valor = formatarCep(texto);
    atualizar({ cep: valor });
    if (valor.length !== 9) return;
    const controller = new AbortController();
    buscaCep.current = controller;
    cep.current?.setCustomValidity("Aguarde a consulta do CEP.");
    try {
      const item = await buscarCep(valor.replace("-", ""), controller.signal);
      if (controller.signal.aborted) return;
      cep.current?.setCustomValidity("");
      if ("erro" in item) {
        const mensagem = "CEP não encontrado";
        cep.current?.setCustomValidity(mensagem);
        setErroCep(mensagem);
        anunciar(mensagem);
      } else {
        preencher(item, true);
      }
    } catch {
      if (!controller.signal.aborted) {
        cep.current?.setCustomValidity("");
        anunciar(falha);
      }
    } finally {
      if (buscaCep.current === controller) buscaCep.current = null;
    }
  }

  function confirmarEndereco() {
    const form = bloco.current?.form;
    if (!form) return;
    if (buscaCep.current) {
      anunciar("Aguarde a consulta do CEP.");
      cep.current?.focus();
      return;
    }
    const valor = lerEndereco(new FormData(form), prefix);
    const invalidos: Partial<Record<keyof Endereco, string>> = {};
    for (const key of ["cidade", "uf", "logradouro", "numero", "cep", "bairro", "complemento"] as const) {
      const invalido = campoEnderecoInvalido(valor, key);
      if (invalido) invalidos[key] = valor[key] ? `Confira o campo ${invalido.label}.` : `Preencha o campo ${invalido.label}.`;
    }
    if (erroCep) invalidos.cep = erroCep;
    setErros(invalidos);
    const primeiro = Object.keys(invalidos)[0] as keyof Endereco | undefined;
    if (primeiro) {
      anunciar(Object.values(invalidos).join(" "));
      document.getElementById(id(primeiro))?.focus();
      return;
    }
    fecharRuas();
    fecharCidades();
    confirmar?.onConfirmar(valor);
  }

  function atributos(key: keyof Endereco, ajuda?: string) {
    const erro = erros[key] || (key === "cep" && erroCep) || errosExternos?.[key];
    return {
      id: id(key), name: nome(key), className: campo,
      "aria-invalid": erro ? true : undefined,
      "aria-describedby": [ajuda, erro && `${id(key)}-erro`].filter(Boolean).join(" ") || undefined,
    };
  }

  function grupo(key: keyof Endereco, rotulo: string, controle: ReactNode) {
    const erro = erros[key] || (key === "cep" && erroCep) || errosExternos?.[key];
    return <div className="grid min-w-0 content-start gap-1">
      <label id={`${id(key)}-rotulo`} htmlFor={id(key)} className="text-sm font-medium">{rotulo}</label>
      {controle}
      {erro && <p id={`${id(key)}-erro`} className="text-sm text-red-700">{erro}</p>}
    </div>;
  }

  return <fieldset ref={bloco} disabled={disabled} className="grid min-w-0 gap-3 rounded-lg border border-slate-200 p-3">
    <legend className="px-1 text-sm font-semibold">{titulo}</legend>
    <div className="grid gap-3 min-[720px]:grid-cols-[2fr_1fr]">
      {grupo("cidade", "Cidade", <ComboboxEndereco {...atributos("cidade")} required maxLength={limites?.cidade ?? 128}
        value={endereco.cidade} opcoes={cidades} fechar={fecharCidades}
        apresentar={item => `${item["municipio-nome"]}/${item["UF-sigla"]}`}
        onChange={event => {
          cancelarCep();
          fecharRuas();
          atualizar({ cidade: event.target.value });
          void consultarCidades(event.target.value);
        }}
        selecionar={item => {
          setAvisoRua("");
          atualizar({ cidade: item["municipio-nome"], uf: item["UF-sigla"] });
          logradouro.current?.focus();
        }} />)}
      {grupo("uf", "UF", <select {...atributos("uf")} autoComplete="address-level1" required value={endereco.uf}
        onChange={event => {
          cancelarCep();
          fecharRuas();
          setAvisoRua("");
          atualizar({ uf: event.target.value });
        }}>
        <option value="">Selecione</option>
        {ufsBrasil.map(uf => <option key={uf}>{uf}</option>)}
      </select>)}
    </div>
    {grupo("logradouro", "Logradouro", <>
      <ComboboxEndereco {...atributos("logradouro", `${id("logradouro")}-ajuda`)} inputRef={logradouro} required maxLength={limites?.logradouro ?? 128}
        value={endereco.logradouro} placeholder="Ex.: Rua das Flores" opcoes={ruas} fechar={fecharRuas}
        apresentar={item => <>
          <strong className="block">{item.logradouro}</strong>
          <span className="text-slate-600">{[item.bairro, `${item.localidade}/${item.uf}`, `CEP ${item.cep}`].filter(Boolean).join(" · ")}</span>
        </>}
        onChange={event => {
          cancelarCep();
          atualizar({ logradouro: event.target.value });
          consultarRuas(event.target.value);
        }}
        selecionar={item => {
          cep.current?.setCustomValidity("");
          setErroCep("");
          preencher(item);
          (semNumero ? cep : numero).current?.focus();
        }} />
      <p id={`${id("logradouro")}-ajuda`} className="text-xs text-slate-600">{avisoRua ? `${avisoRua}. ` : ""}{ajudaRua}</p>
    </>)}
    <div className="grid gap-3 min-[720px]:grid-cols-2">
      {grupo("numero", "Número", <>
        <input {...atributos("numero")} ref={numero} maxLength={limites?.numero ?? 20} placeholder="Ex.: 152"
          required={!semNumero} disabled={semNumero} value={semNumero ? "" : endereco.numero}
          onChange={event => atualizar({ numero: event.target.value })} />
        {semNumero && <input type="hidden" name={nome("numero")} value="S/N" />}
        <label htmlFor={`${id("numero")}-sem`} className="flex min-h-6 w-fit items-center gap-2 text-sm">
          <input id={`${id("numero")}-sem`} type="checkbox" className="size-6 accent-[#046A52]" checked={semNumero}
            onChange={event => {
              setSemNumero(event.target.checked);
              atualizar({ numero: event.target.checked ? "S/N" : "" });
            }} />
          Sem número
        </label>
      </>)}
      {grupo("cep", "CEP", <>
        <input {...atributos("cep")} ref={cep} inputMode="numeric" autoComplete="postal-code" maxLength={9}
          pattern="[0-9]{5}-?[0-9]{3}" required placeholder="Ex.: 60000-000" value={endereco.cep}
          onChange={event => void consultarCep(event.target.value)} />
        <a className="inline-flex min-h-6 w-fit min-w-6 items-center text-xs text-[#176457] underline"
          href="https://buscacepinter.correios.com.br/app/endereco/index.php" target="_blank" rel="noopener">
          Não sei meu CEP <span className="sr-only">(abre em nova aba)</span>
        </a>
      </>)}
    </div>
    <div className="grid gap-3 min-[720px]:grid-cols-2">
      {grupo("bairro", "Bairro", <input {...atributos("bairro")} autoComplete="address-level3" maxLength={limites?.bairro ?? 128}
        required value={endereco.bairro} placeholder="Ex.: Centro"
        onChange={event => { cancelarCep(); atualizar({ bairro: event.target.value }); }} />)}
      {grupo("complemento", "Complemento (opcional)", <input {...atributos("complemento")} autoComplete="address-line2" maxLength={limites?.complemento ?? 128}
        value={endereco.complemento} placeholder="Ex.: Bloco B"
        onChange={event => { cancelarCep(); atualizar({ complemento: event.target.value }); }} />)}
    </div>
    {confirmar && <button type="button" onClick={confirmarEndereco}
      className="min-h-11 w-fit cursor-pointer rounded-md px-3 py-2 text-left text-sm font-semibold text-[#046A52] hover:bg-[#e2f1ed]">
      {confirmar.rotulo}
    </button>}
  </fieldset>;
}
