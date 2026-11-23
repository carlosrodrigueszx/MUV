import type { AccountProfiles, AdminDetail, AdminItem, Page, Region } from "./types";

async function errorMessage(response: Response) {
  const body = await response.json().catch(() => null) as { detail?: string; message?: string } | null;
  return body?.detail ?? body?.message ?? "Não foi possível concluir a operação.";
}

async function request<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { cache: "no-store", ...init });
  if (response.status === 401) throw new Error("SESSION_REQUIRED");
  if (response.status === 403) throw new Error("Você não possui permissão para acessar esta área.");
  if (!response.ok) throw new Error(await errorMessage(response));
  return await response.json() as T;
}

async function mutable<T>(url: string, method: "POST" | "PUT", body: object): Promise<T> {
  const csrf = await request<{ headerName: string; token: string }>("/api/auth/csrf");
  return request<T>(url, {
    method,
    headers: { "Content-Type": "application/json", [csrf.headerName]: csrf.token },
    body: JSON.stringify(body),
  });
}

export function getProfiles() { return request<AccountProfiles>("/api/conta/perfis"); }
export function requestAuthorization(body: object) {
  return mutable<AccountProfiles>("/api/conta/prestador/solicitacoes", "POST", body);
}
export function updateRegions(regioes: Region[]) {
  return mutable<AccountProfiles>("/api/conta/prestador/regioes", "PUT", { regioes });
}
export function getAdminList(filters: { termo: string; modalidade: string; situacao: string }) {
  const query = new URLSearchParams({ ...filters, pagina: "0", tamanho: "50" });
  return request<Page<AdminItem>>(`/api/admin/autorizacoes?${query}`);
}
export function getAdminDetail(id: number) { return request<AdminDetail>(`/api/admin/autorizacoes/${id}`); }
export function decideAuthorization(id: number, decisao: "APROVADO" | "REJEITADO", justificativa: string) {
  return mutable<AdminDetail>(`/api/admin/autorizacoes/${id}/decisao`, "POST", { decisao, justificativa });
}

