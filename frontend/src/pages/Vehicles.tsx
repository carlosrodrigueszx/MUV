import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  LuBell, LuCalendarDays, LuCarFront, LuChevronDown, LuChevronRight,
  LuHeadset, LuLayoutDashboard, LuMap, LuRoute, LuShieldCheck,
  LuWallet, LuImagePlus, LuCheck, LuInfo,
} from "react-icons/lu";
import { createVehicleApi } from "../features/vehicles/api/vehicleApi";
import { useVehicles } from "../features/vehicles/hooks/useVehicles";
import { VehicleForm } from "../features/vehicles/components/VehicleForm";
import { VehicleList } from "../features/vehicles/components/VehicleList";
import type { NewVehiclePayload, Vehicle } from "../features/vehicles/types";

const navItems = [
  { label: "Visão geral", icon: LuLayoutDashboard, to: "/prestador" },
  { label: "Solicitações", icon: LuWallet, to: "/prestador/solicitacoes", badge: "3" },
  { label: "Agenda", icon: LuCalendarDays, to: "/prestador/fretes" },
  { label: "Veículo", icon: LuCarFront, to: "/prestador/veiculos", active: true },
  { label: "Meus pacotes", icon: LuMap, to: "/prestador/motoristas" },
  { label: "Financeiro", icon: LuWallet, to: "/prestador/historico" },
];

function Field({ label, value, select = false, onChange }: { label: string; value: string | number; select?: boolean; onChange?: (value: string) => void }) {
  return <label className="block min-w-0 text-xs font-semibold text-[#637479]">
    {label}<span className="mt-1.5 flex h-12 items-center justify-between rounded-lg border border-[#dfe6e7] bg-white px-3 text-[13px] font-normal text-[#1d2d32]"><input value={value} onChange={event => onChange?.(event.target.value)} className="min-w-0 flex-1 bg-transparent outline-none"/>{select && <LuChevronDown size={16} className="shrink-0 text-[#8b9a9e]" />}</span>
  </label>;
}

export default function Vehicles() {
  const api = useMemo(() => createVehicleApi(), []);
  const { vehicles, loading, error, createVehicle, updateVehicle } = useVehicles(api);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);
  const vehicle = vehicles.find(item => item.id === selectedVehicleId) ?? vehicles[0];
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [createFormOpen, setCreateFormOpen] = useState(false);
  const [vehicleListOpen, setVehicleListOpen] = useState(false);
  const [form, setForm] = useState<NewVehiclePayload>({ type: "passageiros", brand: "", model: "", year: new Date().getFullYear(), plate: "", color: "", capacity: 1, averageConsumptionKmPerLiter: 0, description: "", photo: null });

  useEffect(() => {
    if (vehicle) setForm({ type: vehicle.type, brand: vehicle.brand, model: vehicle.model, year: vehicle.year, plate: vehicle.plate, color: vehicle.color, capacity: vehicle.capacity, averageConsumptionKmPerLiter: vehicle.averageConsumptionKmPerLiter ?? 0, description: vehicle.description, photo: null });
  }, [vehicle]);

  function changeField<K extends keyof NewVehiclePayload>(key: K, value: string) {
    setSaved(false);
    setForm(current => ({ ...current, [key]: key === "year" || key === "capacity" || key === "averageConsumptionKmPerLiter" ? Number(value) : value }));
  }

  async function saveVehicle() {
    setSaving(true);
    try {
      if (vehicle) await updateVehicle(vehicle.id, form);
      else await createVehicle(form);
      setSaved(true);
    }
    finally { setSaving(false); }
  }

  async function createVehicleFromForm(payload: NewVehiclePayload) {
    await createVehicle(payload);
    setCreateFormOpen(false);
  }

  function selectVehicle(item: Vehicle) {
    setSelectedVehicleId(item.id);
    setVehicleListOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return <div className="flex min-h-screen bg-[#f5f7f8] text-[#1d2d32]" style={{ fontFamily: "Inter, ui-sans-serif, system-ui, sans-serif" }}>
    <aside className="sticky top-0 flex h-screen w-[232px] shrink-0 flex-col gap-[30px] border-r border-[#dfe6e7] bg-white px-5 pt-7">
      <Link to="/" className="flex items-center gap-[9px]"><span className="flex h-8 w-8 items-center justify-center rounded-[10px] bg-[#17695b] text-white"><LuRoute size={20} /></span><b className="text-[25px] text-[#104e43]">MUV</b></Link>
      <span className="w-fit rounded-full bg-[#eff3f4] px-2.5 py-[5px] text-[11px] font-semibold text-[#637479]">PORTAL DO MOTORISTA</span>
      <nav className="flex flex-col gap-[7px]">{navItems.map(({ label, icon: Icon, to, badge, active }) => <Link key={label} to={to} className={`flex h-[46px] items-center gap-3 rounded-[10px] px-[13px] text-[13px] ${active ? "bg-[#e5f2ee] font-semibold text-[#17695b]" : "text-[#637479]"}`}><Icon size={19}/>{label}{badge && <span className="rounded-md bg-[#17695b] px-1.5 py-0.5 text-[10px] text-white">{badge}</span>}</Link>)}</nav>
      <div className="mt-auto mb-6 space-y-3"><div className="rounded-xl bg-[#f5f7f8] p-[15px]"><LuHeadset className="text-[#17695b]"/><b className="mt-2 block text-[13px]">Conte com a gente</b><p className="mt-2 text-[11px] leading-4 text-[#637479]">Suporte humano para você seguir tranquilo.</p><a className="mt-2 block text-xs font-semibold text-[#17695b]" href="#">Falar com o suporte ↗</a></div><div className="border-t border-[#dfe6e7] pt-4 text-xs"><b>Prestador MUV</b><p className="mt-1 text-[#637479]">★ 4,98 · Verificado</p><a className="mt-3 block text-[11px] text-[#637479]" href="#">Ir para o portal do passageiro ↗</a></div></div>
    </aside>
    <div className="min-w-0 flex-1">
      <header className="flex h-20 items-center justify-between bg-white px-9"><div className="flex items-center gap-2.5 text-[13px] text-[#637479]">Área do motorista <LuChevronRight size={14}/><b className="text-[#1d2d32]">Gestão de Veículos</b></div><div className="flex items-center gap-5"><span className="h-[22px] w-px bg-[#dfe6e7]"/><LuBell size={20} className="text-[#637479]"/><span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#e5f2ee] text-xs font-bold text-[#17695b]">CM</span></div></header>
      <main className="px-9 pt-8 pb-8">
        <h1 className="text-[30px] font-bold leading-9">Seu carro, suas condições</h1><p className="mt-1.5 text-sm text-[#637479]">Mantenha o perfil completo e defina como quer trabalhar.</p>
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-b border-[#dfe6e7] text-[13px]"><div className="flex gap-7"><span className="border-b-2 border-[#17695b] pb-3 font-semibold text-[#17695b]">Veículo e documentos</span><a className="pb-3 text-[#637479]" href="#preview">Prévia do anúncio ↗</a></div><div className="mb-2 flex flex-wrap items-center gap-3">{vehicles.length > 1 && <label className="text-xs text-[#637479]">Veículo<select aria-label="Selecionar veículo" value={vehicle?.id ?? ""} onChange={event => setSelectedVehicleId(event.target.value)} className="ml-2 rounded-lg border border-[#dfe6e7] bg-white px-3 py-2 text-[#1d2d32]">{vehicles.map(item => <option key={item.id} value={item.id}>{item.brand} {item.model} · {item.plate}</option>)}</select></label>}<button type="button" onClick={() => setCreateFormOpen(true)} className="rounded-lg bg-[#17695b] px-4 py-2.5 text-xs font-semibold text-white">+ Cadastrar veículo</button><button type="button" onClick={() => setVehicleListOpen(open => !open)} className="rounded-lg border border-[#dfe6e7] bg-white px-4 py-2.5 text-xs font-semibold text-[#17695b]">{vehicleListOpen ? "Ocultar lista" : "Ver veículos"}</button></div></div>
        {error && <p role="alert" className="mt-4 text-sm text-red-600">{error}</p>}
        {loading ? <p className="mt-6 text-sm text-[#637479]">Carregando veículos...</p> : <>
        {createFormOpen && <div className="mt-5"><VehicleForm vehicle={null} onSubmit={createVehicleFromForm} onClose={() => setCreateFormOpen(false)} /></div>}
        {vehicleListOpen && <div className="mt-5"><VehicleList vehicles={vehicles} onEdit={selectVehicle} /></div>}
        <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1.7fr)_minmax(340px,1fr)]">
          <div className="space-y-5">
            <section className="rounded-2xl border border-[#dfe6e7] bg-white p-6 shadow-[0_4px_10px_#1d2d320d]"><h2 className="mb-5 text-xl font-semibold">Informações do veículo</h2><div className="grid gap-x-4 gap-y-5 sm:grid-cols-2"><Field label="Marca" value={form.brand} onChange={value=>changeField("brand",value)} select/><Field label="Modelo / versão" value={form.model} onChange={value=>changeField("model",value)} select/><Field label="Ano" value={form.year} onChange={value=>changeField("year",value)} select/><Field label="Cor" value={form.color} onChange={value=>changeField("color",value)} select/><Field label="Placa" value={form.plate} onChange={value=>changeField("plate",value)}/><Field label="Assentos para passageiros" value={form.capacity} onChange={value=>changeField("capacity",value)} select/><Field label="Consumo médio (km/L)" value={form.averageConsumptionKmPerLiter || ""} onChange={value=>changeField("averageConsumptionKmPerLiter",value)}/><Field label="Bagagem" value=""/></div><p className="mt-2 text-[11px] text-[#637479]">Não inclua o assento do motorista.</p></section>
            <section className="rounded-2xl border border-[#dfe6e7] bg-white p-6 shadow-[0_4px_10px_#1d2d320d]"><div className="mb-4 flex items-center justify-between"><h2 className="text-xl font-semibold">Fotos que passam confiança</h2><span className="text-[11px] text-[#637479]">{vehicle?.photo ? "1 foto" : "0 fotos"}</span></div><div className="grid grid-cols-2 gap-3 sm:grid-cols-4">{vehicle?.photo && <img src={vehicle.photo} alt={`${vehicle.brand} ${vehicle.model}`} className="h-[116px] w-full rounded-xl object-cover"/>}<label className="flex h-[116px] cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-[#d3dfe1] text-center text-xs font-semibold text-[#17695b]"><LuImagePlus size={22}/><span className="mt-2">Adicionar fotos</span><small className="mt-1 font-normal text-[#637479]">JPG ou PNG · até 1 MB</small><input type="file" accept="image/png,image/jpeg" className="sr-only"/></label></div></section>
            <section className="rounded-2xl border border-[#dfe6e7] bg-white p-6 shadow-[0_4px_10px_#1d2d320d]"><div className="flex justify-between"><h2 className="text-xl font-semibold">Sua matriz de preços</h2><LuInfo size={19} className="text-[#637479]"/></div><p className="mt-3 text-[11px] leading-4 text-[#637479]">O sistema usa estas tarifas para estimar as viagens. Você pode ajustar cada solicitação antes de aceitar.</p><div className="mt-5 grid gap-4 sm:grid-cols-3"><Field label="Combustível" value=""/><Field label="Consumo de Combustível" value={vehicle?.averageConsumptionKmPerLiter ? `${vehicle.averageConsumptionKmPerLiter} km/L` : ""}/><Field label="Valor mínimo por viagem" value=""/></div></section>
          </div>
          <div className="space-y-5">
            <section className="rounded-2xl border border-[#dfe6e7] bg-white p-6 shadow-[0_4px_10px_#1d2d320d]"><h2 className="mb-5 text-xl font-semibold">Regras do serviço</h2>{["Ar-condicionado","Combustível incluso","Pedágios inclusos","Aceita pets em caixa","Cadeirinha sob solicitação","Permitir fumar"].map((item,index)=><label key={item} className="mb-3 flex items-center gap-2.5 text-[13px] text-[#637479]"><input type="checkbox" defaultChecked={index < 5} className="h-4 w-4 accent-[#17695b]"/>{item}</label>)}<div className="mt-5 border-t border-[#dfe6e7] pt-5"><label className="text-xs font-semibold text-[#637479]">Observações do anúncio<textarea value={form.description} onChange={event=>changeField("description",event.target.value)} rows={3} className="mt-2 w-full resize-none rounded-lg border border-[#dfe6e7] p-3 text-[13px] font-normal text-[#1d2d32]"/></label></div></section>
            <aside className="flex gap-3 rounded-xl bg-[#e5f2ee] p-4 text-[#17695b]"><LuShieldCheck size={20} className="shrink-0"/><div><b className="text-xs">Um perfil completo abre caminhos</b><p className="mt-1 text-[11px] leading-4 text-[#637479]">Fotos nítidas e regras transparentes ajudam passageiros a escolher você com segurança.</p></div></aside>
          </div>
        </div>
        <div className="mt-6 flex min-h-20 flex-wrap items-center justify-between gap-4 rounded-xl bg-white px-[18px] py-4"><span className="text-[11px] text-[#637479]">{saved ? "Alterações salvas." : "Atualize os dados do veículo."}</span><div className="flex items-center gap-3"><button type="button" onClick={()=>setSaved(false)} className="px-4 py-2 text-[13px] font-semibold text-[#17695b]">Descartar</button><button type="button" onClick={saveVehicle} disabled={saving} className="flex items-center gap-2 rounded-[10px] bg-[#17695b] px-5 py-3 text-[13px] font-semibold text-white disabled:opacity-50"><LuCheck size={17}/>{saving ? "Salvando..." : "Salvar alterações"}</button></div></div>
        </>}
      </main>
    </div>
  </div>;
}
