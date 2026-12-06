import { useEffect, useState } from "react";

export type Group = "ativos" | "historico";
export type Page<T> = { itens: T[]; pagina: number; tamanho: number; total: number };
export type Overview = {
  usuarios: number; autorizacoesPendentes: number; fretesAtivos: number; fretesConcluidos: number;
  situacoes: Record<string, number>;
};
export type User = {
  id: number; nome: string; cadastradoEm: string; perfis: string[]; documentoMascarado: string | null;
};
export type UserDetail = { usuario: User; autorizacoes: { modalidade: string; situacao: string }[] };
export type Freight = {
  id: number; modalidade: string; situacao: string; origem: string; destino: string;
  previstoEm: string; contratadoEm: string; referenciaEm: string;
  conclusaoInformadaEm: string | null; origemReferencia: string; referenciaUtc: boolean;
  cliente: string; prestador: string; motorista: string | null; veiculo: string | null; placa: string | null;
};
export type Event = { id: number; tipo: string; autor: string; registradoEmUtc: string; horarioUtc: boolean };
export type FreightDetail = { frete: Freight; registros: Page<Event> };

type Result<T> = { data: T } | { error: string };

export function useAdminQuery<T>(path: string) {
  const [retry, setRetry] = useState(0);
  const key = `${retry}:${path}`;
  const [response, setResponse] = useState<{ key: string; result: Result<T> }>();
  useEffect(() => {
    const controller = new AbortController();
    async function read() {
      try {
        const res = await fetch(`/api/admin/consulta${path}`, { cache: "no-store", signal: controller.signal });
        if (res.status === 401) throw new Error("A sessão expirou. Entre novamente.");
        if (res.status === 403) throw new Error("Você não possui acesso administrativo.");
        if (res.status === 404) throw new Error("Registro indisponível neste módulo.");
        if (res.status === 400) throw new Error("Confira os filtros informados.");
        if (!res.ok) throw new Error("Não foi possível carregar os dados.");
        const data: T = await res.json();
        if (!controller.signal.aborted) setResponse({ key, result: { data } });
      } catch (failure) {
        if (!controller.signal.aborted) {
          setResponse({ key, result: { error: failure instanceof Error && !(failure instanceof TypeError || failure instanceof SyntaxError)
            ? failure.message : "Não foi possível carregar os dados." } });
        }
      }
    }
    void read();
    return () => controller.abort();
  }, [key, path]);
  const result = response?.key === key ? response.result : undefined;
  return { result, refresh: () => setRetry(previous => previous + 1) };
}
