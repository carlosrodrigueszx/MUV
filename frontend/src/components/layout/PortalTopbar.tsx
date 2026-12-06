import { Link } from "react-router-dom";
import { LuBell, LuChevronRight, LuClipboardList } from "react-icons/lu";
import { AccountMenu } from "../../features/auth/AccountMenu";
import type { Session } from "../../features/auth/api";
import type { ProviderNavItem } from "./providerNav";

interface PortalTopbarProps {
  areaHome: string;
  areaLabel: string;
  pageTitle: string;
  parentSection?: ProviderNavItem;
  currentPath?: string;
  compactDriverBreadcrumb: boolean;
  isOnline: boolean | null;
  onOnlineChange?: (online: boolean) => void;
  onlinePending?: boolean;
  inAdminPortal: boolean;
  inDriverPortal: boolean;
  requestPath?: string;
  requestCount: number;
  session?: Session | null;
  avatarUrl?: string | null;
}

const breadcrumbLink = "cursor-pointer rounded-sm hover:text-[#17695b] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2";

export function PortalTopbar({
  areaHome, areaLabel, pageTitle, parentSection, currentPath, compactDriverBreadcrumb,
  isOnline, onOnlineChange, onlinePending, inAdminPortal, inDriverPortal, requestPath, requestCount,
  session, avatarUrl,
}: PortalTopbarProps) {
  return (
    <header className={`flex min-h-20 shrink-0 flex-wrap items-center justify-between gap-3 bg-white px-4 py-4 sm:px-6 md:h-20 md:px-9 md:py-0 ${compactDriverBreadcrumb ? "max-sm:gap-x-1" : ""}`}>
      <nav aria-label="Navegação estrutural" className={`flex flex-wrap items-center gap-2.5 text-[13px] leading-[19px] ${compactDriverBreadcrumb ? "max-sm:flex-nowrap max-sm:whitespace-nowrap" : ""}`}>
        <Link to={areaHome} className={`text-[#637479] ${breadcrumbLink}`}>
          {areaLabel}
        </Link>
        <LuChevronRight aria-hidden="true" size={14} className="shrink-0 text-[#637479]" />
        {parentSection?.to && (
          <>
            <Link to={parentSection.to} className={`text-[#637479] ${breadcrumbLink}`}>
              {parentSection.key === "requests" ? "Solicitações abertas" : parentSection.label}
            </Link>
            <LuChevronRight aria-hidden="true" size={14} className="shrink-0 text-[#637479]" />
          </>
        )}
        {currentPath
          ? <Link to={currentPath} aria-current="page" className={`font-semibold text-[#1d2d32] ${breadcrumbLink}`}>{pageTitle}</Link>
          : <span aria-current="page" className="font-semibold text-[#1d2d32]">{pageTitle}</span>}
      </nav>

      <div className="flex items-center gap-[18px]">
        {isOnline !== null && <button
          type="button"
          role="switch"
          aria-checked={isOnline}
          aria-label="Disponibilidade para solicita??es"
          disabled={onlinePending}
          onClick={() => onOnlineChange?.(!isOnline)}
          className="flex items-center gap-2 disabled:opacity-60"
        >
          <span
            className={`flex h-[21px] w-9 items-center rounded-full p-[3px] transition-colors ${
              isOnline ? "justify-end bg-[#17695b]" : "justify-start bg-[#c5d0d2]"
            }`}
          >
            <span className="h-[15px] w-[15px] rounded-full bg-white" />
          </span>
          <span
            className={`text-[12px] leading-[17px] font-semibold ${
              isOnline ? "text-[#17695b]" : "text-[#637479]"
            }`}
          >
            {isOnline ? "Você está online" : "Você está offline"}
          </span>
        </button>}
        {!inAdminPortal && <span className="h-[22px] w-px bg-[#dfe6e7]" />}
        {requestPath && (
          <Link to={requestPath} aria-label={`Solicitações pendentes: ${requestCount}`}
            className="relative grid size-9 place-items-center rounded-lg hover:bg-[#f5f7f8]">
            <LuClipboardList size={20} aria-hidden />
            {requestCount > 0 && <span className="absolute right-0 top-0 rounded-full bg-[#17695b] px-1 text-[10px] text-white">{requestCount}</span>}
          </Link>
        )}
        {!inAdminPortal && <Link to={inDriverPortal ? "/motorista/notificacoes" : "/prestador/notificacoes"}
          aria-label="Notificações" className="grid size-9 place-items-center rounded-lg hover:bg-[#f5f7f8]">
          <LuBell aria-hidden="true" size={20} />
        </Link>}
        <AccountMenu session={session} avatarUrl={avatarUrl} />
      </div>
    </header>
  );
}
