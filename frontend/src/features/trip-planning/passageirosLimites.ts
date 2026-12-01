export const MIN_PASSAGEIROS = 1;
export const MAX_PASSAGEIROS = 2147483647;

export function ajustarPassageiros(valor: number, delta: number) {
  return Math.max(MIN_PASSAGEIROS, Math.min(MAX_PASSAGEIROS, Math.trunc(valor) + delta));
}
