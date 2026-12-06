import type { IconType } from "react-icons";
import {
  LuArchive,
  LuCalendarCheck,
  LuCalendarDays,
  LuCarFront,
  LuHistory,
  LuInbox,
  LuLayoutDashboard,
  LuMap,
  LuShieldCheck,
} from "react-icons/lu";
import { autonomousPortal } from "../../features/auth/portals";

export interface ProviderNavItem {
  key: string;
  label: string;
  to?: string;
  icon: IconType;
}

export const providerNavItems: ProviderNavItem[] = [
  { key: "overview", label: "Visão geral", to: "/prestador", icon: LuLayoutDashboard },
  { key: "requests", label: "Solicitações", to: "/prestador/solicitacoes", icon: LuInbox },
  { key: "freights", label: "Fretes", to: "/prestador/fretes", icon: LuCalendarCheck },
  { key: "drivers", label: "Motoristas", to: "/prestador/motoristas", icon: LuMap },
  { key: "vehicles", label: "Veículos", to: "/prestador/veiculos", icon: LuCarFront },
  { key: "authorizations", label: "Autorizações", to: "/conta#meus-perfis", icon: LuShieldCheck },
  { key: "history", label: "Histórico", to: "/prestador/historico", icon: LuHistory },
  { key: "lost-found", label: "Achados e perdidos", to: "/prestador/achados-perdidos", icon: LuArchive },
];

export const autonomousNavItems: ProviderNavItem[] = [
  ...providerNavItems.filter(item => item.key !== "drivers").map(item => ({
    ...item,
    to: item.to?.startsWith("/prestador") && item.key !== "lost-found"
      ? item.to.replace("/prestador", autonomousPortal) : item.to,
  })),
];
autonomousNavItems.splice(2, 0, {
  key: "agenda", label: "Agenda", to: autonomousPortal + "/agenda", icon: LuCalendarDays,
});

export const driverNavItems: ProviderNavItem[] = [
  { key: "overview", label: "Visão geral", to: "/motorista", icon: LuLayoutDashboard },
  { key: "agenda", label: "Agenda", to: "/motorista/agenda", icon: LuCalendarDays },
  { key: "freights", label: "Meus fretes", to: "/motorista/fretes", icon: LuCalendarCheck },
  { key: "lost-found", label: "Achados e perdidos", to: "/motorista/achados-perdidos", icon: LuArchive },
];
