import { type ProfessionalPortal } from "../auth/portals";
import type { Session } from "../auth/api";

export type FreteDoPortal = {
  freteId: number;
  departure: string;
  origin: string;
  destination: string;
};

export type ResumoDoPortal = {
  completed: number;
  active: number;
  amount: number | null;
  rating: number | null;
  chart: { month: string; completed: number }[];
  upcoming: Omit<FreteDoPortal, "freteId">[];
  fretesAcompanhaveis: FreteDoPortal[];
  fretesAguardandoDesignacao: FreteDoPortal[];
};

export function resumoDisponivel(portal: ProfessionalPortal, conta: Session) {
  // O backend agrega pelo prestador quando a conta também é autônoma.
  return portal !== "/motorista" || !conta.prestador || conta.empresa;
}

export class ErroConsultaPortal extends Error {
  readonly status: number;

  constructor(status: number) {
    super("Não foi possível consultar os fretes deste portal.");
    this.status = status;
  }
}

export async function consultarResumoPortal(portal: ProfessionalPortal, signal: AbortSignal) {
  const contexto = portal === "/prestador" ? "PRESTADOR" : "MOTORISTA";
  const response = await fetch(`/api/auth/visao-geral?portal=${contexto}`, {
    signal, cache: "no-store",
  });
  if (!response.ok) throw new ErroConsultaPortal(response.status);
  return response.json() as Promise<ResumoDoPortal>;
}
