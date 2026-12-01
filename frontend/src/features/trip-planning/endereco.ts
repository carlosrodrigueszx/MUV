export interface Endereco {
  cep: string;
  logradouro: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  uf: string;
}

export const ufsBrasil = [
  "AC", "AL", "AP", "AM", "BA", "CE", "DF", "ES", "GO", "MA", "MT", "MS", "MG", "PA",
  "PB", "PR", "PE", "PI", "RJ", "RN", "RS", "RO", "RR", "SC", "SP", "SE", "TO",
];

export const camposEndereco = [
  { key: "cep", label: "CEP", placeholder: "60000-000", maxLength: 9, pattern: "[0-9]{5}-?[0-9]{3}", width: "col-span-3" },
  { key: "numero", label: "Número", placeholder: "152 ou S/N (sem número)", maxLength: 20, width: "col-span-3" },
  { key: "logradouro", label: "Logradouro", placeholder: "Rua das Flores", maxLength: 128, width: "col-span-6" },
  { key: "complemento", label: "Complemento (opcional)", placeholder: "Bloco B ou portão lateral", maxLength: 128, width: "col-span-6" },
  { key: "bairro", label: "Bairro", placeholder: "Centro", maxLength: 128, width: "col-span-6 sm:col-span-3" },
  { key: "cidade", label: "Cidade", placeholder: "Fortaleza", maxLength: 128, width: "col-span-4 sm:col-span-2" },
  { key: "uf", label: "UF", placeholder: "CE", maxLength: 2, pattern: "[A-Za-z]{2}", width: "col-span-2 sm:col-span-1" },
] as const;

export function lerEndereco(data: FormData, prefix: string): Endereco {
  const value = (key: keyof Endereco) => String(data.get(`${prefix}.${key}`) ?? "").trim();
  return {
    cep: value("cep").replace("-", ""),
    numero: value("numero"),
    logradouro: value("logradouro"),
    complemento: value("complemento"),
    bairro: value("bairro"),
    cidade: value("cidade"),
    uf: value("uf").toUpperCase(),
  };
}

export function campoEnderecoInvalido(endereco: Endereco, chave?: keyof Endereco) {
  return camposEndereco.find(field => {
    if (chave && field.key !== chave) return false;
    const value = endereco[field.key];
    return (field.key !== "complemento" && !value) || value.length > field.maxLength
      || (field.key === "uf" && !ufsBrasil.includes(value.toUpperCase()))
      || ("pattern" in field && !new RegExp(`^${field.pattern}$`).test(value));
  });
}

export function enderecoApi({ cep, numero, logradouro, bairro, cidade, uf }: Endereco) {
  return { cep, numero, logradouro, bairro, cidade, estado: uf };
}

export function formatarEndereco(value: Endereco | string) {
  if (typeof value === "string") return value;
  return [value.logradouro, value.numero, value.complemento, value.bairro,
    `${value.cidade}/${value.uf}`, value.cep].filter(Boolean).join(", ");
}

export function formatarResumoEndereco(endereco?: Endereco | string) {
  if (typeof endereco === "string") return endereco.trim();
  if (!endereco) return "";
  const rua = [endereco.logradouro, endereco.numero].map(value => value.trim()).filter(Boolean).join(", ");
  const cidade = endereco.cidade.trim();
  const bairro = endereco.bairro.trim();
  return [rua, cidade, !rua && bairro].filter(Boolean).join(" · ")
    || [endereco.cep.trim(), endereco.uf.trim()].filter(Boolean).join(" · ");
}
