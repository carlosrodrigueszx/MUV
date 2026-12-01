import React from "react";
import PortalOverview from "../pages/PortalOverview";
import DriverAgendaPage from "../pages/DriverAgendaPage";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { ForgotPage, LoginPage, ResetPage } from "../features/auth/pages";
import { SessionProvider } from "../features/auth/SessionProvider";
import { GuestOnly } from "../features/auth/GuestOnly";
import { AdminOnly } from "../features/auth/AdminOnly";
import { RegistrationFlow } from "../features/registration/RegistrationFlow";
import { AccountProfilesPage } from "../features/provider-authorization/AccountProfilesPage";
import { AdminProviderAuthorizationPage } from "../features/provider-authorization/AdminProviderAuthorizationPage";
import AcompanhamentoExecucaoPage from "../features/execucao/AcompanhamentoExecucaoPage";
import FreightCancellationPage from "../features/freight-cancellation/FreightCancellationPage";
import PaginaAvaliacao from "../features/propostas/Avaliacao";
import Disponiveis from "../features/solicitacoes/Disponiveis";
import { CompararPropostas, FreteContratado } from "../features/contratacao/Contratacao";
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
        <Route element={<AdminOnly />}>
          <Route path="/admin/prestadores" element={<AdminProviderAuthorizationPage />} />
        </Route>
        <Route path="/prestador/solicitacoes/:id/avaliacao" element={<PaginaAvaliacao />} />
        <Route path="/prestador" element={<PortalOverview />} />
        <Route path="/motorista" element={<PortalOverview driver />} />
        <Route path="/motorista/agenda" element={<DriverAgendaPage />} />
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
        <Route path="/prestador/fretes" element={<FreightHistory fretesEmpresa />} />
        <Route path="/prestador/fretes/:id/designacao" element={<DesignarRecursosPage />} />
        <Route path="/prestador/fretes/:id/substituicao" element={<SubstituirRecursosPage />} />
        <Route path="/prestador/fretes/:freteId/execucao" element={<AcompanhamentoExecucaoPage />} />
        <Route path="/cliente/solicitacoes/:id/propostas" element={<CompararPropostas />} />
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
