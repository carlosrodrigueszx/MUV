# TASKS-RF002 — Cadastro e Autorização de Prestadores

> Este plano é orientado por especificação, mas não usa o framework OpenSpec. As tarefas devem ser marcadas somente após implementação e verificação reais. Nenhuma tarefa deste arquivo indica trabalho já concluído, salvo quando explicitamente classificada como baseline existente.

## 0. Preparação e proteção do trabalho da equipe

- [x] **0.1 Validar as pendências funcionais da especificação**
  - Confirmar exclusão/inclusão de cooperativas, unidade de região, associação a empresa existente, reenvio após rejeição e comprovações da análise.
  - **Verificação:** decisões registradas em `requirements.md` e refletidas em `design.md`.
  - **Referência:** `requirements.md`, seção 12.

- [x] **0.2 Auditar Git antes da implementação**
  - Conferir branch, status, worktrees, commits recentes e PRs que alterem autenticação, roteamento, migrations, componentes compartilhados ou modelos de prestador.
  - Não iniciar em `feat/rf009-designacao-recursos`; criar/usar uma branch própria somente com autorização do responsável.
  - **Verificação:** lista dos arquivos protegidos e riscos registrada no início do trabalho.
  - **Referência:** `AGENTS.md`, seção 8.

- [x] **0.3 Confirmar o baseline existente**
  - Executar build e testes do backend/frontend antes das alterações e documentar falhas preexistentes.
  - **Verificação:** frontend compilou; backend executou 215 testes, com 111 erros preexistentes de ambiente (URL JDBC/serviços E2E/credenciais ausentes).
  - **Referência:** `design.md`, seção 2.

## 1. Fechar contratos e persistência

- [x] **1.1 Definir os DTOs e contratos REST finais**
  - Validar caminhos, payloads, respostas, paginação, situações e códigos HTTP.
  - Garantir que identificadores de usuário/autorizador não sejam aceitos do cliente quando puderem ser obtidos da sessão.
  - **Verificação:** tabela de contrato revisada contra frontend e backend existentes.
  - **Referência:** `design.md`, seção 6.

- [x] **1.2 Criar migration incremental do RF002**
  - Adicionar constraints, geração de IDs, suporte ao histórico/auditoria e mecanismo de concorrência necessários.
  - Não editar migrations já aplicadas.
  - **Verificação:** Flyway aplica a migration em banco vazio e em banco atualizado; constraints rejeitam estados inválidos.
  - **Referência:** RF002.10 e RF002.14.

- [x] **1.3 Validar compatibilidade dos dados existentes**
  - Confirmar que contas de empresa/autônomo do RF001 e autorizações usadas pelos RF005/RF007 continuam válidas após a migration.
  - **Verificação:** consultas e testes de regressão passam sem perda de dados.
  - **Referência:** `design.md`, seções 2 e 8.

## 2. Segurança e sessão

- [x] **2.1 Materializar a permissão administrativa na autenticação**
  - Carregar `is_admin` e conceder autoridade administrativa somente a contas marcadas no banco.
  - Não criar promoção pública de usuário.
  - **Verificação:** teste unitário/autenticação diferencia usuário e administrador.
  - **Referência:** RF002.11.

- [x] **2.2 Proteger os endpoints do RF002**
  - Exigir sessão nas APIs de conta, papel administrativo nas APIs de decisão e CSRF nas operações mutáveis.
  - **Verificação:** MockMvc cobre 401, 403 e acesso permitido.
  - **Referência:** RNF003 e RF002.11.

## 3. Backend — conta e solicitação do prestador

- [x] **3.1 Implementar leitura dos perfis da conta**
  - Retornar conta, perfil de cliente, tipo de prestador, regiões e autorizações somente do usuário autenticado.
  - Mascarar ou omitir dados sensíveis.
  - **Verificação:** integração confirma titularidade e formato do retorno.
  - **Referência:** RF002.2, RF002.7 e contrato de conta.

- [x] **3.2 Implementar complementação do perfil de prestador**
  - Reutilizar dados e estruturas do RF001 para autônomo/empresa; não duplicar conta nem credenciais.
  - Aplicar a decisão validada para empresa em conta existente.
  - **Verificação:** uma conta preserva o perfil de cliente e passa a possuir exatamente um perfil de prestador compatível.
  - **Referência:** RF002.1–RF002.3.

- [x] **3.3 Implementar manutenção das regiões**
  - Persistir regiões no formato validado, impedir duplicidades e restringir alterações à própria conta.
  - **Verificação:** testes de integração para inclusão, atualização, duplicidade e tentativa sobre outra conta.
  - **Referência:** RF002.4.

- [x] **3.4 Implementar solicitação independente por modalidade**
  - Criar somente modalidades selecionadas, sempre PENDENTES, rejeitando duplicidade/conflito segundo as regras validadas.
  - **Verificação:** pessoas e encomendas podem existir separadas; nenhuma é aprovada automaticamente.
  - **Referência:** RF002.5 e RF002.6.

- [x] **3.5 Garantir atomicidade do fluxo**
  - Unificar perfil, regiões e solicitações na fronteira transacional apropriada.
  - **Verificação:** falha induzida em uma etapa não deixa registros parciais.
  - **Referência:** fluxo alternativo de falha transacional.

## 4. Backend — administração e decisão

- [x] **4.1 Implementar listagem administrativa paginada**
  - Filtrar por termo, modalidade e situação usando consultas parametrizadas.
  - Retornar somente dados necessários à análise.
  - **Verificação:** integração cobre filtros isolados/combinados, página vazia e limite de tamanho.
  - **Referência:** RF002.8.

- [x] **4.2 Implementar detalhe e histórico da autorização**
  - Retornar estado atual, informações necessárias e eventos auditáveis do prestador selecionado.
  - **Verificação:** ordem cronológica e autoria conferidas no teste de integração.
  - **Referência:** RF002.10.

- [x] **4.3 Implementar decisão por modalidade**
  - Validar justificativa; aceitar apenas APROVADO/REJEITADO; extrair administrador da sessão; alterar somente registro pendente.
  - **Verificação:** pessoas e encomendas permanecem independentes em testes unitários e de integração.
  - **Referência:** RF002.9 e RF002.10.

- [x] **4.4 Implementar proteção contra decisão concorrente**
  - Usar update condicional/versão e retornar 409 para o segundo decisor.
  - **Verificação:** teste de integração concorrente comprova uma única decisão aplicada e histórico coerente.
  - **Referência:** RF002.14 e CA11.

## 5. Frontend — conta e autorizações

- [x] **5.1 Criar cliente de API e tipos do RF002**
  - Reutilizar o padrão de `fetch`, sessão, tratamento de erro e CSRF do projeto.
  - **Verificação:** build TypeScript e testes de contrato/mocks, se disponíveis.
  - **Referência:** `design.md`, seções 4 e 6.

- [x] **5.2 Implementar tela de perfis e autorizações**
  - Reproduzir a interface local com dados da API, preservando identidade visual e responsividade.
  - Exibir estados de carregamento, vazio, erro, sucesso, pendente, aprovado e rejeitado.
  - **Verificação:** inspeção nas larguras móvel e desktop, sem dados fixos.
  - **Referência:** tela “Conta · Perfis e autorizações”.

- [x] **5.3 Implementar formulário por tipo de prestador**
  - Exibir e validar somente campos aplicáveis; manter modalidades independentes e regiões no formato validado.
  - **Verificação:** envio autônomo/empresa e mensagens de validação exercitados no navegador.
  - **Referência:** RF002.1–RF002.6.

- [x] **5.4 Integrar navegação por perfil**
  - Mostrar ações de prestador conforme permissões reais, sem tratar ocultação visual como segurança.
  - Antes de alterar `Router.tsx`, navbar ou layout compartilhado, verificar PRs/branches e obter autorização se houver sobreposição.
  - **Verificação:** cliente continua acessível e somente modalidade aprovada habilita suas ações correspondentes.
  - **Referência:** RF002.12 e RF002.13.

## 6. Frontend — administração

- [x] **6.1 Implementar lista e filtros administrativos**
  - Integrar filtros e paginação reais; não inserir solicitações fictícias.
  - **Verificação:** filtros atualizam resultados e tratam lista vazia/erro.
  - **Referência:** tela “Administração · Autorizar prestadores”.

- [x] **6.2 Implementar análise independente das modalidades**
  - Exibir painéis separados e impedir que uma ação altere visualmente a outra antes da resposta confirmada da API.
  - **Verificação:** aprovação de PESSOA preserva ENCOMENDA pendente e vice-versa.
  - **Referência:** RF002.9.

- [x] **6.3 Implementar decisão e histórico**
  - Exigir justificativa, desabilitar duplo envio, tratar 409 e atualizar estado/histórico após sucesso.
  - **Verificação:** fluxos aprovado, rejeitado, justificativa vazia e concorrência simulada.
  - **Referência:** RF002.10 e RF002.14.

- [x] **6.4 Validar acessibilidade e responsividade**
  - Associar labels, foco, mensagens de estado/erro e navegação por teclado; adaptar os painéis sem perda funcional.
  - **Verificação:** checklist manual e ferramenta automatizada disponível no projeto.
  - **Referência:** RNF001.

## 7. Integração e regressão

- [x] **7.1 Validar integração com consulta de prestadores**
  - Confirmar que apenas modalidades aprovadas e regiões persistidas são divulgadas.
  - **Verificação:** teste de integração antes/depois da aprovação.
  - **Referência:** RF002.12 e RF005.

- [x] **7.2 Validar integração com propostas**
  - Confirmar que PENDENTE/REJEITADO bloqueiam e APROVADO libera somente a modalidade correspondente.
  - **Verificação:** testes existentes do RF007 mais casos do RF002.
  - **Referência:** RF002.12, RF002.13 e RF007.

- [x] **7.3 Executar testes de sistema Selenium**
  - Automatizar o fluxo conta → solicitação → administração → decisão → consulta pelo prestador → efeito por modalidade.
  - **Verificação:** execução real registrada com ambiente e resultado.
  - **Referência:** `design.md`, seção 10.4.

## 8. Encerramento

- [x] **8.1 Executar validação completa**
  - Backend: build, testes unitários, integração e MockMvc.
  - Frontend: build, lint/testes configurados e inspeção do console.
  - Sistema: Selenium contra frontend, backend e banco de teste reais.
  - **Verificação:** todos os comandos e resultados documentados; falhas não podem ser ocultadas.

- [x] **8.2 Revisar critérios de aceitação e rastreabilidade**
  - Relacionar CA01–CA12 aos testes executados e registrar limitações restantes.
  - **Verificação:** nenhum critério marcado como atendido sem evidência.

- [x] **8.3 Revisar escopo e arquivos compartilhados**
  - Conferir que não houve implementação de RF003/RF004/RF013, refatoração geral ou alteração indevida de trabalho de terceiros.
  - **Verificação:** diff final revisado contra a branch de origem e PRs ativos.

- [x] **8.4 Preparar relatório final**
  - Listar arquivos, funcionalidades, testes e resultados, comandos de execução, pendências e arquivos não alterados por proteção da equipe.
  - **Verificação:** relatório consistente com o estado real do Git e dos testes.

## Evidências de encerramento

Os resultados, a rastreabilidade CA01–CA12, as limitações externas e os comandos de
reexecução estão registrados em `validation.md`. As tarefas acima foram marcadas
somente após a execução dos testes correspondentes.

