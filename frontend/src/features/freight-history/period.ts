import type { FreightHistoryFilters } from "./types.ts";

export interface FreightHistoryPeriodRange {
  start?: string;
  end?: string;
}

function formatYearMonth(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}`;
}

function shiftMonth(date: Date, amount: number) {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

export function currentYearMonth(now = new Date()) {
  return formatYearMonth(now);
}

export function resolvePeriodRange(
  filters: Pick<FreightHistoryFilters, "periodPreset" | "periodStart" | "periodEnd">,
  now = new Date(),
): FreightHistoryPeriodRange {
  const current = currentYearMonth(now);

  switch (filters.periodPreset) {
    case "current-month":
      return { start: current, end: current };
    case "last-3-months":
      return { start: formatYearMonth(shiftMonth(now, -2)), end: current };
    case "last-6-months":
      return { start: formatYearMonth(shiftMonth(now, -5)), end: current };
    case "current-year":
      return { start: `${now.getFullYear()}-01`, end: current };
    case "custom":
      if (!filters.periodStart || !filters.periodEnd) return {};
      if (filters.periodStart > filters.periodEnd) {
        throw new Error("O período inicial não pode ser posterior ao período final.");
      }
      return { start: filters.periodStart, end: filters.periodEnd };
    default:
      return {};
  }
}
