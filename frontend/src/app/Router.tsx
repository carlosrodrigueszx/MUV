import React from "react";
import PortalOverview from "../pages/PortalOverview";
import DriverAgendaPage from "../pages/DriverAgendaPage";
import FretesOperacionaisPage from "../features/execucao/FretesOperacionaisPage";
import { PortalOperacional } from "../features/execucao/PortalOperacional";
import { resumoDisponivel } from "../features/execucao/consultaPortal";
import { autonomousPortal, hasPortal } from "../features/auth/portals";
import { useSession } from "../features/auth/session";
import { BrowserRouter, Routes, Route, Navigate, Outlet } from "react-router-dom";
import { ForgotPage, LoginPage, ResetPage } from "../features/auth/pages";
import { SessionProvider } from "../features/auth/SessionProvider";
import { GuestOnly } from "../features/auth/GuestOnly";
import { AdminOnly } from "../features/auth/AdminOnly";
import { AdminLoginPage } from "../features/auth/AdminLoginPage";
import { AdminOverview, AdminUsers, AdminUserDetails, AdminFreights, AdminFreightDetails } from "../features/admin-consultation/pages";
import { RegistrationFlow } from "../features/registration/RegistrationFlow";
import { AccountProfilesPage } from "../features/provider-authorization/AccountProfilesPage";
import { AdminProviderAuthorizationPage } from "../features/provider-authorization/AdminProviderAuthorizationPage";
import AcompanhamentoExecucaoPage from "../features/execucao/AcompanhamentoExecucaoPage";
import FreightCancellationPage from "../features/freight-cancellation/FreightCancellationPage";
import PaginaAvaliacao from "../features/propostas/Avaliacao";
import Disponiveis from "../features/solicitacoes/Disponiveis";
import { CompararPropostas, FreteContratado } from "../features/contratacao/Contratacao";
import ClientFreightsPage from "../features/contratacao/ClientFreightsPage";
import Home from "../pages/Home";
import Vehicles from "../pages/Vehicles";
import DriverLinking from "../pages/DriverLinking";
import FreightHistory from "../pages/FreightHistory";
import ProviderSearchEntry from "../features/vehicle-search/VehicleSearch";
import PlanejarViagem from "../pages/PlanejarViagem";
import {
  DesignarRecursosPage,
  SubstituirRecursosPage,
} from "../features/designacao/DesignacaoPages";
import { AchadosPerdidosPage, RegistrarAchadoPage } from "../features/achados-perdidos/AchadosPerdidosPages";
import NotificacoesPage from "../features/notificacoes/NotificacoesPage";

function AgendaMotorista() {
  const { session } = useSession();
  if (session.status === "authenticated") {
    if (!session.account.motorista && hasPortal(session.account, autonomousPortal)) {
      return <Navigate to={autonomousPortal + "/agenda"} replace />;
    }
    if (resumoDisponivel("/motorista", session.account)) return <DriverAgendaPage />;
  }
  return <PortalOperacional portal="/motorista" titulo="Agenda" item="agenda">
    {() => <p role="status">A agenda do motorista vinculado está indisponível para esta conta com atuação autônoma.</p>}
  </PortalOperacional>;
}

function RotasDoAutonomo() {
  const { session } = useSession();
  if (session.status === "authenticated" && hasPortal(session.account, autonomousPortal)) return <Outlet />;
  return <PortalOperacional portal={autonomousPortal} titulo="Prestador autônomo" item="overview">
    {() => <Outlet />}
  </PortalOperacional>;
}

export const Router: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<SessionProvider />}>
        <Route element={<GuestOnly />}>
          <Route path="/" element={<Home />} />
          <Route path="/entrar" element={<LoginPage />} />
          <Route path="/cadastro/profissional" element={<Navigate replace to="/cadastro" />} />
          <Route path="/cadastro/*" element={<RegistrationFlow />} />
        </Route>
        <Route path="/cliente/prestadores" element={<ProviderSearchEntry />} />
        <Route path="/cliente/planejar-viagem" element={<PlanejarViagem />} />
        <Route path="/recuperar-senha" element={<ForgotPage />} />
        <Route path="/redefinir-senha" element={<ResetPage />} />
        <Route path="/fretes/:freteId/execucao" element={<AcompanhamentoExecucaoPage />} />
        <Route path="/fretes/:freteId/cancelar" element={<FreightCancellationPage />} />
        <Route path="/conta" element={<AccountProfilesPage />} />
        <Route path="/conta/acessos" element={<Navigate replace to="/conta#credenciais" />} />
        <Route path="/admin/login" element={<AdminLoginPage />} />
        <Route element={<AdminOnly />}>
          <Route path="/admin" element={<AdminOverview />} />
          <Route path="/admin/usuarios" element={<AdminUsers />} />
          <Route path="/admin/usuarios/:id" element={<AdminUserDetails />} />
          <Route path="/admin/fretes" element={<AdminFreights group="ativos" key="ativos" />} />
          <Route path="/admin/fretes/:id" element={<AdminFreightDetails group="ativos" />} />
          <Route path="/admin/historico" element={<AdminFreights group="historico" key="historico" />} />
          <Route path="/admin/historico/:id" element={<AdminFreightDetails group="historico" />} />
          <Route path="/admin/prestadores" element={<AdminProviderAuthorizationPage />} />
        </Route>
        <Route path="/prestador/solicitacoes/:id/avaliacao" element={<PaginaAvaliacao />} />
        <Route path="/prestador" element={<PortalOverview portal="/prestador" />} />
        <Route path="/motorista" element={<PortalOverview portal="/motorista" />} />
        <Route path="/motorista/agenda" element={<AgendaMotorista />} />
        <Route path="/motorista/fretes" element={<FretesOperacionaisPage portal="/motorista" />} />
        <Route path={autonomousPortal} element={<PortalOverview portal={autonomousPortal} />} />
        <Route path={autonomousPortal + "/fretes"} element={<FretesOperacionaisPage portal={autonomousPortal} />} />
        <Route element={<RotasDoAutonomo />}>
          <Route path={autonomousPortal + "/agenda"} element={<DriverAgendaPage portal={autonomousPortal} />} />
          <Route path={autonomousPortal + "/solicitacoes"} element={<Disponiveis />} />
          <Route path={autonomousPortal + "/solicitacoes/:id/avaliacao"} element={<PaginaAvaliacao />} />
          <Route path={autonomousPortal + "/veiculos"} element={<Vehicles />} />
          <Route path={autonomousPortal + "/historico"} element={<FreightHistory />} />
          <Route path={autonomousPortal + "/notificacoes"} element={<NotificacoesPage />} />
          <Route path={autonomousPortal + "/fretes/:id/designacao"} element={<DesignarRecursosPage />} />
          <Route path={autonomousPortal + "/fretes/:freteId/execucao"} element={<AcompanhamentoExecucaoPage />} />
        </Route>
        <Route path="/motorista/solicitacoes" element={<Disponiveis />} />
        <Route path="/motorista/solicitacoes/:id/avaliacao" element={<PaginaAvaliacao />} />
        <Route path="/motorista/fretes/:id/designacao" element={<DesignarRecursosPage />} />
        <Route path="/motorista/fretes/:id/substituicao" element={<SubstituirRecursosPage />} />
        <Route path="/motorista/fretes/:freteId/execucao" element={<AcompanhamentoExecucaoPage />} />
        <Route path="/motorista/historico" element={<FreightHistory />} />
        <Route path="/motorista/veiculos" element={<Vehicles />} />
        <Route path="/prestador/solicitacoes" element={<Disponiveis />} />
        <Route path="/prestador/veiculos" element={<Vehicles />} />
        <Route path="/prestador/motoristas" element={<DriverLinking />} />
        <Route path="/prestador/historico" element={<FreightHistory />} />
        <Route path="/prestador/achados-perdidos" element={<AchadosPerdidosPage />} />
        <Route path="/prestador/achados-perdidos/novo" element={<RegistrarAchadoPage />} />
        <Route path="/motorista/achados-perdidos" element={<AchadosPerdidosPage />} />
        <Route path="/motorista/achados-perdidos/novo" element={<RegistrarAchadoPage />} />
        <Route path="/prestador/fretes" element={<FretesOperacionaisPage portal="/prestador" />} />
        <Route path="/prestador/fretes/gestao" element={<FreightHistory fretesEmpresa />} />
        <Route path="/prestador/fretes/:id/designacao" element={<DesignarRecursosPage />} />
        <Route path="/prestador/fretes/:id/substituicao" element={<SubstituirRecursosPage />} />
        <Route path="/prestador/fretes/:freteId/execucao" element={<AcompanhamentoExecucaoPage />} />
        <Route path="/cliente/solicitacoes/:id/propostas" element={<CompararPropostas />} />
        <Route path="/cliente/fretes" element={<ClientFreightsPage />} />
        <Route path="/cliente/fretes/:id" element={<FreteContratado />} />
        <Route path="/cliente/historico" element={<FreightHistory />} />
        <Route path="/cliente/notificacoes" element={<NotificacoesPage />} />
        <Route path="/prestador/notificacoes" element={<NotificacoesPage />} />
        <Route path="/motorista/notificacoes" element={<NotificacoesPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
};

export default Router;
