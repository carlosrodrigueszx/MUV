
import type { Vehicle } from "../types";
import { LuCarFront, LuPackage, LuPencil, LuTrash2 } from "react-icons/lu";

interface VehicleListProps {
  vehicles: Vehicle[];
  onEdit: (vehicle: Vehicle) => void;
  onDelete: (vehicle: Vehicle) => void;
}

export function VehicleList({ vehicles, onEdit, onDelete }: VehicleListProps) {
  if (vehicles.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-[#cbd5d7] bg-white p-10 text-center">
        <LuCarFront aria-hidden="true" className="mx-auto mb-3 text-[#17695b]" size={32} />
        <h2 className="font-semibold text-[#1d2d32]">
          Nenhum veículo cadastrado
        </h2>
        <p className="mt-2 text-sm text-[#637479]">
          Cadastre seu primeiro veículo para começar.
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
      {vehicles.map(vehicle => (
        <article
          key={vehicle.id}
          className="rounded-xl border border-[#e1e8e9] bg-white p-5 shadow-sm"
        >
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#e5f2ee] text-[#17695b]">
                {vehicle.photo ? (
                  <img
                    src={vehicle.photo}
                    alt={`Foto do veículo ${vehicle.brand} ${vehicle.model}`}
                    className="h-full w-full object-cover"
                  />
                ) : vehicle.type === "passageiros" ? (
                  <LuCarFront aria-hidden="true" size={23} />
                ) : (
                  <LuPackage aria-hidden="true" size={23} />
                )}
              </div>

              <div>
                <h2 className="font-bold text-[#1d2d32]">
                  {vehicle.brand} {vehicle.model}
                </h2>
                <p className="text-xs text-[#637479]">
                  {vehicle.type === "passageiros"
                    ? "Transporte de passageiros"
                    : "Transporte de carga"}
                </p>
              </div>
            </div>

            <span className="rounded-full bg-[#e5f2ee] px-2.5 py-1 text-xs font-semibold text-[#17695b]">
              {vehicle.status === "ativo" ? "Ativo" : "Inativo"}
            </span>
          </div>

          <div className="mt-5 space-y-2 text-sm text-[#637479]">
            <p>
              <strong className="text-[#1d2d32]">Placa:</strong> {vehicle.plate}
            </p>
            <p>
              <strong className="text-[#1d2d32]">Ano:</strong> {vehicle.year}
            </p>
            <p>
              <strong className="text-[#1d2d32]">Cor:</strong> {vehicle.color}
            </p>
            <p>
              <strong className="text-[#1d2d32]">Capacidade:</strong>{" "}
              {vehicle.capacity} {vehicle.type === "passageiros" ? "pessoas" : "kg"}
            </p>
            <p>
              <strong className="text-[#1d2d32]">Consumo médio:</strong>{" "}
              {vehicle.fuelType === "eletrico"
                ? `${vehicle.averageConsumptionKmPerKwh ?? "—"} km/kWh`
                : vehicle.averageConsumptionKmPerLiter == null
                  ? "Não informado"
                  : `${vehicle.averageConsumptionKmPerLiter} km/L`}
            </p>
          </div>

          <div className="mt-5 flex gap-2">
            <button
              type="button"
              onClick={() => onEdit(vehicle)}
              className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-[#17695b] px-3 py-2.5 text-sm font-semibold text-[#17695b] transition-colors enabled:hover:cursor-pointer hover:bg-[#e5f2ee]"
            >
              <LuPencil aria-hidden="true" size={16} />
              Editar
            </button>
            <button
              type="button"
              onClick={() => onDelete(vehicle)}
              disabled={vehicle.status !== "ativo"}
              aria-label={`Excluir veículo ${vehicle.brand} ${vehicle.model}`}
              className="flex min-h-11 flex-1 items-center justify-center gap-2 rounded-lg border border-[#b42318] px-3 py-2.5 text-sm font-semibold text-[#b42318] transition-colors enabled:hover:cursor-pointer enabled:hover:bg-[#fff1f0] disabled:cursor-not-allowed disabled:opacity-50"
            >
              <LuTrash2 aria-hidden="true" size={16} />
              Excluir
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
