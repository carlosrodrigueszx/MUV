import { Navigate, Outlet } from 'react-router-dom'
import { useSubmission } from './forms'
import { usePortalHome, useSession } from './session'

export function GuestOnly() {
  const { session, check } = useSession()
  const portalHome = usePortalHome()
  const { busy, run } = useSubmission()

  if (session.status === 'authenticated') return <Navigate replace to={portalHome} />
  if (session.status === 'anonymous' || session.status === 'expired') return <Outlet />

  return <main className="grid min-h-screen place-content-center gap-4 px-6 text-center">
    {session.status === 'checking' || busy
      ? <p role="status">Verificando sua sessão…</p>
      : <>
        <p role="alert">Não foi possível verificar sua sessão.</p>
        <button type="button" className="font-semibold text-[#1D695B] underline"
          onClick={() => void run(async () => { await check() })}>Tentar novamente</button>
      </>}
  </main>
}
