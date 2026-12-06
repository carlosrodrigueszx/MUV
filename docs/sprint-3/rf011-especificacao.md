# RF011 — Auditoria e proposta de especificação da Sprint 3

**Status:** especificação aprovada e implementada localmente. A seção final registra as decisões aplicadas e os resultados.
**Base auditada:** `359e6681aaf10a9963f601a6de96a57fac1ca1a7`, branch local `feat/sprint-3-rf011-cancelamento-fretes`.

## Fontes e precedência

- **Documentado.** RF011, RN014, RU005 e US-005 exigem que o cliente ou prestador responsável consiga cancelar um frete contratado antes do início, com justificativa, registro do responsável, data e hora, situação cancelada e aviso à outra parte. US-005 e o diagrama também excluem multas e reembolsos automáticos. RN011 conserva a responsabilidade do prestador mesmo quando um motorista vinculado executa o serviço. RF013 e a US-004 descrevem notificações consultáveis na plataforma. RF014, RU006 e RNF003 balizam o acesso à informação. RNF001 exige adaptação a desktop e mobile e RNF002 exige avaliar o desempenho das consultas, sem limite numérico definido para este fluxo. [Documento oficial do projeto](https://docs.google.com/document/d/1Q3cX3M0E7xAZQVVyHFrOTMAEQmOsk6gZ9_tFcvMLHiI/edit)
- **Diagramas oficiais inspecionados.** O de atividades do RF011 separa cliente/prestador do sistema, exige justificativa, barra o cancelamento após o início, registra autoria e horário, atualiza o estado e notifica a outra parte. O de classes distingue prestador de motorista e relaciona `Frete`, `HistoricoExecucaoFrete`, `Notificacao`, `CANCELAMENTO` e `CANCELADO`. O texto do RF010 e o diagrama do RF012 delimitaram a fronteira pela execução e pela conclusão. A sequência do diagrama é conceitual. As escritas na mesma transação tornam sua ordem interna invisível para quem consulta.
- **Referência visual.** O documento oficial indica o protótipo geral do MUV. O Figma não abriu pela consulta disponível e não havia ferramenta MCP de Figma. A rodada anterior registra como referência a tela “Frete — Cancelar antes da execução”. Esta auditoria avalia o render real e a consistência com os portais atuais. A fidelidade ao frame específico permanece por verificar. [Protótipo oficial](https://www.figma.com/proto/BZfLRVcLOKqP6gbZbNptuF/MUV---Prot%C3%B3tipo?node-id=11-2)
- **Decisões anteriores preservadas.** A separação entre Meus fretes ativos e Histórico no portal do cliente, os portais profissionais distintos e a autorização financeira do RF010 seguem válidos. A documentação histórica do RF011 registra a confirmação explícita, a gravação transacional, o horário UTC na persistência, o histórico como consulta de registros e a proteção pela sessão/CSRF. A rota existente e seus códigos HTTP são contratos técnicos a conservar salvo decisão explícita. O artefato anterior descreve a central de notificações e o RF010 como ausentes na sua base original. Ambos já estão integrados. Esta especificação foi elaborada manualmente em Markdown.

## Matriz de rastreabilidade

Os identificadores A01–A15 são itens desta auditoria. **Conforme** indica evidência no código e em verificações pertinentes. **Parcial** indica desvio ou cobertura insuficiente. **Não verificado** indica ausência de evidência para concluir.

| Item | Exigência e fonte | Código e dados | Evidência ou lacuna | Conformidade |
|---|---|---|---|---|
| A01 | Cliente contratante cancela por ID do frete. RF011, RU005, US-005 | `Contratacao.tsx`, `FreightCancellationController`, `FreightCancellationService.requireParty` | `FreightCancellationIntegrationTest.clientCancelsWithSessionAndPersistsEventAndNotification` cobre os dois estados elegíveis. Selenium existente começa pela contratação. | Conforme |
| A02 | Prestador responsável consegue cancelar. RF011, RN011, US-005 | Serviço compara `prestador_responsavel_id`. A rota genérica existe. O acompanhamento profissional já recebe `prestadorResponsavel`. | `providerNotifiesOnlyClient` cobre POST do prestador. A ação visível só está em `Contratacao.tsx`. Empresa/autônomo por seus portais não têm fluxo de entrada validado. | Parcial |
| A03 | Restrição por vínculo e autenticação. RF011, RN011, RNF003 | `FreightCancellationSecurityConfig`, controller resolve autor pela sessão, SQL obtém cliente e prestador. | API testa sessão, CSRF, terceiro e inexistente. Faltam motorista vinculado designado e conta multiperfil explícitos para RF011. A diferença 403/404 permite inferir existência para conta autenticada e exige decisão de compatibilidade antes de mudança. | Parcial |
| A04 | Somente frete contratado antes do início. RF011, RN014, US-005, diagrama | GET permite consulta pelas partes, inclusive registro terminal. POST revalida após bloqueio. SQL aceita só `AGUARDANDO_DESIGNACAO` e `PRONTO_INICIO`. | Integração testa mudança de estado e recusas. A apresentação de estados finais é insuficiente (A12). | Conforme no comando |
| A05 | Justificativa obrigatória. RF011, RN014, RU005, US-005 | Formulário com campo e confirmação, serviço remove espaços externos e rejeita vazio, `Historico_Execucao_Frete` tem CHECK para cancelamento na V1. | Testes cobrem ausência, espaços inclusive Unicode e conteúdo válido. Não há limite funcional documentado. Texto longo, multilinha e recuperação do envio merecem cobertura de navegador. | Conforme na validação |
| A06 | Registrar autor, horário e justificativa. RF011, US-005 e diagrama de classes | UPDATE retorna relógio UTC do PostgreSQL após bloqueio. INSERT usa autor autenticado. GET devolve o evento e a interface converte o UTC para horário local. | Integração verifica persistência e instante comum após bloqueio. Falta validar navegador em fuso diferente. | Conforme na persistência |
| A07 | Mudar para `CANCELADO`. US-005 e diagrama | `FreightCancellationRepository.markCancelled`, CHECK de estado da V1, mapeamento em `FreightHistoryService`. | Integração confirma estado e evento. Consulta de ativos e agenda excluem estados terminais pelo filtro existente. Falta regressão pelo fluxo real entre portais. | Conforme na transição |
| A08 | Notificar a outra parte. RF011, RN014, US-005, RF013 | `NotificacaoInternaService` registra em `Notificacao` para o destinatário oposto, com vínculo ao frete. | Integração verifica uma notificação ao destinatário previsto. Falta conferir leitura da central com as duas sessões. Cabeçalho usa rota fixa de cliente. O texto de sucesso não distingue registro interno de leitura. | Parcial na jornada |
| A09 | Preservar valores e condições, sem multa, cobrança ou reembolso automático. US-005, RN014 e diagrama | UPDATE altera só o estado. O serviço grava evento e aviso interno. | Integração verifica valor e condições originais. Código do caminho auditado não chama cobrança. | Conforme |
| A10 | Evitar mudança parcial, duplicidade e disputa inválida. Decisão técnica preservada | `@Transactional`, `FOR UPDATE OF f`, UPDATE condicional. RF009 e RF010 bloqueiam a linha do mesmo frete. V7/V9 proveem IDs das escritas. | Rollback da notificação e cancelamento simultâneo cobertos. Disputas usam SQL equivalente no teste RF011. Falta concorrência por comandos reais do RF010 e RF009. | Parcial |
| A11 | Registro acessível às partes autorizadas. RF014, RU006, RNF003 | `FreightHistoryService` carrega eventos pelo ID projetado por `JdbcFreightHistoryQueryRepository`, que também admite acesso por proposta ou solicitação direcionada. | O teste do cliente valida a descrição do cancelamento. Inspeção aponta caminho de exposição da justificativa a proponente não contratado. Falta teste HTTP específico, com responsabilidade do RF014. | Parcial, risco de confidencialidade |
| A12 | Informar a situação e orientar após início. US-005 e diagrama | `FreightCancellationPage.tsx` usa rótulo genérico e mensagem comum para estados inelegíveis. | Chromium simulado reproduziu `CONCLUIDO` como “Execução iniciada”. Mensagem atual orienta ações operacionais também ao cliente. | Parcial |
| A13 | Remover dados da tela após perda de acesso. RNF003 | O POST ou nova leitura pode falhar e a página conserva `data`. A rotina de reconciliação trata falhas de autorização como falha genérica de atualização. | Chromium simulado reproduziu manutenção do nome do prestador após 401 no envio. A inspeção mostra que 403 não distingue CSRF de revogação confirmada pelo GET. | Parcial |
| A14 | Navegação e apresentação responsiva. RNF001 e decisões de portal | `FreightCancellationPage.tsx`, `FreightCancellationHeader.tsx`, `Router.tsx` e acessibilidade global dos PRs #54/#55. | Chromium com texto extenso e respostas fictícias verificou 320, 375, 768 e 1440 px sem transbordamento horizontal e com rótulo do campo associado. Faltam confirmação de foco, teclado completo, contraste, fonte ampliada, sobreposição de controles globais e comparação com o frame. | Parcial |
| A15 | Desempenho da consulta. RNF002 | GET lê detalhe e evento por frete em transação de leitura. | A auditoria não mediu latência nem concorrência de leitura. Registrar ambiente, volume, número de consultas e tempos antes de sugerir meta. | Não verificado |

## Diagnóstico, divergências e limites

1. **Canal disponível por papel.** A história e o diagrama descrevem a capacidade de ambos os lados. No produto, o prestador depende de acessar uma rota que sua jornada não oferece. A interpretação de “prestador” é o responsável pelo frete, incluindo autônomo e empresa. Um motorista vinculado pode executar, mas seu vínculo por si só não concede cancelamento.
2. **Orientação após início.** A orientação do diagrama sobre interrupção ou encerramento deve ser adaptada às permissões do RF010. Para o cliente, indicar acompanhamento e o estado atual. Nos portais profissionais, orientar para o acompanhamento quando a ação correspondente for permitida. Estados terminais precisam de texto próprio.
3. **Notificação e transação.** O documento pede notificação e o RF013 prevê a central interna. O diagrama não define envio externo ou confirmação de leitura. Preservar o registro interno transacional e validar a consulta pelo destinatário. Falha de recarga após sucesso confirmado ou resposta ambígua exige reconciliação antes de apresentar resultado definitivo.
4. **Confidencialidade RF014.** O histórico carrega eventos completos após admitir um registro por vínculo de proposta. Uma justificativa pode incluir informação particular. O RF011 deve manter seu GET restrito às partes e encaminhar ao responsável do RF014 a delimitação dos eventos operacionais. A regra de visibilidade da proposta deve continuar disponível. O risco é fundamentado na leitura do código e carece de verificação HTTP específica.
5. **Divergências de navegação.** A descrição anterior chamava o histórico de “Meus fretes” e registrava notificações ainda indisponíveis. A navegação integrada separa Meus fretes e Histórico e já tem central de notificações. O cabeçalho atual ainda mistura esses contextos. O rótulo “Sem aplicação automática de multa” é coerente com a regra e preserva a distinção entre cancelar antes do início e encerrar sem conclusão.
6. **Banco e contratos.** A V1 define estados, vinculação e estrutura de evento/notificação. V7/V9 ajustam IDs. Os testes atuais usam esquema isolado, incluindo upgrade a partir da V6 com dados preexistentes. A base da Sprint 3 não acrescenta migrations ao checkpoint integrado. Nenhuma mudança de schema é proposta. O cancelamento não reabre solicitação nem renegocia condições. O efeito de acordos pendentes e a disponibilidade de agenda devem ser verificados pelos fluxos existentes, sem decidir efeitos novos nesta etapa.

## Especificação proposta e critérios de aceitação

| Critério | Resultado observável |
|---|---|
| CA01 — Entrada | Cliente contratante, empresa responsável e autônomo responsável encontram **Cancelar frete** em seu acompanhamento para os dois estados iniciais, com ID real. A conta motorista designada sem responsabilidade e contas alheias ao frete não têm a ação. O teste inclui sessão multiperfil e autorização por relação com o frete. |
| CA02 — Autorização | GET e POST aplicam vínculo no servidor. Testes para anônimo, terceiro, motorista vinculado, prestador de outro frete e CSRF inválido confirmam ausência de dados protegidos e de escritas. O evento de cancelamento já registrado continua consultável pelas partes autorizadas. |
| CA03 — Confirmação | Justificativa ausente ou só com espaços é recusada sem efeitos. O motivo e a confirmação são acessíveis por teclado. Um envio em andamento bloqueia duplicação. Desistir retorna ao contexto previsto sem cancelar. |
| CA04 — Transição | Estado permanece elegível na hora da gravação. A confirmação muda a situação para `CANCELADO` e grava um evento com autor da sessão, justificativa e horário do servidor. Valor, condições e dados financeiros permanecem preservados em Pessoas e Encomendas. |
| CA05 — Concorrência e falhas | Cancelamento que vence impede início incompatível. Início que vence causa recusa do cancelamento. Disputa com designação/substituição reavalia o estado após bloqueio e respeita as transições já definidas. Repetição ou rollback não gera eventos/avisos duplicados ou parciais. |
| CA06 — Aviso interno | Uma notificação interna vinculada ao frete fica visível para a outra parte e invisível para conta alheia. Os textos indicam o resultado efetivamente conhecido. Histórico apresenta cancelamento às partes autorizadas, e Meus fretes ativos e agenda deixam de exibir o cancelado no próximo ciclo previsto. |
| CA07 — Recuperação | Estado não elegível é explicado sem sugerir permissão inexistente. 401 ou perda de vínculo confirmada limpa dados e desabilita comandos. Falha temporária mantém uma indicação recuperável. Se o POST pode ter sido gravado, a interface reconcilia pelo GET sem reenviar automaticamente. |
| CA08 — Navegação e acessibilidade | A ação, o retorno e a central de notificações usam o contexto de cliente, empresa ou autônomo. Validar teclado, foco, nomes acessíveis, textos extensos e estados com fonte ampliada e alto contraste em 320, 375, 768 e 1440 px. Comparar ao frame autorizado quando disponível. |
| CA09 — Regressões | Fretes iniciados, interrompidos, concluídos, cancelados ou encerrados sem conclusão não aceitam cancelamento. Preservar RF009, operações RF010, conclusão RF012, projeção financeira e permissões existentes do RF014. Medir a consulta em ambiente documentado, sem introduzir meta de latência não aprovada. |

## Plano incremental e decisões

1. **Congelar o contrato e os cenários.** Revisar esta matriz, confirmar o frame e adicionar cobertura de autorização e estado com dados fictícios antes da mudança de interface. Testar os comandos concorrentes existentes no PostgreSQL isolado. Arquivos de referência: `FreightCancellationIntegrationTest`, testes de transição RF010 e designação RF009.
2. **Completar a jornada profissional e corrigir a tela.** Depois da aprovação, reutilizar o predicado de elegibilidade em `AcompanhamentoExecucaoPage.tsx` e preservar `Contratacao.tsx`. Ajustar `FreightCancellationPage.tsx` e `FreightCancellationHeader.tsx` para contexto, estados, retomada da consulta e limpeza de dados. Alterar `Router.tsx` somente se a estratégia aprovada exigir novas rotas. Preservar componentes compartilhados e estilos de acessibilidade dos colegas.
3. **Integrar e validar.** Cobrir API, navegação e notificação com casos das duas modalidades, testar atualização de ativos e agenda, verificar privacidade e designação, e inspecionar erros preexistentes. Estender `FreightCancellationNavigationTest` quando houver WebDriver. Guardar resultados resumidos nesta documentação e manter evidências brutas fora do repositório.

| Decisão para aprovação | Proposta |
|---|---|
| Ponto de entrada e retorno | Usar as consultas de frete ativo de cada perfil. Preservar a rota atual de cancelamento e restaurar contexto validado por sessão e vínculo. Retorno padrão ao acompanhamento de origem e acesso ao registro terminal pelo Histórico. |
| Validação visual | Confirmar o frame RF011 e o comportamento esperado com o menu global de acessibilidade antes de ajustar o layout. |
| Confidencialidade do histórico | Alinhar com o responsável do RF014 a projeção mínima, preservando o acesso a propostas. Definir separadamente tratamento de frete existente sem vínculo e inexistente no contrato RF011 se for necessário impedir distinção. |
| Regras sem definição | Manter ausência de multa/reembolso automático, notificações internas e ausência de limite funcional novo à justificativa. Só formalizar efeitos sobre acordos pendentes e possíveis limites se houver requisito ou decisão da equipe. |

## Base e validações

A branch anterior foi renomeada e avançada por fast-forward na mesma worktree isolada. A main inclui o PR #53 e os PRs de acessibilidade #54/#55. Backend, migrations e artefatos OpenSpec são idênticos ao checkpoint integrado. O banco e os serviços RF011 anteriores foram reutilizados. O worktree e banco manuais foram preservados.

Na base atual, passaram o build frontend, nove testes Node e o ESLint focalizado no RF011 e na acessibilidade. O Vite registrou aviso de tamanho de bundle. Chromium com respostas fictícias constatou ausência de transbordamento nas quatro larguras, rótulo associado à justificativa e os dois desvios de A12/A13. Essa execução não comprova autorização HTTP, entrega da notificação ou fluxo de ponta a ponta. Os três cenários Selenium existentes foram inspecionados. Eles cobrem o fluxo do cliente, estado que muda e acesso sem vínculo ou sem sessão. O Selenium não foi executado nesta rodada.

O Maven executou 41 casos do RF011 no PostgreSQL 16 isolado, sem falhas, erros ou saltos: 1 de serviço, 16 de regras, 23 de integração HTTP e concorrência e 1 de migration. A suíte valida o caminho existente, mas não substitui os cenários incrementais dos critérios de aceitação.

## Implementação aprovada

A matriz A01–A15 descreve a auditoria de partida. Os critérios CA01–CA09 acima mantêm a redação aprovada e os resultados desta rodada estão abaixo. A Sprint 3 segue SDD em Markdown manual.

- O acompanhamento da execução oferece **Cancelar frete** em empresa e autônomo quando o resumo confirma que a conta é o prestador responsável e o estado é `AGUARDANDO_DESIGNACAO` ou `PRONTO_INICIO`. O acompanhamento do cliente conserva a entrada existente. O portal do motorista permanece sem a ação. A rota `/fretes/:freteId/cancelar` e o contrato HTTP continuam os mesmos. O parâmetro opcional de portal só seleciona navegação compatível com a sessão e o papel informado pelo GET de cancelamento.
- **Manter frete** retorna ao acompanhamento da parte autenticada. O estado final oferece **Voltar ao histórico**. O cabeçalho separa Histórico de Meus fretes e abre as notificações no portal correspondente. A tela distingue os sete estados, exibe a confirmação obrigatória e informa que a notificação interna foi registrada após o sucesso confirmado.
- O GET e o POST cedem ao cancelamento da requisição ao sair da página. Sessão expirada ou acesso negado pelo GET remove os dados e o rascunho. Um 403 no POST pede nova consulta, pois pode ser recusa de CSRF. Se o GET confirma autorização, o formulário é preservado. Se a releitura falhar temporariamente, o envio fica bloqueado até a reconciliação. A recuperação consulta o estado sem reenviar o comando.
- A semântica do servidor, os dados financeiros, a autoria, o registro UTC, a transação, as migrations e o RF014 permanecem como na base integrada. A consistência com o padrão visual foi verificada no navegador. A comparação de fidelidade com o frame oficial permanece pendente.

### Cobertura executada por critério

| Critério | Evidência e pendências |
|---|---|
| CA01 | O MockMvc testou cliente em ambos os estados e perfis reais de empresa e autônomo. O autônomo tinha também perfil de cliente. Chromium simulado validou os dois estados iniciais e a ausência da ação para motorista e em execução. |
| CA02 | O MockMvc verificou anônimo, terceiro, motorista designado sem titularidade e CSRF. A auditoria pontual também verificou 403 no RF011 para um prestador proponente de fora do frete. |
| CA03 | As suítes Java cobriram justificativa nula, vazia, espaços Unicode, sucesso e reenvio. No Chromium, a confirmação foi necessária e o campo e o controle seguinte responderam a foco e teclado. |
| CA04 | API verificou estado, autor da sessão, justificativa e relógio UTC, preservando valor e condições em Pessoas e Encomendas. |
| CA05 | Duas ordens de disputa passaram por HTTP para início e cancelamento. Designação e substituição foram testadas pelos endpoints reais aguardando o bloqueio do cancelamento. Duplicidade e rollback permaneceram cobertos. |
| CA06 | A central de notificações foi consultada pelas contas destinatária e não destinatárias. O histórico do titular retornou o evento persistido. A consulta de ativos do cliente e da agenda do motorista foi exercitada antes e depois do cancelamento. |
| CA07 | Chromium simulado verificou 401 no envio, 403 distinguido por releitura, preservação do motivo após 403 de POST com GET autorizado, falha temporária e reconciliação sem reenvio. Os estados inelegíveis foram apresentados separadamente. |
| CA08 | Chromium simulado verificou destino de notificações e retorno para cliente, empresa e autônomo, quatro larguras, rótulo associado, foco, teclado e ativação de alto contraste e fonte ampliada a 320 px. A entrada e a confirmação foram alinhadas à direita após o Selenium detectar que o controle fixo de acessibilidade podia interceptar cliques. A rodada visual posterior confirmou as duas ações sem sobreposição nas quatro larguras. Fidelidade ao frame permanece pendente. |
| CA09 | Foram executadas as regressões selecionadas de execução, privacidade financeira, designação/substituição e agenda. Em 30 leituras autenticadas consecutivas com MockMvc, Java 21 e PostgreSQL 16, após cinco aquecimentos, a mediana foi 8,11 ms e o p95 foi 27,39 ms. A fixture tinha um frete elegível. A medição exclui rede e carga concorrente. |

### Encaminhamento RF014

**Destinatário técnico:** Josué, responsável pelo RF014. **Gravidade:** moderada, por exposição de justificativa e autoria a outra conta autenticada. Em teste HTTP pontual com dados fictícios, um proponente sem contratação obteve 403 no GET do RF011, mas o histórico RF014 retornou o evento de cancelamento com autoria e justificativa. O teste de diagnóstico foi mantido na área temporária, fora da seleção de publicação.

A revisão deve tratar a autorização da linha do tempo depois de selecionar a solicitação ou proposta. Manter a consulta da proposta e limitar eventos operacionais conforme o vínculo autorizado, com testes separados para titular, prestador responsável e proponente. Pontos para revisão: `JdbcFreightHistoryQueryRepository` e `FreightHistoryService`. O encaminhamento fica registrado para revisão interna. Nenhuma alteração foi feita no RF014.

### Validação manual no MUV real

O frontend Vite da worktree RF011 usa a porta 15198, com encaminhamento privado do Codespaces. O proxy encaminha `/api` ao Spring Boot na 18098 e o backend usa o PostgreSQL 16 na 15433. A validação externa ocorreu pelo encaminhamento privado do frontend.

O ambiente tem contas fictícias de cliente, empresa e autônomo. Os fretes 31111, 31112 e 31113 estão reservados à validação manual. As credenciais e o script de preparação ficam fora da worktree. Pelo endereço HTTPS privado foram verificados login, sessão e consulta autorizada para as três contas. No navegador, os fluxos reais cancelaram os fretes reservados 31114, 31115 e 31116 e exibiram os registros persistidos.

### Resultado das suítes da implementação

A seleção definitiva passou em 58 testes Java em PostgreSQL 16 descartável por esquema, sem falhas ou casos ignorados, e em nove testes Node. O build e o ESLint focalizado passaram. O ESLint geral repetiu os três erros preexistentes em `driver-linking/index.tsx` e `FreightHistory.tsx`. O teste HTTP pontual do RF014 foi executado separadamente e ficou fora da seleção definitiva.

A execução final do Selenium passou nos três cenários com Chrome, backend real e esquema isolado. Foram verificados confirmação e histórico do cliente em desktop e mobile, entrada do autônomo e recusa se o frete já iniciou, e bloqueio de acesso por terceiro e anônimo. As rodadas anteriores identificaram incompatibilidade do navegador no host, destino antigo na asserção do autônomo e sobreposição do controle de acessibilidade. A última rodada usou dependências temporárias do navegador e manteve o VLibras externo fora da execução. O restante da acessibilidade foi exercitado no Chromium com dados simulados.


## Fechamento da Sprint 3

A seleção foi revisada sobre a main em `c516cae54373cea4b0cbf464aef01950948b2e2c`, que contém o PR #56. Os refinamentos manuais foram preservados: resumo com modalidade, situação, origem, destino e embarque ou coleta, justificativa redimensionável de cinco linhas e retorno acima do resumo. As asserções Selenium passaram a verificar essa apresentação e o destino do histórico. Os ajustes compartilhados de Minha conta e barra superior estão descritos no [registro de integração](integracao-base.md).

| Dependência | Alinhamento pendente |
| --- | --- |
| RF002 | Confirmar com o responsável a retirada do atalho lateral de Autorizações e a orientação no cadastro. O fluxo em Minha conta e a área administrativa foram preservados. |
| RF009 | Revisar os refinamentos locais de designação e substituição com o responsável. A Sprint 3 conserva o contrato e as transições da main. |
| RF012 | Alinhar os textos e a abertura automática da aba Registros após concluir. Os trechos locais desse requisito ficaram preservados no worktree anterior. |
| RF014 | Tratar com o responsável a exposição de eventos de cancelamento no histórico para proponentes não contratados. O filtro de período do PR #56 foi incorporado pela main. |

A conferência de fidelidade ao frame do Figma fica pendente. A validação da Sprint 3 usa o padrão visual atual do MUV.

### Validação final para publicação

- Passaram 97 casos Java de regressão e integração, incluindo concorrência, autorização, privacidade financeira, agenda, designação, histórico e migrations. O PostgreSQL 16 foi isolado em banco exclusivo de teste.
- Os três cenários Selenium passaram na reexecução com Chrome e backend real. A rodada inicial ainda comparava a altura do campo de justificativa com a de um campo do registro. A asserção passou a conferir as cinco linhas e o redimensionamento vertical do formulário refinado.
- O Chromium com sessão real verificou resumo, justificativa, confirmação desabilitada e retorno do estado terminal a 320, 375, 768 e 1440 px, sem alteração dos fretes de validação manual.
- Passaram o build do frontend, dez testes Node, ESLint nos arquivos frontend modificados e `git diff --check`. O ESLint geral mantém três erros preexistentes em `driver-linking/index.tsx` e `FreightHistory.tsx`.
