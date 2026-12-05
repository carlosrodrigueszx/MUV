# Tarefas do RF010

Esta lista acompanha a implementação de `specs/acompanhamento-execucao-ocorrencias/spec.md` conforme `design.md`. As evidências da entrega parcial e os bloqueios por tarefa estão no [relatório de implementação](implementation-report.md). Marcar uma tarefa somente após realizar e verificar seu resultado. Os IDs P1 a P7 apontam para as decisões e dependências registradas em [design.md — Open Questions](design.md#open-questions). Execute apenas o trabalho autorizado do RF010 e mantenha o aceite dependente em aberto enquanto o requisito responsável não liberar o contrato.

**36 de 36 tarefas do escopo da implementação original**. Cinco tarefas de integração foram encaminhadas aos requisitos responsáveis, com IDs originais e aceite pendente registrados no [relatório](implementation-report.md#tarefas-encaminhadas-aos-requisitos-responsáveis).

## 1. Preparação e contratos

- [x] 1.1 Antes de implementar, reler `AGENTS.md`, proposta, design e especificação e obter autorização para o escopo de implementação, inclusive backend; verificar que a autorização cobre RF010 e registrar os limites no relatório futuro.
- [x] 1.2 Conferir branch, status, worktrees, commits, PRs e versões Flyway; verificar os arquivos compartilhados livres ou protegidos e registrar a versão de migração disponível sem alterar trabalho alheio.
- [x] 1.3 Conferir sessão e contratos de leitura de RF003/RF009 e o bloqueio compartilhado com RF011. Verificar a matriz de estados com dados controlados. Cadastro, designação, substituição, cancelamento e conclusão são dos requisitos responsáveis.
- [x] 1.4 Verificar que as referências visuais e as decisões que afetam a tela estão registradas conforme P2, P3 e P6. Comparar campos, confirmações e retornos antes de implementar as partes afetadas. Parte visual comparada com os JPEGs aprovados (P6). P2 e P3 estão definidos no design e verificados na consulta operacional.
- [x] 1.5 Verificar a dependência do autônomo conforme P7 e registrar quais fluxos estão disponíveis para teste sem alterar RF002/RF009.

## 2. Persistência do contexto auditável

Requisitos: preservar histórico e autoria; validar dados temporais; revalidar confirmações repetidas.

- [x] 2.2 Criar fixtures e limpeza exclusivas RF010 com pessoas, encomendas, empresa, motorista designado, colega da mesma empresa, motorista externo, contas e estados relevantes; verificar carga, FKs, limpeza e isolamento em banco de teste.
- [x] 2.4 Validar e persistir data e horário conforme P2. Verificar dados ausentes ou inválidos e, após a decisão, testar armazenamento e exibição esperados sem alterar a semântica dos registros anteriores.

## 3. Consulta e autorização por frete

Requisitos: autorizar ações pelo vínculo atual; consultar o acompanhamento do próprio frete.

- [x] 3.1 Implementar a resolução do prestador responsável ou da conta do motorista atual usando a sessão, sem aceitar autor/papel do payload; verificar com JUnit o prestador, motorista designado, colega verificado da mesma empresa, motorista substituído, cliente e prestador alheio.
- [x] 3.2 Implementar `GET /api/fretes/{freteId}/execucao` com estado exato, revisão, ciclo vigente ou interrupção em aberto, eventos necessários ao acompanhamento e ações elegíveis. Verificar com MockMvc sessão ausente, frete inexistente, vínculo indevido e ausência de CPF, CNH ou contatos desnecessários.
- [x] 3.3 Definir DTOs e erros de validação/conflito dos comandos e proteção CSRF conforme a sessão existente; verificar contratos serializados e POST anônimo com CSRF válido, ausente e inválido, além da tentativa de falsificar autoria.
- [x] 3.4 Documentar a matriz de permissões e os contratos entregues no relatório da implementação; conferir que o vínculo com a organização não autoriza um motorista que não esteja designado.

## 4. Início, ocorrência e interrupção

Requisitos: registrar início; ocorrência sem interrupção; interrupção justificada; fatos de integração; limites do ciclo de vida.

- [x] 4.1 Implementar a operação transacional com o bloqueio compartilhado com RF009/RF011. Revalidar a autorização no servidor e, para novos comandos, conferir estado, revisão e ciclo ou interrupção. Verificar toda a matriz de estados e o rollback de estado e evento.
- [x] 4.2 Implementar início pelo motorista designado de `PRONTO_INICIO` para `EM_EXECUCAO`, revalidando recursos do RF009; verificar em serviço/API o sucesso e o bloqueio sem recursos válidos, por outro motorista ou em estado inelegível, com `INICIO` e autoria correta no banco.
- [x] 4.3 Implementar ocorrência por prestador ou motorista designado mantendo `EM_EXECUCAO`; verificar nas duas modalidades descrição/data/horário obrigatórios, espaços Unicode, horário inválido, estados anterior/resultante iguais e histórico sem interrupção automática.
- [x] 4.4 Implementar interrupção por cada ator permitido com justificativa obrigatória. Verificar autoria, transição para `INTERROMPIDO`, preservação de recursos e recusa de uma nova operação quando já interrompido.
- [x] 4.6 Testar reenvio autorizado após perda da resposta, inclusive após a primeira interrupção mudar o estado. Verificar resposta original e ausência de novo evento, transição ou efeito de integração. Cobrir chave reutilizada com outro conteúdo e duas ocorrências independentes no mesmo ciclo.

## 5. Retomada e encerramento sem conclusão

Requisitos: retomar frete interrompido; encerrar sem conclusão; preservar histórico; revalidar contexto.

- [x] 5.1 Implementar retomada por prestador ou motorista atual, com justificativa, data/horário, confirmação de prosseguimento, recursos revalidados e referência à interrupção; verificar `INTERROMPIDO` para `EM_EXECUCAO`, `RETOMADA` e preservação do evento original.
- [x] 5.2 Implementar encerramento por ambos os autores permitidos, com motivo, data/horário e confirmação de não conclusão; verificar `INTERROMPIDO` para `ENCERRADO_SEM_CONCLUSAO`, vínculo à interrupção e ausência de entrega, campos de conclusão, cancelamento e mudanças financeiras.
- [x] 5.3 Rejeitar justificativas vazias, confirmações ausentes, estados incompatíveis e comandos em estados terminais; verificar JUnit/MockMvc e consultas SQL sem alteração de estado, histórico ou notificações após cada rejeição.
- [x] 5.5 Testar troca de motorista e ciclos sucessivos. Verificar recusa do motorista substituído e de formulários antigos de retomada ou encerramento. Abrir ocorrência e interrupção, interromper e retomar com a mesma designação e verificar que os formulários anteriores pedem atualização mesmo em `EM_EXECUCAO`.
- [x] 5.6 Executar testes de concorrência PostgreSQL para início versus cancelamento nos dois sentidos e retomada versus encerramento; verificar que só a transição válida vence e que não há evento órfão, retorno pré-execução ou sobrescrita da ação vencedora.

## 6. Interface de registro e interrupção

Requisitos: consultar acompanhamento; confirmar efeito e permitir voltar sem registrar; registrar ocorrência/interrupção.

- [x] 6.1 Criar a feature React com tipos, cliente HTTP/CSRF e estados de carregamento, erro, conflito e envio; verificar que trocar de frete limpa o contexto anterior e que a interface usa IDs e dados reais, sem valores demonstrativos das imagens.
- [x] 6.2 Implementar o formulário e o painel de efeito conforme `1000407677.jpg`. Verificar tipo, data e horário obrigatórios, descrição ou justificativa, recursos atuais e distinção visual entre manter execução e interromper. Aplicar P2/P3 aos dados e P6 à verificação visual. Parte visual comparada com os JPEGs aprovados (P6). P2 e P3 estão definidos no design e verificados na consulta operacional.
- [x] 6.3 Integrar consulta e ação de início na rota própria do RF010, com opções por estado e vínculo. Verificar que o início exige designação válida também na API.
- [x] 6.4 Implementar confirmação e “Voltar sem registrar”, com retorno sem POST, bloqueio de duplo envio e apresentação do resultado persistido; verificar no navegador e no banco que ocorrência mantém `EM_EXECUCAO`, interrupção gera `INTERROMPIDO` e abandonar cada formulário não grava eventos/notificações.
- [x] 6.5 Verificar por acesso direto a rota do RF010, o retorno ao mesmo frete e a ausência dos links administrativos no layout do motorista.
- [x] 6.6 Definir com os responsáveis das telas de origem e implementar um atalho autorizado para o acompanhamento do frete. Validar em Selenium por clique a partir do portal, com o ID real, depois de combinar a origem e os arquivos afetados.

## 7. Interface de retomada e encerramento

Requisitos: retomada; encerramento; confirmação e retorno sem escrita; autoria no histórico.

- [x] 7.1 Implementar `1000407679.jpg` com interrupção em aberto, motivo/autor, recursos atuais, campos obrigatórios e checkbox; verificar desktop/viewport estreito e cenário Selenium de retomada confirmada com estado/evento/autor persistidos.
- [x] 7.2 Implementar `1000407681.jpg` com aviso de não conclusão, motivo, data e horário, autor autenticado e caixa de confirmação. Tratar o campo de encomenda conforme P3 e testar que o encerramento não grava entrega, recebedor ou conclusão.
- [x] 7.3 Implementar “Voltar ao acompanhamento” e “Voltar e manter interrompido” sem submit; verificar em Selenium e SQL que ambos mantêm `INTERROMPIDO` e a interrupção original, sem evento ou notificação novos.
- [x] 7.4 Tratar conflito por troca de motorista/ciclo e falha de consulta após sucesso; verificar que textos são preservados para revisão, que uma nova ação exige confirmação e que sucesso já persistido não aparece como falha de gravação.
- [x] 7.5 Conferir navegação por teclado, foco, mensagens e cartões empilhados das três telas; registrar capturas e resultado da comparação visual com as referências no relatório futuro.

## 8. Integração e revisão final da implementação

- [x] 8.1 Verificar contratação, designação, início, ocorrência e interrupção nas duas modalidades, com retomada e encerramento em percursos separados. O Selenium abre a rota do RF010 diretamente depois da designação e verifica recarga, autoria e leitura dos fatos na projeção atual do RF014.
- [x] 8.3 Executar testes JUnit/MockMvc/PostgreSQL/Selenium da feature e regressões pertinentes RF009/RF011/RF014, testes Node relacionados, `npm run build` e lint dos arquivos alterados; registrar comandos, resultados reais e limitações, sem atribuir aprovação a teste não executado.
- [x] 8.4 Revisar diff, escopo autorizado e checklist contra todos os cenários; executar `openspec validate rf010-acompanhamento-execucao-ocorrencias --strict` e `git diff --check`, registrando implementação, evidências e pendências no relatório futuro.
- [x] 8.5 Cobrir, em teste isolado do RF010 com dados controlados, a conta que reúne os vínculos de prestador responsável e motorista designado. Verificar início pelo vínculo de motorista e autoria da própria conta nas ações posteriores. O papel exibido continua em P1 e o percurso real do autônomo continua em 8.2.

## Workflow follow-up

- Após implementação autorizada, revisão e verificação de todas as tarefas obrigatórias, sincronizar a especificação principal e arquivar pelo fluxo OpenSpec.
- Não arquivar esta proposta de documentação como funcionalidade concluída nem marcar tarefas pela simples validação estrutural dos artefatos.

## Revisão aprovada P01 a P06

As tarefas anteriores e suas evidências registram a implementação original. As tarefas R1 a R10 são propostas para execução posterior, após aprovação destes artefatos e autorização de desenvolvimento. P07, P08 e P10 permanecem pendentes, e P09 e P11 ficam fora do escopo.

### Ordem por incrementos

Cada incremento pode receber autorização própria e produzir evidência independente. O fechamento de R1, condicionado ao aceite formal registrado e à conferência dos arquivos compartilhados, é condição para o Incremento C. Para A, B e D, conferir apenas os contratos existentes, as referências e os arquivos pertinentes ao trabalho autorizado antes de começar. Os incrementos A e B foram autorizados e executados em rodadas próprias.

| Incremento | Decisões e escopo | Sequência e dependências |
| --- | --- | --- |
| A — Histórico operacional | P03 e P04. Horários distintos, linha do tempo semântica e responsiva, autoria, privacidade e ordem existentes. A projeção RF014 fica fora deste incremento. | R6.A → R9.A. Reutiliza o GET atual do RF010. Independe de R1, B e C. |
| B — Ocorrência durante interrupção | P01. Preservar interrupção vigente, recursos, autoria, idempotência e concorrência. Evoluir recibos com migração aditiva futura. | R2 → R3 → R5.B → R6.B. R7.B acompanha o domínio. R8.B verifica persistência e concorrência. R9.B verifica o percurso completo. Independe de A e C. |
| C — Acordos pendentes | P02. Bloquear início e retomada conforme contrato RF009. | Contrato aprovado nesta rodada. R4 → R5.C → R6.C. R7.C e R8.C cobrem a validação e R9.C cobre o percurso. Independe da evolução de recibos de B. |
| D — Integração e regressão | P05 e P06. Permissões, atalhos, cadastro e habilitação profissionais, percurso do autônomo e integração vigente. | R5.D, R7.D, R8.D e R9.D podem verificar os contratos vigentes sem C. Repetir as regressões pertinentes conforme A, B e C forem integrados. R10 fecha a revisão após os aceites de todos os incrementos. |

O [PR #42](https://github.com/carlosrodrigueszx/MUV/pull/42) foi conferido e está fechado, sem merge. A referência da branch contém `V23__rf004_tarifas_e_bagagem_veiculo.sql`, que conflita com a V23 do RF001 na base `838f8d4` se essa mudança for integrada no futuro. Registrar a colisão como risco e reconferir as migrations na base de destino antes de escolher a versão de B. Preservar as migrations existentes.

Os itens R1 a R10 mantêm seus critérios originais. As subtarefas separam os aceites por incremento. Marcar uma tarefa principal após verificar todos os seus critérios e subtarefas aplicáveis, mesmo quando um incremento já tiver sido aceito.

### 1. Preparação e contratos

- [x] R1 · P01, P02, P05 e P06. Aprovar aplicabilidade da pendência com RF009, revisar contratos, Git, PRs, sequência Flyway e referências de interface.
  - Dependências — Aceite formal datado de RF009/RF010 e autorização posterior. O aceite de R1 condiciona C e o fechamento geral de R10.
  - Arquivos previstos — design.md, DesignacaoRepository.java, Router.tsx e migrações existentes.
  - Critério de conclusão — Contrato de pendência e arquivos compartilhados conferidos.
  - Evidência esperada — Registro datado do acordo, referências e verificação da base.

### 2. Regras de domínio

- [x] R2 · P01 e P05. Modelar dois estados de ocorrência com referências distintas e preservar matriz de papéis e recursos.
  - Dependências — Incremento B. Autorização específica e conferência dos contratos vigentes de estado, vínculo e designação.
  - Arquivos previstos — RegrasExecucao.java e ExecucaoFreteService.java.
  - Critério de conclusão — Ocorrência elegível em ambos os estados com vínculo e referência vigentes.
  - Evidência esperada — Diff e matriz de estados, autores e referências.

### 3. Persistência e migração

- [x] R3 · P01. Evoluir o recibo de ocorrência e sua leitura sem perda de dados ou chaves.
  - Dependências — Incremento B. R2 e conferência da sequência Flyway na base de destino.
  - Arquivos previstos — ExecucaoFreteRepository.java e nova migração Flyway a definir.
  - Critério de conclusão — Recibos antigos continuam legíveis e novos representam os dois pares de estados.
  - Evidência esperada — SQL e evidência de atualização em PostgreSQL.

### 4. Validação de acordos pendentes

- [x] R4 · P02. Consultar a pendência RF009 no GET e revalidar novas confirmações sob bloqueio do frete.
  - Dependências — Incremento C. R1 concluída com aprovação formal do contrato RF009.
  - Arquivos previstos — DesignacaoRepository.java, ExecucaoFreteService.java e TransicaoFreteService.java.
  - Critério de conclusão — Consulta e confirmação concordam, com revisão reavaliada e reenvio original preservado.
  - Evidência esperada — Contrato de leitura e testes de resolução e concorrência.

### 5. API e autorização

- [x] R5 · P01, P02, P05 e P06. Aceitar a referência apropriada no comando e manter os contratos do GET, respostas, sessão e CSRF.
  - Dependências — R5.B após R2 e R3. R5.C após R4. R5.D usa o contrato vigente.
  - Arquivos previstos — ExecucaoFreteController.java, TransicaoFreteService.java e ExecucaoFreteSecurityConfig.java para regressão.
  - Critério de conclusão — Operação válida devolve recibo e rejeições preservam estado, histórico e avisos.
  - Evidência esperada — Asserções MockMvc com autor, referência, status e reenvio.

- [x] R5.B · Validar o contexto e o recibo de ocorrência em interrupção no POST existente. Dependências — R2 e R3. Evidência — MockMvc confirma autoria e referência, replay idempotente e recusa de contexto desatualizado.
- [x] R5.C · Verificar o bloqueio por pendência no GET e POST de início e retomada. Dependências — R4 e contrato RF009 aprovado em R1. Evidência — MockMvc confirma recusa sem gravação e retorno de recibo original no reenvio autorizado.
- [x] R5.D · Verificar a autorização de consulta e comandos por conta. Dependências — Contratos vigentes de sessão, vínculo e rotas. Evidência — MockMvc cobre os papéis autorizados, contas alheias e CSRF.

### 6. Interface e linha do tempo

- [x] R6 · P01, P02, P03, P04 e P06. Adaptar formulário, elegibilidade e linha do tempo com horários distintos e ordem estável.
  - Dependências — R6.A usa o GET vigente e referências conferidas para A. R6.B após R5.B. R6.C após R5.C. A navegação é verificada em R9.D.
  - Arquivos previstos — api.ts, AcompanhamentoExecucaoPage.tsx, FormularioExecucao.tsx e TransicaoFormulario.tsx.
  - Critério de conclusão — Horário de início visível, ações coerentes, retorno sem envio e linha legível por teclado e em tela estreita.
  - Evidência esperada — Capturas e verificação de navegação, foco e ordem.

- [x] R6.A · Apresentar horários distintos e linha do tempo operacional no acompanhamento. Dependências — GET vigente e referências RF010 conferidas. Evidência — Capturas e verificação de ordem, leitura em tela estreita e navegação por teclado conforme o plano do Incremento A.
- [x] R6.B · Oferecer ocorrência em interrupção com efeito explícito e retorno sem envio. Dependências — R5.B. Evidência — Capturas e verificação de envio com a interrupção vigente e de recusa sem escrita em contexto antigo.
- [x] R6.C · Respeitar elegibilidade de início e retomada informada pela API. Dependências — R5.C. Evidência — Evidência de ações indisponíveis na pendência e reavaliação ao atualizar o acompanhamento.

### 7. Testes unitários

- [x] R7 · P01, P02 e P05. Cobrir a matriz de estado e vínculo, referências antigas, recursos inválidos e acordo aplicável.
  - Dependências — R7.B após R2. R7.C após R4. R7.D usa as regras vigentes.
  - Arquivos previstos — RegrasExecucaoTest.java.
  - Critério de conclusão — Casos positivos e negativos executados com resultado registrado.
  - Evidência esperada — Saída JUnit e identificação dos cenários.

- [x] R7.B · Cobrir estados e referências no domínio de ocorrência. Dependências — R2. Evidência — Resultado JUnit da matriz de condições e rejeições de contexto.
- [x] R7.C · Cobrir elegibilidade com e sem pendência aplicável segundo o RF009. Dependências — R4. Evidência — Resultado JUnit para início e retomada com revisão e recursos vigentes.
- [x] R7.D · Verificar permissões por vínculo e recursos elegíveis nas regras compartilhadas. Dependências — Matriz vigente de autorização e recursos. Evidência — Resultado JUnit com registros dos casos aceitos e recusados.

### 8. Testes de integração com PostgreSQL

- [x] R8 · P01, P02, P05 e P06. Validar migração, recibos legados, autorização, rollback, reenvio e disputas com desfecho, acordo e cancelamento.
  - Dependências — R8.B após R3, R5.B e R7.B. R8.C após R5.C e R7.C. R8.D após R5.D e R7.D.
  - Arquivos previstos — ExecucaoFreteIntegrationTest.java, TransicaoFreteIntegrationTest.java e fixtures RF010.
  - Critério de conclusão — Disputas exercitadas nas duas ordens relevantes, sem evento ou aviso órfão.
  - Evidência esperada — Resultados MockMvc/JUnit e asserções PostgreSQL.

- [x] R8.B · Testar migração, recibos antigos e novos, autoria, rollback, replay e disputa com desfecho. Dependências — R3, R5.B e R7.B. Evidência — Resultados MockMvc/JUnit e asserções PostgreSQL nas duas ordens da disputa.
- [x] R8.C · Testar abertura e resolução do acordo em disputa com início e retomada. Dependências — R5.C e R7.C. Evidência — Resultados PostgreSQL das duas ordens, reavaliação, proteção contra revisão antiga e ausência de escritas indevidas.
- [x] R8.D · Cobrir regressões de autorização, rollback e disputa de início com cancelamento. Dependências — R5.D e R7.D. Evidência — Resultados MockMvc/JUnit e asserções PostgreSQL sobre estado, eventos e avisos.

### 9. Testes de sistema e regressão

- [ ] R9 · P01, P02, P03, P04, P05 e P06. Percorrer pessoas e encomendas, atalhos e rota direta, cadastro e habilitação do autônomo, e regressões RF009/RF011/RF012/RF013/RF014.
  - Dependências — R9.A após R6.A. R9.B após R6.B e R8.B. R9.C após R6.C e R8.C. R9.D após as verificações de D, com regressões repetidas nas integrações posteriores.
  - Arquivos previstos — PercursoExecucaoNavigationTest.java, PortalExecucaoNavigationTest.java, ConclusaoFreteNavigationTest.java e fixtures de navegação.
  - Critério de conclusão — Fluxos executados, inclusive ocorrência em interrupção, retomada bloqueada e teclado/tela estreita.
  - Evidência esperada — Resultados Selenium, capturas e registros de regressão.

- [x] R9.A · Validar linha do tempo e horários no fluxo de navegação existente. Dependências — R6.A. Evidência — Resultados Selenium e capturas em desktop e tela estreita conforme o plano do Incremento A.
- [x] R9.B · Percorrer ocorrência em interrupção em fretes de pessoas e encomendas e verificar o desfecho posterior. Dependências — R6.B e R8.B. Evidência — Resultados Selenium e verificação do estado e da interrupção preservada.
- [x] R9.C · Percorrer início e retomada bloqueados durante pendência e elegíveis após resolução quando os demais requisitos forem atendidos. Dependências — R6.C e R8.C. Evidência — Resultados Selenium com pendência, resolução e atualização do contexto.
- [ ] R9.D · Verificar atalhos, rota direta, cadastro e habilitação, percurso do autônomo e regressões RF009/RF011/RF012/RF013/RF014. Dependências — R5.D, R7.D e R8.D. Evidência — Resultados da suíte vigente e repetição dos casos afetados quando cada incremento for integrado.

### 10. Documentação e validação final

- [ ] R10 · P01, P02, P03, P04, P05 e P06. Conferir rastreabilidade, executar OpenSpec estrito, build, testes e revisão de diferenças, e registrar pendências e encaminhamento ao RF014.
  - Dependências — Para fechamento geral, R1 a R9 concluídas e evidências de A a D reunidas. O aceite parcial de um incremento pode ser registrado antes do fechamento geral.
  - Arquivos previstos — proposal.md, spec.md, design.md, tasks.md e relatório de implementação em etapa autorizada.
  - Critério de conclusão — Artefatos e resultados reais revisados com a equipe, com tarefas marcadas somente mediante evidência.
  - Evidência esperada — Saídas de validação, relatório e registro da revisão humana.

### Plano de implementação do Incremento A

| Passo | Componentes e alterações previstas | Evidência e critério de conclusão |
| --- | --- | --- |
| Conferir o contrato de leitura | `frontend/src/features/execucao/api.ts` já tipa `horarioRegistro` e `horarioInformado`. O GET já retorna autoria e eventos por ID decrescente. Conferir com as referências visuais versionadas e preservar API, banco, rotas, permissões e RF014. | Identificar os campos e a ordem no GET e registrar as referências conferidas. Ausências em legados ficam sem horário inferido. |
| Exibir os horários no acompanhamento | Em `frontend/src/features/execucao/AcompanhamentoExecucaoPage.tsx`, mostrar **Horário de registro (UTC)** quando disponível, incluindo o início. Mostrar **Horário informado** quando houver valor civil, sem deslocamento de fuso. Usar elementos `<time>` com os valores correspondentes e os nomes de autor e tipo já recebidos. | Início mostra auditoria mesmo sem horário informado. Ocorrência com ambos mostra os dois rótulos e valores distintos. A mudança de fuso do navegador preserva a semântica de cada campo. |
| Melhorar a linha do tempo | Reutilizar a seção de registros e a lista ordenada. Manter a ordem entregue pelo GET sem ordenar pelo horário civil. Permitir quebra de texto em tela estreita e preservar o foco do título e o atalho **Ver registros de execução**. Usar a estrutura semântica da lista, sem criar paradas de Tab para itens passivos. | Tipo, autor e horários disponíveis são legíveis em desktop e em 390 px. Teclado alcança os controles existentes e a ordem visual acompanha a ordem de leitura. Ordem, autoria, permissões e campos privados mantêm o contrato vigente. |
| Validar e registrar o incremento | Usar `InicioFreteNavigationTest.java` e `PercursoExecucaoNavigationTest.java` para verificar início, evento com os dois horários, legado sem horário disponível, ordem com horário civil anterior e navegação em tela estreita. Estender suas asserções ou dados controlados se a cobertura atual for insuficiente. Executar build e lint da feature no frontend, os cenários Selenium em PostgreSQL isolado e a consulta RF010 para verificar autorização e privacidade. | Registrar comandos e resultados reais, capturas de desktop e 390 px e cenários verificados. Conferir ausência de mudanças em RF014 e fechar R6.A e R9.A somente com as evidências. Se o ambiente impedir uma verificação, registrar o bloqueio e manter a subtarefa aberta. |

O Incremento A foi executado e verificado nesta rodada. Os comandos, resultados e capturas estão no [relatório de implementação](implementation-report.md#incremento-a--linha-do-tempo-operacional-p03-e-p04). O desenvolvimento aguarda revisão humana.


### Evidências do Incremento D

- R5.D, R7.D e R8.D verificados por MockMvc, JUnit, PostgreSQL e requisições diretas com contas fictícias. As evidências incluem a matriz de vínculos, CSRF, ausência de efeitos após recusa, rollback e as duas ordens da disputa entre início e cancelamento. Resultados no [relatório](implementation-report.md) e em `backend/target/rf010-incremento-d/`.
- R9.D permanece aberta para os achados de RF014. A evidência reúne jornadas reais pela API, navegação por navegador e 17 testes Selenium aprovados. A exposição de histórico a proponente não contratado foi confirmada em RF014 e o encaminhamento segue para Josué por intermédio do solicitante.
- Depois de C, repetir elegibilidade e comandos diretos de início e retomada, reenvio autorizado, validação de revisão desatualizada, concorrência com abertura e resolução de acordos e disputa de início/cancelamento. Revalidar as duas modalidades, o autônomo, os atalhos, os avisos e o histórico, incluindo a ausência de escrita nas recusas.
- Ao fim de D, R1 e os critérios de C estavam abertos. A verificação Flyway V26–V29 feita em D é evidência descartável, sujeita a nova conferência no destino de integração.

O contrato RF009/RF010 foi aprovado conforme comunicação do solicitante de 5 de dezembro de 2026, registrada na [proposta](proposal.md#aprovação-da-integração-rf009-e-rf010). A revisão da base, dos PRs, das referências e do esquema foi consolidada no relatório do Incremento C.

### Registro da consolidação final

A [matriz de rastreabilidade](../../../docs/rf010-incremento-c/matriz-rastreabilidade.md) detalha os cenários cobertos e parciais. R9 e R9.D seguem abertas para o aceite integrado e os critérios externos do RF014. R10 continua aberta por dependência de R9 e revisão pela equipe. As validações executadas e a localização das evidências duráveis constam no [relatório](implementation-report.md#consolidação-final--13ª-interação).

### Verificação direcionada das lacunas de aceite

A [rodada 14](../../../docs/rf010-incremento-c/rodada-14.md) elevou o total para 55 cenários cobertos e manteve 3 parciais. A correção autorizada de orientação no encerramento direto foi verificada por MockMvc e Selenium. R9, R9.D e R10 permanecem abertas para o aceite integrado, as dependências externas e a revisão das lacunas restantes.

### Ajustes finais de interface

A [rodada 15](../../../docs/rf010-incremento-c/rodada-15.md) fechou o cenário 34 e verificou a atualização e o retorno após conflito de formulário. A origem padrão de desenvolvimento permitiu cadastrar os veículos pelo navegador no ambiente isolado. Os cenários 57 e 58 seguem parciais, e R9, R9.D e R10 permanecem abertas. Consulte a [matriz](../../../docs/rf010-incremento-c/matriz-rastreabilidade.md) para a situação de cada critério.
