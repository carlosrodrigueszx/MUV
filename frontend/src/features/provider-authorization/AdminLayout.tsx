import type { ReactNode } from "react";
import { LuLayoutDashboard, LuShieldCheck } from "react-icons/lu";
import { ProviderLayout } from "../../components/layout/ProviderLayout";
import type { Session } from "../auth/api";

const navigation = [
  { key: "overview", label: "Visão geral", to: "/admin/prestadores", icon: LuLayoutDashboard },
  { key: "authorizations", label: "Autorizações", to: "/admin/prestadores", icon: LuShieldCheck },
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
