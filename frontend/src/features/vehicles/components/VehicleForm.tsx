import { useState, type ChangeEvent, type FormEvent, type ReactNode } from "react";
import { LuCheck, LuImagePlus, LuX } from "react-icons/lu";
import type { FuelType, NewVehiclePayload, Vehicle, VehicleType } from "../types";
import { vehicleCatalog, vehicleColors } from "../vehicleCatalog";
import { vehicleFeatureIcons } from "../vehicleFeatureIcons";
import { vehicleFeatures, type VehicleFeature } from "../vehicleFeatures";

const featureOptions = Object.keys(vehicleFeatures) as VehicleFeature[];
const vehicleBrands = Object.keys(vehicleCatalog);

interface VehicleFormProps {
  vehicle: Vehicle | null;
  onSubmit: (payload: NewVehiclePayload) => Promise<void>;
  onClose: () => void;
}

const currentYear = new Date().getFullYear();
const maxPhotos = 8;
const photoTypes = ["image/jpeg", "image/png", "image/gif"];
const card = "rounded-2xl border border-[#d9e2e4] bg-white p-5 shadow-sm sm:p-6";
const input = "h-12 min-w-0 w-full rounded-lg border border-[#d9e2e4] bg-white px-3 text-[13px] font-normal text-[#1d2d32] focus:border-[#17695b] focus:outline-none focus:ring-2 focus:ring-[#17695b]/15 disabled:bg-[#f5f7f8]";

function Field({ id, label, children, help }: {
  id: string;
  label: string;
  children: ReactNode;
  help?: string;
}) {
  return (
    <div className="min-w-0">
      <label htmlFor={id} className="mb-1.5 block text-xs font-semibold text-[#52676e]">{label}</label>
      {children}
      {help && <p className="mt-2 text-[11px] text-[#637479]">{help}</p>}
    </div>
  );
}

function readPhoto(file: File) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Não foi possível ler uma das fotos selecionadas."));
    reader.readAsDataURL(file);
  });
}

export function VehicleForm({ vehicle, onSubmit, onClose }: VehicleFormProps) {
  const [form, setForm] = useState<NewVehiclePayload>(() => ({
    type: vehicle?.type ?? "passageiros",
    brand: vehicle?.brand ?? "",
    model: vehicle?.model ?? "",
    year: vehicle?.year ?? currentYear,
    plate: vehicle?.plate ?? "",
    color: vehicle?.color ?? "",
    capacity: vehicle?.capacity ?? 1,
    averageConsumptionKmPerLiter: vehicle?.averageConsumptionKmPerLiter ?? null,
    averageConsumptionKmPerKwh: vehicle?.averageConsumptionKmPerKwh ?? null,
    fuelType: vehicle?.fuelType ?? null,
    description: vehicle?.description ?? "",
    features: vehicle?.features ?? [],
    photos: vehicle?.photos ?? (vehicle?.photo ? [vehicle.photo] : []),
  }));
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [readingPhotos, setReadingPhotos] = useState(false);
  const electric = form.fuelType === "eletrico";
  const consumptionField = electric ? "averageConsumptionKmPerKwh" : "averageConsumptionKmPerLiter";
  const catalogBrand = vehicleBrands.find(brand => brand.toLowerCase() === form.brand.trim().toLowerCase());
  const models = catalogBrand ? vehicleCatalog[catalogBrand] : [];
  const savedModel = vehicle?.brand === form.brand ? vehicle?.model : undefined;
  const busy = saving || readingPhotos;

  function setField<K extends keyof NewVehiclePayload>(name: K, value: NewVehiclePayload[K]) {
    setForm(current => ({ ...current, [name]: value }));
  }

  async function handlePhotoChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.currentTarget.files ?? []);
    event.currentTarget.value = "";
    if (!files.length) return;

    if (form.photos.length + files.length > maxPhotos) {
      setError("Adicione até 8 fotos.");
      return;
    }
    if (files.some(file => !photoTypes.includes(file.type) || file.size > 1_048_576)) {
      setError("Selecione fotos PNG, JPEG ou GIF com até 1 MB cada.");
      return;
    }

    setError("");
    setReadingPhotos(true);
    try {
      const photos = await Promise.all(files.map(readPhoto));
      setForm(current => ({ ...current, photos: [...current.photos, ...photos] }));
    } catch {
      setError("Não foi possível ler uma das fotos selecionadas.");
    } finally {
      setReadingPhotos(false);
    }
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    setError("");

    if (![form.brand, form.model, form.color].every(value => value.trim())) {
      setError("Preencha a marca, o modelo e a cor do veículo.");
      return;
    }

    setSaving(true);
    try {
      await onSubmit({
        ...form,
        brand: form.brand.trim(),
        model: form.model.trim(),
        color: form.color.trim(),
        plate: form.plate.trim().toUpperCase(),
        averageConsumptionKmPerLiter: electric ? null : form.averageConsumptionKmPerLiter,
        averageConsumptionKmPerKwh: electric ? form.averageConsumptionKmPerKwh : null,
      });
      onClose();
    } catch (issue) {
      setError(issue instanceof Error ? issue.message : "Não foi possível salvar o veículo.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <fieldset disabled={saving} className="min-w-0">
        <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1.8fr)_minmax(0,1fr)]">
          <div className="grid gap-6">
            <section className={card}>
              <h2 className="mb-5 text-xl font-semibold">Informações do veículo</h2>

              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="vehicle-brand" label="Marca">
                  <select id="vehicle-brand" className={input} value={form.brand} required
                    onChange={event => {
                      const brand = event.target.value;
                      setForm(current => ({ ...current, brand, model: "" }));
                    }}>
                    <option value="" disabled>Selecione a marca</option>
                    {vehicle?.brand && !vehicleBrands.includes(vehicle.brand) && (
                      <option value={vehicle.brand}>{vehicle.brand} (cadastrada)</option>
                    )}
                    {vehicleBrands.map(brand => <option key={brand} value={brand}>{brand}</option>)}
                  </select>
                </Field>

                <Field id="vehicle-model" label="Modelo / versão">
                  <select id="vehicle-model" className={input} value={form.model} required disabled={!form.brand}
                    onChange={event => setField("model", event.target.value)}>
                    <option value="" disabled>{form.brand ? "Selecione o modelo" : "Selecione a marca primeiro"}</option>
                    {savedModel && !models.includes(savedModel) && (
                      <option value={savedModel}>{savedModel} (cadastrado)</option>
                    )}
                    {models.map(model => <option key={model} value={model}>{model}</option>)}
                  </select>
                </Field>
              </div>

              <div className="mt-5 grid gap-4 sm:grid-cols-3">
                <Field id="vehicle-year" label="Ano">
                  <input id="vehicle-year" type="number" min={1900} max={currentYear + 1}
                    className={input} value={form.year || ""} required
                    onChange={event => setField("year", Number(event.target.value))} />
                </Field>

                <Field id="vehicle-color" label="Cor">
                  <select id="vehicle-color" className={input} value={form.color} required
                    onChange={event => setField("color", event.target.value)}>
                    <option value="" disabled>Selecione a cor</option>
                    {vehicle?.color && !vehicleColors.includes(vehicle.color) && (
                      <option value={vehicle.color}>{vehicle.color} (cadastrada)</option>
                    )}
                    {vehicleColors.map(color => <option key={color} value={color}>{color}</option>)}
                  </select>
                </Field>

                <Field id="vehicle-plate" label="Placa">
                  <input id="vehicle-plate" className={`${input} uppercase`} value={form.plate}
                    pattern="[A-Za-z]{3}-?[0-9][A-Za-z0-9][0-9]{2}" maxLength={8}
                    placeholder="ABC1D23" title="Informe a placa no formato ABC1234 ou ABC1D23." required
                    onChange={event => setField("plate", event.target.value)} />
                </Field>
              </div>

              <div className="mt-5 grid items-start gap-4 sm:grid-cols-2">
                <Field id="vehicle-capacity"
                  label={form.type === "passageiros" ? "Assentos para passageiros" : "Capacidade de carga (kg)"}
                  help={form.type === "passageiros" ? "Não inclua o assento do motorista." : undefined}>
                  <input id="vehicle-capacity" type="number" min={1}
                    step={form.type === "passageiros" ? "1" : "0.01"} className={input}
                    value={form.capacity || ""} required
                    onChange={event => setField("capacity", Number(event.target.value))} />
                </Field>

                <Field id="vehicle-type" label="Tipo de veículo">
                  <select id="vehicle-type" className={input} value={form.type}
                    onChange={event => setField("type", event.target.value as VehicleType)}>
                    <option value="passageiros">Transporte de passageiros</option>
                    <option value="carga">Transporte de carga</option>
                  </select>
                </Field>
              </div>
            </section>

            <section className={card}>
              <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
                <h2 className="text-xl font-semibold">Fotos que passam confiança</h2>
                <p className="text-xs text-[#637479]" aria-live="polite">{form.photos.length} de {maxPhotos} fotos</p>
              </div>
              <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                {form.photos.map((photo, index) => (
                  <div key={index} className="relative h-29 overflow-hidden rounded-xl">
                    <img src={photo} alt={`Foto ${index + 1} do veículo`} className="size-full object-cover" />
                    {index === 0 && <span className="absolute bottom-2 left-2 rounded bg-black/70 px-2 py-1 text-xs text-white">Capa</span>}
                    <button type="button" disabled={busy}
                      className="absolute right-2 top-2 grid size-7 place-items-center rounded-full bg-white text-[#1d2d32] shadow-sm"
                      aria-label={`Remover foto ${index + 1}`}
                      onClick={() => setField("photos", form.photos.filter((_, position) => position !== index))}>
                      <LuX size={15} aria-hidden />
                    </button>
                  </div>
                ))}
                {form.photos.length < maxPhotos && (
                  <label className="relative flex h-29 cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[#cbd8db] p-2 text-center text-[#17695b] focus-within:ring-2 focus-within:ring-[#17695b]">
                    <LuImagePlus size={22} aria-hidden />
                    <span className="text-xs font-semibold">{readingPhotos ? "Lendo fotos…" : "Adicionar fotos"}</span>
                    <span className="text-[10px] text-[#637479]">JPG, PNG ou GIF · até 1 MB por foto</span>
                    <input id="vehicle-photo" type="file" multiple accept={photoTypes.join(",")}
                      disabled={busy} onChange={handlePhotoChange}
                      className="absolute inset-0 size-full cursor-pointer opacity-0" />
                  </label>
                )}
              </div>
            </section>

            <section className={card}>
              <h2 className="text-xl font-semibold">Sua matriz de preços</h2>
              <p className="mb-4 mt-2 text-xs text-[#637479]">O consumo é usado para estimar o custo de combustível ou recarga da viagem.</p>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field id="vehicle-fuel" label="Combustível">
                  <select id="vehicle-fuel" className={input} value={form.fuelType ?? ""}
                    onChange={event => setField("fuelType", (event.target.value as FuelType | "") || null)}>
                    <option value="">Não informado</option>
                    <option value="gasolina">Gasolina</option>
                    <option value="diesel">Diesel</option>
                    <option value="eletrico">Elétrico</option>
                  </select>
                </Field>
                <Field id="vehicle-average-consumption"
                  label={electric ? "Consumo elétrico (km/kWh)" : "Consumo de combustível (km/L)"}
                  help={electric ? "Informe quantos quilômetros o veículo percorre por kWh." : undefined}>
                  <input id="vehicle-average-consumption" type="number" min="0.01" max="99999999.99"
                    step="0.01" className={input} value={form[consumptionField] ?? ""}
                    placeholder={electric ? "Ex.: 6,2" : "Ex.: 8,5"} required
                    onChange={event => setField(consumptionField, event.target.valueAsNumber || null)} />
                </Field>
              </div>
            </section>
          </div>

          <section className={card}>
            <fieldset aria-describedby="vehicle-features-help">
              <legend className="text-xl font-semibold">Características do seu veículo</legend>
              <p id="vehicle-features-help" className="mb-3 mt-2 text-xs text-[#637479]">
                Marque as opções que se aplicam. Passageiros podem usar essas características para filtrar a busca.
              </p>
              <div className="grid">
                {featureOptions.map(feature => {
                  const Icon = vehicleFeatureIcons[feature];
                  return <label key={feature} className="flex min-h-11 cursor-pointer items-center gap-3 rounded-lg px-2 text-[13px] text-[#52676e] hover:bg-[#f3f7f7] focus-within:bg-[#f3f7f7]">
                    <input type="checkbox" name="vehicle-features" value={feature}
                      className="size-4 shrink-0 accent-[#17695b]"
                      checked={form.features.includes(feature)}
                      onChange={event => {
                        const checked = event.target.checked;
                        setForm(current => ({
                          ...current,
                          features: checked
                            ? [...current.features, feature]
                            : current.features.filter(item => item !== feature),
                        }));
                      }} />
                    <Icon size={18} className="shrink-0 text-[#17695b]" aria-hidden />
                    {vehicleFeatures[feature]}
                  </label>;
                })}
              </div>
            </fieldset>
            <div className="mt-4 border-t border-[#d9e2e4] pt-4">
              <Field id="vehicle-description" label="Observações do anúncio">
                <textarea id="vehicle-description" rows={4} maxLength={255} value={form.description}
                  onChange={event => setField("description", event.target.value)}
                  placeholder="Ex.: pets devem viajar em caixa de transporte."
                  className={`${input} h-auto py-3`} />
              </Field>
            </div>
          </section>
        </div>

        {error && <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</p>}

        <div className="mt-6 flex flex-wrap justify-end gap-3 rounded-xl bg-white p-4">
          <button type="button" onClick={onClose} disabled={busy}
            className="rounded-lg px-5 py-3 text-sm font-semibold text-[#17695b] hover:bg-[#e5f2ee] disabled:opacity-50">
            Descartar
          </button>
          <button type="submit" disabled={busy}
            className="inline-flex items-center gap-2 rounded-lg bg-[#17695b] px-5 py-3 text-sm font-semibold text-white enabled:hover:cursor-pointer hover:bg-[#125448] disabled:opacity-50">
            <LuCheck size={18} aria-hidden />
            {saving ? "Salvando..." : vehicle ? "Salvar alterações" : "Cadastrar veículo"}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
