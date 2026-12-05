import type { VehicleFeature } from "./vehicleFeatures";

export type FuelType = "gasolina" | "diesel" | "eletrico";

export type VehicleType = "passageiros" | "carga";

export interface Vehicle {
  id: string;
  type: VehicleType;
  brand: string;
  model: string;
  year: number;
  plate: string;
  color: string;
  capacity: number;
  averageConsumptionKmPerLiter: number | null;
  averageConsumptionKmPerKwh?: number | null;
  fuelType?: FuelType | null;
  description: string;
  features?: VehicleFeature[];
  status: "ativo" | "inativo";
  photo?: string | null;
  photos?: string[] | null;
}

export interface NewVehiclePayload {
  type: VehicleType;
  brand: string;
  model: string;
  year: number;
  plate: string;
  color: string;
  capacity: number;
  averageConsumptionKmPerLiter: number | null;
  averageConsumptionKmPerKwh?: number | null;
  fuelType?: FuelType | null;
  description: string;
  features: VehicleFeature[];
  photos: string[];
}
