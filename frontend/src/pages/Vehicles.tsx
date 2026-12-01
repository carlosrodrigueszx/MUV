import { useMemo, useState } from "react";
import { useLocation } from "react-router-dom";
import { ProviderLayout } from "../components/layout/ProviderLayout";
import { createVehicleApi } from "../features/vehicles/api/vehicleApi";
import { useVehicles } from "../features/vehicles/hooks/useVehicles";
import { VehicleForm } from "../features/vehicles/components/VehicleForm";
import type { NewVehiclePayload, Vehicle } from "../features/vehicles/types";

export default function Vehicles() {
  const api = useMemo(() => createVehicleApi(), []);
  const { vehicles, loading, error, createVehicle, updateVehicle } = useVehicles(api);
  const isDriver = useLocation().pathname.startsWith("/motorista");
  const [formOpen, setFormOpen] = useState(true);
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);
  async function handleSubmit(payload: NewVehiclePayload) { if (selectedVehicle) await updateVehicle(selectedVehicle.id, payload); else await createVehicle(payload); }
  return <ProviderLayout pageTitle={isDriver ? "Veículo e tarifas" : "Veículos"} activeNavKey="vehicles" isOnline={null} {...(isDriver ? { portalLabel: "PORTAL DO MOTORISTA", areaLabel: "Área do motorista" } : {})}>
    <div className="mx-auto max-w-[1136px]">
      <div className="mb-6"><h1 className="text-[24px] font-bold tracking-[-0.02em] text-[#26383d]">Seu carro, suas condições</h1><p className="mt-1 text-[13px] text-[#637479]">Mantenha o perfil completo e defina como quer trabalhar.</p><div className="mt-4 flex gap-6 border-b border-[#dfe6e7] text-[12px] font-semibold"><span className="border-b-2 border-[#17695b] pb-2 text-[#17695b]">Veículo e documentos</span><span className="pb-2 text-[#829094]">Prévia do anúncio ↗</span></div></div>
      {loading && !formOpen ? <p className="text-sm text-[#637479]">Carregando veículos...</p> : error && !formOpen ? <p className="text-sm text-red-600">{error}</p> : formOpen && <VehicleForm key={selectedVehicle?.id ?? "new-vehicle"} vehicle={selectedVehicle} onSubmit={handleSubmit} onClose={() => setFormOpen(false)} />}
      {!formOpen && !loading && <div className="rounded-xl border border-[#dfe6e7] bg-white p-6"><p className="text-sm text-[#637479]">{vehicles.length} veículo(s) cadastrado(s).</p><button type="button" onClick={() => setFormOpen(true)} className="mt-4 rounded-lg bg-[#17695b] px-5 py-2.5 text-sm font-semibold text-white">Editar informações</button></div>}
    </div>
  </ProviderLayout>;
}
