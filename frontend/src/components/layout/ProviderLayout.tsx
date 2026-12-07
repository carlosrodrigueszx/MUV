import { getSession, readRecentSession, type Session } from "../../features/auth/api";
import { useEffect, useState, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { autonomousPortal, portalDestination, portalForAccountPath, portalForPath, professionalPortals, type ProfessionalPortal } from "../../features/auth/portals";
import { PortalSidebar } from "./PortalSidebar";
import { PortalTopbar } from "./PortalTopbar";
import { autonomousNavItems, providerNavItems, driverNavItems, type ProviderNavItem } from "./providerNav";

interface ProviderLayoutProps {
  children: ReactNode;
  /** Texto final do breadcrumb (página atual). */
  pageTitle: string;
  activeNavKey: string;
  organizationName?: string;
  organizationVerified?: boolean;
  profileLabel?: string;
  avatarUrl?: string | null;
  isOnline?: boolean | null;
  onOnlineChange?: (online: boolean) => void;
  onlinePending?: boolean;
  showRequestShortcut?: boolean;
  /** Contadores por `key` do item de navegação (ex.: { requests: 3 }). */
  navBadges?: Record<string, number>;
  navItems?: ProviderNavItem[];
  supportHref?: string;
  passengerPortalHref?: string;
  portalLabel?: string;
  areaLabel?: string;
  currentSession?: Session;
  activePortal?: ProfessionalPortal | "/admin/prestadores";
}

export function ProviderLayout({
  children,
  pageTitle,
  activeNavKey,
  organizationName = "",
  organizationVerified = false,
  profileLabel,
  avatarUrl,
  isOnline = false,
  onOnlineChange,
  onlinePending,
  showRequestShortcut = true,
  navBadges = {},
  navItems,
  supportHref,
  passengerPortalHref = "/cliente/planejar-viagem",
  portalLabel = "PORTAL DO PRESTADOR",
  areaLabel = "Área do prestador",
  currentSession,
  activePortal,
}: ProviderLayoutProps) {
  const { pathname, hash } = useLocation();
  const [loadedSession, setSession] = useState<Session | null | undefined>(readRecentSession);
  const session = currentSession ?? loadedSession;
  const reuseSession = currentSession !== undefined;
  const routePortal = session ? portalForAccountPath(session, pathname) : portalForPath(pathname);
  const preferredPortal = session && !routePortal ? portalDestination(session, pathname) : undefined;
  const preferredProfessional = professionalPortals.find(item => item.path === preferredPortal)?.path;
  const portalHome = activePortal ?? (routePortal === "/cliente/planejar-viagem" ? undefined : routePortal)
    ?? (portalLabel === "PORTAL DO MOTORISTA" ? "/motorista" : preferredProfessional ?? "/prestador");
  const portal = professionalPortals.find(item => item.path === portalHome);
  const companyPortal = portalHome === "/prestador";
  const inDriverPortal = portalHome === "/motorista";
  const inAdminPortal = portalHome === "/admin/prestadores";
  const displayPortalLabel = portal ? portal.label : portalLabel;

  useEffect(() => {
    if (currentSession) return;
    const controller = new AbortController();
    getSession(controller.signal).then(account => {
      if (!controller.signal.aborted) setSession(account);
    }).catch(() => {
      if (!controller.signal.aborted) setSession(null);
    });
    return () => controller.abort();
  }, [currentSession]);

  const providerId = session?.prestador ? session.id : undefined;
  const requestPath = providerId && (companyPortal || portalHome === autonomousPortal)
    ? `${portalHome}/solicitacoes` : undefined;
  const [requestCount, setRequestCount] = useState(0);
  const areaHome = inAdminPortal ? "/admin" : portalHome;
  const portalNav = navItems ?? (portalHome === autonomousPortal ? autonomousNavItems
    : inDriverPortal ? driverNavItems : providerNavItems);
  const section = portalNav.find(item => item.key === activeNavKey);
  const sectionPath = section?.to;
  const parentSection = sectionPath && sectionPath !== areaHome && pathname.startsWith(sectionPath + "/")
    ? section : undefined;
  const anchorNav = inDriverPortal && activeNavKey === "overview"
    ? driverNavItems.find(item => hash && item.to === portalHome + hash)
    : undefined;
  const badges = requestPath && showRequestShortcut ? { ...navBadges, requests: requestCount } : navBadges;
  const compactDriverBreadcrumb = inDriverPortal && activeNavKey === "agenda";


  useEffect(() => {
    if (!requestPath || providerId === undefined) return;
    let request: AbortController | undefined;
    let active = true;
    async function refresh() {
      request?.abort();
      const controller = new AbortController();
      request = controller;
      try {
        const response = await fetch("/api/prestador/solicitacoes", {
          signal: controller.signal, cache: "no-store",
        });
        if (!response.ok) return;
        const rows = await response.json() as Array<{ autorizada: boolean; respondida: boolean }>;
        if (!controller.signal.aborted) setRequestCount(rows.filter(row => row.autorizada && !row.respondida).length);
      } catch {
        // Keep the last count while the connection is unavailable.
      }
    }
    if (reuseSession) queueMicrotask(() => { if (active) void refresh(); });
    else void refresh();
    const timer = window.setInterval(() => { if (!document.hidden) void refresh(); }, 15000);
    window.addEventListener("focus", refresh);
    window.addEventListener("muv:solicitacao-respondida", refresh);
    window.addEventListener("muv:agenda-atualizada", refresh);
    return () => {
      active = false;
      request?.abort();
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
      window.removeEventListener("muv:solicitacao-respondida", refresh);
      window.removeEventListener("muv:agenda-atualizada", refresh);
    };
  }, [providerId, requestPath, pathname, reuseSession]);

  return (
    <div
      className="flex min-h-screen flex-col bg-[#f5f7f8] text-[#1d2d32] antialiased md:flex-row"
      style={{ fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif" }}
    >
      <PortalSidebar
        portalHome={areaHome} displayPortalLabel={displayPortalLabel}
        items={portalNav} activeNavKey={anchorNav?.key ?? activeNavKey} activeAnchor={Boolean(anchorNav)}
        badges={badges} accountName={session?.nome} organizationName={organizationName} avatarUrl={avatarUrl}
        profileLabel={companyPortal && organizationVerified ? "Empresa · Verificada" : portal?.profile ?? profileLabel}
        supportHref={supportHref} showPassengerPortal={session?.passageiro} passengerPortalHref={passengerPortalHref}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <PortalTopbar
          areaHome={areaHome} areaLabel={activeNavKey === "agenda" && inDriverPortal ? "Área do motorista" : portal?.label ?? areaLabel}
          pageTitle={pageTitle} parentSection={parentSection}
          currentPath={sectionPath === pathname && sectionPath !== areaHome ? sectionPath : undefined}
          compactDriverBreadcrumb={compactDriverBreadcrumb}
          isOnline={isOnline} onOnlineChange={onOnlineChange} onlinePending={onlinePending}
          notificationsPath={inAdminPortal ? undefined : `${portalHome}/notificacoes`}
          requestPath={showRequestShortcut ? requestPath : undefined} requestCount={requestCount}
          session={session} avatarUrl={avatarUrl}
        />

        <main className="px-4 pt-6 pb-9 sm:px-6 md:px-9 md:pt-9">{children}</main>
      </div>
    </div>
  );
}
