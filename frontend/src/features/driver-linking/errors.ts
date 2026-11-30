export function driverErrorMessage(status: number, detail?: unknown): string {
  // Falhas internas nunca devem exibir o texto recebido do servidor.
  if (status >= 500) return "Não foi possível concluir a operação agora. Tente novamente em instantes. Se o problema continuar, procure o suporte.";
  if (typeof detail === "string" && detail.trim()) return detail.trim();
  switch (status) {
    case 0: return "Não foi possível conectar ao serviço. Verifique sua conexão e tente novamente.";
    case 400: return "Confira os campos preenchidos e tente novamente.";
    case 401: return "Entre na sua conta de gestor para continuar.";
    case 403: return "Sua sessão pode ter expirado ou esta conta não possui permissão. Entre novamente com uma conta de gestor da empresa.";
    case 404: return "O cadastro solicitado não foi encontrado. Atualize a página e tente novamente.";
    case 409: return "Já existe um cadastro ou vínculo com esses dados. Confira o e-mail, CPF e CNH ou utilize Buscar motorista.";
    case 413: return "A foto selecionada é muito grande. Escolha uma imagem de até 1 MB.";
    default: return "Não foi possível concluir a operação. Atualize a página e tente novamente.";
  }
}
