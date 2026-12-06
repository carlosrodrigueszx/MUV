import { Navigate, Outlet } from "react-router-dom";
import { useSession } from "./session";

export function AdminOnly() {
  const { session, check } = useSession();
  if (session.status === "authenticated") {
    return session.account.administrador === true ? <Outlet /> : <Navigate to="/admin/login" replace />;
  }
  if (session.status === "anonymous" || session.status === "expired") return <Navigate to="/admin/login" replace />;
  return <main className="grid min-h-screen place-content-center gap-3 px-6 text-center">
    {session.status === "unavailable" ? <>
      <p role="alert">Não foi possível verificar sua sessão.</p>
      <button type="button" className="font-semibold text-[#1D695B] underline"
        onClick={() => { void check(); }}>Tentar novamente</button>
    </> : <p role="status">Verificando sua sessão…</p>}
  </main>;
}
