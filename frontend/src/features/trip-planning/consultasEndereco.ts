export type Municipio = { "municipio-nome": string; "UF-sigla": string };
export type ViaCep = {
  cep: string;
  logradouro: string;
  complemento: string;
  bairro: string;
  localidade: string;
  uf: string;
};

async function consultar<T>(url: string, signal?: AbortSignal): Promise<T> {
  const prazo = AbortSignal.timeout(10_000);
  const resposta = await fetch(url, { signal: signal ? AbortSignal.any([signal, prazo]) : prazo });
  if (!resposta.ok) throw new Error("Falha na consulta de endereço");
  return resposta.json();
}

let municipios: Promise<Municipio[]> | undefined;

export const normalizar = (valor: string) =>
  valor.trim().normalize("NFD").replace(/\p{Diacritic}/gu, "").toLowerCase();

export async function buscarCidades(texto: string) {
  municipios ??= consultar<Municipio[]>(
    "https://servicodados.ibge.gov.br/api/v1/localidades/municipios?view=nivelado",
  ).catch(erro => {
    municipios = undefined;
    throw erro;
  });
  const busca = normalizar(texto);
  return (await municipios).filter(item => normalizar(item["municipio-nome"]).includes(busca)).slice(0, 10);
}

export function buscarCep(cep: string, signal: AbortSignal) {
  return consultar<ViaCep | { erro: true }>(`https://viacep.com.br/ws/${cep}/json/`, signal);
}

export async function buscarRuas(uf: string, cidade: string, rua: string, signal: AbortSignal) {
  cidade = cidade.trim();
  rua = rua.trim();
  if (!uf || cidade.length < 3 || rua.length < 3) return [];
  const caminho = [uf, cidade, rua].map(encodeURIComponent).join("/");
  return (await consultar<ViaCep[]>(`https://viacep.com.br/ws/${caminho}/json/`, signal)).slice(0, 10);
}
