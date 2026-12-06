import type { ReactNode } from "react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { ProviderLayout } from "../../components/layout/ProviderLayout";
import type { Session } from "../auth/api";
import { autonomousPortal, hasPortal, type ProfessionalPortal } from "../auth/portals";
import { useSession } from "../auth/session";

export function PortalOperacional({ portal, titulo, item, children }: {
  portal: ProfessionalPortal;
  titulo: string;
  item: string;
  children: (conta: Session) => ReactNode;
}) {
  const { session, check } = useSession();
  const location = useLocation();
  if (session.status === "anonymous" || session.status === "expired") {
    return <Navigate to="/entrar" replace />;
  }
  if (session.status !== "authenticated") return session.status === "unavailable" ? <main className="space-y-3 p-6">
    <p role="alert">Não foi possível verificar sua sessão.</p>
    <button type="button" onClick={() => void check()} className="min-h-11 rounded-lg border px-3">Tentar novamente</button>
  </main> : <main className="p-6"><p role="status">Verificando sessão…</p></main>;

  const conta = session.account;
  if (!hasPortal(conta, portal)) {
    if (portal === "/prestador" && location.pathname === "/prestador") {
      if (hasPortal(conta, autonomousPortal)) return <Navigate to={autonomousPortal + location.hash} replace />;
      if (hasPortal(conta, "/motorista")) return <Navigate to="/motorista" replace />;
    }
    if (portal === "/motorista" && location.pathname === "/motorista" && hasPortal(conta, autonomousPortal)) {
      return <Navigate to={location.hash === "#fretes-designados" ? autonomousPortal + "/fretes" : autonomousPortal + location.hash} replace />;
    }
    return <main className="space-y-3 p-6">
      <h1 className="text-2xl font-bold">Acesso negado</h1>
      <p role="alert">Esta conta não tem acesso a este portal.</p>
      <Link to="/conta" className="inline-flex min-h-11 items-center text-[#17695b] underline">Minha conta</Link>
    </main>;
  }

  return <ProviderLayout pageTitle={titulo} activeNavKey={item} activePortal={portal}
    currentSession={conta} organizationName={conta.nome} isOnline={null}>
    {children(conta)}
  </ProviderLayout>;
}
