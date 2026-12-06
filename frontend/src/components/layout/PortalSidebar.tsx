import { Link } from "react-router-dom";
import { LuHeadset, LuRoute } from "react-icons/lu";
import { Avatar } from "../ui/Avatar";
import type { ProviderNavItem } from "./providerNav";

interface PortalSidebarProps {
  portalHome: string;
  displayPortalLabel: string;
  items: ProviderNavItem[];
  activeNavKey: string;
  activeAnchor: boolean;
  badges: Record<string, number>;
  accountName?: string;
  organizationName: string;
  avatarUrl?: string | null;
  inDriverPortal: boolean;
  organizationVerified: boolean;
  profileLabel?: string;
  supportHref: string;
  showPassengerPortal?: boolean;
  passengerPortalHref: string;
}

export function PortalSidebar({
  portalHome, displayPortalLabel, items, activeNavKey, activeAnchor, badges,
  accountName, organizationName, avatarUrl, inDriverPortal, organizationVerified,
  profileLabel, supportHref, showPassengerPortal, passengerPortalHref,
}: PortalSidebarProps) {
  return (
    <aside className="flex w-full shrink-0 flex-col gap-4 overflow-hidden border-b border-[#dfe6e7] bg-white px-4 py-4 md:sticky md:top-0 md:h-screen md:w-[232px] md:gap-[30px] md:overflow-y-auto md:border-r md:border-b-0 md:pt-7 md:pr-5 md:pb-6 md:pl-5">
      <Link to={portalHome} aria-label="Início do portal MUV" className="flex items-center gap-[9px]">
        <span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#17695b] text-white">
          <LuRoute aria-hidden="true" size={20} />
        </span>
        <span className="text-[25px] leading-[30px] font-bold tracking-[-0.01em] text-[#104e43]">
          MUV
        </span>
      </Link>

      <span className="hidden w-fit rounded-full bg-[#eff3f4] px-2.5 py-[5px] text-[11px] leading-4 font-semibold text-[#637479] md:inline-flex">
        {displayPortalLabel}
      </span>

      <nav aria-label={displayPortalLabel} className="flex gap-[7px] overflow-x-auto pb-1 md:flex-col md:overflow-visible md:pb-0">
        {items.map(({ key, label, to, icon: Icon }) => {
          if (!to) {
            return (
              <span key={key} aria-disabled="true"
                className="flex min-h-[46px] shrink-0 items-center gap-3 rounded-[10px] px-[13px] py-2 text-[13px] text-slate-500">
                <Icon size={19} className="shrink-0" aria-hidden="true" />
                <span>{label}<small className="block">Em breve</small></span>
              </span>
            );
          }
          const active = key === activeNavKey;
          const badge = badges[key];
          return (
            <Link
              key={key}
              to={to}
              aria-current={active ? (activeAnchor ? "location" : "page") : undefined}
              className={`flex h-[46px] shrink-0 items-center gap-3 rounded-[10px] px-[13px] text-[13px] leading-[19px] font-medium transition-colors ${
                active
                  ? "bg-[#e5f2ee] text-[#17695b]"
                  : "text-[#637479] hover:bg-[#f5f7f8]"
              }`}
            >
              <Icon aria-hidden="true" size={19} className="shrink-0" />
              <span>{label}</span>
              {badge ? (
                <span className="flex h-[19px] min-w-[19px] items-center justify-center rounded-[6px] bg-[#17695b] px-1.5 text-[10px] leading-[15px] text-white">
                  {badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </nav>

      <div className="hidden flex-col gap-2.5 rounded-xl bg-[#f5f7f8] p-[15px] md:flex">
        <LuHeadset aria-hidden="true" size={20} className="text-[#17695b]" />
        <p className="text-[13px] leading-[19px] font-semibold text-[#1d2d32]">
          Conte com a gente
        </p>
        <p className="text-[11px] leading-4 text-[#637479]">
          Suporte humano para você seguir tranquilo.
        </p>
        <a
          href={supportHref}
          className="text-[12px] leading-[17px] font-semibold text-[#17695b] hover:underline"
        >
          Falar com o suporte ↗
        </a>
      </div>

      <div className="hidden flex-col gap-3.5 md:flex">
        <div className="h-px bg-[#dfe6e7]" />
        <div className="flex items-center gap-2.5">
          <Avatar src={avatarUrl} name={accountName || organizationName} size={36} />
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="truncate text-[12px] leading-[17px] font-semibold text-[#1d2d32]">
              {organizationName || accountName}
            </span>
            <span className="text-[11px] leading-4 text-[#637479]">
              {inDriverPortal ? "Motorista" : profileLabel ?? (organizationVerified ? "Empresa · Verificada" : "Empresa")}
            </span>
          </div>
        </div>
        {showPassengerPortal && (
          <Link to={passengerPortalHref} className="text-[11px] leading-4 text-[#637479] hover:underline">
            Ir para o portal do passageiro ↗
          </Link>
        )}
      </div>
    </aside>
  );
}
