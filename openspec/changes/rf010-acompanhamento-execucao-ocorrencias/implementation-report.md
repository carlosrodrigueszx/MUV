# Implementação do RF010

## Estado da branch revisada

Na base `26b40a1`, a feature cobre consulta, início, ocorrência sem interrupção, interrupção, retomada e encerramento sem conclusão. A revisão confrontou a US-012, o RF010 e a RN015 com o código, as asserções existentes e as capturas versionadas. A transcrição `VID-20261123-WA0002.pdf` foi usada como referência de organização. Os resultados de execução abaixo pertencem às rodadas registradas no relatório. A revisão documental usou OpenSpec estrito e `git diff --check`.

### Ponto de entrada

O roteador declara `/fretes/:freteId/execucao`. `PercursoExecucaoNavigationTest#contratacaoAteDesfecho` obtém o ID real após a contratação, salva a designação e abre o acompanhamento via WebDriver para motorista e prestador. O item “Fretes” dentro da própria feature aponta para o mesmo frete. A tarefa 6.6 acrescentou e verificou o caminho por clique da visão geral do motorista. As tarefas 6.3, 6.5 e 8.1 cobrem a rota direta e as ações executadas a partir dela.

### Tarefa 6.6 — Entrada pelo portal do motorista

O patch autorizado foi aplicado após `git apply --check`. Na visão geral do motorista, em `/motorista`, a seção **Fretes designados** oferece “Acompanhar execução” para a designação atual da conta em `PRONTO_INICIO`, `EM_EXECUCAO` ou `INTERROMPIDO`.

O controlador compartilhado `PortalOverviewController.java` fornece `fretesAcompanhaveis` na resposta existente da visão geral. `PortalOverview.tsx` monta o link para `/fretes/:freteId/execucao` com o ID real. A agenda conserva a seleção dos quatro próximos fretes com partida futura. O destino continua verificando sessão e vínculo nas regras do RF010.

`PortalExecucaoNavigationTest` usa Chromium headless, o frontend compilado e PostgreSQL 16.14 com schema isolado. O login segue o destino de cada perfil e a fixture complementar ajusta as partidas em relação ao relógio de teste.

| Cenário Selenium | Evidência |
| --- | --- |
| Frete pronto fora da agenda | Os quatro itens da agenda são os fretes com partidas anteriores à de 910061. O motorista clica no link de 910061 na visão geral, chega à URL com esse ID e encontra “Iniciar execução”. |
| Partidas passadas | Por clique na visão geral, 910063 abre como “Em execução”, com ocorrência e interrupção, e 910062 abre como “Interrompido”, com retomada e encerramento sem conclusão. |
| Colega da mesma empresa | Após carregar a visão geral, a conta não recebe os atalhos. As três URLs diretas exibem a recusa de acesso; o backend respondeu HTTP 403. |

A seleção Maven passou com **40 testes, zero falhas, erros ou casos ignorados**: 3 em `PortalExecucaoNavigationTest`, 31 em `TransicaoFreteIntegrationTest` (incluindo a 8.5) e 6 em `ExecucaoFreteIntegrationTest`. A tarefa **6.6** foi marcada com essas evidências. Passaram também o build do frontend, `openspec validate rf010-acompanhamento-execucao-ocorrencias --strict` e `git diff --check`.

### Decisões e pendências atuais

| Decisão | Situação e evidência |
| --- | --- |
| P1 | A conta autenticada é gravada como autora e o acompanhamento exibe seu nome. O início exige o vínculo de motorista e o layout usa o vínculo de prestador quando presente. A exibição de um papel histórico para conta com ambos os vínculos segue em aberto. |
| P2 | Implementada no RF010. Horário civil digitado no recibo e exibido sem conversão, com horário de auditoria em UTC. |
| P3 | Implementada no RF010. V16 habilita local em ocorrência/interrupção. Situação da encomenda cabe ao encerramento dessa modalidade. Os testes verificam os dados operacionais e sua ausência na projeção geral do RF014. |
| P4 | IDs de eventos e reenvio idempotente disponíveis. Aceite do consumo, destinatários e entrega aguardam Rafael (RF013), tarefas 4.5 e 5.4. |
| P5 | Recibos preservam estados e referências. Legado sem abertura verificável permanece legível com os comandos dependentes de ciclo indisponíveis. `contratacaoAteDesfecho` verifica a projeção atual do RF014. A evolução do contrato compartilhado aguarda Josué, tarefas 2.1 e 2.3. |
| P6 | Comparação documental concluída com as três referências desktop versionadas e os dois anexos adicionais. As capturas de 390 px e as asserções Selenium registram a responsividade. |
| P7 | O teste existente documenta recusa 422 na designação do autônomo e permanência em `AGUARDANDO_DESIGNACAO`. O percurso real aguarda RF002/RF009, tarefa 8.2. |

O checklist ativo registra **36 de 36 tarefas do escopo desta entrega**, incluindo **6.6** e **8.5**. Cinco tarefas foram encaminhadas aos requisitos responsáveis, com aceite ainda pendente. O papel exibido no histórico (P1) e o percurso real do autônomo (P7) seguem em aberto.

### Tarefas encaminhadas aos requisitos responsáveis

As tarefas abaixo saíram do checklist ativo desta entrega. A tabela conserva os IDs originais, as evidências já disponíveis e o aceite a obter junto aos responsáveis de RF014, RF013 e RF002/RF009.

| ID original · decisão | Critério de aceite | Evidência disponível | Aceite pendente e responsáveis |
| --- | --- | --- | --- |
| 2.1 · P5 | Registrar o contrato aprovado sobre histórico compartilhado, dados legados e responsabilidade por mudanças. | `consultaLegadoEmExecucaoSemEventoDeAbertura` comprova consulta preservada com ações dependentes de ciclo indisponíveis. O RF014 lê `historico_execucao_frete` e ordena por data e ID. | Registro do acordo sobre fonte oficial dos metadados e comportamento compartilhado para eventos sem recibo ou sem abertura verificável. Josué (RF014), Gustavo e Walison (RF010). |
| 2.3 · P5 | Validar os metadados de auditoria que o contrato aprovado expõe aos perfis autorizados. | Os recibos RF010 preservam estados, referência de ciclo ou interrupção e identidade da confirmação. Os testes de transição verificam vínculo e reenvio. A projeção atual do RF014 retorna data, tipo, autor, descrição e justificativa. | Contrato da 2.1 e um teste conjunto que confirme os campos acordados para eventos novos e legados, incluindo visibilidade por perfil. Josué conduz mudanças no RF014, com Gustavo e Walison na origem dos dados. |
| 4.5 · P4 | Acordar como o RF013 recebe interrupção, retomada e encerramento confirmados, com política de destinatários e falhas. | Cada confirmação aceita tem um ID persistido. A referência local `origin/feat/rf013-notificacoes-internas` (`e62a986`) tem publicador e observador de solicitações com destinatário resolvido, sem ID do evento de origem. A tarefa 1.4 do RF013 prevê conectar execução/histórico. | Contrato aceito por Rafael (RF013), Gustavo e Walison (RF010) sobre mecanismo de consumo, identidade do fato, destinatários, falha e deduplicação. O observador consultado ainda não consome os três fatos do RF010. |
| 5.4 · P4 | Demonstrar que o RF013 consome os fatos e entrega apenas os avisos previstos, inclusive em reenvio e falha. | O teste de retomada recupera o ID original. O de encerramento verifica o reenvio e a contagem de eventos. Ambos comprovam idempotência na origem. | Após 4.5, integração de evento a aviso que confira destinatários, total por evento e destinatário após reenvio e o resultado de falha conforme a política combinada. Rafael valida o consumo com Gustavo e Walison. |
| 8.2 · P7 e P1 | Completar o percurso real do autônomo com designação, início e ações posteriores, conferindo autoria e a apresentação acordada em P1. | `designacaoDoAutonomoAindaBloqueiaOFluxoAntesDoInicio` comprova HTTP 422 e `AGUARDANDO_DESIGNACAO`. O cadastro atual grava o perfil em `prestador_autonomo` sem criar a associação em `motorista.usuario_id`. `DesignacaoService` ainda rejeita a designação do autônomo. A 8.5 comprova a autorização e a autoria em uma fixture de duplo vínculo. | RF002 precisa disponibilizar a associação real da conta ao motorista próprio e RF009 precisa persistir a designação válida até `PRONTO_INICIO`. Depois, Gustavo e Walison podem validar o percurso normal em PostgreSQL e Selenium com os responsáveis de RF002/RF009. O papel exibido depende da decisão P1. |

P1 permanece como decisão pendente sobre o papel exibido no histórico. O RF010 grava `usuario_autor_id` e exibe “Por” seguido do nome da conta. A 8.5 cobre a identidade persistida no duplo vínculo. Gustavo e Walison ainda precisam definir qual papel exibir e como preservar seu significado histórico após troca de vínculo. Josué participa se a decisão afetar a projeção geral ou o esquema (P5). P1 também afeta o aceite da apresentação na 8.2, enquanto P7 bloqueia o próprio percurso. P5 vincula 2.1 e 2.3, e P4 vincula 4.5 e 5.4.

Na revisão, passaram **44 testes**, sem falhas, erros ou casos ignorados, em JDK 21 e PostgreSQL 16 de teste. Foram 31 de transição RF010, 6 de consulta RF010 e 7 do serviço de histórico RF014. OpenSpec estrito e `git diff --check` também passaram.

### Tarefa 8.5 — Conta responsável e motorista designada

`TransicaoFreteIntegrationTest#contaResponsavelIniciaComoMotoristaDesignadoEPermaneceAutora` reutiliza o frete de pessoas 910061, o motorista verificado 910011 e o veículo elegível 910021 da fixture `rf010-consulta.sql`. A conta responsável 910002 autentica-se pelo login normal e confirma as ações com CSRF. No controle, o motorista designado está associado a outra conta. O POST de início responde HTTP 403, o frete permanece em `PRONTO_INICIO` e as consultas SQL verificam a ausência de evento, recibo e aviso.

Após associar o motorista da fixture à conta 910002, a mesma sessão inicia o frete. O cenário confirma ocorrência, interrupção, retomada, nova interrupção e encerramento sem conclusão. Para cada confirmação, o teste verifica o resultado da API, o estado em `frete` e a autoria em `historico_execucao_frete` pelo ID do evento. Todos os seis eventos registram `usuario_autor_id = 910002`. O teste repõe o vínculo original ao sair.

Execução em JDK 21 e PostgreSQL 16.14 temporário, com cópia limpa dos fontes do backend e schemas isolados pelo Flyway. O teste novo passou isoladamente antes da suíte. Em seguida, passaram os **37 testes de integração do RF010** (31 de transição e 6 de consulta), sem falhas, erros ou casos ignorados.

```bash
mvn -B -ntp '-Dtest=TransicaoFreteIntegrationTest#contaResponsavelIniciaComoMotoristaDesignadoEPermaneceAutora' test
mvn -B -ntp -Dtest=ExecucaoFreteIntegrationTest,TransicaoFreteIntegrationTest test
```

`openspec validate rf010-acompanhamento-execucao-ocorrencias --strict` e `git diff --check` passaram.

## Histórico das verificações

### Etapa inicial de consulta

Gustavo autorizou a implementação dos cenários independentes do RF010 na branch `feat/rf010-acompanhamento-ocorrencias`, incluindo o backend do próprio requisito. A base inicial foi `8c93a99`, com uma worktree e os seis artefatos OpenSpec já existentes como não rastreados. A consulta de PRs abertos não retornou resultados. As migrações da base vão até V10. V11 seria a próxima versão na branch, sem reserva de número ou migração nesta etapa.

- **Consulta operacional:** `GET /api/fretes/{freteId}/execucao`, protegida pela sessão do RF001. Expõe o estado exato, a designação atual, a revisão, a conta autenticada, os registros RF010 existentes e a elegibilidade segundo as regras de domínio. Reusa a verificação de recursos de RF009. A consulta não grava eventos, dados de execução ou avisos.
- **Rota da aplicação:** `/fretes/:freteId/execucao` exibe a consulta por ID real. A troca de frete descarta a consulta anterior. No perfil de motorista, a navegação dessa página não inclui funções administrativas.
- **Formulários:** o componente React cobre as quatro ações com os controles obrigatórios, o efeito previsto, as caixas de confirmação da retomada e do encerramento e os retornos dos três protótipos. O componente recebe a confirmação e o retorno por callback. A rota de leitura não ativa os formulários enquanto faltarem os contratos de gravação. As capturas originais estão nos anexos e em `/home/gustavo/Downloads/1000407677.jpg`, `1000407679.jpg` e `1000407681.jpg`. Os links permanentes seguem em P6.

## Permissões e contratos

| Conta autenticada | Consulta | Início nas regras de domínio | Quatro ações nas regras de domínio |
| --- | --- | --- | --- |
| Prestador responsável | Sim | Apenas se a mesma conta também corresponder ao motorista atual | Sim, em estado elegível |
| Motorista atual | Sim | Em `PRONTO_INICIO` e com recursos válidos | Sim, em estado elegível |
| Colega, motorista substituído sem outro vínculo autorizado, cliente ou prestador alheio | 403 em frete existente | Recusado | Recusado |
| Sem sessão | 401 | Sem autorização | Sem autorização |

Sessão autenticada com frete inexistente recebe 404. O contrato de leitura informa `cicloExecucaoId` ou `interrupcaoId` quando os eventos existentes sustentam a referência. A leitura usa o ID do último evento de transição para identificar esse contexto. Quando não há evento coerente com o estado legado, a consulta continua disponível e as ações que exigem a referência não aparecem em `acoesElegiveis`. O tratamento definitivo desses registros aguarda P5. Os registros lidos preservam os autores originais, inclusive após uma substituição de motorista. Na etapa inicial, a API devolvia elegibilidade sem comandos via POST. A etapa seguinte ligou a interrupção.

As regras de domínio distinguem ocorrência sem mudança de estado, interrupção, retomada e encerramento sem conclusão. Rejeitam nova interrupção em frete interrompido, formulário de ciclo anterior mesmo com o estado e a revisão iguais, retomada ou encerramento contra outra interrupção, recursos inelegíveis para início/retomada e ausência dos campos ou confirmações obrigatórios. O RF009 e o RF011 usam `FOR UPDATE OF f` sobre a mesma linha do frete. A interrupção passou a usar esse mesmo bloqueio na etapa seguinte.

## Verificações

- Maven com PostgreSQL 16 dedicado em localhost, Flyway em esquema isolado e rollback das fixtures entre casos. **63 testes aprovados, 0 falhas, 0 erros, 0 ignorados**. A seleção inclui 6 testes de domínio, 4 de integração RF010 por MockMvc e regressões de compatibilidade RF009, cancelamento RF011 e histórico RF014. Em RF010, as sessões foram obtidas pelo fluxo real do RF001. Os testes verificaram 401/403/404, recursos inválidos, motorista substituído, autoria original e leitura sem alteração de histórico ou avisos.
- `npm run build` e lint em `src/features/execucao` e `src/app/Router.tsx` aprovados. `npm run lint -- --no-cache` apontou dois erros preexistentes em `src/features/driver-linking/index.tsx:4–5`.
- Os 9 testes Node existentes de designação e planejamento passaram com um carregador TypeScript temporário, pois o Node 20 do ambiente não tem `--experimental-strip-types`.
- Chrome headless na rota real com frontend compilado, backend e PostgreSQL. Motorista atual leu o frete interrompido e a justificativa, com navegação restrita. Colega da empresa recebeu 403 e a sessão ausente recebeu 401.
- Chrome headless, componente isolado em configuração de janela larga e estreita. As quatro ações passaram nos testes de campos obrigatórios, caixas de confirmação, controles responsivos, retorno sem callback de confirmação e duplo envio. Isso verifica o formulário em navegador. A confirmação contra a API ainda era pendente na etapa inicial. A interrupção foi verificada no Chrome com a API real na etapa seguinte.
- OpenSpec estrito e checagem de whitespace dos arquivos modificados, incluindo os ainda não rastreados.

Para repetir os testes de backend, use um PostgreSQL exclusivo de teste e configure `MUV_RF010_DB_URL`, `MUV_RF010_DB_USER` e, quando necessário, `MUV_RF010_DB_PASSWORD`. A regressão de integração do RF011 também usa `MUV_RF011_DB_URL`, `MUV_RF011_DB_USER` e `MUV_RF011_DB_PASSWORD` apontando para ambiente de teste. Na pasta `backend`, execute:

```sh
mvn -B -ntp -Dtest=RegrasExecucaoTest,ExecucaoFreteIntegrationTest,CompatibilidadeDesignacaoServiceTest,FreightCancellationRulesTest,FreightCancellationIntegrationTest,FreightHistoryServiceTest test
```

## Arquivos desta etapa

- Backend de produção em `backend/src/main/java/com/muv/backend/execucao/`: `RegrasExecucao.java`, `ExecucaoFreteService.java`, `ExecucaoFreteRepository.java`, `ExecucaoFreteController.java` e `ExecucaoFreteSecurityConfig.java`.
- Testes em `backend/src/test/java/com/muv/backend/execucao/`: `RegrasExecucaoTest.java` e `ExecucaoFreteIntegrationTest.java`. Perfil `backend/src/test/resources/application-rf010-test.properties` e fixture `backend/src/test/resources/db/rf010-consulta.sql`.
- Frontend em `frontend/src/features/execucao/`: `api.ts`, `AcompanhamentoExecucaoPage.tsx` e `FormularioExecucao.tsx`. Rota em `frontend/src/app/Router.tsx`.
- OpenSpec: `tasks.md` e este relatório.

## Interrupção de ponta a ponta

Na branch `feat/rf010-acompanhamento-ocorrencias`, o último número Flyway existente era V10. A nova migração é `V11__rf010_recibo_interrupcao.sql`. Conferir a versão com a equipe antes da integração. A migração acrescenta apenas `rf010_recibo_interrupcao` e foi aplicada em esquema limpo e sobre um esquema V10 com eventos existentes.

- O `POST /api/fretes/{freteId}/execucao/interrupcoes` usa sessão e CSRF. Bloqueia a linha do frete, relê o vínculo da conta e busca o recibo antes da validação de uma nova transição. Estado, evento e recibo são confirmados na mesma transação. O reenvio devolve os mesmos campos e o mesmo ID de evento. Uma nova tentativa em `INTERROMPIDO`, uma chave com dados diferentes e um formulário de ciclo anterior recebem 409.
- O formulário opera na rota já existente. Antes de confirmar, voltar não faz POST. Após resposta incerta, o formulário aberto conserva a chave e o conteúdo do envio e oferece “Tentar novamente”. Após confirmação, a tela consulta novamente o estado vigente. A elegibilidade das demais ações segue nas regras de domínio, sem ativar seus formulários.
- `historico_execucao_frete.data_hora` recebe horário de registro do servidor com `timezone('UTC', clock_timestamp())`, como no RF011. O RF009 pode usar o default do banco e o RF014 lê a coluna diretamente, então essa escolha para o RF010 não redefine o fuso de eventos legados. P2 continua em aberto para a interpretação de negócio, o fuso e a exibição da data e hora digitadas. Por ora, o valor civil é guardado separadamente em `data_hora_informada` no recibo. A coleta e a visibilidade do local da ocorrência seguem P3.
- O histórico compartilhado continua recebendo os campos e tipos já existentes. O RF010 grava o fato de interrupção. O RF013 é responsável por consumir esse fato e entregar avisos, e o RF014 pela apresentação geral.

### Evidências da interrupção

- Maven com PostgreSQL 16 dedicado. **55 testes aprovados, 0 falhas, 0 erros, 0 ignorados**. Inclui 8 testes de interrupção por MockMvc/PostgreSQL, consulta do RF010 e regressões de RF009, RF011 e RF014. Os testes cobrem confirmação pelo motorista e pelo prestador, replay após commit, concorrência com chaves iguais e distintas, recusa após substituição inclusive no reenvio, ciclo antigo após uma retomada representada em fixture, sessão/CSRF e falha forçada no INSERT do recibo com rollback do estado e do evento.
- Chrome headless com frontend compilado, Spring Boot e PostgreSQL. O teste voltou do formulário sem confirmar e só então confirmou. O proxy de teste descartou a primeira resposta após o commit e retornou 502. O navegador reenviou bytes idênticos e recebeu o mesmo resultado. Após recarregar, o frete de teste apareceu como `INTERROMPIDO`. O PostgreSQL confirmou **evento 910075, 1 interrupção, 1 recibo e 0 avisos**.
- Build do frontend, lint de `src/features/execucao` e `src/app/Router.tsx`, validação estrita do OpenSpec e checagem de whitespace aprovados.

Com as variáveis de banco dedicado descritas acima, a seleção Maven desta etapa pode ser reproduzida em `backend`:

```sh
mvn -B -ntp -Dtest=InterrupcaoFreteIntegrationTest,ExecucaoFreteIntegrationTest,RegrasExecucaoTest,FreightCancellationIntegrationTest,CompatibilidadeDesignacaoServiceTest,FreightHistoryServiceTest test
```

Arquivos desta etapa: migração `V11__rf010_recibo_interrupcao.sql`; `InterrupcaoFreteService.java`, `ExecucaoFreteRepository.java`, `ExecucaoFreteController.java` e `ExecucaoFreteSecurityConfig.java`; `InterrupcaoFreteIntegrationTest.java`; `api.ts`, `AcompanhamentoExecucaoPage.tsx`, `FormularioExecucao.tsx` e `InterrupcaoFormulario.tsx`; `design.md`, `tasks.md` e este relatório.

## Retomada de ponta a ponta

A migração aditiva `V12__rf010_recibo_retomada.sql` é a próxima versão desta branch. Conferir a numeração com a equipe antes da integração. A V11 mantém seu conteúdo, inclusive os recibos gravados. A V12 cria uma tabela exclusiva do RF010 para ligar a retomada à interrupção em aberto, sem alterar as tabelas existentes ou o contrato de leitura do RF014.

- O `POST /api/fretes/{freteId}/execucao/retomadas` usa o mesmo serviço transacional da interrupção. Exige sessão, CSRF, autorização atual, revisão, interrupção em aberto do próprio frete, recursos elegíveis conforme RF009, justificativa, data, hora e confirmação de prosseguimento. Grava `EM_EXECUCAO`, o evento `RETOMADA` e o recibo vinculado juntos. A retomada cria um novo ciclo de execução.
- A chave da confirmação é procurada nas duas tabelas sob o bloqueio do frete. Reenvios autorizados com a mesma chave e os mesmos dados devolvem o mesmo ID. Reutilização da chave para outra ação ou outros dados recebe 409. Ao falhar a gravação do recibo, a interrupção anterior permanece em aberto.
- A tela “Retome a execução com segurança” exibe a interrupção em aberto, os recursos confirmados e a caixa obrigatória de prosseguimento. Usa o horário de registro em UTC somente para eventos identificados por recibos do RF010. A data e a hora digitadas continuam separadas no recibo. Seu fuso e sua futura exibição seguem P2. A entrega de avisos continua com o RF013.

### Evidências da retomada

- **58 testes Maven aprovados, sem falhas, erros ou testes ignorados**, incluindo 11 de transição com MockMvc e PostgreSQL, testes de consulta e regras e regressões do RF009, RF011 e RF014. Verificados ambos os autores autorizados, rejeição de recursos inelegíveis, ausência de confirmação, referência alheia, substituição, CSRF, reenvio e rollback por falha no recibo. O caso de formulário antigo agora usa a retomada real, com a mesma designação.
- **Chrome headless em duas abas com frontend compilado, Spring Boot e PostgreSQL**. A primeira aba conservou o formulário antigo. A segunda interrompeu, abriu a retomada, voltou sem POST e verificou que o frete permanecia interrompido. Confirmou a retomada, perdeu a resposta depois do commit e reenviou o mesmo corpo. Após a recarga, o estado era `EM_EXECUCAO`. A primeira aba então recebeu 409 e mostrou a opção “Atualizar acompanhamento”. A tela de retomada foi verificada em desktop e a 390 px. O teste de navegador desta etapa usou Chrome DevTools. A verificação Selenium prevista no checklist permanece pendente.
- **Banco:** para o frete de teste 930063, uma interrupção 930075, uma retomada 930076, um recibo da retomada ligado a 930075 e zero avisos. Os dois resultados da retomada devolveram 930076. A V12 também foi aplicada sobre a V11 com dados, preservando o recibo anterior associado ao evento 910075.
- Build do frontend, lint do RF010 e de `Router.tsx`, OpenSpec estrito e verificação de whitespace passaram.

Com as variáveis de banco dedicado já descritas, executar em `backend`:

```sh
mvn -B -ntp -Dtest=TransicaoFreteIntegrationTest,ExecucaoFreteIntegrationTest,RegrasExecucaoTest,FreightCancellationIntegrationTest,CompatibilidadeDesignacaoServiceTest,FreightHistoryServiceTest test
```

Arquivos desta etapa: `V12__rf010_recibo_retomada.sql`; `TransicaoFreteService.java` (substitui o nome específico de interrupção), `ExecucaoFreteRepository.java`, `ExecucaoFreteService.java`, `ExecucaoFreteController.java` e `ExecucaoFreteSecurityConfig.java`; `TransicaoFreteIntegrationTest.java`; `api.ts`, `AcompanhamentoExecucaoPage.tsx`, `FormularioExecucao.tsx` e `TransicaoFormulario.tsx`; `design.md`, `tasks.md` e este relatório.

## Encerramento sem conclusão de ponta a ponta

A migração aditiva `V13__rf010_recibo_encerramento.sql` era a próxima versão livre na branch. Conferir a numeração antes da integração. Ela cria apenas a tabela de recibos do encerramento. Os arquivos V11 e V12 mantiveram o mesmo conteúdo, e os dados preexistentes das duas tabelas de recibos foram preservados na atualização.

O `POST /api/fretes/{freteId}/execucao/encerramento-sem-conclusao` reutiliza sessão, CSRF, autorização, bloqueio e reenvio das outras transições. O comando confere a interrupção em aberto, a revisão da designação, data, horário, justificativa e confirmação explícita de não conclusão. Grava `ENCERRADO_SEM_CONCLUSAO`, o evento `ENCERRAMENTO_SEM_CONCLUSAO` e o recibo ligado à interrupção em uma transação. O evento recebe a autoria da sessão e o horário de registro em UTC, seguindo o RF011. O valor civil digitado fica no recibo. Os dados de entrega, conclusão, cancelamento e as condições financeiras permanecem sem alteração.

O campo “Situação da encomenda” aparece somente na modalidade de encomendas e é opcional. Quando informado, fica apenas no recibo do RF010 e faz parte da comparação de dados no reenvio. A leitura geral do RF014 continua usando os campos existentes do evento. A eventual visibilidade do campo segue P3. O RF013 permanece responsável pelos avisos.

### Integração PostgreSQL e regressões

- **63 testes de backend aprovados** na seleção de integração e regressão, incluindo 16 em `TransicaoFreteIntegrationTest`, 4 de consulta RF010, 23 de integração RF011 e 20 de regras do RF010 e regressões de RF009 e RF014. Os testes cobrem ambos os autores, recusas, reenvio com o mesmo ID, conflito para conteúdo alterado, ausência de entrega/cancelamento e leitura RF014 sem a situação privada da encomenda.
- A disputa entre retomada e encerramento foi testada nos dois sentidos. O teste verificou que a requisição concorrente aguardava o bloqueio no PostgreSQL. Em ambos os casos, a primeira ação recebeu 200, a segunda recebeu 409 e só houve evento e recibo do desfecho vencedor, além da interrupção original.
- Flyway aplicou a V13 em esquemas limpos e em um banco dedicado já na V12. Os recibos existentes de interrupção e retomada foram comparados antes e depois e permaneceram idênticos.

### Selenium

- **3 testes aprovados, sem falhas, erros ou testes ignorados** em `EncerramentoFreteNavigationTest`, com o WebDriver do projeto, Chrome headless, frontend compilado, Spring Boot e PostgreSQL.
- Em encomendas, o teste descartou a primeira resposta após o commit e verificou que “Tentar novamente” reenviou o mesmo corpo e recuperou o mesmo evento. Após recarregar, o frete apareceu como “Encerrado sem conclusão”, sem entrega concluída ou cancelamento.
- Em frete de pessoas, o prestador encerrou sem campo de encomenda. O teste conferiu o layout em janela estreita e recarregou a página.
- Os retornos “Voltar ao acompanhamento” e “Voltar e manter interrompido” foram verificados sem POST. O PostgreSQL confirmou a mesma interrupção, sem novos eventos, recibos ou avisos.
- A rodada inicial em 8080 encontrou a porta ocupada. A rodada final usou Spring Boot em 18113 e Vite em 18114, com o proxy local atualizado para a porta de teste. O teste aguarda a atualização do conteúdo durante a remontagem da página.

### Inspeção visual

Foram inspecionadas as capturas do Selenium de desktop, tela estreita e após recarga. Os dois cartões empilham na tela estreita. A captura final mostra o encerramento e a interrupção original, sem entrega concluída. Essa leitura de capturas foi complementar aos testes automatizados.

Build, lint dos arquivos do RF010 e de `Router.tsx`, OpenSpec estrito e verificações de whitespace passaram.

Com as variáveis de banco dedicado já descritas, executar em `backend`:

```sh
mvn -B -ntp -Dtest=TransicaoFreteIntegrationTest,ExecucaoFreteIntegrationTest,RegrasExecucaoTest,FreightCancellationIntegrationTest,CompatibilidadeDesignacaoServiceTest,FreightHistoryServiceTest test
mvn -B -ntp -Dtest=EncerramentoFreteNavigationTest -Dmuv.rf010.e2e=true -Dselenium.base-url=http://localhost:5173 test
```

O teste Selenium usa o proxy Vite para localhost:8080 por padrão. Caso a porta esteja ocupada, iniciar o Vite com proxy apontando para a porta escolhida e usar o mesmo valor em `-Dserver.port`. Em ambiente com ChromeDriver externo, informar seu caminho por `-Dwebdriver.chrome.driver`.

Arquivos desta etapa: `V13__rf010_recibo_encerramento.sql`; `TransicaoFreteService.java`, `ExecucaoFreteController.java`, `ExecucaoFreteSecurityConfig.java` e `ExecucaoFreteRepository.java`; `TransicaoFreteIntegrationTest.java` e `EncerramentoFreteNavigationTest.java`; `api.ts`, `AcompanhamentoExecucaoPage.tsx`, `FormularioExecucao.tsx` e `TransicaoFormulario.tsx`; `design.md`, `tasks.md` e este relatório.

## Pendências ao término do encerramento

Nesta etapa, foram marcadas **5.2**, **7.2** e **7.3**. O checklist totaliza 14 de 39 tarefas concluídas. Os itens que também exigem outros comandos, integração ou decisões continuam desmarcados. Os IDs P1 a P7 remetem ao [registro de decisões do design](design.md#open-questions).

| Tarefas | O que falta |
| --- | --- |
| 1.4, 6.1–6.5, 7.1, 7.4–7.5 | Ocorrência e início ainda precisam ser ligados aos comandos. A confirmação da retomada em Selenium continua pendente para 7.1. Os retornos da retomada e do encerramento já foram verificados em Selenium. P2, P3 e P6 continuam relevantes para o aceite visual e temporal. Links a partir de RF009/RF014 dependem de alinhamento com Josué. |
| 2.1, 2.3, 2.4 | Interrupção, retomada e encerramento têm recibos próprios e preservam a consulta do RF014. Alinhar eventual tratamento de legados e mudanças compartilhadas (P5). Completar a gravação das demais ações, decidir a exibição do papel com dois vínculos (P1) e fechar a interpretação e a exibição temporal (P2). |
| 3.3, 4.1–4.3, 4.6, 5.3, 5.5–5.6 | A proteção, a gravação e os testes de transação e reenvio passaram para interrupção, retomada e encerramento. A disputa entre retomada e encerramento passou nos dois sentidos. Completar os POSTs restantes, testar ocorrências independentes e verificar a disputa do início contra cancelamento. |
| 4.5, 5.4 | Alinhar com Rafael o consumo dos fatos e o tratamento de duplicatas de aviso em P4. |
| 8.1–8.3 | Completar o aceite integrado das quatro ações e do início. A designação do autônomo continua dependente de RF002/RF009 em P7. |

Nenhum arquivo de implementação do RF003, RF009, RF011, RF013 ou RF014 foi editado. O segundo prompt ficou reservado para a revisão posterior.

## Ocorrência sem interrupção e verificação da US-012

Base local `79368da`. O formulário do acompanhamento envia a descrição, a data, o horário, a revisão e o ciclo ao novo POST `/api/fretes/{freteId}/execucao/ocorrencias`. A migração V14 cria o recibo da ocorrência. Sob bloqueio do frete, o serviço revalida a autoria e recupera o resultado de uma confirmação já gravada. Uma chave nova registra outro evento, mesmo com descrição e horário iguais. Evento e recibo são gravados juntos. O estado anterior e o resultante são `EM_EXECUCAO`.

- Com JDK 21 e PostgreSQL 16 dedicado, passaram os 64 testes da seleção Maven documentada na etapa de encerramento. A execução usou uma cópia limpa dos fontes porque o diretório local `target` continha migrações antigas. O novo teste de integração usa o motorista designado e confere reenvio, conflito com descrição alterada, segundo ID, dois recibos e estado após nova consulta.
- Em um teste Selenium temporário com o prestador, voltar sem registrar fez zero POSTs. Após a perda simulada da primeira resposta depois do commit, “Tentar novamente” reenviou o mesmo corpo e recuperou o mesmo ID. Um segundo formulário com os mesmos dados gerou outro ID. Após recarregar, o frete continuava em execução com dois eventos adicionais no banco.
- Build do frontend, ESLint da feature, OpenSpec estrito e checagem de whitespace passaram. Foram marcados 4.6 e 6.4, considerando também as verificações anteriores da interrupção. A cobertura de ocorrência nas duas modalidades exigida em 4.3 permanece pendente.
- US-012: a consulta de um frete em `PRONTO_INICIO` retornou `INICIO` para o motorista designado e nenhuma ação para a conta distinta do prestador. As regras de domínio rejeitaram recursos inválidos. Ainda faltam o POST de início, a ação na tela, o evento persistido e o teste de concorrência com cancelamento (4.2, 6.3 e 5.6).

## Início da execução pela US-012

A etapa partiu da árvore local de `feat/rf010-acompanhamento-ocorrencias` em `79368da`, com a ocorrência sem interrupção já modificada e a V14 presente. A V15 acrescenta somente `rf010_recibo_inicio`. Conferir sua numeração antes da integração.

Na rota `/fretes/:freteId/execucao`, o botão “Iniciar execução” segue a lista de ações da consulta. A confirmação mostra o efeito no frete e envia `chaveOperacao`, `estadoEsperado` e `revisaoDesignacao` para `POST /api/fretes/{freteId}/execucao/inicio` com sessão e CSRF. O serviço bloqueia a linha do frete, relê a designação e verifica o vínculo do motorista antes de consultar o recibo. Para um início novo, confere o estado, a revisão, o motorista verificado e a compatibilidade do veículo pelo RF009. Estado, histórico com autoria da sessão e recibo são gravados na mesma transação. O ID de `INICIO` passa a ser a referência do ciclo para a primeira ocorrência.

### Evidências de persistência e concorrência

- Em PostgreSQL 16 com Java 21, passaram 71 testes na seleção de backend, incluindo 24 testes de comandos RF010 e as regressões de RF009, RF011 e RF014. A execução partiu de uma cópia limpa de `backend/src` e `pom.xml`, com esquemas novos por suíte.
- O POST recusou sessão ausente, falta de CSRF, prestador sem vínculo de motorista, colega, motorista substituído, revisão antiga e veículo incompatível. A troca de motorista após a consulta invalidou a confirmação aberta. Mesmo após um início válido, o motorista substituído recebeu 403 ao reenviar. Uma falha induzida na inserção do recibo reverteu evento e estado. Retirada a falha, a mesma confirmação funcionou.
- A disputa usou o POST real de cancelamento do RF011, uma transação por concorrente e verificação de espera por bloqueio no PostgreSQL. Com início vencedor, o cancelamento recebeu 409 e restaram `EM_EXECUCAO`, um evento do motorista, um recibo e zero avisos. Com cancelamento vencedor, o início recebeu 409 e restaram `CANCELADO`, um evento do cliente, um aviso e zero recibos de início.
- A API de ocorrência recusou descrição composta por espaços Unicode, data ou horário ausente e horário inválido nas duas modalidades. Em cada modalidade, a confirmação válida produziu um recibo vinculado ao ciclo, com estados anterior e resultante iguais a `EM_EXECUCAO`.

### Selenium e frontend

Passaram os quatro testes de navegação, incluindo os três de regressão do encerramento. No frete de pessoas 910061, o motorista abriu a confirmação e a designação mudou antes do clique. O navegador recebeu a recusa e o banco continuou sem evento. Após nova designação e atualização da tela, a primeira resposta de sucesso foi descartada depois do commit. “Tentar novamente” recuperou o mesmo ID. O motorista registrou a ocorrência e recarregou o acompanhamento. O SQL confirmou início **910075**, ocorrência **910076**, ciclo da ocorrência **910075** e frete em **EM_EXECUCAO**. A consulta encontrou exatamente esses dois eventos no frete.

Passaram os nove testes Node de designação e planejamento, o build do frontend, o ESLint da feature, a validação estrita do OpenSpec e a verificação de whitespace.

### Reprodução

Usar banco de teste exclusivo e as variáveis `MUV_RF010_DB_*` e `MUV_RF011_DB_*` já descritas. Para Selenium, servir o build com proxy para o backend de teste e indicar a URL do frontend em `selenium.base-url`. Nesta máquina foram usados Chromium headless e ChromeDriver local.

```sh
# backend, com JDK 21
mvn -B -ntp -Dtest=RegrasExecucaoTest,ExecucaoFreteIntegrationTest,TransicaoFreteIntegrationTest,CompatibilidadeDesignacaoServiceTest,FreightCancellationIntegrationTest,FreightHistoryServiceTest test
mvn -B -ntp -Dtest=InicioFreteNavigationTest,EncerramentoFreteNavigationTest -Dmuv.rf010.e2e=true -Dselenium.base-url=http://127.0.0.1:18114 test

# frontend, com Node 24
npm run build
./node_modules/.bin/eslint src/features/execucao
node --test --test-isolation=none test/*.test.mjs

# raiz
openspec validate rf010-acompanhamento-execucao-ocorrencias --strict
git diff --check
```

### Checklist após o início

Itens fechados nesta etapa: 4.2, 4.3, 5.6, 6.3 e 8.3. O checklist fica com 21 de 39 concluídos.

| Quem pode fechar | Itens abertos e evidência ou decisão restante |
| --- | --- |
| Gustavo e Walison na própria branch | **3.3, 4.1, 5.3, 5.5** — completar a matriz de contratos, autoria enviada pelo cliente, recusas, rollback e formulários antigos em ciclos sucessivos. **6.1, 6.5, 7.1, 7.4** — verificar troca de frete, pontos de entrada já autorizados, retomada confirmada em Selenium e falha de atualização após sucesso. Links que exijam editar RF009 ou RF014 precisam de alinhamento. **8.1** — percorrer contratação e designação reais nas duas modalidades, com retomada e encerramento em caminhos distintos. |
| Gustavo e Walison, com as referências visuais | **7.5** — comparar as três telas e verificar teclado e foco. Os dois podem resolver P6 disponibilizando uma referência aprovada. |
| Com Josué (RF014) | **2.1, 2.3** — fechar P5 sobre histórico e legados. **2.4** — decidir P2 sobre horário e exibição. **1.4, 6.2** — fechar P2/P3 para os campos e obter as referências de P6. |
| Com Rafael (RF013) | **4.5, 5.4** — acordar P4 sobre consumo dos eventos e duplicatas de avisos. |
| Após liberação por RF002/RF009 | **8.2** — executar o fluxo de motorista autônomo (P7) e confirmar a apresentação da autoria quando a conta reúne os dois papéis (P1). |

## Cobertura por critério após a US-012

A revisão usou a árvore local da branch em `79368da`, incluindo V14 e V15. Os nomes abaixo identificam métodos JUnit que podem ser selecionados pelo Surefire. Os testes HTTP obtêm sessões pelo login normal. Os testes Selenium usam Chromium, o frontend compilado, Spring e PostgreSQL 16. As contas, endereços, propostas e recursos são dados controlados de teste.

| Item | Critério e teste que o comprova |
| --- | --- |
| 3.3 | `sessaoCsrfEAutorDoContrato` cobre os cinco POSTs anônimos com CSRF válido (401), ausente e inválido (403). A interrupção com campos extras de autor e papel devolve e grava a conta da sessão. `rejeitaColegaERevalidaAutorizacaoAposSubstituicaoAteNoReenvio` cobre falsificação por terceiro e replay após substituição. `motoristaConfirmaERecuperaARespostaDepoisDoCommit` compara a resposta serializada completa, ID, autor e estados. `exigeSessaoCsrfEJustificativa` e `prestadorPodeConfirmarEChaveUsadaOuNovaTentativaGeramConflito` distinguem 400 de 409. |
| 4.1 | `distinguePrestadorMotoristaEContasAlheiasEmTodosOsEstados` cobre a matriz das cinco ações por estado e vínculo. `inicioRevalidaSessaoRevisaoMotoristaERecursosAntesDaEscrita` confere revisão e designação atuais. `inicioECancelamentoDisputamOMesmoFrete` e `retomadaEEncerramentoConcorrentesGravamSomenteOVencedor` verificam bloqueio real nas duas ordens. Falha no INSERT do recibo: `falhaNoReciboDeInicioMantemFretePronto`, `falhaDoReciboReverteEstadoEEventoEPermiteReenvio`, `falhaNoReciboDeRetomadaMantemAInterrupcaoEPermiteReenvio` e `falhaNoReciboReverteOcorrenciaOuEncerramento` verificam rollback e nova tentativa nas cinco ações. |
| 5.3 | `cadaRecusaPreservaEstadoEventosEAvisos` submete cada comando nos três estados terminais e em `AGUARDANDO_DESIGNACAO`. Também submete retomada e encerramento em execução ativa e, com interrupção aberta, justificativas em branco e confirmação nula. Cada rejeição é seguida de SQL sobre estado, quantidade de eventos e avisos do frete. Os valores de confirmação falsos são cobertos por `validaConfirmacaoReferenciaRecursosEAutorizacaoNoMomentoDaRetomada` e `exigeInterrupcaoConfirmacaoEAutorizacaoParaEncerrar`. |
| 5.5 | `formulariosDeDuasInterrupcoesComMesmaDesignacao` recusa ocorrência/interrupção do ciclo anterior e retomada/encerramento da primeira interrupção quando a segunda está aberta. `formularioDeCicloAnteriorFalhaMasReenvioOriginalContinuaValidoAposRetomada` distingue o reenvio da confirmação já gravada. `validaConfirmacaoReferenciaRecursosEAutorizacaoNoMomentoDaRetomada` verifica a troca de motorista. `ciclosNavegacaoTecladoERecuperacao` mantém abertos os dois formulários em abas distintas durante uma interrupção e retomada reais. Ambos recebem conflito e oferecem atualização. |
| 6.1 e 6.5 | `ciclosNavegacaoTecladoERecuperacao` troca do frete 910063 para 910061, confirma ID e estado novos e o descarte do formulário anterior. `contratacaoAteDesfecho` entra por `/cliente/solicitacoes/:id/propostas`, recebe o ID de frete criado, acessa a designação por `/prestador/fretes/:id/designacao` e o RF010 por `/fretes/:freteId/execucao`. O motorista entra diretamente no acompanhamento. O teste verifica a ausência dos links administrativos de veículos e motoristas. Os retornos de retomada e encerramento são cobertos por `voltarDaRetomadaEDoEncerramentoPreservaAInterrupcaoSemPost`. O roteador compartilhado e os módulos dos colegas permaneceram intactos. |
| 7.1 | `ciclosNavegacaoTecladoERecuperacao` verifica motivo e autor da interrupção, recursos e controles da retomada, disposição dos cartões a 390 px e confirmação pelo navegador. `contratacaoAteDesfecho` verifica o autor real da retomada no banco, nas duas modalidades, e recarrega o frete em execução. A comparação com a imagem aprovada continua registrada separadamente em 7.5. |
| 7.4 | `ciclosNavegacaoTecladoERecuperacao` provoca uma falha no GET que sucede a retomada confirmada. Resultado persistido e erro de consulta aparecem juntos. “Tentar novamente” refaz a leitura e recoloca o foco no recibo. Em conflito, o usuário atualiza, reabre a mesma ação e pode revisar o texto. A consulta SQL ao fim confirma que a atualização e a reabertura não enviaram os rascunhos. `motoristaIniciaFreteDePessoasERegistraOcorrenciaNoMesmoCiclo` cobre alteração de designação depois da abertura. |
| 8.1 | `contratacaoAteDesfecho` executa quatro combinações: pessoas/retomada, pessoas/encerramento, encomenda/retomada e encomenda/encerramento. O ponto de partida de cada teste é uma solicitação aberta com uma proposta enviada. O cliente aceita pela tela, o prestador designa, o motorista inicia, o prestador registra ocorrência, o motorista interrompe e o prestador escolhe o desfecho. Após recarga, o teste verifica a situação mostrada e a sequência de cinco eventos com autores no PostgreSQL. A sessão do cliente consulta o endpoint normal do RF014 e encontra os quatro fatos de execução na linha do tempo daquele frete. Nenhum percurso parou em um módulo de colega. |

### Correções verificadas no RF010

O rascunho de uma ação em conflito era perdido ao atualizar. Agora a tela guarda seus campos em memória para revisão no mesmo frete e na mesma ação. O relato, a data e o horário podem ser recuperados ao reabrir. A confirmação e a chave são novas. Voltar, trocar de ação ou trocar de frete descarta o rascunho. O foco vai ao título ao abrir o formulário e à mensagem pertinente após erro ou confirmação. Uma ação nova limpa o recibo anterior. A validação do backend também cobre o caractere de espaço Unicode U+0085, verificado por `validaTextosEConfirmacoesSemLimitarDatas`.

### Teclado, capturas e dependências

Em `ciclosNavegacaoTecladoERecuperacao`, o foco inicial é o título. Tab percorre data, horário, texto, situação da encomenda quando exibida, confirmação quando exigida, envio e retorno. Shift+Tab retorna ao envio e Enter com campos vazios leva o foco ao primeiro campo obrigatório, a data, nos três formulários. O teste de recuperação verifica o foco no alerta de conflito, no erro de consulta e no resultado confirmado. Os cartões empilham a 390 px. As capturas do RF010 estão em [evidencias/](evidencias/), em larguras de janela de 1360 e 390 px.

**Naquela rodada, 0 de 3 telas comparadas.** O documento de arquitetura disponível aponta para o protótipo geral (nó 11-2). Os três JPEGs identificados no design não foram localizados no projeto ou nos Downloads e não foi possível identificar os três frames aprovados nesse link. O arquivo local “MUV - Protótipo.zip” contém somente cadastro e autenticação. As capturas desta rodada registram a aplicação e ficam disponíveis para comparação quando a referência for confirmada.

| Responsável | Pergunta para fechar o aceite |
| --- | --- |
| Gustavo e Walison, P6 | Quais são os links permanentes ou as três imagens aprovadas de registro/interrupção, retomada e encerramento? Com essas referências, a dupla pode concluir 7.5 e a parte visual de 1.4 e 6.2 na branch. A comparação posterior consta abaixo. |
| Gustavo e Walison com Josué, P2/P3 | Qual fuso e significado têm a data e a hora informadas frente ao instante de auditoria? Onde guardar e para quem exibir o local e a situação da encomenda? Isso afeta 1.4, 2.4 e 6.2. |
| Josué com a dupla, P5 | O RF014 aceita os recibos RF010 como fonte de estados e vínculo de ciclo? Como tratar históricos legados sem evento que abra o ciclo? Falta esse acordo para 2.1 e 2.3. |
| Rafael com a dupla, P4 | Para quais fatos e destinatários o RF013 deve emitir avisos e qual identificador usará para evitar duplicatas em reenvios? 4.5 e 5.4 aguardam o contrato. |
| RF002/RF009 e dupla, P7/P1 | Qual fluxo de cadastro e designação associará a conta do autônomo ao motorista próprio e permitirá chegar a PRONTO_INICIO? Para 8.2, a dupla precisa exercitar esse fluxo e definir o papel exibido quando ambos os vínculos coincidem. |

### Verificações da rodada

Para repetir a seleção de navegador documentada acima, incluir `PercursoExecucaoNavigationTest` em `-Dtest` junto de `InicioFreteNavigationTest` e `EncerramentoFreteNavigationTest`. Os testes geram PNGs em `target/rf010-browser`. Em uma execução intermediária, uma recompilação simultânea no mesmo diretório de build interferiu na inicialização das rotas da regressão de encerramento. Na cópia limpa dos fontes finais, as três classes Selenium terminaram com 9 testes aprovados (5 de percurso, 1 de início, 3 de encerramento). O processo combinado foi encerrado posteriormente durante o backend. A seleção de backend foi executada separadamente.

Resultado final: **76 testes de backend, 9 Selenium e 9 Node aprovados**, sem falhas, erros ou casos ignorados nas seleções. Passaram também o build do frontend, o ESLint da feature, OpenSpec estrito e `git diff --check`. Foram fechados **3.3, 4.1, 5.3, 5.5, 6.1, 6.5, 7.1, 7.4 e 8.1**. O checklist passou de 21 para **30 de 39**. Permanecem abertos **1.4, 2.1, 2.3, 2.4, 4.5, 5.4, 6.2, 7.5 e 8.2**.

### Comparação com os três JPEGs aprovados

As referências fornecidas pela dupla estão preservadas em `evidencias/referencias/`. O pareamento foi feito pelos títulos visíveis no conteúdo desktop dos JPEGs. Os nomes, placas, horários, frete e dados de encomenda da referência são exemplos. A aplicação usa os dados da sessão e do frete.

| Referência e tela | Diferenças encontradas na captura anterior e ajustes no RF010 |
| --- | --- |
| [1000407677.jpg — Registre uma ocorrência](evidencias/referencias/1000407677.jpg) · [Desktop](evidencias/interrupcao-1360.png) · [390 px](evidencias/interrupcao-390.png) | O tipo estava fixo e faltavam o título “O que aconteceu?”, os indicadores de obrigatoriedade, o local e a explicação do histórico. O seletor agora permite ocorrência e interrupção conforme a elegibilidade. Tipo, data, horário e descrição ou justificativa são obrigatórios. O painel “Efeito deste registro” mostra a consequência da seleção e os recursos atuais. No modo de interrupção, as ações são “Registrar e interromper execução” e “Voltar sem registrar”. Naquela captura, o local ainda estava desabilitado. A V16 habilitou o campo opcional. |
| [1000407679.jpg — Retome a execução com segurança](evidencias/referencias/1000407679.jpg) · [Desktop](evidencias/retomada-1360.png) · [390 px](evidencias/retomada-390.png) | Faltavam o título “Registro de retomada”, as marcas nos campos e o texto sobre inclusão da justificativa no histórico. À esquerda ficam data, horário, justificativa, recursos compatíveis, aceite obrigatório de prosseguimento e “Confirmar retomada”. À direita ficam a interrupção em aberto com motivo e autoria, o efeito “Após confirmar: Em execução” e “Voltar ao acompanhamento”. O subtítulo usa o horário de registro disponível em UTC. A decisão P2 foi aplicada posteriormente à apresentação do horário civil informado. |
| [1000407681.jpg — Encerre sem marcar como concluído](evidencias/referencias/1000407681.jpg) · [Desktop](evidencias/encerramento-1360.png) · [390 px](evidencias/encerramento-390.png) | A captura anterior trazia interrupção e recursos extras no painel de revisão. O formulário ganhou “Motivo do encerramento”, a orientação sobre impossibilidade de retomada e as marcas nos campos obrigatórios. Data, horário, justificativa e aceite de não conclusão são exigidos. A situação da encomenda é opcional e específica da modalidade. O painel “Revise antes de confirmar” destaca “Esta ação não é uma conclusão”, o registro do motivo e do responsável, a ausência de entrega e o autor autenticado. A confirmação vermelha e “Voltar e manter interrompido” mantêm as ações do JPEG. |

Nos três casos, o formulário fica à esquerda e o painel explicativo à direita no desktop. A identificação RF010 / MUV foi restabelecida. As capturas de teste usam o portal restrito do motorista, enquanto os JPEGs mostram o portal do prestador. O layout de conta permanece vinculado ao perfil real. Os avisos descrevem os efeitos persistidos pelo RF010. A promessa de notificar destinatários exibida nos três JPEGs depende do contrato com RF013 (P4). Os campos começam vazios e os aceites desmarcados para exigir confirmação do usuário.

A 390 px, o critério é responsividade: o painel de efeito ou revisão passa para baixo do formulário e os controles permanecem acessíveis pela rolagem. Os JPEGs são referências apenas de desktop.

O build, o ESLint de `src/features/execucao` e o cenário Selenium `PercursoExecucaoNavigationTest#ciclosNavegacaoTecladoERecuperacao` passaram nesta revisão. O cenário percorreu os controles com Tab e Shift+Tab, conferiu o foco no campo obrigatório, nos alertas e no recibo, verificou os retornos e a recuperação da consulta, e confirmou o empilhamento a 390 px. As seis capturas foram renovadas e inspecionadas. O painel da direita exige rolagem na janela estreita. A execução mais ampla de Selenium foi interrompida e o resultado desta revisão corresponde ao cenário isolado.

A comparação com os três JPEGs conclui P6 e a tarefa **7.5**. O checklist passa a **31 de 39**. **1.4** e **6.2** seguem abertas pelas decisões P2 e P3, com a parte visual registrada acima. A política de notificações segue P4.

### Conferência com os anexos de registro e retomada

O anexo `1000407926.jpg` confirma a disposição de “O que aconteceu?” e “Efeito deste registro”, com local opcional e ação de retorno. A captura atual mostra o local habilitado e reúne ocorrência e interrupção no seletor. O anexo `1000407928.jpg` confirma a disposição de “Registro de retomada” e “Interrupção em aberto”, com justificativa, recursos, aceite de prosseguimento e retorno. As capturas desktop mostram os pares de cartões. Nas capturas estreitas, o painel complementar fica abaixo do formulário e pode exigir rolagem. Para encerramento, a comparação usa o JPEG versionado `1000407681.jpg`, pois os dois anexos desta revisão cobrem as outras telas.

As referências mostram o portal do prestador com valores preenchidos e mensagens de notificação. As evidências Selenium usam o portal do motorista, dados de teste, campos inicialmente vazios e avisos do efeito sobre o frete. Retomada e encerramento são ações próprias no acompanhamento de um frete interrompido. A comparação confirma estrutura e comportamento previstos para o RF010, com essas diferenças de perfil, conteúdo e navegação. A entrega dos avisos permanece em P4.

### Pendências registradas antes da V16

O fechamento depende das decisões abaixo. Os testes existentes de persistência e idempotência verificam o comportamento sob os contratos atuais.

| Tarefas | Evidência e decisão necessária |
| --- | --- |
| 1.4, 2.4, 6.2 | A inspeção dos JPEGs e a validação de data e hora obrigatórias estão concluídas. A data e hora informadas ficam no recibo, separadas do instante de registro. Para P2, a proposta é preservar o valor civil informado no recibo, manter o instante de auditoria em UTC e definir qual horário o RF014 deve apresentar. Para P3, a proposta é guardar o local opcional e a situação da encomenda em dados privados do RF010, com acesso pelo prestador e pelo motorista designado. A coleta de local segue desabilitada até a decisão. |
| 2.1, 2.3 | Os recibos ligam eventos, estados e referências de ciclo. Os percursos do RF010 confirmam a leitura dos fatos pelo endpoint do RF014. Falta Josué aprovar a semântica compartilhada e o tratamento de legados. A proposta é manter a leitura de registros antigos e condicionar comandos que exigem ciclo à existência de evento de abertura verificável. |
| 4.5, 5.4 | Interrupção, retomada e encerramento já gravam um único fato por confirmação e o replay recupera o identificador original. A proposta para Rafael é consumir esses fatos pelo ID de `historico_execucao_frete` e deduplicar a entrega por evento e destinatário. Falta acordar destinatários e política de reenvio do RF013. |
| 8.2 | A designação do autônomo depende de RF002/RF009. A proposta para P1 é usar a conta autenticada como autora e apresentar o papel de motorista para o início, que exige esse vínculo. O percurso completo precisa da associação real entre a conta e o motorista e da designação liberada no RF009. |

Passaram **42 testes** com PostgreSQL de teste. `consultaLegadoEmExecucaoSemEventoDeAbertura` confirmou que o histórico existente continua legível e que um ciclo sem abertura verificável fica sem ações disponíveis. `designacaoDoAutonomoAindaBloqueiaOFluxoAntesDoInicio` confirmou HTTP 422 no POST de designação e frete em `AGUARDANDO_DESIGNACAO` após a recusa. OpenSpec estrito e `git diff --check` passaram. O checklist permanece em **31 de 39** até o aceite das decisões e a liberação da dependência.

### Decisões de horário e campos privados

O horário civil informado aparece no acompanhamento do RF010 com rótulo próprio e sem deslocamento pelo fuso do navegador. O instante de auditoria conserva sua semântica de registro em UTC. A V16 acrescenta o local opcional aos recibos de ocorrência e interrupção. O campo entra na verificação de idempotência e aparece, junto da situação opcional da encomenda, apenas no acompanhamento protegido do RF010. O RF014 mantém sua projeção anterior. A asserção do RF014 verifica que o local e a situação da encomenda permanecem fora do histórico geral.

Passaram 47 testes, incluindo 4 de Selenium. Passaram o build e o ESLint da feature. As seis capturas foram renovadas com o novo campo habilitado. Foram encerrados 1.4, 2.4 e 6.2. O checklist chegou a **34 de 39**. As tarefas 2.1/2.3 e 4.5/5.4 aguardam, respectivamente, o contrato compartilhado do histórico e o consumo efetivo pelo RF013. A 8.2 aguarda o vínculo de motorista próprio e a designação suportados por RF002/RF009.

## Incremento A — Linha do tempo operacional (P03 e P04)

Em 5 de dezembro de 2026, a implementação foi verificada na branch local `estudo/sprint-2-rf010-openspec-revisao`, criada a partir de `838f8d4`. O acompanhamento usa os eventos do GET RF010 na ordem recebida. Exibe o tipo, a conta autora, o horário de registro em UTC e o horário civil informado quando disponível. O evento de início exibe a auditoria mesmo sem horário informado. O legado sem horário continua legível. A lista semântica mantém o foco visível, respeita a sequência de leitura e permite quebra de texto em telas estreitas. A mudança de produto ficou restrita a `AcompanhamentoExecucaoPage.tsx`. A consulta geral RF014, os comandos e as permissões mantêm os contratos vigentes.

As referências de interface da entrega original foram preservadas. As capturas novas registram a linha do tempo com dados do fluxo real de testes, em [1360 px](../../../backend/target/rf010-incremento-a/linha-do-tempo-1360.png), [390 px](../../../backend/target/rf010-incremento-a/linha-do-tempo-390.png) e [320 px](../../../backend/target/rf010-incremento-a/linha-do-tempo-320.png). Os PNGs estão no diretório de saída dos testes.

| Comando ou verificação | Resultado |
| --- | --- |
| `npm --prefix frontend ci --prefer-offline --fetch-retries=0 --fetch-timeout=12000 --no-audit --no-fund --logs-max=0` | Instalou as 180 dependências fixadas no lockfile após liberação de rede. A tentativa offline encontrou um pacote fora do cache e a primeira tentativa online falhou na resolução DNS. |
| `npm --prefix frontend run build` | Aprovado. Vite emitiu aviso de bundle maior que 500 kB. |
| `./node_modules/.bin/eslint src/features/execucao/AcompanhamentoExecucaoPage.tsx` em `frontend` | Aprovado. |
| `node --test --test-isolation=none frontend/test/*.test.mjs` | 35 aprovados, sem falhas ou casos ignorados. |
| `mvn -B -ntp -Dtest=RegrasExecucaoTest,ExecucaoFreteIntegrationTest,TransicaoFreteIntegrationTest test` | 48 aprovados, sem falhas ou casos ignorados. Inclui consulta, privacidade, autorização e regressões de transição. |
| `mvn -B -ntp -Dwebdriver.chrome.driver=<driver de teste> -Dmuv.rf010.e2e=true -Dmuv.rf012.e2e=true -Dselenium.base-url=http://127.0.0.1:5173 -Dtest=InicioFreteNavigationTest,PercursoExecucaoNavigationTest,ConclusaoFreteNavigationTest test` | 8 aprovados, sem falhas ou casos ignorados. Selenium advertiu sobre a versão CDP 131 e concluiu os testes. |
| `openspec validate rf010-acompanhamento-execucao-ocorrencias --strict` e `git diff --check` | Aprovados. |

A execução de navegador usou o preview local do build, Chrome e ChromeDriver 131 em contêiner descartável, Java 21 e PostgreSQL 16.16 em loopback com esquemas isolados. O teste de início validou a auditoria UTC, os dois horários com o navegador em outro fuso, a autoria, a ordem de eventos, a navegação por teclado, o foco visível e as três larguras. O teste de percurso validou um evento legado sem horários e preservou os cenários existentes. A regressão de conclusão foi executada como consumidora da mesma tela. As capturas foram inspecionadas.

R6.A e R9.A foram verificadas. R1 permanece dependente do aceite RF009, e os incrementos B, C e D ficam para suas etapas próprias.

## Incremento B — Ocorrência durante interrupção (P01)

Implementado na branch local `estudo/sprint-2-rf010-openspec-revisao`, base `838f8d4`, preservando as alterações locais do Incremento A. O POST e a ação de ocorrência existentes agora aceitam o ciclo ativo em `EM_EXECUCAO` ou a interrupção vigente em `INTERROMPIDO`. O resultado mantém o estado de origem. Estado, interrupção, recursos, valor e condições ficam preservados. A autorização é revalidada sob o bloqueio transacional do frete antes da recuperação do recibo. Operações novas revalidam estado, revisão e referência. O reenvio usa o estado de origem do recibo para escolher o campo de referência e devolve o resultado original, inclusive após o desfecho. A política de notificações vigente foi preservada.

A migration `V29__rf010_ocorrencia_em_interrupcao.sql` acrescenta a referência opcional de interrupção, preserva as chaves e FKs existentes e exige exatamente uma referência conforme o par de estados. Um trigger no recibo verifica se a referência pertence ao frete e tem o tipo esperado. O serviço verifica se ela continua vigente no momento da confirmação. Ocorrências independentes podem compartilhar a mesma interrupção. A migration altera o esquema e preserva as linhas históricas. Foi exercitada na criação de esquemas novos e no upgrade V25 → V29 com recibo gravado antes da alteração.

A consulta direta inicial ao GitHub falhou no sandbox por DNS. A consulta autorizada e o fetch somente dos objetos remotos novos recuperaram as pontas de `main` (`c45f60c`) e `fix/CadastrarVeiculo` (`2727bbb`). As pontas remotas visíveis foram comparadas com as árvores locais dos objetos. As novas migrations do RF004 ocupam V26–V28. A V29 estava disponível nesse inventário. O PR #42 continua registrado como risco de integração futura pela colisão V23. Na integração com a base que contém V26–V28, aplicar essas migrations antes da V29. A V29 foi aplicada apenas em banco descartável.

O diff de B abrange `RegrasExecucao.java`, `TransicaoFreteService.java`, `ExecucaoFreteRepository.java`, a V29 e os testes `RegrasExecucaoTest`, `ExecucaoFreteIntegrationTest`, `TransicaoFreteIntegrationTest` e `ReciboOcorrenciaMigrationTest`. A interface usa `FormularioExecucao.tsx`, `TransicaoFormulario.tsx`, `api.ts` e `AcompanhamentoExecucaoPage.tsx`. O teste `PercursoExecucaoNavigationTest` exercita ocorrência interrompida, retorno sem gravação, retomada ou encerramento e recusa de formulário antigo. A linha do tempo e os cenários do Incremento A foram preservados.

| Comando ou verificação | Resultado |
| --- | --- |
| `npm --prefix frontend run build` | Aprovado. O Vite manteve o aviso de bundle acima de 500 kB. |
| `./node_modules/.bin/eslint src/features/execucao/{AcompanhamentoExecucaoPage,FormularioExecucao,TransicaoFormulario}.tsx src/features/execucao/api.ts` em `frontend` | Aprovado. |
| `node --test --test-isolation=none frontend/test/*.test.mjs` | 35 aprovados. |
| `mvn -o -B -ntp -Dtest=RegrasExecucaoTest,ReciboOcorrenciaMigrationTest,ExecucaoFreteIntegrationTest,TransicaoFreteIntegrationTest test` | 57 aprovados, sem falhas ou casos ignorados, incluindo 1 teste de upgrade com recibo legado e os esquemas novos da integração. |
| `mvn -B -ntp -Dserver.port=18080 -Dwebdriver.chrome.driver=<driver isolado> -Dmuv.rf010.e2e=true -Dmuv.rf012.e2e=true -Dselenium.base-url=http://127.0.0.1:15173 -Dtest=InicioFreteNavigationTest,PercursoExecucaoNavigationTest,ConclusaoFreteNavigationTest surefire:test` | 8 aprovados, sem falhas ou casos ignorados, incluindo pessoas, encomendas e as regressões do Incremento A. O aviso sobre CDP 131 não impediu a execução. |
| `openspec validate rf010-acompanhamento-execucao-ocorrencias --strict` e `git diff --check` | Aprovados. |

As suítes usaram Java 21, PostgreSQL 16.16 descartável em loopback e Chrome/ChromeDriver 131 em contêiner isolado. A primeira execução de backend apontou duas asserções que presumiam as condições iniciais do frete. O teste passou a comparar os valores reais da linha integral antes e depois da ocorrência. A cobertura inclui as duas ordens das disputas com retomada e encerramento, rollback da gravação diante de falha no recibo, duas ocorrências na mesma interrupção, recusa de referências cruzadas ou obsoletas e checagem de reenvio sem duplicar evento, recibo ou aviso.

Capturas inspecionadas do formulário para frete interrompido [320 px](../../../backend/target/rf010-incremento-b/ocorrencia-interrompida-320.png), [390 px](../../../backend/target/rf010-incremento-b/ocorrencia-interrompida-390.png) e [1360 px](../../../backend/target/rf010-incremento-b/ocorrencia-interrompida-1360.png). O texto explicita que a ocorrência mantém o frete interrompido. Em tela estreita, o painel de efeito fica abaixo do formulário e é acessível pela rolagem.

R1 segue aberta e o Incremento C depende da aprovação formal do contrato com RF009. Os demais critérios e pendências permanecem em suas etapas. O desenvolvimento foi interrompido para revisão humana.

## Revisão visual complementar do RF010

Em 5 de dezembro de 2026, foi consultado o [protótipo acadêmico MUV no commit `1ccc376`](https://github.com/GustavoSousa2917/prototipomuv/tree/1ccc3766f5586c04137cff57e297c80afbddf586). O protótipo rodou em checkout temporário e porta própria. As prévias da Central exibiram o formulário de ocorrência do motorista e a linha do tempo demonstrativa. A comparação também usou a [exportação Figma de acompanhamento versionada em `origin/documents`](../../../backend/target/rf010-visual/figma-acompanhamento.png) e os JPEGs aprovados da mudança, com [registro/interrupção](evidencias/referencias/1000407677.jpg), [retomada](evidencias/referencias/1000407679.jpg) e [encerramento](evidencias/referencias/1000407681.jpg). A exportação versionada foi consultada como referência de Figma. O frame editável não ficou disponível nesta rodada.

| Tela | Diferença observada | Ajuste em A/B |
| --- | --- | --- |
| Histórico operacional | O protótipo usa marcador no trilho e tipo de evento em destaque. O Figma agrupa os registros em superfícies suaves. A tela oficial já tinha a sequência semântica, mas os registros ainda se misturavam ao fundo do cartão. | Em `AcompanhamentoExecucaoPage.tsx`, foram mantidos marcador e trilho, com superfície neutra por evento e hierarquia de cor para autoria e horários. Os campos, a ordem da API e o escopo de visibilidade foram preservados. |
| Ocorrência durante interrupção | O protótipo aproxima voltar e confirmar. O JPEG usa formulário e painel de efeito distintos. No RF010 anterior ao ajuste, o aviso principal aparecia depois da confirmação quando os cartões empilhavam. | Em `FormularioExecucao.tsx`, o aviso de estado foi colocado antes dos campos, e o retorno foi agrupado com a ação de registro. O painel complementar conserva os dados e recursos do frete. Em larguras estreitas, os botões podem empilhar e seguem alcançáveis por teclado. |

O reaproveitamento foi visual. Categorias, caixa de confirmação adicional da prévia, ordem demonstrativa da linha do tempo e modalidade de diálogo ficaram fora dos ajustes. As regras, a autorização, as operações, o GET oficial, os eventos privados, a projeção RF014 e os componentes compartilhados mantiveram os contratos vigentes.

### Capturas e reinspeção

As cinco larguras confirmadas foram **320, 390, 768, 1024 e 1360 px**. A referência e as duas rodadas foram capturadas em Chromium real. O pacote contém 30 PNGs, com dois recortes por largura para cada rodada, além da exportação Figma. O oficial usou o backend local e PostgreSQL descartável com fixtures RF010. O protótipo usou somente dados demonstrativos das prévias, isolados da aplicação oficial. [Pacote de evidências](../../../backend/target/rf010-visual/capturas-rf010.zip)

| Largura | Inspeção antes | Reinspeção depois |
| --- | --- | --- |
| 320 px | Aviso abaixo do envio. | Aviso antes dos campos, botões empilhados, textos e horários quebram linha. |
| 390 px | Aviso abaixo do envio. | Aviso antes dos campos e ações agrupadas. Os horários permanecem distintos. |
| 768 px | Formulário e painel empilhados, aviso abaixo do envio. | Campos de data e hora lado a lado, aviso antes dos campos e botões agrupados. |
| 1024 px | Aviso no painel lateral. | Aviso dentro do formulário, painel lateral preservado. Os botões empilham conforme a largura útil do cartão. |
| 1360 px | Aviso no painel lateral. | Cartões em duas colunas, aviso antes dos campos e botões lado a lado. |

Nas cinco larguras, Playwright verificou a largura efetiva, ausência de rolagem horizontal da página, aviso antes do envio e foco visível no retorno com Tab. O retorno por Enter voltou ao acompanhamento sem POST. Em 390 px, uma confirmação real no banco descartável retornou HTTP 200, preservou `INTERROMPIDO` e a interrupção vigente, e exibiu o novo evento na ordem esperada com autor e horários. As opções de retomada e encerramento continuaram disponíveis. O build passou com o aviso de bundle maior que 500 kB, o ESLint dos dois arquivos passou, os 35 testes Node passaram e as verificações OpenSpec estrita e `git diff --check` passaram. As suítes históricas JUnit e Selenium não foram reexecutadas nesta retificação visual.

## Auditoria visual dos incrementos A e B

A auditoria executou o frontend oficial, a API Spring e um PostgreSQL 16 descartável com fretes e contas fictícias. Foram consultados os três JPEGs aprovados, as exportações versionadas de início e acompanhamento do Figma, os formulários e estilos oficiais e a página `/dev/design-system` do [protótipo MUV](https://github.com/GustavoSousa2917/prototipomuv/tree/1ccc3766f5586c04137cff57e297c80afbddf586). O protótipo rodou em checkout temporário e porta separada. Os frames editáveis do Figma ficaram indisponíveis. Os cartões, a paleta, o tratamento do erro e a hierarquia dos botões serviram de referência visual. O formulário oficial segue a composição dos JPEGs, e a linha do tempo mantém os rótulos de horário civil e UTC definidos para o RF010.

### Ajustes e achados

- `AcompanhamentoExecucaoPage.tsx` usa cartão responsivo para carregamento e erros de consulta, com cor de alerta e botão de nova tentativa alinhados aos estilos do RF010. Os papéis de acessibilidade e o foco no alerta foram preservados.
- `FormularioExecucao.tsx` padroniza o foco visível e a altura mínima de 44 px nos botões de confirmação, retorno e atualização. A ação de encerramento conserva o tratamento visual de ação destrutiva.
- Em 320 e 390 px, os formulários e seus painéis de efeito empilham e seguem legíveis abaixo da primeira dobra. A linha do tempo mantém autoria, horários disponíveis e eventos legados. Em larguras maiores, a página volta a dispor os cartões lado a lado conforme o espaço disponível.
- Em 320 px, a faixa de navegação dos portais exibe parte do próximo item. A faixa pertence ao layout compartilhado e ficou fora da correção. A largura do documento e os botões do RF010 permaneceram dentro da janela nas medições.
- Achados funcionais para aprovação: nenhum reproduzido no roteiro desta auditoria. O GET atrasado para documentar carregamento foi controlado pelo navegador. O erro 404 veio da API, a validação usou descrição em branco e a confirmação foi gerada por um POST real em cada rodada. Por isso, o histórico do frete de encomendas na segunda rodada já contém a confirmação anterior.

### Cobertura e evidências

A [matriz navegável](../../../backend/target/rf010-auditoria-visual/index.html) e a [matriz CSV](../../../backend/target/rf010-auditoria-visual/matriz.csv) registram tela, perfil, modalidade, largura, referência, achado, correção, método de inspeção e links para os PNGs completos. A matriz cobre 22 variações nas larguras de 320, 390, 768, 1024 e 1360 px. As combinações principais foram motorista designado em pessoas e prestador responsável em encomendas. O percurso de ocorrência interrompida por teclado também foi exercitado com os perfis invertidos em 390 px. A captura automatizada, a inspeção das pranchas de página inteira e a abertura individual de originais estão identificadas separadamente. A amostra de contraste cobre pares de cores capturados de títulos, botões e alertas em Chromium, com exclusão de pares sem duas cores sólidas identificáveis.

Foram produzidos 110 PNGs antes e 110 depois, todos examinados em pranchas, inclusive abaixo da dobra. Oito originais de cada rodada foram abertos individualmente, com exemplos nas cinco larguras. As duas rodadas tiveram zero casos de rolagem horizontal do documento ou botão do RF010 fora da janela, e 100 de 100 casos elegíveis apresentaram foco detectável no primeiro botão após Tab. O menor contraste calculável da amostra foi 6,30:1. A primeira tentativa de recaptura parou após um timeout no login. A rodada final usou uma sessão por perfil e completou todas as variações.

| Comando ou verificação | Resultado nesta auditoria |
| --- | --- |
| `npm --prefix frontend run build` | Passou. Vite manteve o aviso de bundle acima de 500 kB. |
| `./node_modules/.bin/eslint src/features/execucao/{AcompanhamentoExecucaoPage,FormularioExecucao}.tsx`, em `frontend` | Passou. |
| `node --test --test-isolation=none frontend/test/*.test.mjs` | 35 aprovados, sem falhas. |
| `mvn -o -B -ntp -Dtest=RegrasExecucaoTest,ExecucaoFreteIntegrationTest,TransicaoFreteIntegrationTest test`, em `backend` | 56 aprovados, sem falhas ou casos ignorados, com Java 21 e PostgreSQL descartável. [Log Maven](../../../backend/target/rf010-auditoria-visual/maven.log) |
| Roteiro Playwright por teclado | Os dois perfis percorreram campos e botões com Tab. Enter acionou o retorno sem POST. [Log de teclado](../../../backend/target/rf010-auditoria-visual/teclado.log) |
| `openspec validate rf010-acompanhamento-execucao-ocorrencias --strict` e `git diff --check` | Passaram. |

Nesta auditoria, a navegação automatizada no navegador foi executada com Playwright. As suítes Selenium anteriores continuam registradas nas respectivas rodadas. O prompt foi registrado como oitava interação. R1 permanece aberta, C aguarda a aprovação formal do contrato de RF009 e D permanece por iniciar.

## Incremento D — Integração e regressão

O recorte executado verifica P05 e P06 de forma independente do contrato de acordos pendentes de RF009. O trabalho foi feito na branch `estudo/sprint-2-rf010-openspec-revisao`, com as alterações locais de A, B e da auditoria visual preservadas. As evidências estão em `backend/target/rf010-incremento-d/`. Os ambientes usaram Java 21, PostgreSQL 16.16 descartável e navegador local isolado.

### Sessão e autorização

| Conta fictícia | Resultado direto no RF010 |
| --- | --- |
| Prestador responsável | GET 200, ocorrência e interrupção elegíveis no frete em execução. Início direto no frete pronto recebeu 403. |
| Motorista atualmente designado | GET 200, ocorrência, interrupção e conclusão elegíveis no frete em execução. Início sem CSRF recebeu 403. |
| Autônomo | Autorizado como motorista designado do próprio frete e identificado como autor no histórico após comandos reais. |
| Conta com múltiplos vínculos | A sessão indicou prestador e motorista. Iniciou como motorista do frete 910065, com autoria da própria conta e sem vínculo de prestador responsável. GET em outro frete retornou 403. |
| Ex-motorista, colega sem designação, cliente contratante, prestador não contratado e terceiro | GET do RF010 e tentativa direta de início com CSRF válido receberam 403. O MockMvc também cobre a revalidação do motorista após substituição. |
| Anônimo | GET recebeu 401. O MockMvc cobre confirmação anônima e tokens CSRF inválidos. |

[Resultados da API](../../../backend/target/rf010-incremento-d/permissoes-api.json) · [Conta com múltiplos vínculos](../../../backend/target/rf010-incremento-d/multiplos-vinculos.log)

### Jornada real do autônomo

A segunda execução começou com uma conta nova criada pela API oficial. A habilitação profissional foi enviada no cadastro e conferida por consulta. A conta solicitou autorização das duas modalidades, aprovada pela API com o administrador de teste. Os veículos foram criados pela API e reconhecidos como elegíveis na designação. A conta cliente e a conta administradora vieram de fixtures. A conta autônoma, suas habilitações, veículos, solicitações, propostas, contratações, designações e transições foram criados pelas APIs vigentes.

- **Pessoas, FR-4**, e **Encomendas, FR-5**. Solicitação, proposta, contratação, autodesignação, início, ocorrência em execução, interrupção, ocorrência mantendo a interrupção, retomada e conclusão pelo RF012. Novos GETs confirmaram os estados e os eventos persistidos.
- **Encomendas, FR-6**. Jornada independente até encerramento sem conclusão, com início, as duas ocorrências e interrupção. O estado final foi `ENCERRADO_SEM_CONCLUSAO`, sem evento de conclusão.
- O primeiro percurso também chegou aos três desfechos pela API após corrigir os campos da proposta no roteiro de teste. O segundo percurso repetiu as etapas numa conta distinta com sucesso desde o cadastro.
- Os cenários Selenium que partem de proposta, conta ou frete preparado por fixture são regressões separadas da jornada da conta autônoma.

[Log da jornada iniciada pelo cadastro](../../../backend/target/rf010-incremento-d/jornada-limpa.log) · [Estados e eventos do percurso](../../../backend/target/rf010-incremento-d/jornada-limpa.json)

### Contratos e achados para encaminhamento

- **RF001 e RF009.** Cadastro, sessão, habilitação profissional, autodesignação e revisão foram exercitados. As regressões de autorização cobrem perda de acesso após substituição.
- **RF011 e RF012.** As duas ordens da disputa entre início e cancelamento foram exercitadas pela integração PostgreSQL. Os dois percursos da conta autônoma concluíram no RF012.
- **RF013.** Os testes de API verificaram escopo de destinatário e leitura. Rollback e recusas foram verificados com contagem de estado, eventos e avisos.
- **RF014, autorização.** Confirmada em ambiente isolado a exposição de dois eventos operacionais no histórico de um prestador cuja proposta ficou encerrada. A consulta RF010 para a mesma conta e o mesmo frete retornou 403. O encaminhamento foi preparado para Josué, com evidência sintética. Por solicitação do usuário, o encaminhamento é entregue a ele para repasse ao Josué. O GitHub do projeto é público. [Encaminhamento](../../../backend/target/rf010-incremento-d/encaminhamento-rf014.md) · [Evidência](../../../backend/target/rf010-incremento-d/rf014-proposta-nao-aceita.json)
- **RF014, filtro de período.** O histórico abre em novembro de 2026 e o seletor oferece outubro e novembro. O frete fictício de dezembro não apareceu pela entrada padrão. O roteiro acessou a mesma tela com o período explícito na URL. A listagem exibiu os fretes de dezembro, mas o seletor continuou mostrando novembro. A correção fica com o RF014.
- **Layout compartilhado.** O recorte parcial do próximo item da navegação em 320 px continua registrado como pendência externa ao RF010.

### Migrações

`git ls-remote --heads origin` foi concluído em modo de leitura. A árvore de `main` no SHA `c45f60c` acrescenta V26–V28 ao conjunto da base local. Nas demais referências conferidas não apareceu nenhuma V26–V29. [Comparação das árvores](../../../backend/target/rf010-incremento-d/revisao-refs-flyway.txt) `sprint-2` foi identificada em `87dffba`. O teste Flyway juntou cópias temporárias dos três arquivos de `main` com V29 local e executou em schema novo, sem merge. O Flyway aplicou 31 migrations até V29. A inicialização de teste em modo sem servidor web parou depois do Flyway porque a configuração de segurança depende de `HttpSecurity`. Na repetição web sobre o mesmo schema, o Flyway validou a sequência e o Spring iniciou na porta 18085. A integração no destino ainda requer nova conferência de versões. O risco da colisão histórica de V23 do PR #42 continua registrado. [Referências remotas](../../../backend/target/rf010-incremento-d/refs-remotas.txt) · [Log Flyway](../../../backend/target/rf010-incremento-d/flyway-integrado.log)

### Validação e aceite parcial

| Comando ou suíte | Resultado |
| --- | --- |
| `npm --prefix frontend run build` | Passou com o aviso existente de chunk maior que 500 kB. |
| ESLint nos TSX de acompanhamento e formulários e em `api.ts` | Passou. |
| `node --test --test-isolation=none frontend/test/*.test.mjs` | 35 aprovados, sem falhas. |
| `mvn -o -B -ntp -Dtest=RegrasExecucaoTest,ExecucaoFreteIntegrationTest,TransicaoFreteIntegrationTest,ReciboOcorrenciaMigrationTest,DesignacaoServiceTest,CompatibilidadeDesignacaoServiceTest,FreightHistoryApiIntegrationTest,NotificacaoApiIntegrationTest test` | 70 casos passaram. Os sete casos RF013/RF014 inicialmente falharam ao iniciar os perfis de teste por falta de configuração. A reexecução isolada com chave de teste e navegador explícitos passou nos sete casos. |
| `mvn -o -B -ntp '-Dtest=TransicaoFreteIntegrationTest#contasSemDesignacaoOuContratoNaoConfirmamMesmoComCsrfValido' test` | 1 aprovado. O teste cobre os cinco comandos com CSRF válido em cinco contas alheias e confere estado, eventos e avisos. |
| `openspec validate rf010-acompanhamento-execucao-ocorrencias --strict` e `git diff --check` | Passaram. |

R5.D, R7.D e R8.D foram marcadas como concluídas. Após C, repetir início e retomada via GET e POST, reenvios com recibos, revisão da designação, disputas com abertura e resolução de acordo e cancelamento, e as regressões de permissões, navegação, desfechos, aviso e histórico nas duas modalidades.

### Navegação e inspeção integrada

Em Chromium, o motorista abriu o frete real do portal por Enter. O prestador abriu o frete interrompido pelo histórico com período explícito, registrou ocorrência, conferiu a confirmação e recarregou a página. A rota direta exibiu a mesma ocorrência e o retorno pelo teclado preservou o acompanhamento. As contas alheias viram a recusa de acesso na interface. Os três fretes do autônomo criado por API exibiram os estados e a autoria esperados.

As 40 capturas de página inteira foram examinadas em pranchas nas larguras de 320, 390, 768, 1024 e 1360 px. Os pontos revisados incluíram os atalhos abaixo da dobra, o painel de efeito no formulário estreito, os controles de confirmação e os eventos finais do autônomo. As referências A/B e o protótipo MUV foram usados para comparação visual. A rodada não exigiu novas correções no frontend. [Matriz visual](../../../backend/target/rf010-incremento-d/evidencias-visuais.html) · [CSV](../../../backend/target/rf010-incremento-d/matriz-visual.csv)

As tentativas iniciais do Selenium falharam ao criar a sessão Chrome. Após corrigir as permissões de leitura das bibliotecas no contêiner, `mvn -o -B -ntp surefire:test` executou as seis suítes selecionadas de percurso, início, encerramento, portal, conclusão e cancelamento. **17 casos passaram, sem falhas ou casos ignorados.** O aviso de correspondência CDP para Chrome 131 permaneceu. A navegação, o teclado e a persistência também foram verificados independentemente em Playwright. **R9.D permanece aberta** para os achados de RF014, incluindo a entrada padrão para fretes de dezembro e a exposição do histórico. R1 permanece aberta e C bloqueado.

[Log Selenium](../../../backend/target/rf010-incremento-d/selenium-driver-validado.log) · [Matriz da API](../../../backend/target/rf010-incremento-d/permissoes-api.json) · [Log da navegação](../../../backend/target/rf010-incremento-d/browser-final.log) · [Log visual do autônomo](../../../backend/target/rf010-incremento-d/browser-autonomo-final.log) · [Histórico Flyway](../../../backend/target/rf010-incremento-d/flyway-v26-v29.txt)

## Checkpoint de desenvolvimento

A revisão do diff acumulado em `838f8d4` confirmou alterações de código e testes circunscritas ao RF010, incluindo a migration aditiva V29. A proposta e o design passaram a refletir a verificação do RF014 e o percurso real do autônomo no Incremento D. A especificação continua descrevendo o comportamento-alvo, inclusive P02, cuja implementação permanece bloqueada. R1 e R9.D continuam abertas.

O checkpoint preservou resultados selecionados no checkpoint anterior e imagens de teste fora de `backend/target`. As imagens foram copiadas para fora do repositório na preparação manual. A evidência detalhada para repasse ao RF014 ficou em área local ignorada pelo Git. A proposta de [divisão em commits](../../../docs/rf010-checkpoint/plano-de-commits.md) mantém os trechos mistos identificados para seleção futura. O registro integral desta solicitação está na décima interação de [prompts.md](prompts.md).

## Incremento C — Bloqueio por acordo pendente

O solicitante comunicou a aprovação humana em 5 de dezembro de 2026 e autorizou C a partir de `c23a8fd`. O comunicado não identificou nominalmente o aprovador nem forneceu a data original do aceite. A [proposta](proposal.md#aprovação-da-integração-rf009-e-rf010) registra a data da comunicação e o contrato efetivamente informado. R1 foi verificada com as referências RF010, a branch e os worktrees. A consulta do GitHub não listou PRs abertos. A comparação do avanço de `main` de `c45f60c` a `1e53d95` mostrou apenas alterações em três arquivos de interface de veículos. A sequência V26 a V29 já foi validada no ambiente descartável de D e o risco histórico de V23 permanece registrado.

Em `PRONTO_INICIO` e `INTERROMPIDO`, a leitura de RF009 identifica acordo do frete em `PENDENTE` com revisão de origem igual à revisão vigente. A incompatibilidade de um recurso proposto não retira o bloqueio. Acordo antigo, `ACEITA`, `REJEITADA` e ausência de pendência aplicável deixam a execução sujeita às demais condições.

O GET retorna `acordoPendenteAplicavel` e filtra início e retomada. O POST mantém o bloqueio do frete e a validação de vínculo antes do recibo. Para confirmação nova, lê o acordo após o ramo de reenvio e responde 409 contextual em caso de bloqueio. O predicado não altera o esquema nem acrescenta bloqueio no acordo. Na interface, o aviso aparece no acompanhamento e o formulário desatualizado oferece atualização sem registrar sucesso. O painel de início passou a apresentar o erro junto aos controles com foco visível, sem anunciar uma transição indisponível.

A preparação dos testes de concorrência foi ajustada para reconhecer o rollback esperado de uma transação que contém a requisição recusada. A fixture compartilhada volta a restaurar a condição contratada original da encomenda. Nenhuma dessas correções muda o comportamento de produção.

### Matriz de aceite do contrato

| Cenário | Resultado em PostgreSQL e MockMvc |
| --- | --- |
| Início em Pessoas e retomada em Encomendas com acordo vigente | O GET sinalizou a pendência, e o POST autorizado retornou 409. A comparação da linha do frete e das contagens de eventos, recibos e avisos confirmou ausência de mutações pela recusa. |
| Recursos propostos inelegíveis | O aceite do RF009 retornou 422. A pendência vigente permaneceu visível e bloqueante no RF010. |
| Pendência obsoleta e revisão do formulário | O GET deixou de indicar impedimento. O comando com revisão antiga retornou 409, e o comando atualizado passou. |
| Aceite e rejeição em corrida | As duas ordens foram exercitadas para início e retomada, com espera pelo bloqueio comprovada no PostgreSQL. Aceite exigiu revisão atualizada. Rejeição manteve a revisão e liberou confirmação válida. |
| Abertura em corrida com início ou retomada | A primeira transação decidiu o resultado. Abertura primeiro bloqueou a execução. Execução primeiro fez o RF009 recusar a abertura no estado resultante. |
| Reenvio autorizado | Em ambos os fluxos, uma nova pendência aplicável foi criada em ciclo posterior. O reenvio com chave e dados originais devolveu o recibo da primeira confirmação sem novos efeitos. |
| Ausência de acordo, demais ações e permissões | Início ou retomada sem pendência ficaram elegíveis conforme perfil e recurso. Ocorrência e encerramento foram executados em interrupção com pendência. As regressões exercitaram interrupção, cancelamento concorrente, conclusão, autoria e notificações. |

A seleção Maven foi executada em PostgreSQL 16 descartável, com Java 21. Passaram **95 testes**, incluindo sete de regras, 60 de transição e concorrência, sete de consulta, migração com recibo legado e as seleções de RF009, RF013 e RF014. O build do frontend, o ESLint dos três arquivos afetados e os **35 testes Node** passaram. O Vite manteve o aviso de tamanho do bundle.

A regressão independente do autônomo criou uma conta e habilitações profissionais pela API oficial. O cliente e o administrador vieram de fixtures. Dois fretes chegaram à conclusão nas modalidades Pessoas e Encomendas, e um terceiro de Encomendas chegou ao encerramento sem conclusão, com estado e histórico consultados novamente. O RF014 conserva o encaminhamento anterior sobre exposição no histórico e as pendências ligadas ao filtro de período. A navegação compartilhada de 320 px continua fora do RF010.

### Sistema, inspeção e evidências

Passaram 18 casos Selenium distintos nas suítes de portal, início, encerramento, percurso, cancelamento, conclusão e acordo pendente. Um caso de percurso sofreu queda da aba Chromium na primeira rodada e passou na reexecução da suíte. O teste de C passou novamente após a correção visual da retomada. O Selenium registrou aviso de correspondência CDP para Chromium 131. O banco e os dados eram isolados.

O teste de C abriu os formulários antes da criação do acordo pela API do RF009, verificou a recusa, atualizou o acompanhamento e repetiu a ação após resolução. A matriz de navegador usa o motorista designado, Pessoas no início e Encomendas na retomada. Os demais vínculos autorizados foram verificados também na seleção MockMvc. A captura de página inteira verificou a largura do documento. A inspeção abriu as pranchas das cinco larguras e originais selecionados, incluindo o conteúdo abaixo da dobra. No formulário de retomada, “Atualizar acompanhamento” foi movido para junto da recusa e o painel de efeito foi ocultado quando a confirmação ficou indisponível.

As evidências visuais de C, preservadas em cópia local externa, contêm 30 capturas finais, 10 anteriores aos ajustes e oito pranchas. Foram usadas as referências visuais aprovadas de A e B e do prototipomuv. O Figma ao vivo estava indisponível. A validação estrita do OpenSpec e `git diff --check` passaram.

R1 a R8 e R9.C foram verificadas. R9, R9.D e R10 permanecem abertas para as verificações integradas e o aceite final. Permanecem as pendências externas do RF014 e da navegação compartilhada, além das decisões P07, P08 e P10.

## Consolidação final — 13ª interação

A consolidação confrontou o diff perante `c23a8fd`, os seis artefatos, os testes e as evidências locais. A entrega reuniu a cronologia, a [matriz dos 58 cenários](../../../docs/rf010-incremento-c/matriz-rastreabilidade.md), a cobertura por suíte, os pacotes visuais e a proposta de commits. A preservação abrange os 110 pares da auditoria A/B, as capturas e matrizes de D já arquivadas no checkpoint e as comparações dos dois formulários em C.

O único arquivo de produção compartilhado com RF009 alterado é `DesignacaoRepository.java`. Seu diff é uma consulta `SELECT EXISTS` por frete, estado operacional e revisão. Criação, aceite, rejeição e substituição do RF009 conservam o código do checkpoint. Na confirmação RF010, o bloqueio da linha do frete precede a autorização e a consulta do recibo. O replay autorizado retorna antes da verificação do acordo. A confirmação nova consulta o acordo sob o bloqueio, revalida revisão, estado, referência e recursos e só então escreve. A recusa por acordo retorna antes do estado, evento, recibo e notificação. O GET mantém a consulta autorizada em leitura consistente. Controllers, configuração de CSRF, migrations, linha do tempo e persistência de ocorrências não foram modificados em C. As mudanças de formulário de C afetam a apresentação da confirmação ou recusa, com as ações de B preservadas nas regressões.

A revisão identificou uma divergência no cenário de encerramento direto em execução. A aplicação recusa o comando, mas o caminho de estado incompatível usa mensagem genérica em vez de orientar explicitamente a interrupção prévia. A correção depende de revisão humana. A [matriz](../../../docs/rf010-incremento-c/matriz-rastreabilidade.md) indica também cláusulas com cobertura incompleta ou sem asserção direta.

### Aceite e pendências

- **Impeditivas do aceite integrado.** A exposição indevida de eventos no RF014 e o filtro padrão de período continuam abertos. O achado de autorização foi entregue ao solicitante para repasse ao responsável. R9 e R9.D continuam abertas. R10 depende do fechamento de R9 e da revisão final, por isso permanece aberta.
- **Pendência visual externa.** O menu compartilhado corta parte de um item em 320 px. A feature RF010 foi verificada nessa largura. A correção pertence à navegação compartilhada.
- **Melhorias e decisões futuras fora desta entrega.** P07 depende do catálogo de ocorrências. P08 depende da política de substituição do RF009. P10 depende do RF013 e do RF014. Também permanecem a decisão sobre apresentação do papel histórico e os itens fora do escopo já listados na proposta.
- **Situação das tarefas.** R1–R8 concluídas, incluindo R5.B/C/D, R6.A/B/C, R7.B/C/D e R8.B/C/D. R9.A/B/C concluídas no recorte verificado. R9, R9.D e R10 seguem abertas. A matriz explicita os critérios parciais e requer revisão antes de aceite integral.

## Fechamento direcionado — 14ª interação

O RF010 passou a informar “Para encerrar o frete sem conclusão, registre primeiro uma interrupção da execução.” para a confirmação válida em forma, porém incompatível com o estado em execução. A recusa continua 409 e ocorre sob o bloqueio do frete, após autorização, verificação de recibo e validação dos dados. MockMvc verificou a ausência de gravações, e Selenium verificou o alerta em um formulário antigo após retomada concorrente.

A rodada fechou sete lacunas e registrou 55 cenários cobertos e 3 parciais. O formulário de interrupção deixa implícita a manutenção da designação. O cabeçalho e o retorno do formulário antigo de encerramento ainda remetem à interrupção já superada. Ambos foram registrados para análise humana. O filtro RF014 e a validação integral da jornada do autônomo na interface permanecem pendentes.

Os dois percursos concluídos pelo RF012 e o encerramento independente foram registrados pela interface com conta profissional criada pelos formulários reais. A preparação intermediária incluiu APIs e um papel administrativo por fixture. A [comparação da rodada](../../../docs/rf010-incremento-c/rodada-14.md) discrimina canais, testes, instabilidades e inspeção nas cinco larguras. R9, R9.D e R10 continuam abertas.

## Ajustes finais de interface — 15ª interação

A confirmação de interrupção informa a manutenção do motorista e do veículo vigentes, além de explicitar o estado interrompido e distinguir a ação de cancelamento ou conclusão. O formulário recusado indica que nenhuma operação foi realizada, preserva o preenchimento e oferece atualização e retorno ao acompanhamento sem sugerir que a situação antiga ainda está vigente. A atualização reconsulta o contexto e o retorno descarta o rascunho, sem reaplicar o comando.

Os POSTs de cadastro de veículos foram aceitos com sessão e CSRF ao usar a origem padrão de desenvolvimento. A comparação de preflight reproduziu 403 para a origem anterior e 200 para a origem configurada. O RF004 não foi modificado. Em uma jornada híbrida, o autônomo cadastrou os veículos, fez a autodesignação e operou os fretes pelo navegador. O cliente aceitou as propostas pela interface. Duas modalidades foram concluídas e uma Encomenda foi encerrada sem conclusão.

A [rodada 15](../../../docs/rf010-incremento-c/rodada-15.md) detalha verificações e evidências. O cenário 34 está coberto. Os cenários 57 e 58 seguem parciais. R9, R9.D e R10 permanecem abertas. O parecer de RF014 sobre exposição de eventos e filtro de período continua registrado.

## Checkpoint local de implementação — 16ª interação

O checkpoint consolida as rodadas 12 a 15 sobre `c23a8fd`. P01 a P06 foram implementadas ou verificadas no recorte autorizado. A leitura compartilhada do RF009 continua restrita ao predicado de acordo pendente aplicável. O diagnóstico CORS alterou a origem de execução do ambiente isolado para a origem padrão, preservando o RF004, a autenticação e o CSRF.

A matriz registra **56 dos 58 cenários cobertos**. A evidência da rodada 15 demonstra a manutenção da designação na interrupção e as duas saídas do formulário desatualizado, com os dados preenchidos preservados até a ação escolhida. Os cenários 57 e 58 continuam parciais. R9, R9.D e R10 permanecem abertas, assim como os encaminhamentos de exposição de eventos e filtro padrão do RF014, a pendência visual da navegação compartilhada em 320 px e as decisões P07, P08 e P10. P09 e P11 permanecem fora do escopo.

Os registros de [C](../../../docs/rf010-incremento-c/resultados.md), da [rodada 14](../../../docs/rf010-incremento-c/rodada-14.md) e da [rodada 15](../../../docs/rf010-incremento-c/rodada-15.md) mantêm as falhas iniciais, reexecuções e limitações na ordem em que ocorreram. A inspeção dos cinco ZIPs de evidência verificou a integridade CRC e conferiu as entradas e os recortes textuais. O encaminhamento detalhado do RF014 permanece no diretório local ignorado. O registro integral da autorização de versionamento está na décima sexta interação de [prompts.md](prompts.md).

## Preparação para testes manuais

A branch de estudo integrou localmente a `origin/main` em `1e53d95` pelo merge `e97e18a`. O diff dos dois lados desde a base comum não tinha arquivos sobrepostos. Os PRs #46 a #49 já incorporados na main trouxeram mudanças de contratos de veículos e busca, arquivos de interface e três migrations RF004. A sequência local preserva V26–V28 da main e V29 do RF010. O PR #51 estava aberto e contém outra V29. Essa colisão é futura e precisa de alinhamento na integração desse PR.

Os cinco pacotes acadêmicos e os dois índices foram preservados em cópia local fora do repositório antes da remoção. Os relatórios técnicos, a matriz, os prompts e os artefatos OpenSpec foram mantidos. A exclusão da árvore de trabalho preserva o histórico Git.

O PostgreSQL 16 manual é independente dos bancos preexistentes. O Flyway aplicou 31 migrations no banco novo e registrou sucesso nas versões V26, V27, V28 e V29. O frontend usa a porta encaminhada 15197 e o proxy do Vite para o backend em loopback. A verificação local do host encaminhado e do endpoint CSRF pelo proxy retornou 200. A origem HTTPS exata foi aceita no preflight de veículos. O cookie observado usou `Secure`, `HttpOnly` e `SameSite=Lax`. O banco manual estava sem contas e o banco de regressão foi separado.

O conteúdo integrado da main não trouxe alterações na consulta ou interface do histórico RF014. Permanecem os encaminhamentos de exposição de eventos e período padrão até validação de uma correção do requisito responsável.

Build e lint do frontend, compilação Maven de produção e testes, 40 testes Node, OpenSpec estrito e `git diff --check` passaram. A primeira seleção Java teve 95 casos aprovados e sete erros de inicialização no perfil `rf001-local`. Os sete casos de RF013/RF014 passaram ao usar as variáveis desse perfil no banco de regressão. A suíte de migração também verificou atualização com recibo legado. No Selenium, três casos passaram na primeira seleção e o caso do acordo passou isoladamente após uma queda de aba do Chromium na tentativa inicial.

## Revisão final da interface após o checkpoint `a841f7b`

A revisão preservou os portais profissionais, os cartões, o filtro de situação, a paginação por cursor, o cabeçalho com progresso, os grupos de ações e as abas Execução, Detalhes e Registros. Foram padronizados os rótulos de identificação, recursos designados, valor contratado e horários de auditoria. As confirmações descrevem o registro efetuado. A conclusão do RF012 ainda recebe data e hora de Fortaleza, conforme seu formulário. O RF010 mantém os registros automáticos em UTC e distingue os horários civis legados.

O cadastro empresarial reutiliza `CamposEndereco` e os serviços já existentes de consulta de CEP, municípios e logradouros. O preenchimento assistido é ativado no fluxo de cadastro, e o formulário cadastral que já existia em Minha conta mantém seus campos. O login em `/admin/login` usa a autenticação convencional com verificação de perfil no frontend. A API de autorizações administrativas exige a função ADMIN. A separação da autenticação administrativa no servidor permanece pendente.

### Limitações e integração

- A listagem suprime o valor contratado para o motorista vinculado. No checkpoint revisado, o acompanhamento enviava esse campo no resumo e o formulário de conclusão o exibia. A correção do endpoint está registrada na rodada de autorização financeira abaixo.
- A interface usa controles nativos e indicadores de foco nos principais pontos de navegação. A rodada complementar abaixo verificou os principais controles em navegador com respostas controladas.
- O PR #51 também modifica `ProviderLayout.tsx` e cria outra migration V29. O diff local do layout foi preservado para alinhamento, assim como as mudanças locais fora da revisão de Fretes.

### Validação executada

- `npm run build` e os oito testes de `node --test` passaram. O build manteve o aviso de chunk acima de 500 kB.
- O ESLint dos arquivos alterados encontrou um erro preexistente em `FreightHistory.tsx`. Na execução geral, também apareceram dois erros preexistentes em `features/driver-linking/index.tsx`. Os três foram reproduzidos com o conteúdo do checkpoint `a841f7b`.
- As oito suítes Java selecionadas aprovaram 90 casos de autorização, consulta, execução, transições e migração. A integração usou PostgreSQL descartável.
- Na primeira execução de `PortalExecucaoNavigationTest`, o bloqueio de acesso direto para o colega sem designação passou. Os outros dois casos chegaram ao acompanhamento, mas esperavam a apresentação antiga do identificador e da situação. As asserções passaram a verificar separadamente o número do frete, a situação e os nomes acessíveis das ações.
- A reexecução de `PortalExecucaoNavigationTest` aprovou os três cenários. Outras suítes Selenium ainda têm asserções de textos e estrutura da interface anterior e precisam ser alinhadas antes da regressão de ponta a ponta.
- Em verificação isolada do frontend com resposta de sessão anônima simulada, `/admin/prestadores` redirecionou para `/admin/login`. A tela de login abriu a 320 px sem rolagem horizontal, com acesso aos campos de e-mail e senha por Tab.
- `git diff --check` e a validação estrita da mudança OpenSpec passaram.

### Revisão complementar e seleção para publicação

Em Chromium com o frontend compilado e respostas fictícias de sessão, frete e serviços de endereço, a listagem e o acompanhamento abriram a 320 px sem rolagem horizontal. O filtro respondeu pelo teclado e a consulta avançou e voltou pelo cursor. Tab e Enter permitiram abrir Detalhes, Registros e o formulário de ocorrência. A consulta fictícia de CEP preencheu o endereço empresarial e os valores chegaram juntos ao corpo do cadastro, incluindo o número digitado. Na solicitação de frete, o endereço de embarque pôde ser preenchido e confirmado. Em teste isolado do frontend administrativo, a sessão anônima e a conta comum foram direcionadas ao login, a tentativa de login comum exibiu a recusa e a conta administrativa chegou à página de autorizações.

A proposta inclui as telas RF010, o teste de navegação dos portais, o cadastro empresarial assistido, a rota e a guarda administrativas e este relatório. A revisão dos formulários de transição RF010 pode ser registrada separadamente. A designação do RF009, o formulário de conclusão do RF012 e o período do RF014 ficam para seus responsáveis. Em `AcompanhamentoExecucaoPage.tsx`, a apresentação após o sucesso da conclusão deve ser revisada em conjunto com RF012 ao selecionar os trechos. `ProviderLayout.tsx`, `providerNav.tsx` e `AccountDetails.tsx` ficam fora desta seleção. A mudança do PR #51 extrai a barra superior e o menu lateral para `PortalTopbar` e `PortalSidebar`, sobrepondo os ajustes locais do breadcrumb e o atalho do passageiro. Sua `V29__agenda_motorista.sql` disputa a versão com `V29__rf010_ocorrencia_em_interrupcao.sql`.

P05/DEC-025.2 exige a autorização pelo vínculo atual e o requisito de acompanhamento exige privacidade. A listagem já omite o valor para o contexto de motorista vinculado. A proposta para o acompanhamento é projetar o resumo no serviço com base em `prestadorResponsavel`, omitindo a propriedade financeira no JSON do motorista designado que não é o prestador. O prestador empresa ou autônomo responsável conserva o valor existente. O frontend deverá aceitar a propriedade opcional e só formatá-la quando presente e autorizada. A implementação e as asserções autorizadas posteriormente estão registradas na rodada de autorização financeira abaixo. O comando de conclusão, sua elegibilidade e o armazenamento financeiro permanecem como estão.

Na inspeção das suítes Selenium, `InicioFreteNavigationTest`, `AcordoExecucaoNavigationTest`, `EncerramentoFreteNavigationTest` e `PercursoExecucaoNavigationTest` ainda usam a combinação antiga de identificador e situação, o texto antigo de auditoria ou pressupõem que os registros estão visíveis fora da aba Registros. As buscas por texto integral de botões devem usar seus nomes acessíveis, inclusive nas asserções de ausência. `ConclusaoFreteNavigationTest` depende dessa atualização para acionar o botão de conclusão. A expectativa de “cliente notificado” em `DesignacaoSystemTest` precisa de alinhamento com RF009. Essas suítes foram inspecionadas nesta rodada. `ExecucaoFreteIntegrationTest` e `FretesOperacionaisIntegrationTest` foram reexecutadas no PostgreSQL descartável e aprovaram 13 casos.
Os três testes Node selecionados de planejamento, acessibilidade e formatação de campos passaram. A verificação de CEP no navegador usou serviços simulados e não aferiu a disponibilidade de ViaCEP ou IBGE.
`ProviderAuthorizationControllerIntegrationTest` aprovou três casos com MockMvc e PostgreSQL descartável. A rota HTTP de autorizações retornou 401 sem sessão, 403 para a conta comum e 200 para a conta administrativa. A guarda de CSRF também foi exercitada. As duas tentativas anteriores ficaram bloqueadas na inicialização do perfil de teste, primeiro pela propriedade do navegador e depois pela chave de privacidade. A reexecução usou a propriedade explícita e chaves efêmeras de teste.

### Autorização financeira no acompanhamento

A decisão aprovada complementa P05 / DEC-025.2. O `GET /api/fretes/{freteId}/execucao` inclui `resumo.valor` para a empresa ou o autônomo responsável pelo frete. O serviço usa o vínculo da conta autenticada com aquele frete e projeta um resumo sem valor para o motorista designado que não é o prestador responsável. A serialização Jackson omite a propriedade no resumo projetado. Os dados operacionais continuam disponíveis e os endpoints próprios do cliente conservam seus contratos. O tipo do frontend representa o valor como opcional e a aba Detalhes exige autorização e presença do valor antes de formatá-lo.

A integração de conclusão continua recebendo os mesmos comandos. Naquela rodada, a adaptação em `ConclusaoFormulario.tsx` dependia do alinhamento com Daniel (RF012). O ajuste proposto condiciona a linha de valor a `dados.prestadorResponsavel && resumo.valor != null`. O build completo apontou TS2769 nessa linha porque o formulário ainda tenta formatar um valor opcional. O formulário permaneceu fora da seleção naquela rodada, até o alinhamento registrado abaixo.

| Cenário de navegador para RF012 após o alinhamento | Asserções |
| --- | --- |
| Pessoas, motorista vinculado, resumo sem a propriedade de valor | Abrir a conclusão a partir do acompanhamento. Verificar ausência de valor e de `NaN`. Preencher data, horário, observações e confirmação conforme o fluxo existente. Verificar que o comando sem campo financeiro resulta em conclusão. |
| Encomendas, motorista vinculado, resumo sem a propriedade de valor | Verificar ausência de valor e de `NaN`. Confirmar que os campos de recebedor, identificação, data, horário e confirmação conservam as validações. Enviar os dados válidos e verificar a conclusão sem alterar o contrato. |

As suítes de integração acrescentam a asserção de propriedade ausente antes de concluir Pessoas e Encomendas pela API. Os cenários de aceitação da interface foram preparados para a rodada de finalização abaixo.

O ESLint dos dois arquivos frontend da correção passou. O ESLint geral reproduziu os três erros preexistentes já registrados. Os oito testes Node passaram. O bundle Vite, executado sem a etapa de checagem TypeScript e gravado fora do worktree, foi gerado com sucesso. Em Chromium, com respostas fictícias, a aba Detalhes exibiu o valor apenas quando autorizado e presente, nas quatro combinações testadas. O navegador reproduziu `NaN` no formulário de conclusão atual de Pessoas e de Encomendas quando o JSON omitiu a propriedade.
No PostgreSQL descartável, as seis suítes Java aprovaram 86 casos. As asserções HTTP confirmaram a ausência da propriedade para o motorista, a presença para os prestadores responsáveis, a separação de papéis na mesma sessão e as recusas a terceiros. Os cenários de conclusão de Pessoas e Encomendas pela API passaram após consultar o resumo sem valor. `git diff --check` e a validação estrita desta mudança OpenSpec passaram.

### Finalização da compatibilidade RF010/RF012

Após o alinhamento do RF012, a linha **Valor contratado** da conclusão passou a exigir `dados.prestadorResponsavel && resumo.valor != null`. Essa foi a única alteração de interface nesta rodada. Campos, data e hora civil, validações e comando de conclusão conservaram a implementação existente.

O `npm run build` passou sem TS2769. Também passaram o ESLint de `api.ts`, `FreightDetails.tsx` e `ConclusaoFormulario.tsx` e os oito testes Node. Em Chromium com respostas fictícias, Detalhes e os formulários de Pessoas e Encomendas exibiram o valor apenas para a conta responsável com valor presente. Os formulários não exibiram `NaN`, bloquearam data ausente ou futura e enviaram o corpo esperado sem informações financeiras, com os dados de recebedor somente para Encomendas.

Os testes Selenium do RF010/RF012 passaram a selecionar ações por nome acessível, localizar a situação pelo cabeçalho e abrir a aba quando a asserção depende de Registros. Os testes de conclusão foram estendidos para verificar a ocultação do valor, os campos obrigatórios e a visibilidade para o autônomo responsável.

A seleção de publicação foi montada em cópia temporária a partir de `a841f7b` e também passou no build. Da conclusão, a seleção inclui somente o trecho financeiro aprovado. Os demais ajustes locais do formulário, a troca automática de aba após concluir e a mudança da orientação sobre a página de autorizações ficam no worktree. O diff local de RF009, RF014 e do layout compartilhado também fica fora dessa seleção. Arquivos de ambiente, relatórios de teste e capturas Selenium permanecem locais.

Na reexecução das seis suítes Selenium no worktree, 11 de 18 casos passaram. Os três cenários de portais e os três de encerramento passaram. O percurso teve três aprovações e quatro erros de navegador ou do seletor de veículos que ainda pressupõe o RF009 do checkpoint. Início e acordo foram interrompidos por falhas do Chromium ou WebDriver. Na cópia da seleção, Pessoas e Encomendas concluíram de ponta a ponta, e os cinco erros do percurso ocorreram por falhas de sessão ou abertura do Chromium. Nas duas execuções o novo cenário de autônomo parou no preparo da fixture, pois faltava o vínculo exigido pela chave estrangeira. O vínculo sintético foi acrescentado para a reexecução focalizada.
A reexecução focalizada com a fixture corrigida aprovou os três casos de conclusão no Selenium com backend real. Os motoristas vinculados concluíram Pessoas e Encomendas sem visualizar o preço ou `NaN`, e o autônomo responsável visualizou o valor. Na mesma rodada, o caso de início chegou ao registro da ocorrência, mas a asserção após recarregar ainda consultava a aba Execução. O teste foi ajustado para abrir Registros antes dessa leitura.
Na rodada serial final, a cópia da seleção aprovou os nove casos de início, percurso e acordo. Com as reexecuções de portais, encerramento e conclusão, os 18 casos das seis suítes foram aprovados em rodadas complementares. Todos usaram bancos descartáveis. As falhas das rodadas iniciais ficaram registradas acima. A validação estrita do OpenSpec e `git diff --check` passaram.

## Acompanhamento do cliente após o checkpoint `3919e18`

O menu do cliente separa Planejar frete, Propostas, Meus fretes e Histórico. Meus fretes lista os serviços ativos e abre a rota de contratação `/cliente/fretes/:id`. Histórico aponta para a tela existente do RF014. A alteração local de período inicial em `FreightHistory.tsx` fica fora desta seleção. O acompanhamento usa o contexto do frete no cabeçalho e mantém as abas Acompanhamento, Detalhes e Registros. Nomes dos autores e descrições permanecem conforme o payload do histórico. O link de cancelamento conserva a elegibilidade existente, e a apresentação da conclusão usa a resposta da contratação.

A listagem faz uma consulta ao histórico filtrado e uma ao detalhe por identificador ativo distinto. O detalhe informa a situação exata e o valor numérico, enquanto o histórico fornece a designação e os dados complementares. O acompanhamento individual faz uma consulta de contratação e uma de histórico por ciclo, compartilhadas pelas três abas. As consultas são independentes, sem garantia de uma fotografia simultânea. Sem endpoint dedicado, a lista ainda custa uma leitura de histórico mais N leituras de detalhe, e a consulta individual busca o histórico do cliente para localizar o registro por identificador. Uma resposta intermediária pode refletir momentos diferentes de uma transição ou designação.

A atualização ocorre a cada 30 segundos com a página visível, também ao retornar ou restaurar a página. A rotina impede sobreposição, descarta resultados após desmontar e aborta o sinal quando sai. Falhas temporárias preservam a última leitura válida e sinalizam recuperação automática. Respostas de perda de acesso limpam dados protegidos. Na listagem, um 404 individual remove o item e um estado final deixa de ser exibido. O desenho conserva os vínculos do RF009, o acesso existente ao RF011 quando elegível, a projeção de conclusão do RF012 e a política de notificações do RF013. O consumo do RF014 mantém a autorização e os tipos atuais.

O achado anterior do RF014 continua relevante para a integração. A consulta do prestador em `JdbcFreightHistoryQueryRepository.java` pode selecionar uma solicitação pela existência de proposta do prestador, e `FreightHistoryService.java` carrega a linha do tempo pelo ID do frete resultante. Isso pode expor eventos operacionais a um proponente não contratado, risco de confidencialidade de gravidade moderada já registrado no Incremento D. O encaminhamento ao RF014 é manter a visibilidade da proposta e limitar a projeção dos eventos ao cliente contratante e aos demais vínculos autorizados, com teste de regressão HTTP. O incremento do cliente não altera essa consulta nem amplia a API profissional.

Os testes foram executados sem utilizar o banco manual. O PR #51 já está integrado à main, mas a branch de correções continua sobre o checkpoint esperado. A sobreposição de layout e a disputa de V29 ficam para a integração, sem renumeração local.

### Validação do incremento do cliente

- Build completo no worktree e na cópia da seleção, ESLint dos arquivos afetados e nove testes Node passaram. O novo teste cobre intervalo de 30 segundos, visibilidade, reentrada durante consulta, restauração da página, rejeição e cancelamento. O ESLint geral apresentou os mesmos três erros preexistentes em `driver-linking/index.tsx` e `FreightHistory.tsx`. A checagem de whitespace e o OpenSpec estrito passaram.
- No PostgreSQL descartável, 25 casos de contratação, designação, histórico, consulta operacional e execução passaram. Um teste HTTP adicional em cópia temporária verificou 401 anônimo, 404 para outra conta cliente e 200 para o titular. O titular recebeu seu valor, placa e eventos do frete correto. A API profissional retornou 403 para o cliente, e as suítes de RF010 preservaram a restrição financeira do motorista e o acesso de empresa e autônomo responsáveis.
- No Chromium sobre o frontend selecionado com respostas simuladas, foram exercitados zero, um e vários fretes, as duas modalidades e os sete estados. A validação incluiu atualização de status e eventos, remoção de finalizados, falhas temporárias, recuperação, negação de acesso com limpeza, reutilização da leitura entre abas, entrada após aceite simulado, conclusão e link elegível de cancelamento. O menu manteve o destino original no contexto de prestador. As telas foram verificadas em 320, 375, 768 e 1440 px, com dados extensos, teclado e foco visível. O botão Acompanhar frete teve contraste de 6,51:1. Em 320 px, o menu havia coberto o título de Histórico. O ajuste foi feito no componente compartilhado, e a verificação final passou nas quatro larguras sem editar a página RF014.
- O Selenium `ContratacaoSystemTest` foi iniciado no ambiente isolado. As duas execuções pararam antes de abrir a interface porque não havia ChromeDriver utilizável em modo offline. A suíte ainda referencia o título e o atalho de histórico anteriores. A execução de ponta a ponta do incremento pelo Selenium permanece pendente.

## Integração com a main

A integração de `c84cfea02458597ac5083a3c571bf1fe6f78d6df` ao checkpoint `a68c5d384892780f31890d0e358bc4fe5a924469` combina o layout e a agenda do PR #51 com os portais profissionais do RF010. Os links de viagem, designação e propostas da agenda preservam o portal em uso. A atualização de disponibilidade continua compartilhada entre agenda e cabeçalho.

A V29 da agenda mantém nome, bytes e checksum da main. A migration exclusiva do RF010 que colidia com a V29 passa a V29.1, com o mesmo SQL, e executa antes da V30. O teste de atualização prepara o esquema até a V29 da main, semeia dados de agenda e de recibo legado, aplica V29.1 e V30 e valida o histórico e os dados preservados. As suítes de integração também usam esquemas novos no PostgreSQL 16 descartável. Bancos que já aplicaram a antiga V29 do RF010, incluindo o banco manual, devem continuar com o artefato anterior até existir um procedimento aprovado específico. Esta integração não executa Flyway repair nem altera o histórico desses ambientes.

O build do frontend, o ESLint dos arquivos de integração e os nove testes Node passaram. O ESLint geral apontou os mesmos três erros registrados antes da integração em `driver-linking/index.tsx` e `FreightHistory.tsx`. Em Chromium com respostas simuladas, o acompanhamento do cliente passou nas quatro larguras, incluindo atualização, recuperação, perda de autorização, navegação e remoção de fretes em estados finais. A validação de navegador com backend real via Selenium segue pendente por indisponibilidade de ChromeDriver utilizável. A pendência de confidencialidade do RF014 permanece com o requisito responsável.

No PostgreSQL descartável passaram 130 testes Java em 14 suítes, sem falhas, erros ou casos ignorados. A seleção cobre agenda, contratação, designação e substituição, propostas, histórico, execução, transições, consulta operacional, autorização e migrations. A validação estrita do OpenSpec e a verificação de whitespace também passaram.
