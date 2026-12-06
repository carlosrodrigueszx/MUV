import type { AccountProfile, FreightHistoryFilters } from "../types";
import { currentYearMonth } from "../period";

interface HistoryFiltersProps {
  filters: FreightHistoryFilters;
  fretesEmpresa?: boolean;
  allowedProfiles: AccountProfile[];
  onChange: (filters: FreightHistoryFilters) => void;
  onSubmit: () => void;
}

const fieldClassName =
  "h-12 w-full cursor-pointer rounded-lg border border-slate-200 bg-[#F4F6F7] px-3 text-sm text-slate-700 outline-none transition focus:border-[#176A5B] focus:ring-2 focus:ring-[#176A5B]/10";

const profileLabels: Record<AccountProfile, string> = {
  cliente: "Cliente",
  prestador: "Prestador",
};

const monthLabels = [
  "Janeiro", "Fevereiro", "Março", "Abril", "Maio", "Junho",
  "Julho", "Agosto", "Setembro", "Outubro", "Novembro", "Dezembro",
];

function periodYears(...values: string[]) {
  const currentYear = Number(currentYearMonth().slice(0, 4));
  const years = new Set(Array.from({ length: 12 }, (_, index) => currentYear + 1 - index));
  values.forEach((value) => {
    const year = Number(value.slice(0, 4));
    if (Number.isInteger(year)) years.add(year);
  });
  return [...years].sort((first, second) => second - first);
}

function MonthYearSelect({
  label,
  value,
  years,
  onChange,
}: {
  label: string;
  value: string;
  years: number[];
  onChange: (value: string) => void;
}) {
  const [year, month] = value.split("-");
  return (
    <fieldset className="space-y-2">
      <legend className="text-xs font-semibold text-slate-500">{label}</legend>
      <div className="grid grid-cols-[minmax(0,2fr)_minmax(6rem,1fr)] gap-2">
        <select
          aria-label={`${label}: mês`}
          className={fieldClassName}
          value={month}
          onChange={(event) => onChange(`${year}-${event.target.value}`)}
        >
          {monthLabels.map((monthLabel, index) => (
            <option key={monthLabel} value={String(index + 1).padStart(2, "0")}>{monthLabel}</option>
          ))}
        </select>
        <select
          aria-label={`${label}: ano`}
          className={fieldClassName}
          value={year}
          onChange={(event) => onChange(`${event.target.value}-${month}`)}
        >
          {years.map((availableYear) => (
            <option key={availableYear} value={availableYear}>{availableYear}</option>
          ))}
        </select>
      </div>
    </fieldset>
  );
}

export function HistoryFilters({ filters, fretesEmpresa, allowedProfiles, onChange, onSubmit }: HistoryFiltersProps) {
  const customPeriod = filters.periodPreset === "custom";
  const years = periodYears(filters.periodStart, filters.periodEnd);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
      <h2 className="mb-5 text-lg font-bold text-slate-800">{fretesEmpresa ? "Filtre os fretes ativos" : "Encontre um registro"}</h2>
      <form
        className={`grid grid-cols-1 items-end gap-4 sm:grid-cols-2 ${fretesEmpresa
          ? "lg:grid-cols-[1fr_1fr_auto]"
          : "lg:grid-cols-[1fr_1fr_1fr_1fr_auto]"}`}
        onSubmit={(event) => {
          event.preventDefault();
          onSubmit();
        }}
      >
        {!fretesEmpresa && <label className="space-y-2 text-xs font-semibold text-slate-500">
          <span>Perfil</span>
          <select
            className={fieldClassName}
            value={filters.profile}
            onChange={(event) => onChange({ ...filters, profile: event.target.value as FreightHistoryFilters["profile"] })}
          >
            {allowedProfiles.map((profile) => (
              <option key={profile} value={profile}>{profileLabels[profile]}</option>
            ))}
          </select>
        </label>}

        <label className="space-y-2 text-xs font-semibold text-slate-500">
          <span>Modalidade</span>
          <select
            className={fieldClassName}
            value={filters.modality}
            onChange={(event) => onChange({ ...filters, modality: event.target.value as FreightHistoryFilters["modality"] })}
          >
            <option value="todas">Todas</option>
            <option value="Encomendas">Encomendas</option>
            <option value="Pessoas">Pessoas</option>
          </select>
        </label>

        {!fretesEmpresa && <label className="space-y-2 text-xs font-semibold text-slate-500">
          <span>Situação</span>
          <select
            className={fieldClassName}
            value={filters.status}
            onChange={(event) => onChange({ ...filters, status: event.target.value as FreightHistoryFilters["status"] })}
          >
            <option value="todas">Todas</option>
            <option value="Contratado">Contratado</option>
            <option value="Concluído">Concluído</option>
            <option value="Cancelado">Cancelado</option>
            <option value="Encerrado sem conclusão">Encerrado sem conclusão</option>
            <option value="Proposta enviada">Proposta enviada</option>
          </select>
        </label>}

        <label className="space-y-2 text-xs font-semibold text-slate-500">
          <span>Período</span>
          <select
            className={fieldClassName}
            value={filters.periodPreset}
            onChange={(event) => {
              const periodPreset = event.target.value as FreightHistoryFilters["periodPreset"];
              const currentMonth = currentYearMonth();
              onChange({
                ...filters,
                periodPreset,
                periodStart: periodPreset === "custom" ? filters.periodStart || currentMonth : "",
                periodEnd: periodPreset === "custom" ? filters.periodEnd || currentMonth : "",
              });
            }}
          >
            <option value="all">Todos os períodos</option>
            <option value="current-month">Este mês</option>
            <option value="last-3-months">Últimos 3 meses</option>
            <option value="last-6-months">Últimos 6 meses</option>
            <option value="current-year">Este ano</option>
            <option value="custom">Período personalizado</option>
          </select>
        </label>

        {customPeriod && (
          <div className="grid grid-cols-1 gap-3 sm:col-span-2 sm:grid-cols-2 lg:col-span-full">
            <MonthYearSelect
              label="De"
              value={filters.periodStart}
              years={years}
              onChange={(periodStart) => onChange({
                ...filters,
                periodStart,
                periodEnd: periodStart > filters.periodEnd ? periodStart : filters.periodEnd,
              })}
            />
            <MonthYearSelect
              label="Até"
              value={filters.periodEnd}
              years={years}
              onChange={(periodEnd) => onChange({
                ...filters,
                periodStart: periodEnd < filters.periodStart ? periodEnd : filters.periodStart,
                periodEnd,
              })}
            />
          </div>
        )}

        <button
          type="submit"
          className="h-11 cursor-pointer rounded-lg bg-[#176A5B] px-5 text-sm font-bold text-white transition hover:bg-[#115448] sm:col-span-2 lg:col-span-1"
        >
          Filtrar
        </button>
      </form>
    </section>
  );
}
