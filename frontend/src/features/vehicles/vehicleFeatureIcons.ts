import { LuBaby, LuCigarette, LuLuggage, LuPawPrint, LuSnowflake, LuUsb, LuWifi } from "react-icons/lu";
import type { IconType } from "react-icons";
import type { VehicleFeature } from "./vehicleFeatures";

export const vehicleFeatureIcons: Record<VehicleFeature, IconType> = {
  ar: LuSnowflake,
  pets: LuPawPrint,
  cadeirinha: LuBaby,
  fumar: LuCigarette,
  bagageiro: LuLuggage,
  wifi: LuWifi,
  usb: LuUsb,
};
