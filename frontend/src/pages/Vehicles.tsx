import { useMemo, useState } from "react";
import { LuTrash2 } from "react-icons/lu";
import { ProviderLayout } from "../components/layout/ProviderLayout";
import { createVehicleApi } from "../features/vehicles/api/vehicleApi";
import { useVehicles } from "../features/vehicles/hooks/useVehicles";
import { VehicleList } from "../features/vehicles/components/VehicleList";
import { VehicleForm } from "../features/vehicles/components/VehicleForm";
import type { Vehicle, NewVehiclePayload } from "../features/vehicles/types";

export default function Vehicles() {
  const api = useMemo(() => createVehicleApi(), []);
  const { vehicles, loading, error, createVehicle, updateVehicle, loadVehicles } =
    useVehicles(api);

  const [formOpen, setFormOpen] = useState(false);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);

  const [loadingVehicle, setLoadingVehicle] = useState(false);
  const [detailsError, setDetailsError] = useState("");
  const [vehicleToDelete, setVehicleToDelete] = useState<Vehicle | null>(null);
  const [deleteError, setDeleteError] = useState("");
  const [deletingVehicle, setDeletingVehicle] = useState(false);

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

  async function handleDeleteVehicle() {
    if (!vehicleToDelete || deletingVehicle) return;
    setDeletingVehicle(true);
    setDeleteError("");
    try {
      await api.deleteVehicle(vehicleToDelete.id);
      await loadVehicles();
      setVehicleToDelete(null);
    } catch (issue) {
      setDeleteError(issue instanceof Error ? issue.message : "Não foi possível excluir o veículo.");
    } finally {
      setDeletingVehicle(false);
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
            <VehicleList vehicles={vehicles} onEdit={handleEditVehicle} onDelete={vehicle => {
              setDeleteError("");
              setVehicleToDelete(vehicle);
            }} />
          )}
        </div>
      )}
      {vehicleToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onMouseDown={event => {
            if (event.target === event.currentTarget && !deletingVehicle) setVehicleToDelete(null);
          }}
        >
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-vehicle-title"
            aria-describedby="delete-vehicle-description"
            className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
          >
            <h2 id="delete-vehicle-title" className="text-lg font-bold text-[#26383d]">Excluir veículo?</h2>
            <p id="delete-vehicle-description" className="mt-2 text-sm leading-6 text-[#637479]">
              {vehicleToDelete.brand} {vehicleToDelete.model} será desativado e permanecerá visível como inativo.
              Viagens e históricos relacionados serão preservados.
            </p>
            {deleteError && <p role="alert" className="mt-3 rounded-lg bg-[#fff1f0] p-3 text-sm text-[#b42318]">{deleteError}</p>}
            <div className="mt-5 flex justify-end gap-3">
              <button
                type="button"
                disabled={deletingVehicle}
                onClick={() => setVehicleToDelete(null)}
                className="min-h-11 rounded-lg px-4 text-sm font-semibold text-[#637479] hover:bg-[#f5f7f8] disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={deletingVehicle}
                onClick={() => void handleDeleteVehicle()}
                className="flex min-h-11 items-center gap-2 rounded-lg bg-[#b42318] px-4 text-sm font-semibold text-white hover:bg-[#912018] disabled:opacity-50"
              >
                <LuTrash2 aria-hidden="true" />
                {deletingVehicle ? "Excluindo…" : "Excluir veículo"}
              </button>
            </div>
          </section>
        </div>
      )}
    </ProviderLayout>
  );
}
