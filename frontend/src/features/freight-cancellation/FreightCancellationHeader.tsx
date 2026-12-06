import { useState } from "react";
import { LuMenu, LuX } from "react-icons/lu";
import { Link, NavLink } from "react-router-dom";
import { AccountMenu } from "../auth/AccountMenu";
import { useSession } from "../auth/session";
import bellIcon from "../../assets/figma/bell.svg";
import routeIcon from "../../assets/figma/route.svg";

type HeaderProps = { containerClass: string; portal: "/cliente" | "/prestador" | "/prestador/autonomo"; hideAccountMenu?: boolean };

export function FreightCancellationHeader({ containerClass, portal, hideAccountMenu }: HeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const { session } = useSession();
  const client = portal === "/cliente";
  const home = client ? "/cliente/planejar-viagem" : portal;
  const links = [
    { label: client ? "Planejar frete" : "Visão geral", to: home },
    ...(client ? [{ label: "Propostas", to: "/cliente/historico?propostas=ativas" }] : []),
    { label: client ? "Meus fretes" : "Fretes", to: `${portal}/fretes` },
    { label: "Histórico", to: `${portal}/historico` },
  ];
  return (
    <header className="relative z-10 border-b border-[#dfe6e7] bg-white">
      <div className={`${containerClass} grid h-14 grid-cols-[1fr_auto] items-center gap-3 lg:h-[74px] lg:grid-cols-[1fr_auto_1fr]`}>
        <Link to={home} className="flex w-fit items-center gap-2 text-[#104e43]" aria-label="Página inicial MUV">
          <span className="grid size-8 place-items-center rounded-[9px] bg-[#17695b]">
            <img src={routeIcon} alt="" width={20} height={20} />
          </span>
          <span className="text-2xl font-bold leading-none tracking-tight">MUV</span>
        </Link>

        <nav aria-label="Navegação principal" className="hidden h-full items-center gap-8 text-sm text-[#56696e] lg:flex">
          {links.map(({ label, to }) => (
            <NavLink key={to} to={to} end className={({ isActive }) =>
              `flex h-full items-center border-b-2 font-medium hover:text-[#17695b] ${isActive ? "border-[#17695b] font-semibold" : "border-transparent"}`}>
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="flex items-center justify-end gap-2.5 text-[#56696e] lg:gap-4">
          <Link to={`${portal}/notificacoes`} aria-label="Notificações"
            className="grid size-9 place-items-center rounded-lg hover:bg-[#f4f6f7] lg:size-6">
            <img src={bellIcon} alt="" width={18} height={18} />
          </Link>
          <AccountMenu session={!hideAccountMenu && session.status === "authenticated" ? session.account : undefined}
            currentPortal={home} showProfessionalPortal />
          <button type="button" aria-label={menuOpen ? "Fechar menu" : "Abrir menu"} aria-expanded={menuOpen}
            aria-controls="rf011-mobile-navigation" onClick={() => setMenuOpen(open => !open)}
            className="grid size-9 place-items-center rounded-lg hover:bg-[#f4f6f7] lg:hidden">
            {menuOpen ? <LuX size={20} /> : <LuMenu size={20} />}
          </button>
        </div>
      </div>

      <nav id="rf011-mobile-navigation" aria-label="Navegação principal"
        className={`${containerClass} border-t border-[#dfe6e7] py-2 text-sm text-[#56696e] lg:hidden ${menuOpen ? "" : "hidden"}`}>
        {links.map(({ label, to }) => (
          <NavLink key={to} to={to} end className={({ isActive }) =>
            `block rounded-lg px-2 py-2.5 hover:bg-[#f4f6f7] ${isActive ? "bg-[#edf6f2] font-semibold" : ""}`}>
            {label}
          </NavLink>
        ))}
      </nav>
    </header>
  );
}
