import type { IconType } from "react-icons";
import {
  LuArchive,
  LuCalendarCheck,
  LuCalendarDays,
  LuCarFront,
  LuInbox,
  LuHistory,
  LuLayoutDashboard,
  LuMap,
  LuPackage,
  LuWallet,
} from "react-icons/lu";

export interface ProviderNavItem {
  key: string;
  label: string;
  to?: string;
  icon: IconType;
}

/**
 * TODO(rotas): caminhos provisórios — alinhar com o Router quando as
 * demais telas do portal do prestador existirem.
 */
export const providerNavItems: ProviderNavItem[] = [
  { key: "overview", label: "Visão geral", to: "/prestador", icon: LuLayoutDashboard },
  { key: "requests", label: "Solicitações", to: "/prestador/solicitacoes", icon: LuInbox },
  { key: "freights", label: "Fretes", to: "/prestador/fretes", icon: LuCalendarDays },
  { key: "vehicles", label: "Veículos", to: "/prestador/veiculos", icon: LuCarFront },
  { key: "drivers", label: "Motoristas", to: "/prestador/motoristas", icon: LuMap },
  { key: "history", label: "Histórico", to: "/prestador/historico", icon: LuWallet },
  { key: "lost-found", label: "Achados e perdidos", to: "/prestador/achados-perdidos", icon: LuArchive },
];

export const driverNavItems: ProviderNavItem[] = [
  { key: "overview", label: "Visão geral", to: "/motorista", icon: LuLayoutDashboard },
  { key: "requests", label: "Solicitações", icon: LuInbox },
  { key: "agenda", label: "Agenda", to: "/motorista/agenda", icon: LuCalendarDays },
  { key: "freights", label: "Fretes designados", to: "/motorista#fretes-designados", icon: LuCalendarCheck },
  { key: "history", label: "Histórico", to: "/motorista/historico", icon: LuHistory },
  { key: "vehicles", label: "Veículos e tarifas", to: "/motorista/veiculos", icon: LuCarFront },
  { key: "packages", label: "Meus pacotes", icon: LuPackage },
  { key: "finance", label: "Financeiro", icon: LuWallet },
  { key: "lost-found", label: "Achados e perdidos", to: "/motorista/achados-perdidos", icon: LuArchive },
];
