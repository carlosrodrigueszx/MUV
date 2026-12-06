import { usePortalHome } from "../../auth/session";
import { AccountMenu } from "../../auth/AccountMenu";
import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import bellIcon from "../../../assets/figma/bell.svg";
import routeIcon from "../../../assets/figma/route.svg";
import { getSession, readRecentSession, type Session } from "../../auth/api";

export function AccountNavbar({ currentSession, fixed = true, showDriverSignup = false }: {
  currentSession?: Session;
  fixed?: boolean;
  showDriverSignup?: boolean;
}) {
  const { pathname, search } = useLocation();
  const [loadedSession, setLoadedSession] = useState<Session | null | undefined>(readRecentSession);
  const session = currentSession ?? loadedSession;
  const portalHome = usePortalHome();
  const notificationsPath = pathname.startsWith("/prestador/")
    ? "/prestador/notificacoes"
    : pathname.startsWith("/motorista/") || session?.motorista
      ? "/motorista/notificacoes"
      : session?.passageiro ? "/cliente/notificacoes" : "/prestador/notificacoes";
  const prestador = /^\/prestador(?:\/|$)/.test(pathname);
  const motorista = /^\/motorista(?:\/|$)/.test(pathname);
  const menuCliente = !prestador && !motorista;
  const links = [
    { label: "Planejar frete", to: "/cliente/planejar-viagem" },
    { label: "Propostas", to: "/cliente/historico?propostas=ativas" },
    { label: "Meus fretes", to: prestador ? "/prestador/historico" : motorista ? "/cliente/historico" : "/cliente/fretes" },
    ...(menuCliente
      ? [{ label: "Histórico", to: "/cliente/historico" }]
      : []),
  ];
  const propostasAtivas = pathname === "/cliente/historico" && new URLSearchParams(search).get("propostas") === "ativas";
  useEffect(() => {
    if (currentSession) return;
    const controller = new AbortController();
    getSession(controller.signal).then(account => {
      if (!controller.signal.aborted) setLoadedSession(account);
    }).catch(() => {
      if (!controller.signal.aborted) setLoadedSession(null);
    });
    return () => controller.abort();
  }, [currentSession]);

  return <>
    <header className={`border-b border-slate-200 bg-white ${fixed ? "fixed inset-x-0 top-0 z-50" : "relative z-20"}`}>
      <nav aria-label="Menu principal" className="mx-auto grid max-w-[1440px] grid-cols-[1fr_auto] items-center gap-x-4 px-4 sm:px-8 lg:min-h-20 lg:grid-cols-[1fr_auto_1fr] lg:px-12">
        <Link to={portalHome} aria-label="Início do MUV" className="flex w-fit cursor-pointer items-center gap-2.5 py-4 font-bold text-[#005447]">
          <span className="grid size-8 place-items-center rounded-[10px] bg-[#007464]"><img src={routeIcon} alt="" width={20} height={20} /></span>
          <span className="text-[25px] leading-none tracking-tight">MUV</span>
        </Link>
        <div className={`col-span-2 row-start-2 flex flex-wrap items-stretch justify-center font-medium text-[#5c717a] sm:gap-x-9 lg:col-span-1 lg:col-start-2 lg:row-start-1 lg:min-h-20 ${menuCliente ? "gap-x-2 text-xs min-[375px]:gap-x-3 min-[375px]:text-sm" : "gap-x-6 text-sm"}`}>
          {links.map(({ to, label }) => {
            const active = label === "Propostas"
              ? propostasAtivas
              : label === "Meus fretes" && menuCliente
                ? !propostasAtivas && (pathname === "/cliente/fretes" || pathname.startsWith("/cliente/fretes/"))
                : pathname === to && !propostasAtivas;
            return <Link key={to} to={to} aria-current={active ? "page" : undefined}
              className={`inline-flex cursor-pointer items-center border-b-2 py-3 hover:text-[#005d50] ${active
                ? "border-[#007464] font-semibold text-[#005d50]"
                : "border-transparent"}`}>{label}</Link>;
          })}
        </div>
        <div className="col-start-2 row-start-1 flex items-center justify-self-end gap-3 sm:gap-5 lg:col-start-3">
          {session?.podeAtivarAutonomo && (pathname !== "/conta" || showDriverSignup) && (
            <Link to="/conta#seja-motorista"
              className="cursor-pointer whitespace-nowrap text-xs font-medium text-[#5c717a] hover:text-[#005d50]">
              Seja motorista
            </Link>
          )}
          <span className="h-6 w-px bg-[#dfe6e7]" aria-hidden="true" />
          <Link to={notificationsPath} aria-label="Notificações" className="grid size-9 cursor-pointer place-items-center rounded-lg hover:bg-[#f5f7f8]">
            <img src={bellIcon} alt="" width={20} height={20} />
          </Link>
          <AccountMenu session={session} showProfessionalPortal />
        </div>
      </nav>
    </header>
  </>;
}
