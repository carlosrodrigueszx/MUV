export const vehicleFeatures = {
  ar: "Ar-condicionado",
  pets: "Aceita pets",
  cadeirinha: "Cadeirinha infantil",
  fumar: "Permite fumar",
  bagageiro: "Bagageiro",
  wifi: "Wi-Fi a bordo",
  usb: "Carregamento USB",
} as const;

export type VehicleFeature = keyof typeof vehicleFeatures;
