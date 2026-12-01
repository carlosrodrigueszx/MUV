import type { NewVehiclePayload, Vehicle } from "../types";

export interface VehicleApi {
  listVehicles(): Promise<Vehicle[]>;
  getVehicle(id: string): Promise<Vehicle | null>;
  createVehicle(payload: NewVehiclePayload): Promise<Vehicle>;
  updateVehicle(id: string, payload: NewVehiclePayload): Promise<Vehicle>;
}

interface VehicleResponse extends Omit<Vehicle, "id"> {
  id: number | string;
}

interface CsrfResponse {
  headerName: string;
  token: string;
}

const apiBase = (import.meta.env.VITE_API_BASE_URL ?? "")
  .replace(/\/+$/, "");

async function vehiclePayload(payload: NewVehiclePayload) {
  return {
    type: payload.type,
    brand: payload.brand,
    model: payload.model,
    year: payload.year,
    plate: payload.plate,
    color: payload.color,
    capacity: payload.capacity,
    fuelType: payload.fuelType ?? null,
    luggage: payload.luggage?.trim() || null,
    minTripValue: payload.minTripValue ?? null,
    averageConsumptionKmPerLiter: payload.averageConsumptionKmPerLiter,
    photo: payload.photo ? await readPhoto(payload.photo) : null,
    description: payload.description,
  };
}

function toVehicle(vehicle: VehicleResponse): Vehicle {
  return { ...vehicle, id: String(vehicle.id), photo: vehicle.photo ?? null };
}

function readPhoto(file: File): Promise<string> {
  if (file.size > 1_048_576) {
    return Promise.reject(new Error("A foto deve ter no máximo 1 MB."));
  }
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error("Não foi possível ler a foto."));
    reader.readAsDataURL(file);
  });
}

async function responseError(response: Response): Promise<Error> {
  const raw = await response.text().catch(() => "");
  if (response.status === 403 && raw.trim() === "Invalid CORS request") {
    return new Error("HTTP 403: o backend recusou a origem do frontend (CORS).");
  }

  let detail: string | undefined;
  try {
    const body = JSON.parse(raw) as { detail?: string; message?: string } | null;
    detail = body?.detail ?? body?.message;
  } catch {
    // Some server and proxy errors have no JSON response.
  }

  if (detail) return new Error(detail);
  if (response.status !== 401 && response.status !== 403) {
    return new Error(`HTTP ${response.status}: operação não concluída.`);
  }
  if (response.status === 401) return new Error("Sessão expirada (HTTP 401). Entre novamente.");
  if (response.status === 403) {
    return new Error("A API recusou a operação (HTTP 403). Entre novamente e tente cadastrar.");
  }
  return new Error(`Não foi possível concluir a operação (HTTP \${response.status}).`);
}

async function csrf(): Promise<CsrfResponse> {
  const response = await fetch(`${apiBase}/api/auth/csrf`, {
    credentials: "include",
  });
  if (!response.ok) throw await responseError(response);
  return response.json() as Promise<CsrfResponse>;
}

export function createVehicleApi(): VehicleApi {
  return {
    async listVehicles() {
      const response = await fetch(`${apiBase}/api/veiculos`, {
        credentials: "include",
      });
      if (!response.ok) throw await responseError(response);
      const vehicles = await response.json() as VehicleResponse[];
      return vehicles.map(toVehicle);
    },

    async getVehicle(id) {
      const response = await fetch(`${apiBase}/api/veiculos/${encodeURIComponent(id)}`, {
        credentials: "include",
      });
      if (response.status === 404) return null;
      if (!response.ok) throw await responseError(response);
      return toVehicle(await response.json() as VehicleResponse);
    },

    async createVehicle(payload) {
      const token = await csrf();
      const response = await fetch(`${apiBase}/api/veiculos`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", [token.headerName]: token.token },
        body: JSON.stringify(await vehiclePayload(payload)),
      });
      if (!response.ok) throw await responseError(response);
      return toVehicle(await response.json() as VehicleResponse);
    },

    async updateVehicle(id, payload) {
      const token = await csrf();
      const response = await fetch(`${apiBase}/api/veiculos/${encodeURIComponent(id)}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json", [token.headerName]: token.token },
        body: JSON.stringify(await vehiclePayload(payload)),
      });
      if (!response.ok) throw await responseError(response);
      return toVehicle(await response.json() as VehicleResponse);
    },
  };
}
