import { useId, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { LuMenu, LuX, LuCompass } from "react-icons/lu";
import { errorMessage } from "../../features/auth/api";
import { useSubmission } from "../../features/auth/forms";
import { useSession } from "../../features/auth/session";

export interface NavLink {
  label: string;
  href: string;
}

export function Navbar({ links = [], showAuthButtons = true }: { links?: NavLink[]; showAuthButtons?: boolean }) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [error, setError] = useState("");
  const menuId = useId();
  const toggle = useRef<HTMLButtonElement>(null);
  const closeMenu = () => setMobileMenuOpen(false);
  const { session, check, logout } = useSession();
  const { busy, run } = useSubmission();
  const navigate = useNavigate();

  function signOut() {
    void run(async () => {
      setError("");
      try {
        await logout();
        if (mobileMenuOpen) toggle.current?.focus();
        closeMenu();
        navigate("/", { replace: true });
      } catch (failure) {
        setError(errorMessage(failure));
      }
    });
  }

  function actions(mobile: boolean) {
    if (!showAuthButtons) return null;
    const secondary = mobile ? "text-center text-sm font-semibold text-slate-800 py-2"
      : "text-[13px] font-semibold text-slate-700 hover:text-[#1A5344] transition-colors";
    const primary = "bg-[#1A5344] hover:bg-[#144236] text-white font-semibold px-4 py-2 rounded-lg transition-colors shadow-xs disabled:opacity-60 "
      + (mobile ? "text-center text-sm py-2.5" : "text-[13px]");
    if (session.status === "checking") return <span role="status" className={secondary}>Verificando sessão…</span>;
    if (session.status === "unavailable") return <button type="button" className={secondary} disabled={busy}
      onClick={() => void run(async () => { await check(); })}>
      {busy ? "Verificando sessão…" : "Não foi possível verificar a sessão. Tentar novamente"}
    </button>;
    if (session.status === "authenticated") return <>
      <Link to="/conta" className={secondary} onClick={closeMenu}>Meu perfil</Link>
      <button type="button" onClick={signOut} className={primary} disabled={busy}>
        {busy ? "Saindo…" : "Sair"}
      </button>
    </>;
    return <>
      <Link to="/entrar" className={secondary} onClick={closeMenu}>Entrar</Link>
      <Link to="/cadastro" className={primary} onClick={closeMenu}>Criar conta</Link>
    </>;
  }

  return (
    <header className="fixed top-0 left-0 right-0 z-50 bg-white/95 backdrop-blur-md border-b border-slate-100 py-4"
      onKeyDown={event => {
        if (event.key === "Escape" && mobileMenuOpen) {
          closeMenu();
          toggle.current?.focus();
        }
      }}>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2.5 group" onClick={closeMenu}>
          <span className="w-8 h-8 rounded-lg bg-[#1A5344] text-white flex items-center justify-center shadow-xs">
            <LuCompass aria-hidden="true" size={18} strokeWidth={2.2} />
          </span>
          <span className="text-lg font-extrabold tracking-tight text-slate-900">MUV</span>
        </Link>
        <nav aria-label="Navegação principal" className="hidden md:flex items-center gap-8 text-[13px] font-medium text-slate-600">
          {links.map(link => <a key={link.href} href={link.href}
            className="hover:text-[#1A5344] transition-colors">{link.label}</a>)}
        </nav>
        <div className="hidden md:flex items-center gap-5">{actions(false)}</div>
        <button ref={toggle} type="button" onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="md:hidden text-slate-700 p-1" aria-label="Menu" aria-expanded={mobileMenuOpen} aria-controls={menuId}>
          {mobileMenuOpen ? <LuX aria-hidden="true" size={22} /> : <LuMenu aria-hidden="true" size={22} />}
        </button>
      </div>
      <nav id={menuId} aria-label="Navegação móvel" hidden={!mobileMenuOpen}
        className="md:hidden max-h-[calc(100dvh-5rem)] overflow-y-auto bg-white border-b border-slate-200 px-6 py-4 space-y-3">
        {mobileMenuOpen && <>
          {links.map(link => <a key={link.href} href={link.href} onClick={closeMenu}
            className="block text-sm font-medium text-slate-700">{link.label}</a>)}
          <div className="pt-3 border-t border-slate-100 flex flex-col gap-2">{actions(true)}</div>
        </>}
      </nav>
      {error && <p role="alert" className="mx-auto max-w-6xl px-4 pt-2 text-sm text-red-800">{error}</p>}
      {session.status === "expired" && <p role="status" className="mx-auto max-w-6xl px-4 pt-2 text-sm text-slate-700">
        Sua sessão expirou. Entre novamente.
      </p>}
    </header>
  );
}
