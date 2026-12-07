import type { ReactNode } from "react";
import { LuCalendarClock, LuHistory, LuLayoutDashboard, LuShieldCheck, LuUsers } from "react-icons/lu";
import { ProviderLayout } from "../../components/layout/ProviderLayout";
import type { Session } from "../auth/api";

const navigation = [
  { key: "overview", label: "Visão geral", to: "/admin", icon: LuLayoutDashboard },
  { key: "users", label: "Usuários", to: "/admin/usuarios", icon: LuUsers },
  { key: "authorizations", label: "Autorizações", to: "/admin/prestadores", icon: LuShieldCheck },
  { key: "active", label: "Fretes ativos", to: "/admin/fretes", icon: LuCalendarClock },
  { key: "history", label: "Histórico", to: "/admin/historico", icon: LuHistory },
];

export function AdminLayout({ children, pageTitle, activeNavKey, account }: {
  children: ReactNode;
  pageTitle: string;
  activeNavKey: string;
  account: Session;
}) {
  return <ProviderLayout pageTitle={pageTitle} activeNavKey={activeNavKey} navItems={navigation}
    portalLabel="ADMINISTRAÇÃO" areaLabel="Administração" organizationName="Administração MUV"
    profileLabel="Administrador" isOnline={null} activePortal="/admin/prestadores" currentSession={account}>
    {children}
  </ProviderLayout>;
}
