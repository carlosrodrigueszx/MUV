import type { ChangeEvent } from "react";

type Formatador = (valor: string) => string;

function grupos(valor: string, tamanhos: number[], separadores: string[]) {
  const digitos = valor.replace(/\D/g, "");
  let inicio = 0;
  return tamanhos.map((tamanho, index) => {
    const parte = digitos.slice(inicio, inicio + tamanho);
    inicio += tamanho;
    return parte ? (separadores[index] ?? "") + parte : "";
  }).join("");
}

export const formatarCpf = (valor: string) => grupos(valor, [3, 3, 3, 2], ["", ".", ".", "-"]);
export const formatarCnpj = (valor: string) => grupos(valor, [2, 3, 3, 4, 2], ["", ".", ".", "/", "-"]);
export const formatarCep = (valor: string) => grupos(valor, [5, 3], ["", "-"]);
export const formatarDigitos = (valor: string) => valor.replace(/\D/g, "");

export function formatarTelefone(valor: string) {
  const digitos = formatarDigitos(valor);
  if (valor.trimStart().startsWith("+")) return "+" + digitos;
  if (digitos.length <= 2 || digitos.length > 11) return digitos;
  return grupos(digitos, [2, digitos.length === 11 ? 5 : 4, 4], ["(", ") ", "-"]);
}

export function aplicarFormato(evento: ChangeEvent<HTMLInputElement>, formatar: Formatador) {
  const campo = evento.currentTarget;
  const antes = campo.value;
  const cursor = campo.selectionStart;
  const depois = formatar(antes);
  if (antes === depois) return;

  campo.value = depois;
  if (cursor === null) return;
  const digitosAntes = formatarDigitos(antes.slice(0, cursor)).length;
  let posicao = 0;
  let digitos = 0;
  while (posicao < depois.length && digitos < digitosAntes) {
    if (/\d/.test(depois[posicao])) digitos++;
    posicao++;
  }
  if (cursor > 0 && depois.startsWith("+")) posicao = Math.max(1, posicao);
  campo.setSelectionRange(posicao, posicao);
}
