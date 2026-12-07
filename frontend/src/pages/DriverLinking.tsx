import { useMemo, useState } from "react";
import { ProviderLayout } from "../components/layout/ProviderLayout";
import { RemoveDriverDialog } from "../features/driver-linking/components/RemoveDriverDialog";
import {
  AddDriverModal,
  AddDriverSection,
  OrganizationDriversSection,
  createDriverLinkingApi,
  useDriverLinking,
  type DriverLinkingApi,
  type OrganizationDriver,
} from "../features/driver-linking";

interface DriverLinkingProps {
  /** Permite injetar outra implementação da API (testes, mocks, etc.). */
  api?: DriverLinkingApi;
}

export default function DriverLinking({ api: injectedApi }: DriverLinkingProps) {
  const api = useMemo(
    () =>
      injectedApi ??
      createDriverLinkingApi({ baseUrl: import.meta.env.VITE_API_URL ?? "" }),
    [injectedApi],
  );
  const driverLinking = useDriverLinking(api);
  const [action, setAction] = useState<
    { type: "create" } | { type: "edit" | "remove"; driver: OrganizationDriver } | null
  >(null);
  const { profile } = driverLinking;

  return (
    <ProviderLayout
      pageTitle="Vincular e verificar motorista"
      activeNavKey="drivers"
      organizationName={profile?.organizationName}
    >
      <div className="flex flex-col gap-6">
        {driverLinking.profileError && <p role="alert">{driverLinking.profileError}</p>}
        <h1 className="text-[30px] leading-[1.45] font-bold text-[#1d2d32]">
          Sua equipe, vinculada e verificada
        </h1>
        <p className="text-[14px] leading-5 text-[#637479]">
          {profile?.organizationName ? `${profile.organizationName} · ` : ""}Acesso do gestor da
          organização
        </p>

        <div className="flex flex-col gap-5">
          <AddDriverSection
            identifier={driverLinking.identifier}
            onIdentifierChange={driverLinking.setIdentifier}
            onSearch={driverLinking.searchAccount}
            onNewDriver={() => setAction({ type: "create" })}
            status={driverLinking.searchStatus}
            account={driverLinking.foundAccount}
            onLink={driverLinking.linkFoundAccount}
            isLinking={driverLinking.isLinking}
            linkError={driverLinking.linkError}
          />
          <OrganizationDriversSection
            query={driverLinking.teamQuery}
            onQueryChange={driverLinking.setTeamQuery}
            onSearch={driverLinking.searchTeam}
            drivers={driverLinking.drivers}
            status={driverLinking.driversStatus}
            onVerify={driverLinking.verifyDriver}
            onEdit={(driver) => setAction({ type: "edit", driver })}
            onRemove={(driver) => setAction({ type: "remove", driver })}
          />
        </div>
      </div>

      <AddDriverModal
        open={action?.type === "create" || action?.type === "edit"}
        driver={action?.type === "edit" ? action.driver : undefined}
        onClose={() => setAction(null)}
        onSubmit={action?.type === "edit"
          ? (payload) => driverLinking.updateDriver(action.driver.id, payload)
          : driverLinking.createDriver}
      />
      {action?.type === "remove" && (
        <RemoveDriverDialog
          driver={action.driver}
          onClose={() => setAction(null)}
          onRemove={driverLinking.removeDriver}
        />
      )}
    </ProviderLayout>
  );
}
