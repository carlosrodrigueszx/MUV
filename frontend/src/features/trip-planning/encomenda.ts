export interface ContatoEncomenda {
  nome: string;
  telefone: string;
  instrucoes: string;
}

export interface DadosEncomenda {
  quantidade: number;
  descricao: string;
  pesoKg: number;
  alturaCm: number;
  larguraCm: number;
  profundidadeCm: number;
  coleta: ContatoEncomenda;
  entrega: ContatoEncomenda;
}

export const medidasEncomenda = [
  { key: "pesoKg", label: "Peso total (kg)", max: 99999999.99, placeholder: "12,50" },
  { key: "alturaCm", label: "Altura (cm)", max: 99999.99, placeholder: "30" },
  { key: "larguraCm", label: "Largura (cm)", max: 99999.99, placeholder: "40" },
  { key: "profundidadeCm", label: "Profundidade (cm)", max: 99999.99, placeholder: "50" },
] as const;

export const camposObservacao = { coleta: "observacaoColeta", entrega: "observacaoEntrega" } as const;

export function lerEncomenda(data: FormData): DadosEncomenda {
  const value = (name: string) => String(data.get(name) ?? "").trim();
  const contato = (tipo: "coleta" | "entrega") => ({
    nome: value(`${tipo}.nome`), telefone: value(`${tipo}.telefone`), instrucoes: value(camposObservacao[tipo]),
  });
  return {
    quantidade: Number(value("quantidade")), descricao: value("descricao"),
    pesoKg: Number(value("pesoKg")), alturaCm: Number(value("alturaCm")),
    larguraCm: Number(value("larguraCm")), profundidadeCm: Number(value("profundidadeCm")),
    coleta: contato("coleta"), entrega: contato("entrega"),
  };
}

export function campoEncomendaInvalido(dados: DadosEncomenda) {
  if (!dados.descricao || dados.descricao.length > 235) return "descricao";
  if (!Number.isInteger(dados.quantidade) || dados.quantidade < 1 || dados.quantidade > 2147483647) return "quantidade";
  const medida = medidasEncomenda.find(({ key, max }) => {
    const value = dados[key];
    return value < 0.01 || value > max || !/^\d+(\.\d{1,2})?$/.test(String(value));
  });
  if (medida) return medida.key;
  for (const tipo of ["coleta", "entrega"] as const) {
    if (!dados[tipo].nome) return `${tipo}.nome`;
    if (!dados[tipo].telefone) return `${tipo}.telefone`;
  }
}

export function encomendaApi(dados: DadosEncomenda) {
  const { quantidade, descricao, ...campos } = dados;
  return { ...campos, descricaoVolumes: `${quantidade} vol. — ${descricao}` };
}

export function lerHorarioColeta(data: FormData) {
  const dia = data.get("partida");
  const hora = data.get("horaColeta");
  return dia && hora ? `${dia}T${hora}` : "";
}
