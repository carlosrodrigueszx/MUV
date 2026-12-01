
export type FuelType = "flex" | "gasolina" | "etanol" | "diesel" | "hybrid" | "electric" | "gnv";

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
  fuelType?: FuelType | null;
  luggage?: string | null;
  minTripValue?: number | null;
  description: string;
  status: "ativo" | "inativo";
  photo?: string | null;
}

export interface NewVehiclePayload {
  type: VehicleType;
  brand: string;
  model: string;
  year: number;
  plate: string;
  color: string;
  capacity: number;
  averageConsumptionKmPerLiter: number;
  fuelType?: FuelType | null;
  luggage?: string | null;
  minTripValue?: number | null;
  description: string;
  photo: File | null;
}
