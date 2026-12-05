import type { Municipality, ProviderSearchResult } from "../provider-search/api";
import type { TripCriteria } from "../trip-planning/criteria";
import type { Itinerary } from "./itinerary";
import { vehicleFeatures } from "../vehicles/vehicleFeatures.ts";

type Place = { cidade: string; estado: string };
type Coordinates = { latitude: number; longitude: number };
type Vehicle = ProviderSearchResult["veiculosDisponiveis"][number];

export type Feature = NonNullable<Vehicle["comodidades"]>[number];
export type Sort = "recommended" | "distance" | "price" | "rating";
export type Filters = {
  maxDistance?: number;
  minPrice?: number;
  maxPrice?: number;
  features: Feature[];
  minRating?: number;
};

export const features: Record<Feature, string> = {
  ...vehicleFeatures,
  verificado: "Motorista verificado",
};

export const normalize = (value: string) =>
  value.normalize("NFD").replace(/\p{M}/gu, "").trim().replace(/\s+/g, " ").toLowerCase();

export const placeKey = ({ cidade, estado }: Place) => normalize(cidade) + "/" + normalize(estado);

export function tripPlace(point: TripCriteria["origin"]): Place | undefined {
  if (typeof point !== "string") return { cidade: point.cidade, estado: point.uf };
  const match = /^([^,]+?)\s*[-/]\s*([a-z]{2})$/i.exec(point.trim());
  return match ? { cidade: match[1], estado: match[2] } : undefined;
}

export function distanceKm(a: Coordinates, b: Coordinates) {
  const radians = (degrees: number) => degrees * Math.PI / 180;
  const lat = radians(b.latitude - a.latitude);
  const lon = radians(b.longitude - a.longitude);
  const h = Math.sin(lat / 2) ** 2 + Math.cos(radians(a.latitude)) *
    Math.cos(radians(b.latitude)) * Math.sin(lon / 2) ** 2;
  return 6371.0088 * 2 * Math.asin(Math.sqrt(Math.min(h, 1)));
}

function knownDistance(a: Place | undefined, b: Place, catalog: Map<string, Municipality>) {
  if (!a) return undefined;
  if (placeKey(a) === placeKey(b)) return 0;
  const start = catalog.get(placeKey(a));
  const end = catalog.get(placeKey(b));
  if (start?.latitude == null || start.longitude == null || end?.latitude == null || end.longitude == null) {
    return undefined;
  }
  return distanceKm({ latitude: start.latitude, longitude: start.longitude },
    { latitude: end.latitude, longitude: end.longitude });
}

const ascending = (a?: number, b?: number) =>
  a === b ? 0 : a == null ? 1 : b == null ? -1 : a - b;

const ratingOrder = (a?: number, b?: number) =>
  a == null || b == null ? ascending(a, b) : b - a;

export function proximity(regions: Place[], trip: TripCriteria, catalog: Map<string, Municipality>) {
  const origin = tripPlace(trip.origin);
  const points = [...trip.stops, trip.destination].map(tripPlace);
  const matches = regions.map(region => {
    const distance = knownDistance(origin, region, catalog);
    const routeDistances = points.map(point => knownDistance(point, region, catalog))
      .filter((value): value is number => value != null);
    const sameCity = origin && placeKey(origin) === placeKey(region);
    const sameState = origin && normalize(origin.estado) === normalize(region.estado);
    return {
      region, distance,
      tier: sameCity ? 0 : distance != null ? (distance <= 50 ? 1 : 2) : sameState ? 3 : 4,
      routeDistance: routeDistances.length ? Math.min(...routeDistances) : undefined,
    };
  });
  return matches.sort((a, b) => a.tier - b.tier || ascending(a.distance, b.distance)
    || ascending(a.routeDistance, b.routeDistance))[0];
}

function estimatedEnergyCost(vehicle: Vehicle, itinerary?: Itinerary) {
  const distance = itinerary?.percurso.distanciaKm;
  const fuel = vehicle.tipoCombustivel;
  const consumption = fuel === "eletrico" ? vehicle.consumoKmKwh : vehicle.consumoKmLitro;
  const unitPrice = fuel === "eletrico"
    ? itinerary?.precoEnergiaPorKwh
    : fuel && itinerary?.precosCombustivelPorLitro?.[fuel];
  if (!distance || distance <= 0 || !consumption || consumption <= 0 || !unitPrice || unitPrice <= 0) {
    return undefined;
  }
  return Math.round((distance / consumption) * unitPrice * 100) / 100;
}

export function vehicleResults(providers: ProviderSearchResult[], municipalities: Municipality[],
  trip: TripCriteria, itinerary?: Itinerary) {
  const catalog = new Map(municipalities.map(place => [placeKey(place), place]));
  return providers.flatMap(provider => {
    const location = proximity(provider.regioesAtendidas, trip, catalog);
    return provider.veiculosDisponiveis.filter(vehicle =>
      vehicle.modalidade !== "ENCOMENDA" && vehicle.capacidadePassageiros >= trip.passengers).map(vehicle => ({
      id: `${provider.id}-${vehicle.id}`, provider, vehicle, location,
      price: estimatedEnergyCost(vehicle, itinerary),
      rating: vehicle.motorista?.nota ?? (provider.totalAvaliacoes ? provider.avaliacaoMedia : undefined),
    }));
  });
}

export type VehicleResult = ReturnType<typeof vehicleResults>[number];

function recommended(a: VehicleResult, b: VehicleResult) {
  return (a.location?.tier ?? 5) - (b.location?.tier ?? 5)
    || ascending(a.location?.distance, b.location?.distance)
    || ascending(a.location?.routeDistance, b.location?.routeDistance)
    || ratingOrder(a.rating, b.rating)
    || ascending(a.price, b.price)
    || a.provider.id - b.provider.id || a.vehicle.id - b.vehicle.id;
}

export function filterResults(results: VehicleResult[], filters: Filters) {
  return results.filter(({ vehicle, location, price, rating }) =>
    (filters.maxDistance == null || (location?.distance != null && location.distance <= filters.maxDistance))
    && (filters.minPrice == null || (price != null && price >= filters.minPrice))
    && (filters.maxPrice == null || (price != null && price <= filters.maxPrice))
    && (filters.minRating == null || (rating != null && rating >= filters.minRating))
    && filters.features.every(feature => vehicle.comodidades?.includes(feature)));
}

type ComparadorVeiculo = (a: VehicleResult, b: VehicleResult) => number;

const comparadores: Record<Sort, ComparadorVeiculo> = {
  recommended,
  distance: (a, b) => ascending(a.location?.distance, b.location?.distance) || recommended(a, b),
  price: (a, b) => ascending(a.price, b.price) || recommended(a, b),
  rating: (a, b) => ratingOrder(a.rating, b.rating) || recommended(a, b),
};

export function sortResults(results: VehicleResult[], sort: Sort) {
  return [...results].sort(comparadores[sort]);
}

export function bestForGroup(results: VehicleResult[]) {
  return sortResults(results.filter(result => result.price != null), "price")[0]?.id;
}

interface ConsultaResultadosVeiculos {
  providers: ProviderSearchResult[];
  municipalities: Municipality[];
  trip: TripCriteria;
  itinerary?: Itinerary;
  filters: Filters;
  sort: Sort;
  visibleCount: number;
  selectedId: string | null;
}

export function prepararResultadosVeiculos({
  providers, municipalities, trip, itinerary, filters, sort, visibleCount, selectedId,
}: ConsultaResultadosVeiculos) {
  const results = vehicleResults(providers, municipalities, trip, itinerary);
  const filtered = filterResults(results, filters);
  return {
    results,
    filteredCount: filtered.length,
    best: bestForGroup(filtered),
    visible: sortResults(filtered, sort).slice(0, visibleCount),
    selected: results.find(result => result.id === selectedId),
  };
}
