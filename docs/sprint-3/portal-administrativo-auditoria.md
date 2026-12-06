# Portal administrativo do MUV — auditoria e proposta de especificação

**Status:** auditoria concluída com incremento consultivo aprovado e implementado.
**Base:** `22623207df703fc03291528d01385c581e54010a`, merge do PR #57 na `main`.
**Método:** SDD em Markdown manual. As seções de auditoria retratam a base. O incremento aprovado e suas validações estão registrados ao final.

## Fontes e limites

- **Regras oficiais.** RF001 e RNF003 sustentam autenticação e controle de acesso. RF002, RN004, RU012 e US-016 autorizam o administrador a decidir separadamente por modalidade e o prestador a consultar o resultado. US-015 prevê a consulta administrativa de contestações e preserva o registro original do serviço. RF014 e RU006 descrevem o histórico de clientes e prestadores dentro dos seus vínculos. RF009–RF012 atribuem comandos operacionais aos responsáveis previstos em cada fluxo. RNF001 orienta a responsividade. [Documento oficial do MUV](https://docs.google.com/document/d/1Q3cX3M0E7xAZQVVyHFrOTMAEQmOsk6gZ9_tFcvMLHiI/edit)
- **Diagramas.** O de classes distingue a credencial da conta, o indicador administrativo e os registros de decisão por modalidade. O de atividades do RF002 mostra análise de uma modalidade por vez, aviso ao prestador e divulgação limitada às modalidades autorizadas. O aviso é uma exigência do diagrama. Sua implementação depende de confronto com o contrato RF013 e decisão do responsável pelo RF002.
- **Figma.** Foram inspecionados o PNG e o JSON da tela “Administração · Autorizar prestadores” versionados em `docs/interface/cadastro-e-autorizacao-de-prestadores/`. A referência mostra filtros, duas modalidades lado a lado e histórico, além de itens ilustrativos de navegação. O portal real usa os mesmos elementos centrais em uma lista por solicitação, com detalhe de uma modalidade e histórico adjacente. O frame geral foi consultado na etapa anterior, sem acesso ao frame navegável pelo ambiente. O export de autorizações sustenta a comparação visual. Nenhuma referência específica para gestão genérica de usuários, login administrativo dedicado ou painel de indicadores foi localizada na documentação inspecionada. [Protótipo oficial](https://www.figma.com/proto/BZfLRVcLOKqP6gbZbNptuF/MUV---Prot%C3%B3tipo?node-id=11-2)
- **Interpretação de escopo.** Menus do protótipo e pedidos de avaliação são referências para descoberta. Permissões, dados, indicadores e ações precisam de respaldo documental ou aprovação expressa. A entrada administrativa existente reutiliza a autenticação convencional do RF001, conforme a decisão já registrada. Um canal de autenticação separado é uma decisão pendente.

## Matriz de rastreabilidade

| ID | Exigência ou área auditada | Implementação real | Evidência e classificação |
| --- | --- | --- | --- |
| AD01 | Login e sessão administrativa. RF001, RNF003 | `AdminLoginPage.tsx` usa `useSession` e o login comum. `AdminOnly.tsx` restringe as rotas. `AccountUserDetailsService` atribui `ROLE_ADMIN` a partir de `usuario.is_admin`. | Navegador real confirmou redirecionamento de anônimo e recusa de credencial comum na entrada administrativa. Admin entrou e abriu a fila. **Conforme para o contrato atual.** |
| AD02 | Permissões no servidor. RNF003 e RF002 | `ProviderAuthorizationSecurityConfig` exige `ROLE_ADMIN` em `/api/admin/autorizacoes/**`. A cadeia padrão protege POST por CSRF. O autor vem do principal autenticado. | HTTP real confirmou 401 para anônimo, 403 para conta comum em lista, detalhe e decisão, e 403 em POST administrativo sem CSRF. Admin autorizado recebeu 200 em listagem, detalhe e decisão. **Conforme na superfície exposta.** |
| AD03 | Layout, navegação e responsividade. RNF001 e frame RF002 | `AdminLayout.tsx` usa `ProviderLayout`. `Router.tsx` redireciona `/admin` para `/admin/prestadores`. | “Visão geral” e “Autorizações” apontam para a mesma rota. Chromium confirmou ausência de rolagem horizontal em 320, 375, 768 e 1440 px com a fila e um detalhe reais. **Parcial.** |
| AD04 | Painel de visão geral | Não há página, DTO, consulta agregadora ou testes dedicados. O item existente funciona como outro acesso à fila. | **Ausente como painel e incorreto como rótulo atual.** A necessidade de indicadores e suas definições aguardam aprovação. |
| AD05 | Gerenciamento de usuários | O modelo RF001 guarda contas e seus perfis. Os endpoints atuais de conta operam sobre a sessão do titular. Não há rota nem API administrativa de usuários. | **Ausente e sem escopo oficial confirmado.** Consulta global de contas, suspensão, alteração de perfis e redefinição por terceiros não decorrem de RF001 ou RNF003. |
| AD06 | Fila e filtros de autorizações. RF002, RN004, RU012, US-016 | `AdminProviderAuthorizationPage.tsx` busca lista e detalhe de `AdminProviderAuthorizationController`. `ProviderAuthorizationRepository` consulta PostgreSQL e projeta documentos mascarados. A API retorna paginação. | HTTP e navegador exibiram registros persistidos e filtro por modalidade/situação. A interface consome a página inicial sem oferecer navegação por páginas. A carga inicial pode apresentar a mesma mensagem de fila vazia enquanto aguarda a API. **Parcial na experiência da fila.** |
| AD07 | Decisão por modalidade e auditoria. RF002, RN004, US-016 e diagrama de classes | `ProviderAuthorizationService.decide` verifica situação pendente e usa atualização condicional e registro histórico na mesma transação. `autorizacao_modalidade` e `historico_autorizacao_modalidade` persistem decisão, motivo, autor e horário. | HTTP aprovou autorização fictícia e confirmou seu histórico e a outra modalidade ainda pendente. A cobertura automatizada inclui concorrência e rollback. **Conforme na decisão.** |
| AD08 | Comunicação do resultado. Diagrama RF002 e interface do prestador | O prestador pode consultar a situação em Minha conta. A operação de decisão insere histórico. O caminho auditado não cria aviso pelo serviço de notificações. | **Parcial frente ao diagrama.** Alinhar evento, momento, destinatário e canal interno com RF002/RF013. |
| AD09 | Fretes ativos no portal administrativo | `/api/fretes/operacionais` e endpoints de execução são voltados aos perfis operacionais. Não há tela nem projeção administrativa de ativos. | **Ausente e dependente de respaldo.** O desenho de navegação não concede acesso global ou comandos ao administrador. |
| AD10 | Histórico administrativo de fretes. Limite RF014/RU006 | `FreightHistoryService` e os perfis de consulta vinculam a leitura ao próprio cliente/prestador. O histórico de decisões exibido em Autorizações pertence ao RF002. | **Ausente como histórico administrativo.** Uma consulta global exigiria finalidade, campos mínimos, acesso explícito e alinhamento com RF014. |
| AD11 | Consulta de contestações. US-015 e RU012 | A fonte prevê supervisão administrativa. Não foi localizada uma rota e API administrativa de contestações nesta base. | **Ausente no portal atual.** Item de escopo separado, com consulta somente conforme regra aprovada. |

## Lacunas e riscos de integração

1. O fluxo comprovado do portal é a fila real do RF002. A duplicação dos destinos da barra lateral cria a expectativa de um painel que ainda não existe. Não há dados simulados para indicadores, usuários ou fretes administrativos.
2. O layout atual preserva a identidade e a navegação compartilhada. Em contraste com o frame exportado, a interface mostra uma modalidade por vez, não exibe o bloco visual de documentação e mantém o histórico junto ao detalhe. Somente informações já autorizadas e sustentadas pelo servidor devem ser exibidas. Estados visuais e textos devem corresponder ao resultado efetivamente conhecido.
3. A paginação existe no contrato da API e ainda precisa de controle no frontend se for confirmada como ajuste do RF002. Uma fila com mais itens do que a primeira página merece cenário dedicado, junto de carregamento, vazio, falha, filtro e retorno após decisão.
4. O papel administrativo é concedido pelo servidor no login. Se a equipe aprovar gestão de privilégios, ainda será preciso decidir a provisão e revogação de administradores e a política de sessões ativas. O portal atual não oferece esse poder.
5. A US-016 e o diagrama citam cooperativas, mas o RF002 descreve autônomos e empresas. Não há decisão nesta auditoria para criar um terceiro perfil. O aviso ao prestador no diagrama também precisa ser reconciliado com os eventos do RF013.
6. A confidencialidade da linha do tempo do RF014 já foi registrada pelo RF011. Uma eventual consulta administrativa deve usar autorização e projeção próprias, evitando ampliar o contrato existente.

## Proposta para aprovação

**Escopo respaldado:** consolidar a entrada administrativa existente e a navegação até o RF002. Reutilizar guarda de sessão, layout, menu de conta e endpoints reais. Se aprovada, a correção de navegação deve oferecer um destino coerente para Autorizações e só apresentar Visão geral quando existir conteúdo autorizado. Preservar aprovação/rejeição por modalidade, justificativa, auditoria e controles do servidor.

**Escopo condicionado:** visão geral com indicadores reais, diretório de usuários, leitura de fretes ativos, histórico administrativo e consulta administrativa de contestações. Para cada módulo, aprovar antes a finalidade, os papéis, campos, origem dos dados, filtros e ações. A proposta inicial é leitura mínima onde houver requisito. Suspender usuários, promover perfis, cancelar fretes, alterar conclusão, cobrar, multar, reembolsar ou decidir contestações exigiria regra expressa e critérios próprios.

## Critérios de aceitação propostos

| Critério | Evidência esperada |
| --- | --- |
| CA-ADM-01 | Anônimo é levado ao login na rota protegida e recebe 401 da API. Conta comum não entra e recebe 403 em leitura e escrita com CSRF. Admin autenticado lê a fila. Escrita administrativa sem CSRF recebe 403. |
| CA-ADM-02 | Cada item visível do menu tem destino real e coerente. O estado ativo acompanha a rota. Menus, teclado, foco, rótulos e conteúdo são verificados em desktop e mobile. |
| CA-ADM-03 | Fila e detalhe consultam PostgreSQL via Spring Boot. Filtros, páginas, carregamento, ausência de dados e falhas têm respostas distintas. Documentos seguem a projeção mascarada vigente. |
| CA-ADM-04 | Aprovação e rejeição registram motivo e autoria do administrador, mantêm a outra modalidade e geram um único histórico. Repetição é recusada. Falha de escrita não deixa decisão parcial. |
| CA-ADM-05 | Se o aviso for aprovado com RF002/RF013, o destinatário correto encontra o evento persistido na central. A interface distingue registro, disponibilização e leitura. |
| CA-ADM-06 | Qualquer módulo adicional só entra após aprovação de matriz de permissões e origem de dados. Conta comum e anônimo não recebem suas projeções. Ativos e histórico usam estados e datas definidos com os responsáveis. |
| CA-ADM-07 | A publicação conserva RF002, RF011 e RF014, e os testes usam dados fictícios em ambiente isolado. |

## Plano incremental e decisões pendentes

1. **Validar escopo e design.** Aprovar mapa de navegação, identificar frames e confirmar com RF002 os ajustes de fila e o tratamento das duas modalidades. Fechar texto de login e política de sessão com RF001.
2. **Aprimorar o portal já respaldado.** Ajustar menu e estados da fila, cobrir paginação e acessibilidade e reexecutar regressões RF002, permissões HTTP e navegação. Qualquer mudança de decisão ou notificação deve ser alinhada antes.
3. **Especificar módulos adicionais em separado.** Painel, usuários, ativos, histórico e contestações precisam de critérios aceitos e de fonte autorizada antes de código. Definir com RF014 a visibilidade de eventos e com RF013 o aviso administrativo. Atribuir responsáveis e validar acesso mínimo no servidor antes de liberar cada tela.

Decisões abertas: existência e indicadores de Visão geral, escopo da gestão de usuários, dados e estados de fretes acessíveis, consulta de contestações, tratamento de cooperativas, notificação de decisões e necessidade de autenticação administrativa separada. Nenhuma decisão nova foi aplicada.

## Validações executadas

- Build frontend e ESLint focalizado nas quatro telas e componentes administrativos passaram.
- HTTP pelo frontend real validou 401, 403 e 200, sessão comum e administrativa, filtro RF002, CSRF, decisão e preservação da modalidade paralela. A decisão ocorreu apenas em autorização fictícia do banco da auditoria.
- Chromium sem mocks confirmou redirecionamento anônimo, recusa de conta comum no login administrativo, listagem e detalhe persistidos e comparação visual em quatro larguras.
- Passaram 12 testes automatizados existentes de configuração de segurança, autorização HTTP, decisão, concorrência, rollback e consumidores do RF002. Essas suítes usaram um banco de testes separado do banco de avaliação. O Selenium do RF002 foi inspecionado, e a rodada de interface desta auditoria foi executada em Chromium conectado ao backend real.

## Incremento consultivo aprovado

Os módulos adicionais abaixo constituem ampliação de escopo aprovada para este incremento. Os identificadores ADM-01 a ADM-09 pertencem à especificação manual da Sprint 3.

| Decisão | Critério de aceitação |
| --- | --- |
| ADM-01 — Acesso | Manter o login, a sessão e o layout do MUV. As novas rotas e APIs exigem papel administrativo. Anônimo recebe 401 na API, conta comum recebe 403 e escritas nos novos endpoints são negadas. |
| ADM-02 — Visão geral | Calcular no PostgreSQL total de contas, autorizações pendentes, fretes ativos e concluídos. Distribuir pelos sete estados e oferecer atalhos reais. Os totais correspondem ao mesmo conjunto consultado. |
| ADM-03 — Lista de usuários | Paginar com ordem determinística e pesquisar por nome ou ID. Filtrar Cliente, Empresa, Autônomo, Motorista e Administrador, inclusive contas com mais de um perfil. |
| ADM-04 — Detalhe de usuário | Exibir nome, ID, cadastro, perfis, situação por modalidade e documento mascarado quando disponível na projeção. Omitir e-mail, telefone, endereço, identificadores integrais, segredos e documentos cifrados. |
| ADM-05 — RF002 | Preservar fila, decisão, permissões, auditoria e notificações vigentes. Aprovar ou rejeitar uma modalidade continua independente da outra. |
| ADM-06 — Fretes ativos | Limitar a AGUARDANDO_DESIGNACAO, PRONTO_INICIO, EM_EXECUCAO e INTERROMPIDO. Paginar e filtrar por modalidade, situação e identificação. Exibir municípios, datas e nomes dos responsáveis. |
| ADM-07 — Histórico | Limitar a CONCLUIDO, CANCELADO e ENCERRADO_SEM_CONCLUSAO. Filtrar por modalidade, situação e intervalo inclusivo de datas. Referência de período: evento terminal, data de conclusão quando disponível e contratação como fallback legado. |
| ADM-08 — Detalhes e registros | Manter o mesmo recorte da lista no detalhe. Exibir recursos designados e paginação dos eventos, com tipo, autor e data/hora UTC. Justificativas, descrições livres, contatos, identificação de recebedores, endereços completos e valores ficam fora desta projeção. Sem comandos operacionais e sem ampliar contratos do RF010, RF011, RF012 ou RF014. |
| ADM-09 — Experiência e regressões | Exibir carregamento, vazio e falhas com recuperação. Validar teclado, foco, navegação e responsividade a partir de 320 px com os recursos globais de acessibilidade. Preservar os demais portais e usar fixtures isoladas e persistidas. |

## Rastreabilidade da implementação

| Decisões | Alterações | Cobertura |
| --- | --- | --- |
| ADM-01, ADM-05 | `AdminConsultationSecurityConfig.java` protege somente `/api/admin/consulta/**`. `Router.tsx` usa a guarda existente e `AdminLayout.tsx` mantém o destino do RF002. `ProviderLayout.tsx` aponta a página inicial administrativa para `/admin`. | `AdminConsultationIntegrationTest`, `ProviderAuthorizationControllerIntegrationTest` e `AdminConsultationNavigationTest`. |
| ADM-02 a ADM-04 | `AdminConsultationController.java` e `AdminConsultationService.java` fornecem indicadores e projeções de usuários. As consultas usam paginação determinística e uma visão consistente dos dados em cada requisição. | Indicadores, pesquisa, filtros, paginação, modalidades, mascaramento e ausência de campos pessoais fora da projeção. |
| ADM-06 a ADM-08 | Os mesmos controller e serviço fornecem listas separadas por situação e detalhes com registros paginados. O histórico usa intervalo de datas inclusivo e prioriza a data do evento terminal. | Separação de estados, período incluindo o último segundo do dia, paginação, presença dos recursos e ausência de valores e textos privados. |
| ADM-09 | `frontend/src/features/admin-consultation/api.ts` e `pages.tsx` integram os módulos à API. Usam cancelamento de consultas obsoletas, filtros rotulados, carregamento, resultado vazio, erros e repetição manual de consultas. | Build, ESLint, testes Node preexistentes e Selenium. |

A classe `AdminConsultationFixture.java` cria os registros isolados dos testes automatizados, incluindo perfis combinados e os sete estados. O ambiente de revisão usa conta administrativa e registros fictícios persistidos, com frontend compilado, backend Spring Boot e PostgreSQL. Os demais ambientes e as migrations existentes foram preservados.

### Pendências

- RF002 e RF013 mantêm os alinhamentos sobre comunicação de decisão e eventuais ajustes da fila existente.
- RF014 mantém a pendência de confidencialidade já documentada. A consulta administrativa usa outra projeção. Os alinhamentos sobre designação e conclusão permanecem com RF009 e RF012.
- Contestações e mudanças nos poderes do administrador dependem de especificação própria. A separação da autenticação administrativa e a conferência de fidelidade visual diante de frames específicos também seguem pendentes.

### Validação do incremento consultivo

- `npm run build` e ESLint focalizado passaram. O ESLint geral aponta três erros preexistentes em `features/driver-linking/index.tsx` e `pages/FreightHistory.tsx`. Os dois arquivos foram conferidos contra a base auditada. Os 10 testes Node existentes passaram.
- Spring Boot e PostgreSQL isolado passaram 36 testes de integração HTTP, com três casos das novas consultas e regressões do RF002, RF011 e RF014. As 33 migrations existentes foram aplicadas com sucesso nos esquemas de teste.
- O proxy do frontend de revisão forneceu 401 para anônimos e 403 para cliente, empresa e autônomo. Os sete endpoints de consulta retornaram 200 para o administrador. O painel refletiu quatro contas, três autorizações pendentes, quatro fretes ativos e um concluído. O histórico mostrou três fretes em estados finais.
- Chromium no frontend compilado, conectado ao backend real, verificou as oito telas e detalhes em 320, 375, 768 e 1440 px, sem rolagem horizontal. Em 320 px, também confirmou a aplicação do alto contraste e da alteração da escala de fonte.
- A inspeção de espaços em branco passou nos diffs rastreados e nos arquivos novos.
- Selenium aprovou o cenário do portal administrativo com o build real e PostgreSQL. O teste percorreu o login, a recusa de conta comum, a consulta de usuários por teclado, a filtragem de ativos, o acesso ao histórico e a navegação para a fila do RF002.
- Os três cenários Selenium do RF011 passaram considerando a reexecução individual do fluxo de confirmação e histórico, interrompido na primeira rodada pela queda de uma aba do Chromium. O resultado continua vinculado ao ambiente de testes isolado.

## Auditoria de finalização da Sprint 3

A revisão parte de `64ecdcca322de66a648d8035da0c5db372695529` e preserva o refinamento manual da visão geral, dos filtros, dos cartões e dos detalhes. A decisão de retirar os controles de período da interface administrativa complementa ADM-07. A API mantém o intervalo inclusivo e a ordenação vigentes.

- Os filtros aplicados e a página das listas de usuários e fretes ficam na URL. O retorno explícito dos detalhes restaura esse recorte. Aplicar filtros volta à primeira página. Limpar remove os filtros e a página da URL. O indicador de fretes concluídos abre o histórico com o estado selecionado.
- A data informada de conclusão do RF012 é exibida como horário civil. Embarque e coleta previstos também preservam o horário civil. O registro terminal e a referência de contratação legada têm rótulos próprios. O horário de um evento só é identificado como UTC quando sustentado pelo comprovante do RF010 ou pela gravação explícita de cancelamento e conclusão. A projeção administrativa acrescenta a origem da referência e a indicação de UTC, preservando os campos e critérios de consulta anteriores.
- O frontend faz nova consulta ao entrar na página, trocar filtros/página ou usar a recuperação após erro. A consulta administrativa reflete mudanças já persistidas pelos portais nessas leituras. A tela não usa consulta periódica.
- As regras e as APIs dos demais portais foram preservadas. A confidencialidade do RF014, já reproduzida em HTTP na auditoria RF011, continua pendente com seu responsável. O risco diz respeito ao acesso de um proponente sem contratação à autoria e à justificativa. A projeção administrativa mantém esses textos privados fora dos dados retornados.

### Evidências confirmadas na revisão final

- Build do frontend, ESLint focalizado, 10 testes Node e `git diff --check` passaram. O ESLint geral conserva três erros preexistentes nos arquivos de vínculos e histórico profissional.
- No ambiente de avaliação, o frontend compilado e o proxy serviram as APIs reais. As sete consultas responderam 200 para o administrador. A API respondeu 401 sem sessão e recusou as contas fictícias de cliente, empresa e autônomo com 403.
- Chromium confirmou as oito telas administrativas e seus detalhes em 320, 375, 768 e 1440 px. O teste de 320 px incluiu alto contraste e aumento de fonte. Também foram verificados resultado vazio, rótulos de data no histórico e recuperação após bloqueio temporário da conexão com a API no navegador.
- As suítes Java de cadastro e autenticação passaram 61 casos em PostgreSQL isolado (55 de cadastro e 6 de autenticação). Essa evidência é de integração HTTP com MockMvc, separada da navegação real.
- Selenium passou os três cenários do RF011 com React, Spring Boot e PostgreSQL reais, incluindo confirmação, gravação do cancelamento, histórico e recusa após início da execução.
- O cenário Selenium administrativo passou após ajustar a expectativa do teste para o retorno ao login administrativo após o logout. Cobriu acesso anônimo, recusa de conta comum, login e saída, atalhos do painel, busca, paginação, registros fictícios com nomes extensos, retorno com filtros e página, limpeza da URL, histórico sem campos de data e navegação até Autorizações.
- A suíte de transições operacionais passou 62 casos em PostgreSQL. As suítes de listagem operacional, designação, contratação e notificações passaram mais 16 casos. Selenium aprovou também o cenário de início de execução.
- As regressões HTTP de cancelamento, histórico e autorização passaram mais 33 casos (25 RF011, 5 RF014 e 3 RF002). Os 61 casos de cadastro e autenticação, que exigem configuração dedicada, passaram em execução separada após corrigir a configuração do banco da suíte.
- As cinco verificações administrativas de integração passaram, incluindo a mudança de um frete de ativo para histórico após cancelamento pelo cliente, atualização dos indicadores e projeção mínima do evento. O POST de cancelamento preserva o HTTP 204. A primeira execução com a asserção de HTTP 200 foi corrigida e o cenário retomado passou.
- O total confirmado na retomada foi de 177 casos Java de integração com PostgreSQL, somando as suítes executadas em seus ambientes apropriados. As falhas iniciais de configuração do PostgreSQL de cadastro e da asserção HTTP foram resolvidas nas reexecuções correspondentes.
- Selenium aprovou os dois cenários de designação, incluindo conflito de recursos, substituição e designação de veículo por autônomo. Na suíte de percurso também passaram três cenários de ocorrência, interrupção, retomada e navegação. Na suíte de conclusão passaram o transporte de pessoas pelo motorista vinculado e a visualização de valor pelo autônomo responsável.
- Na largura inicial do ChromeDriver, o controle global de acessibilidade interceptou o clique em “Ver proposta” em quatro percursos e em “Registrar conclusão” no cenário de encomenda. O problema pertence ao layout compartilhado e aos portais de contratação e execução. A implementação desses portais foi preservada.
- Os quatro percursos parametrizados de contratação ao desfecho passaram na reexecução em desktop de 1440 px, com cliente, empresa e motorista vinculado reais. O resultado desktop mantém aberta a regressão de sobreposição do controle na largura em que ela foi observada.
- A reexecução de conclusão de encomenda em desktop continuou bloqueada no botão “Registrar conclusão” pela mesma sobreposição. Resultado Selenium consolidado considerando as reexecuções: 16 cenários passaram e um permaneceu bloqueado. O resultado das rotas HTTP não substitui essa validação de interface.

### Parecer

O checkpoint administrativo está apto para publicação. Para o encerramento integrado do MUV, continuam impeditivas a sobreposição do controle global de acessibilidade na conclusão de encomenda e a exposição de dados no histórico do RF014. A sobreposição em “Ver proposta” também requer correção na largura afetada, embora os quatro percursos tenham passado em desktop. Os erros preexistentes do ESLint geral e os alinhamentos de avisos do RF002/RF013 permanecem registrados como pendências para os responsáveis.
