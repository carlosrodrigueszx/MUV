export type AccountProfile = "cliente" | "prestador";
export type FreightModality = "Encomendas" | "Pessoas";
export type FreightHistoryPeriodPreset =
  | "all"
  | "current-month"
  | "last-3-months"
  | "last-6-months"
  | "current-year"
  | "custom";

export type FreightStatus =
  | "Contratado"
  | "Concluído"
  | "Cancelado"
  | "Encerrado sem conclusão"
  | "Proposta enviada";

export interface FreightProposal {
  id: string;
  provider: string;
  amount: string;
  status: "Aceita" | "Enviada" | "Encerrada";
}

export interface FreightTimelineEvent {
  date: string;
  time: string;
  title: string;
  description: string;
}

export interface FreightHistoryRecord {
  id: string;
  modality: FreightModality;
  origin: string;
  destination: string;
  displayDate: string;
  month: string;
  agreedValue: string;
  status: FreightStatus;
  podeDesignar?: boolean;
  podeAcompanharExecucao?: boolean;
  request: {
    openedAt: string;
    requestedBy: string;
    summary: string;
    originAddress: string;
    destinationAddress: string;
    departureDate: string;
    departureTime: string;
    preservedConditions: string;
  };
  assignment: {
    driver: string;
    vehicle: string;
    plate: string;
  } | null;
  proposals: FreightProposal[];
  timeline: FreightTimelineEvent[];
}

export interface FreightHistoryFilters {
  profile: AccountProfile;
  modality: FreightModality | "todas";
  status: FreightStatus | "todas";
  periodPreset: FreightHistoryPeriodPreset;
  periodStart: string;
  periodEnd: string;
}
