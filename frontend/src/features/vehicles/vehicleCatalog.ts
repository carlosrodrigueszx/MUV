export interface VehicleModelOption {
  name: string;
  defaultSeats: number;
}

export interface VehicleBrandOption {
  name: string;
  models: VehicleModelOption[];
}

export const vehicleCatalog: VehicleBrandOption[] = [
  { name: "Audi", models: [{ name: "Q3 2.0 TFSI", defaultSeats: 5 }, { name: "A4 2.0 TFSI", defaultSeats: 5 }] },
  { name: "BMW", models: [{ name: "X1 sDrive20i", defaultSeats: 5 }, { name: "320i", defaultSeats: 5 }] },
  { name: "BYD", models: [{ name: "Dolphin GS", defaultSeats: 5 }, { name: "Song Plus", defaultSeats: 5 }] },
  { name: "Caoa Chery", models: [{ name: "Tiggo 5X Pro", defaultSeats: 5 }, { name: "Tiggo 8 Pro", defaultSeats: 7 }] },
  { name: "Chevrolet", models: [{ name: "Onix 1.0 Turbo LT", defaultSeats: 5 }, { name: "Spin Premier 1.8", defaultSeats: 7 }, { name: "S10 LTZ", defaultSeats: 5 }] },
  { name: "Citroën", models: [{ name: "C3 Feel", defaultSeats: 5 }, { name: "C4 Cactus Feel", defaultSeats: 5 }] },
  { name: "Fiat", models: [{ name: "Argo Drive 1.0", defaultSeats: 5 }, { name: "Doblò Essence", defaultSeats: 7 }, { name: "Strada Cabine Simples", defaultSeats: 2 }] },
  { name: "Ford", models: [{ name: "Territory Titanium", defaultSeats: 5 }, { name: "Ranger XLT", defaultSeats: 5 }] },
  { name: "Honda", models: [{ name: "City Sedan", defaultSeats: 5 }, { name: "HR-V EXL", defaultSeats: 5 }] },
  { name: "Hyundai", models: [{ name: "HB20 1.0 Sense", defaultSeats: 5 }, { name: "Creta Comfort", defaultSeats: 5 }] },
  { name: "Jeep", models: [{ name: "Renegade Sport", defaultSeats: 5 }, { name: "Commander Limited", defaultSeats: 7 }] },
  { name: "Mercedes-Benz", models: [{ name: "Sprinter 417", defaultSeats: 15 }, { name: "Vito Tourer", defaultSeats: 8 }] },
  { name: "Mitsubishi", models: [{ name: "L200 Triton", defaultSeats: 5 }, { name: "Pajero Sport", defaultSeats: 7 }] },
  { name: "Nissan", models: [{ name: "Kicks Advance", defaultSeats: 5 }, { name: "Frontier Attack", defaultSeats: 5 }] },
  { name: "Peugeot", models: [{ name: "208 Allure", defaultSeats: 5 }, { name: "2008 Allure", defaultSeats: 5 }] },
  { name: "Renault", models: [{ name: "Duster Intense", defaultSeats: 5 }, { name: "Master Minibus", defaultSeats: 16 }] },
  { name: "Toyota", models: [{ name: "Corolla 2.0 XEi", defaultSeats: 5 }, { name: "Hilux CD SRX", defaultSeats: 5 }, { name: "SW4 Diamond", defaultSeats: 7 }] },
  { name: "Volkswagen", models: [{ name: "T-Cross Comfortline", defaultSeats: 5 }, { name: "Virtus Comfortline", defaultSeats: 5 }, { name: "Kombi Standard", defaultSeats: 8 }] },
];

export const vehicleColors = ["Branco", "Preto", "Prata", "Cinza", "Vermelho", "Azul", "Verde", "Amarelo", "Bege", "Marrom", "Dourado", "Laranja"];

