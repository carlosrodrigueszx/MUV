import { useMemo, useState } from "react";
import { ProviderLayout } from "../components/layout/ProviderLayout";
import { createVehicleApi } from "../features/vehicles/api/vehicleApi";
import { useVehicles } from "../features/vehicles/hooks/useVehicles";
import { VehicleList } from "../features/vehicles/components/VehicleList";
import { VehicleForm } from "../features/vehicles/components/VehicleForm";
import type { Vehicle, NewVehiclePayload } from "../features/vehicles/types";

export default function Vehicles() {
  const api = useMemo(() => createVehicleApi(), []);
  const { vehicles, loading, error, createVehicle, updateVehicle } =
    useVehicles(api);

  const [formOpen, setFormOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);

  const [loadingVehicle, setLoadingVehicle] = useState(false);
  const [detailsError, setDetailsError] = useState("");

  function handleNewVehicle() {
    setDetailsError("");
    setSelectedVehicle(null);
    setFormOpen(true);
  }

  async function handleEditVehicle(vehicle: Vehicle) {
    if (loadingVehicle) return;
    setLoadingVehicle(true);
    setDetailsError("");
    try {
      const details = await api.getVehicle(vehicle.id);
      if (!details) throw new Error("Veículo não encontrado.");
      setSelectedVehicle(details);
      setFormOpen(true);
    } catch (issue) {
      setDetailsError(issue instanceof Error ? issue.message : "Não foi possível carregar o veículo.");
    } finally {
      setLoadingVehicle(false);
    }
  }

  async function handleSubmit(payload: NewVehiclePayload) {
    if (selectedVehicle) {
      await updateVehicle(selectedVehicle.id, payload);
    } else {
      await createVehicle(payload);
    }
  }

  return (
    <ProviderLayout
      pageTitle={formOpen ? "Veículo e tarifas" : "Gestão de veículos"}
      activeNavKey="vehicles"
      isOnline={null}
    >
      {formOpen ? (
        <div className="space-y-6 text-[#1d2d32]">
          <div>
            <h1 className="text-3xl font-bold">{selectedVehicle ? "Seu carro, suas condições" : "Cadastrar veículo"}</h1>
            <p className="mt-2 text-sm text-[#637479]">Mantenha o perfil completo e defina como quer trabalhar.</p>
          </div>

          <VehicleForm
            key={selectedVehicle?.id ?? "new-vehicle"}
            vehicle={selectedVehicle}
            onSubmit={handleSubmit}
            onClose={() => setFormOpen(false)}
          />
        </div>
      ) : (
        <div className="flex flex-col gap-7">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="mt-2 text-3xl font-bold text-[#1d2d32]">Gestão de veículos</h1>
              <p className="mt-2 text-sm text-[#637479]">Cadastre, consulte e atualize os veículos da sua organização.</p>
            </div>

            <button type="button" onClick={handleNewVehicle} disabled={loadingVehicle}
              className="rounded-lg bg-[#17695b] px-5 py-3 text-sm font-semibold text-white transition-colors enabled:hover:cursor-pointer hover:bg-[#125448] disabled:opacity-50">
              + Cadastrar veículo
            </button>
          </div>

          <div className="rounded-xl border border-[#e1e8e9] bg-white p-5">
            <p className="text-sm text-[#637479]">Veículos cadastrados</p>
            <p className="mt-1 text-3xl font-bold text-[#1d2d32]">{vehicles.length}</p>
          </div>

          {detailsError && <p role="alert" className="text-sm text-red-600">{detailsError}</p>}
          {loadingVehicle && <p role="status" className="text-sm text-[#637479]">Carregando dados do veículo...</p>}
          {loading ? (
            <p className="text-sm text-[#637479]">Carregando veículos...</p>
          ) : error ? (
            <p className="text-sm text-red-600">{error}</p>
          ) : (
            <VehicleList vehicles={vehicles} onEdit={handleEditVehicle} />
          )}
        </div>
      )}
    </ProviderLayout>
  );
}
