const INTERVALO = 30_000;

export function iniciarAtualizacao(
  consultar: (signal: AbortSignal) => Promise<void>,
  onError: (erro: unknown) => void,
) {
  const controller = new AbortController();
  let consultando = false;
  let retornoPendente = false;

  async function atualizar() {
    if (consultando || controller.signal.aborted || document.visibilityState !== "visible") return;
    consultando = true;
    try {
      await consultar(controller.signal);
    } catch (erro) {
      if (!controller.signal.aborted) onError(erro);
    } finally {
      consultando = false;
      if (retornoPendente) {
        retornoPendente = false;
        void atualizar();
      }
    }
  }

  function aoRetornar() {
    if (document.visibilityState !== "visible") return;
    if (consultando) retornoPendente = true;
    else void atualizar();
  }

  function aoRestaurar(evento: PageTransitionEvent) {
    if (evento.persisted) aoRetornar();
  }

  void atualizar();
  const intervalo = window.setInterval(atualizar, INTERVALO);
  document.addEventListener("visibilitychange", aoRetornar);
  window.addEventListener("pageshow", aoRestaurar);
  return () => {
    controller.abort();
    window.clearInterval(intervalo);
    document.removeEventListener("visibilitychange", aoRetornar);
    window.removeEventListener("pageshow", aoRestaurar);
  };
}
