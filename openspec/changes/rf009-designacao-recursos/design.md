# Design técnico do RF009

## Context

Veja `proposal.md` para a motivação e `specs/designacao-motoristas-veiculos/spec.md` para o contrato de comportamento.

A migração inicial já possui `frete.motorista_atual_id`, `frete.veiculo_atual_id`, os estados `AGUARDANDO_DESIGNACAO` e `PRONTO_INICIO`, a tabela `historico_execucao_frete` e a solicitação de alteração de acordo. A FK composta de `frete` exige que o motorista pertença a `vinculo_motorista` e que o veículo pertença ao prestador responsável. Não há entidade JPA de frete; propostas, veículos e histórico usam consultas JDBC em suas partes transacionais ou de leitura.

O RF003 mantém motorista, vínculo e verificação. O RF004 mantém veículo, modalidade, atividade, passageiros e carga em quilogramas. O RF002 foi concluído e guarda a habilitação e a categoria cifradas em `prestador_autonomo`, mas não cria registro em `motorista` nem vínculo próprio. O RF008 já cria fretes reais em `AGUARDANDO_DESIGNACAO`, e o RF010 já consome `PRONTO_INICIO`, execução e interrupção. Os frames locais cobrem designação e substituição no portal do prestador; não existe frame equivalente para a consulta do cliente.

## Goals / Non-Goals

**Goals:**

- Manter autorização, compatibilidade, atualização do frete, histórico e notificação na mesma fronteira transacional.
- Reutilizar motoristas, vínculos, veículos, sessão e layout existentes, sem listas estáticas.
- Definir contratos que possam ser consumidos pelo RF008 e pelo RF010 sem acoplamento às suas interfaces.
- Preservar o trabalho paralelo mediante migração aditiva e arquivos próprios da feature sempre que possível.
- Concluir o fluxo do autônomo usando a mesma conta e as estruturas definitivas de motorista e vínculo, sem duplicar credenciais nem reduzir as garantias de privacidade do RF002.

**Non-Goals:**

- Implementar a aceitação de proposta do RF008 ou os comandos de execução do RF010.
- Criar regras de volume, categoria veicular ou agenda sem dados persistidos que as sustentem.
- Introduzir um novo tipo de prestador cooperativa. Uma cooperativa já representada como organização usa o mesmo fluxo; um subtipo próprio exige mudança coordenada no RF002.
- Alterar valor ou condições sem resposta explícita do cliente.
- Projetar uma tela de cliente sem frame ou definição visual aprovada.

## Decisions

### 1. API orientada ao frete e à identidade da sessão

O portal do prestador consulta `GET /api/prestador/fretes/{freteId}/designacao`, envia a primeira designação em `POST /api/prestador/fretes/{freteId}/designacao` e solicita troca em `POST /api/prestador/fretes/{freteId}/substituicoes`. Nenhum comando recebe o prestador autor como dado confiável; ele é resolvido pela sessão e comparado com `prestador_responsavel_id`.

A leitura devolve versão ou marcador de concorrência, resumo do frete, designação atual, motoristas elegíveis, veículos com o resultado de compatibilidade e condições vigentes. O cliente usa leitura própria, como `GET /api/cliente/fretes/{freteId}/designacao`, limitada ao passageiro da solicitação. Preferiu-se contrato próprio a reutilizar o histórico do RF014, pois o RF009 precisa da situação atual e de ações, enquanto o histórico agrega registros para consulta.

### 2. Repositório JDBC e serviço transacional

A implementação mantém o padrão já usado por propostas, veículos e histórico: DTOs de fronteira, serviço com regras e repositório JDBC para consultas e gravações de frete. Não será introduzida uma entidade JPA parcial para `frete`, porque isso criaria duas representações concorrentes da mesma tabela.

O comando bloqueia o frete com `SELECT ... FOR UPDATE`, resolve novamente vínculo, verificação e veículo dentro da transação e só então atualiza o estado, insere o evento e cria a notificação. Uma revisão ou versão retornada pela leitura permite rejeitar confirmação baseada em estado antigo com conflito HTTP 409.

### 3. Compatibilidade limitada a dados verificáveis

Para pessoas, a compatibilidade exige veículo ativo, próprio, modalidade `PESSOA` ou `AMBOS` e capacidade de passageiros suficiente. Para encomendas, exige modalidade `ENCOMENDA` ou `AMBOS` e capacidade em quilogramas suficiente. O motorista organizacional precisa de vínculo `VERIFICADO` com o prestador.

Metros cúbicos, conflito de agenda e categoria de CNH não serão apresentados como validados. A alternativa de inferir volume pelas dimensões ou disponibilidade pela duração foi rejeitada porque o cadastro não informa capacidade volumétrica nem uma agenda completa e isso criaria regra não especificada.

### 4. Identidade de motorista do prestador autônomo

O núcleo organizacional permanece inalterado. Para o autônomo, a relação definitiva será `motorista.usuario_id = prestador_autonomo.id`, preservando a conta única do RF002. A identidade terá um `vinculo_motorista` do prestador consigo mesmo em estado `VERIFICADO`, porque o executor é o próprio titular já autorizado e não um motorista de terceiro aguardando análise organizacional.

Um resolvedor próprio localizará essa identidade por `usuario_id`. Para novos autônomos, ele será chamado dentro da mesma transação que cria o perfil no cadastro inicial do RF001 ou na complementação de perfil do RF002. Nome e telefone virão de `usuario`; CNH e categoria serão obtidas do valor já validado antes da cifragem. Nenhuma senha ou segunda conta será criada.

Contas legadas serão materializadas de forma idempotente quando a identidade for necessária: o resolvedor bloqueia a conta, relê por `usuario_id`, decifra `habilitacao_cifrada` apenas em memória, cria no máximo um motorista e garante no máximo um vínculo próprio. As restrições únicas e uma releitura após conflito protegem chamadas concorrentes. Dados decifrados não entram em logs, respostas ou mensagens de erro. Essa compatibilização usa as colunas existentes; uma migration só será criada se a validação em PostgreSQL demonstrar uma restrição de esquema realmente ausente.

Na designação inicial, o autônomo envia apenas o veículo e a revisão; o servidor ignora qualquer tentativa de escolher outro motorista e resolve o titular. Em substituição direta, ele pode trocar somente o veículo. Um profissional diferente só pode ser considerado por meio do fluxo de novo acordo e precisa possuir vínculo verificado com o prestador; sem essa relação preexistente, a proposta é recusada. As alternativas de deixar `motorista_atual_id` vazio, usar o id do prestador como motorista sem linha correspondente ou criar identificador fictício foram rejeitadas por quebrarem integridade referencial.

### 5. Estado e histórico da designação

A primeira designação é aceita apenas em `AGUARDANDO_DESIGNACAO` e produz `PRONTO_INICIO`. Cada evento de designação ou substituição grava o par completo resultante de motorista e veículo, mesmo quando apenas um deles mudou. O par anterior é obtido do estado bloqueado e pode ser apresentado junto do evento resultante, mantendo uma sequência reconstruível sem texto livre como fonte de verdade.

Substituição direta é aceita em `PRONTO_INICIO` ou `INTERROMPIDO`. Em interrupção, o estado permanece `INTERROMPIDO`; uma retomada pertence ao RF010. Em `EM_EXECUCAO`, o prestador precisa primeiro registrar a interrupção autorizada. Essa fronteira evita troca silenciosa durante a execução ativa.

### 6. Alteração de condições por acordo explícito

Quando a troca modifica valor, condições ou o profissional autônomo originalmente contratado, o comando cria `solicitacao_alteracao_acordo` pendente sem alterar a designação atual. A resposta do cliente aplica ou rejeita a solicitação sob bloqueio do frete. No aceite, os recursos são revalidados, as condições vigentes são atualizadas e o evento `SUBSTITUICAO_COM_ACORDO` é criado.

A mudança usa identificadores gerados e restrições para impedir mais de uma resposta e aplicação duplicada. O desenho evita reutilizar o aceite de proposta do RF008, pois a contratação já existe e o objeto alterado é o frete vigente.

### 7. Interface sem dados fictícios

A feature React terá componentes próprios para contexto, seleção, validações, designação atual e substituição, reutilizando `ProviderLayout`, Tailwind e o cliente HTTP já adotado. Os PNGs e JSONs locais são a referência autorizada para as duas telas do prestador. Estados de carregamento, vazio, erro, conflito e confirmação vêm da API; exemplos do frame não entram como dados fixos.

O detalhe do cliente consumirá a leitura de designação, mas sua edição visual fica fora desta mudança até existir frame ou definição aprovada. Nesta mudança, a consulta do cliente será entregue como API autenticada e coberta por testes de autorização, sem inventar uma nova página.

### 8. Notificação e privacidade

Designações iniciais não exigem notificação pela regra atual; substituições e solicitações de novo acordo criam notificação para o cliente na mesma transação. A consulta do cliente expõe somente nome do motorista e identificação/características pertinentes do veículo. CPF, CNH, telefone, dados cifrados e verificações internas não fazem parte da resposta.

### 9. Estratégia de testes

JUnit e Mockito isolam decisões de estado, elegibilidade, compatibilidade, substituição e acordo. MockMvc cobre sessão, autorização, validação, conflitos e contratos. Testes de integração com PostgreSQL verificam FKs, bloqueio, atomicidade, histórico, notificações, concorrência e materialização idempotente do autônomo. Selenium cobre as telas do prestador usando Vite e API reais. A validação final parte de uma contratação real do RF008, cobre organização e autônomo e confirma os bloqueios e transições consumidos pelo RF010.

## Risks / Trade-offs

- **[Dados legados do autônomo]** Contas existentes não possuem `motorista` nem vínculo próprio → materializar sob bloqueio, com restrições únicas, idempotência e teste concorrente.
- **[Dados pessoais cifrados]** A compatibilização precisa ler a habilitação persistida pelo RF002 → decifrar somente na fronteira transacional, nunca registrar o valor e preservar a política criptográfica existente.
- **[Arquivos compartilhados]** Novos cadastros passam por RF001/RF002 → limitar a integração à chamada do resolvedor e cobrir os fluxos anteriores com testes de regressão.
- **[Migrações paralelas]** Outra branch pode ocupar a próxima versão Flyway → escolher a versão somente após sincronizar a base e conferir `flyway_schema_history`; nunca renumerar migração já aplicada sem plano da equipe.
- **[Protótipo promete dados inexistentes]** Volume e agenda poderiam induzir falsa compatibilidade → ocultar ou marcar como não avaliado até uma especificação futura ampliar o cadastro.
- **[Consulta do cliente sem design]** Uma tela inventada violaria a fonte visual do projeto → implementar contrato e testes, solicitando o frame antes da interface correspondente.
- **[Cooperativa sem subtipo]** Não há representação própria no domínio → aplicar o fluxo organizacional somente às organizações existentes e coordenar eventual ampliação com RF002.

## Migration Plan

1. Antes de editar, atualizar referências remotas e conferir branch, status, worktrees, PRs e versões Flyway em uso.
2. Confirmar em PostgreSQL se `motorista.usuario_id`, a sequência de motorista e a FK composta de `frete` já suportam a identidade própria sem alteração; criar migration aditiva somente se essa prova encontrar uma lacuna real.
3. Implementar o resolvedor idempotente e integrá-lo às duas entradas de criação de autônomo, com regressão completa do RF001 e do RF002.
4. Substituir a rejeição temporária no RF009 pela resolução server-side do próprio motorista e adaptar comandos e interface para o autônomo informar somente o veículo.
5. Integrar com RF008 e RF010 em banco limpo e em cópia controlada de banco existente, verificando novos cadastros, legado, concorrência e os dois tipos de prestador.
6. Somente após os testes do autônomo e dos fluxos reais RF008/RF010, marcar as tarefas finais, sincronizar a especificação e arquivar a mudança.
7. Em reversão, retirar os pontos de chamada do resolvedor sem apagar motoristas, vínculos, fretes, histórico ou notificações já persistidos. Alterações de esquema, se necessárias, só serão revertidas por migration compensatória.
