
import { useState, type ChangeEvent, type FormEvent } from "react";
import type { FuelType, Vehicle, NewVehiclePayload } from "../types";

interface VehicleFormProps {
  vehicle: Vehicle | null;
  onSubmit: (payload: NewVehiclePayload) => Promise<void>;
  onClose: () => void;
}

const emptyForm: NewVehiclePayload = {
  type: "passageiros",
  brand: "",
  model: "",
  year: new Date().getFullYear(),
  plate: "",
  color: "",
  capacity: 1,
  averageConsumptionKmPerLiter: 0,
  description: "",
  photo: null,
};

export function VehicleForm({
  vehicle,
  onSubmit,
  onClose,
}: VehicleFormProps) {
  const [form, setForm] = useState<NewVehiclePayload>(() => vehicle
    ? {
        type: vehicle.type,
        brand: vehicle.brand,
        model: vehicle.model,
        year: vehicle.year,
        plate: vehicle.plate,
        color: vehicle.color,
        capacity: vehicle.capacity,
        fuelType: vehicle.fuelType,
        averageConsumptionKmPerLiter: vehicle.averageConsumptionKmPerLiter ?? 0,
        description: vehicle.description,
        photo: null,
      }
    : { ...emptyForm });
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [photoPreview, setPhotoPreview] = useState<string | null>(vehicle?.photo ?? null);

  function handleChange(
    event: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>,
  ) {
    const { name, value } = event.target;

    setForm(current => ({
      ...current,
      [name]: name === "year" || name === "capacity" || name === "averageConsumptionKmPerLiter" ? Number(value) : value,
    }));
  }

  function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    if (!file) return;

    if (file.size > 1_048_576) {
      setError("A foto deve ter no máximo 1 MB.");
      event.target.value = "";
      return;
    }
    if (!["image/png", "image/jpeg", "image/gif"].includes(file.type)) {
      setError("Selecione uma foto PNG, JPEG ou GIF.");
      event.target.value = "";
      return;
    }

    setError("");
    setForm(current => ({ ...current, photo: file }));
    const reader = new FileReader();
    reader.onload = () => setPhotoPreview(String(reader.result));
    reader.onerror = () => setError("Não foi possível ler a foto selecionada.");
    reader.readAsDataURL(file);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    if (form.capacity <= 0 || form.year <= 0 || form.averageConsumptionKmPerLiter <= 0) {
      setError("Informe um ano, uma capacidade e um consumo médio válidos.");
      return;
    }

    try {
      setSaving(true);
      await onSubmit({
        ...form,
        plate: form.plate.trim().toUpperCase(),
      });
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Não foi possível salvar o veículo.",
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="space-y-5 rounded-xl border border-[#e1e8e9] bg-white p-6 shadow-sm"
    >
      <div>
        <h2 className="text-xl font-bold text-[#1d2d32]">
          {vehicle ? "Editar veículo" : "Cadastrar veículo"}
        </h2>
        <p className="mt-1 text-sm text-[#637479]">
          Preencha as informações do veículo.
        </p>
      </div>

      <div>
        <label htmlFor="vehicle-type" className="mb-2 block text-sm font-semibold">Tipo de veículo</label>
        <select
          id="vehicle-type"
          name="type"
          value={form.type}
          onChange={handleChange}
          className="w-full rounded-lg border border-[#cbd5d7] p-3 text-sm"
        >
          <option value="passageiros">Transporte de passageiros</option>
          <option value="carga">Transporte de carga</option>
        </select>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
            <label htmlFor="vehicle-brand" className="mb-2 block text-sm font-semibold">Marca</label>
          <input
              id="vehicle-brand"
            name="brand"
            value={form.brand}
            onChange={handleChange}
            required
              maxLength={64}
            placeholder="Ex.: Mercedes-Benz"
            className="w-full rounded-lg border border-[#cbd5d7] p-3 text-sm"
          />
        </div>

        <div>
            <label htmlFor="vehicle-model" className="mb-2 block text-sm font-semibold">Modelo</label>
          <input
              id="vehicle-model"
            name="model"
            value={form.model}
            onChange={handleChange}
            required
              maxLength={32}
            placeholder="Ex.: Sprinter"
            className="w-full rounded-lg border border-[#cbd5d7] p-3 text-sm"
          />
        </div>

        <div>
            <label htmlFor="vehicle-year" className="mb-2 block text-sm font-semibold">Ano</label>
          <input
              id="vehicle-year"
            name="year"
            type="number"
            min="1900"
            max={new Date().getFullYear() + 1}
            value={form.year}
            onChange={handleChange}
            required
            className="w-full rounded-lg border border-[#cbd5d7] p-3 text-sm"
          />
        </div>

        <div>
            <label htmlFor="vehicle-plate" className="mb-2 block text-sm font-semibold">Placa</label>
          <input
              id="vehicle-plate"
            name="plate"
            value={form.plate}
            onChange={handleChange}
            required
              maxLength={8}
            placeholder="ABC1D23"
            className="w-full rounded-lg border border-[#cbd5d7] p-3 text-sm uppercase"
          />
        </div>

        <div>
            <label htmlFor="vehicle-color" className="mb-2 block text-sm font-semibold">Cor</label>
          <input
              id="vehicle-color"
            name="color"
            value={form.color}
            onChange={handleChange}
            required
              maxLength={32}
            placeholder="Ex.: Branco"
            className="w-full rounded-lg border border-[#cbd5d7] p-3 text-sm"
          />
        </div>

        <div>
            <label htmlFor="vehicle-capacity" className="mb-2 block text-sm font-semibold">
            Capacidade ({form.type === "passageiros" ? "pessoas" : "kg"})
          </label>
          <input
              id="vehicle-capacity"
            name="capacity"
            type="number"
            min="1"
            step={form.type === "passageiros" ? "1" : "0.01"}
            value={form.capacity}
            onChange={handleChange}
            required
            className="w-full rounded-lg border border-[#cbd5d7] p-3 text-sm"
          />
        </div>
      </div>

      <div>
        <label htmlFor="vehicle-average-consumption" className="mb-2 block text-sm font-semibold">
          Consumo médio (km/L)
        </label>
        <input
          id="vehicle-average-consumption"
          name="averageConsumptionKmPerLiter"
          type="number"
          min="0.01"
          step="0.01"
          value={form.averageConsumptionKmPerLiter || ""}
          onChange={handleChange}
          required
          placeholder="Ex.: 8,5"
          className="w-full rounded-lg border border-[#cbd5d7] p-3 text-sm"
        />
      </div>

      <div>
        <label htmlFor="vehicle-photo" className="mb-2 block text-sm font-semibold">
          Foto do veículo (opcional)
        </label>
        <div className="flex flex-wrap items-center gap-4">
          {photoPreview && (
            <img
              src={photoPreview}
              alt={`Foto do veículo ${form.brand} ${form.model}`.trim()}
              className="h-24 w-36 rounded-lg border border-[#cbd5d7] object-cover"
            />
          )}
          <input
            id="vehicle-photo"
            name="photo"
            type="file"
            accept="image/png,image/jpeg,image/gif"
            onChange={handlePhotoChange}
            className="block w-full max-w-sm text-sm text-[#637479] file:mr-3 file:rounded-lg file:border-0 file:bg-[#e5f2ee] file:px-4 file:py-2.5 file:font-semibold file:text-[#17695b]"
          />
        </div>
        <p className="mt-1 text-xs text-[#637479]">PNG, JPEG ou GIF; até 1 MB.</p>
      </div>

      <label className="grid gap-2 text-sm font-semibold">
        Combustível usado (opcional)
        <select
          className="w-full rounded-lg border border-[#cbd5d7] p-3"
          value={form.fuelType ?? ""}
          onChange={event => {
            const fuelType = event.currentTarget.value as FuelType | "";
            setForm(current => ({ ...current, fuelType: fuelType || null }));
          }}
        >
          <option value="">Não informado</option>
          <option value="gasolina">Gasolina</option>
          <option value="diesel">Diesel</option>
        </select>
      </label>

      <div>
        <label htmlFor="vehicle-description" className="mb-2 block text-sm font-semibold">
          Características adicionais
        </label>
        <textarea
          id="vehicle-description"
          name="description"
          value={form.description}
          onChange={handleChange}
          maxLength={255}
          rows={3}
          placeholder="Descreva outras características do veículo..."
          className="w-full rounded-lg border border-[#cbd5d7] p-3 text-sm"
        />
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-600">{error}</p>
      )}

      <div className="flex flex-wrap justify-end gap-3">
        <button
          type="button"
          onClick={onClose}
          disabled={saving}
          className="rounded-lg border border-[#cbd5d7] px-5 py-2.5 text-sm font-semibold"
        >
          Cancelar
        </button>

        <button
          type="submit"
          disabled={saving}
          className="rounded-lg bg-[#17695b] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#125448] disabled:opacity-50"
        >
          {saving ? "Salvando..." : vehicle ? "Salvar alterações" : "Cadastrar veículo"}
        </button>
      </div>
    </form>
  );
}
