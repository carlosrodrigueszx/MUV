import { useEffect, useState } from "react";
import { verificarContextoMotorista } from "./fretesOperacionais";

type Estado = "autorizado" | "negado" | "indisponivel";

export function useContextoMotorista(contaId: number | undefined) {
  const [resultado, setResultado] = useState<{ contaId: number; estado: Estado }>();
  useEffect(() => {
    if (contaId === undefined) return;
    const controller = new AbortController();
    verificarContextoMotorista(controller.signal).then(autorizado => {
      if (!controller.signal.aborted) setResultado({ contaId, estado: autorizado ? "autorizado" : "negado" });
    }).catch(() => {
      if (!controller.signal.aborted) setResultado({ contaId, estado: "indisponivel" });
    });
    return () => controller.abort();
  }, [contaId]);

  return resultado?.contaId === contaId ? resultado?.estado : undefined;
}
