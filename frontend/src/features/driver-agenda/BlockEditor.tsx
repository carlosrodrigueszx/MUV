import { useRef, useState, type FormEvent } from "react";
import { LuCheck, LuLockKeyhole } from "react-icons/lu";
import type { Block, BlockPayload } from "./api";
import { dayTitle, overlapsBlock, time } from "./dates";

const field = "mt-1.5 h-12 w-full min-w-0 rounded-lg border border-[#dfe6e7] bg-white px-3 text-[13px] font-normal text-[#1d2d32]";
const label = "block text-xs font-semibold text-[#637479]";

interface BlockEditorProps {
  day: string;
  block?: Block;
  blocks: Block[];
  busy: boolean;
  onSave: (id: string, payload: BlockPayload, isNew: boolean) => Promise<void>;
  onRemove: (id: string) => Promise<void>;
}

export function BlockEditor({ day, block, blocks, busy, onSave, onRemove }: BlockEditorProps) {
  const [date, setDate] = useState(block?.data ?? day);
  const [start, setStart] = useState(block?.inicio ? time(block.inicio) : "");
  const [end, setEnd] = useState(block?.fim ? time(block.fim) : "");
  const [allDay, setAllDay] = useState(!!block && !block.inicio);
  const [reason, setReason] = useState(block?.motivo ?? "");
  const [weekly, setWeekly] = useState(block?.semanal ?? false);
  const [validation, setValidation] = useState("");
  const newId = useRef<string | undefined>(undefined);
  const draft = { data: date, inicio: allDay ? null : start, fim: allDay ? null : end,
    motivo: reason.trim(), semanal: weekly };
  const scheduleChanged = !block || block.data !== date || block.semanal !== weekly
    || (block.inicio ? time(block.inicio) : null) !== draft.inicio
    || (block.fim ? time(block.fim) : null) !== draft.fim;
  const conflict = date && scheduleChanged && (allDay || (start && end && start < end))
    && blocks.some(existing => existing.id !== block?.id && overlapsBlock(draft, existing));

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy || conflict) return;
    if (!allDay && start >= end) {
      setValidation("O horário de fim deve ser posterior ao de início.");
      return;
    }
    setValidation("");
    const id = block?.id ?? (newId.current ??= crypto.randomUUID());
    void onSave(id, draft, !block);
  }

  return (
    <section aria-labelledby="agenda-editor-heading" className="rounded-2xl border border-[#dfe6e7] bg-white p-5 shadow-sm sm:p-[23px]">
      <div className="flex items-center justify-between gap-3">
        <h2 id="agenda-editor-heading" className="text-lg font-semibold">{block ? "Horário bloqueado" : "Bloquear horário"}</h2>
        <LuLockKeyhole size={19} className="shrink-0 text-[#17695b]" aria-hidden />
      </div>
      <p className="mt-4 inline-block rounded-full bg-[#eff3f4] px-2.5 py-1.5 text-[11px] font-semibold text-[#637479] first-letter:uppercase">
        {dayTitle(day)}
      </p>
      <form className="mt-[18px]" onSubmit={submit}>
        <fieldset disabled={busy} className="min-w-0 space-y-[18px] disabled:opacity-65">
          <label className={label}>
            {block?.semanal ? "Data inicial da série" : "Data"}
            <input type="date" className={field} required min="0001-01-01" max="9999-12-31"
              value={date} onChange={event => setDate(event.target.value)} />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className={label}>
              Início
              <input type="time" className={`${field} disabled:bg-[#f5f7f8]`} required={!allDay} disabled={allDay}
                value={allDay ? "" : start} onChange={event => { setStart(event.target.value); setValidation(""); }} />
            </label>
            <label className={label}>
              Fim
              <input type="time" className={`${field} disabled:bg-[#f5f7f8]`} required={!allDay} disabled={allDay}
                value={allDay ? "" : end} onChange={event => { setEnd(event.target.value); setValidation(""); }} />
            </label>
          </div>
          <label className="flex items-center gap-2.5 text-[13px] text-[#637479]">
            <input type="checkbox" className="size-[17px] accent-[#17695b]" checked={allDay}
              onChange={event => { setAllDay(event.target.checked); setValidation(""); }} />
            Bloquear o dia inteiro
          </label>
          <label className={label}>
            Motivo (apenas para você)
            <input type="text" className={field} maxLength={255} value={reason} onChange={event => setReason(event.target.value)} />
          </label>
          <label className={label}>
            Repetir
            <select className={field} value={weekly ? "weekly" : "none"} onChange={event => setWeekly(event.target.value === "weekly")}>
              <option value="none">Não se repete</option>
              <option value="weekly">Toda semana</option>
            </select>
          </label>
          {block?.semanal && <p className="text-xs text-[#637479]">As alterações se aplicam à série inteira.</p>}
          {conflict && <p role="alert" className="text-sm text-red-700">O período coincide com um bloqueio existente.</p>}
          {validation && <p role="alert" className="text-sm text-red-700">{validation}</p>}
          <div className="space-y-4 border-t border-[#dfe6e7] pt-4">
            <button type="submit" disabled={!!conflict} className="flex h-11 w-full items-center justify-center gap-2 rounded-[10px] bg-[#17695b] px-3 text-[13px] font-semibold text-white enabled:hover:bg-[#104e43] disabled:opacity-50">
              <LuCheck size={18} aria-hidden /> Salvar bloqueio
            </button>
            {block && (
              <button type="button" onClick={() => void onRemove(block.id)}
                className="min-h-9 w-full rounded-[10px] bg-[#fbeded] px-2 py-2 text-[13px] font-semibold text-[#b53737] hover:bg-red-100">
                {block.semanal ? "Remover série de bloqueios" : "Remover bloqueio"}
              </button>
            )}
          </div>
        </fieldset>
      </form>
    </section>
  );
}
