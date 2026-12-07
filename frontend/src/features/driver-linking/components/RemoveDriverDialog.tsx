import { useEffect, useId, useRef, useState } from "react";
import type { OrganizationDriver } from "../types";

interface RemoveDriverDialogProps {
  driver: OrganizationDriver;
  onClose: () => void;
  onRemove: (id: string) => Promise<void>;
}

export function RemoveDriverDialog({ driver, onClose, onRemove }: RemoveDriverDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const [removing, setRemoving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  async function confirmRemoval() {
    setRemoving(true);
    setError(null);
    try {
      await onRemove(driver.id);
      onClose();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Não foi possível remover o motorista.");
      setRemoving(false);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      className="m-auto w-[calc(100%-2rem)] max-w-md rounded-xl bg-white p-6 shadow-xl backdrop:bg-black/40"
      onCancel={(event) => {
        event.preventDefault();
        if (!removing) onClose();
      }}
    >
      <h2 id={titleId} className="text-lg font-bold text-[#1d2d32]">Remover motorista?</h2>
      <p id={descriptionId} className="mt-2 text-sm leading-6 text-[#637479]">
        {driver.name} será desvinculado desta organização e continuará com sua conta ativa.
      </p>
      {error && <p role="alert" className="mt-3 text-sm text-[#b42318]">{error}</p>}
      <div className="mt-5 flex justify-end gap-3">
        <button type="button" autoFocus disabled={removing} onClick={onClose}
          className="min-h-11 rounded-lg px-4 text-sm font-semibold text-[#637479] hover:bg-[#f5f7f8] disabled:opacity-50">
          Cancelar
        </button>
        <button type="button" disabled={removing} onClick={() => void confirmRemoval()}
          className="min-h-11 rounded-lg bg-[#b42318] px-4 text-sm font-semibold text-white enabled:hover:bg-[#912018] disabled:opacity-50">
          {removing ? "Removendo…" : "Remover motorista"}
        </button>
      </div>
    </dialog>
  );
}
