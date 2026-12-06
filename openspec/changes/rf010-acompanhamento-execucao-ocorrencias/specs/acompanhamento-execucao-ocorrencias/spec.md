# Spec Delta

## Purpose

Permitir o acompanhamento autorizado da execução de fretes de pessoas e encomendas, distinguindo início, ocorrência, interrupção, retomada e encerramento sem conclusão e preservando a autoria e a sequência das alterações.

A revisão aprovada P01 a P06 descreve o comportamento-alvo. P1 a P7 no design identificam os registros anteriores.

## ADDED Requirements

### Requirement: Autorizar as ações pelo vínculo atual com o frete

O sistema MUST permitir ao prestador responsável ou ao motorista atualmente designado para aquele frete registrar ocorrência sem interrupção, interromper, retomar e encerrar sem conclusão, respeitando o estado elegível de cada ação. O autor SHALL ser identificado pela sessão autenticada e a confirmação SHALL exigir proteção CSRF.

#### Scenario: Prestador responsável confirma uma ação

- **GIVEN** um frete sob responsabilidade do prestador autenticado, com motorista designado em outra conta e em estado elegível para a ação escolhida
- **WHEN** o prestador confirma uma ocorrência, interrupção, retomada ou encerramento sem conclusão com os dados exigidos
- **THEN** o sistema aceita a ação e registra a própria conta como autora
- **AND** não atribui a ação ao motorista apenas por ele estar designado.

#### Scenario: Motorista designado confirma uma ação

- **GIVEN** a conta autenticada associada ao motorista atualmente designado para o frete, distinta da conta do prestador responsável
- **WHEN** esse motorista confirma uma das quatro ações com estado e dados válidos
- **THEN** o sistema aceita a ação e identifica essa conta como autora
- **AND** mantém o prestador contratado como responsável pelo serviço.

#### Scenario: Outro motorista da mesma empresa tenta registrar ocorrência

- **GIVEN** um motorista autenticado, vinculado e verificado pela mesma empresa responsável, mas não designado para aquele frete
- **WHEN** ele tenta registrar uma ocorrência, inclusive enviando a confirmação diretamente
- **THEN** o sistema rejeita o acesso sem alterar situação, histórico ou notificações
- **AND** não o autoriza apenas pelo vínculo com a empresa.

#### Scenario: Motorista substituído tenta confirmar uma tela antiga

- **GIVEN** uma tela aberta pelo motorista que foi substituído pelo RF009
- **WHEN** ele confirma uma ação após a troca de designação
- **THEN** o sistema reavalia a designação atual e rejeita a ação desse motorista sem gravações.

#### Scenario: Sessão ausente, terceiro ou confirmação sem CSRF

- **WHEN** uma conta de outro prestador, um cliente sem papel de executor autorizado, uma sessão ausente ou uma confirmação sem proteção CSRF válida tenta executar uma ação
- **THEN** o sistema rejeita a operação sem expor detalhes protegidos nem produzir alterações.

#### Scenario: Tentativa de falsificar o autor

- **WHEN** um usuário envia identificador de autor ou papel diferente daquele autorizado pela sua sessão
- **THEN** o sistema não utiliza esses dados para conceder permissão nem atribuir autoria
- **AND** uma ação aceita permanece atribuída ao usuário autenticado que efetivamente confirmou. Se o servidor recusar o comando por falta de autorização, a situação e o histórico permanecem intactos, sem efeito de integração.

### Requirement: Consultar o acompanhamento do próprio frete

O sistema SHALL permitir ao prestador responsável e ao motorista atualmente designado consultar situação, recursos vigentes, histórico e ações elegíveis do frete. O gestor SHALL consultar somente fretes sob responsabilidade da sua organização. A consulta MUST respeitar a privacidade e não produzir eventos de execução.

#### Scenario: Gestor consulta o frete da organização

- **WHEN** o prestador responsável consulta o acompanhamento de um frete de sua organização
- **THEN** o sistema apresenta o identificador real do frete, situação exata, motorista e veículo atuais e histórico autorizado
- **AND** distingue as ações disponíveis em `EM_EXECUCAO` das disponíveis em `INTERROMPIDO`.

#### Scenario: Motorista consulta o frete designado

- **WHEN** o motorista atualmente designado abre o acompanhamento do frete
- **THEN** o sistema apresenta o contexto e as ações permitidas à sua conta para aquele frete.

#### Scenario: Acesso ao acompanhamento de outro frete

- **WHEN** um gestor consulta frete de outra organização ou um motorista consulta frete para o qual não está designado
- **THEN** o sistema rejeita a consulta e não revela ocorrências, justificativas ou dados pessoais protegidos.

#### Scenario: Abrir o acompanhamento pela rota do frete

- **GIVEN** uma sessão do prestador responsável ou do motorista designado e o identificador real do frete
- **WHEN** a conta abre `/fretes/:freteId/execucao`
- **THEN** o sistema consulta o contexto do frete e apresenta as ações elegíveis para a sessão.

### Requirement: Restringir o valor contratado no acompanhamento

O servidor SHALL incluir `resumo.valor` exclusivamente para o prestador responsável pelo frete consultado, empresa ou autônomo. Para o motorista designado que não é o prestador responsável, o servidor MUST omitir a propriedade do JSON. A regra preserva o acesso do cliente nos endpoints próprios.

#### Scenario: Conta com múltiplos perfis consulta fretes em papéis distintos

- **GIVEN** uma conta que é prestadora responsável por um frete e motorista designada em outro
- **WHEN** a conta consulta o acompanhamento dos dois fretes
- **THEN** somente a resposta do frete sob sua responsabilidade contém `resumo.valor`
- **AND** a resposta do frete em que atua como motorista mantém o contexto operacional autorizado.

### Requirement: Acompanhar o frete contratado no portal do cliente

O portal do cliente SHALL separar Planejar frete, Propostas, Meus fretes e Histórico no menu. Meus fretes MUST listar apenas os serviços ativos da conta autenticada. Histórico SHALL manter a apresentação e as consultas do RF014. O acompanhamento individual MUST usar a rota existente da contratação, com abas Acompanhamento, Detalhes e Registros e sem ações operacionais dos perfis profissionais.

#### Scenario: Acompanhar um frete ativo e consultar suas informações

- **GIVEN** um cliente autenticado com um frete próprio em `AGUARDANDO_DESIGNACAO`, `PRONTO_INICIO`, `EM_EXECUCAO` ou `INTERROMPIDO`
- **WHEN** o cliente abre Meus fretes e seleciona Acompanhar frete
- **THEN** o sistema apresenta situação, prestador e recursos disponíveis, dados contratados e registros daquele frete
- **AND** mantém o cancelamento pré-execução quando elegível e a consulta da conclusão pelo fluxo existente.

#### Scenario: Atualizar o acompanhamento sem trocar a aba

- **WHEN** passam 30 segundos com a página visível ou o cliente retorna à página
- **THEN** o sistema renova os dados sem empilhar consultas ou trocar a aba
- **AND** o frete que atingir estado final sai da listagem de ativos.

#### Scenario: Perder o acesso durante a consulta

- **WHEN** o servidor recusa a consulta por falta de sessão, autorização ou acesso ao frete
- **THEN** o sistema retira os dados protegidos apresentados anteriormente.

### Requirement: Registrar o início somente após designação válida

O sistema SHALL permitir ao motorista atualmente designado iniciar um frete em `PRONTO_INICIO` com motorista e veículo devidamente designados e elegíveis conforme RF009 e sem alteração de acordo pendente aplicável. A confirmação MUST mudar a situação para `EM_EXECUCAO` e acrescentar um evento `INICIO` com autor, data, horário e estados anterior e resultante.

#### Scenario: Motorista inicia o frete pronto

- **GIVEN** um frete em `PRONTO_INICIO` com designação válida e sem alteração de acordo pendente aplicável
- **WHEN** o motorista designado confirma o início
- **THEN** o estado anterior é `PRONTO_INICIO` e o resultante é `EM_EXECUCAO`
- **AND** o histórico registra `INICIO` vinculado ao frete e à conta desse motorista.

#### Scenario: Início sem recursos ou em estado incompatível

- **WHEN** há tentativa de início em `AGUARDANDO_DESIGNACAO`, com motorista ou veículo ausente ou inelegível, ou em qualquer estado diferente de `PRONTO_INICIO`
- **THEN** o sistema rejeita a operação e preserva estado, histórico e notificações.

### Requirement: Registrar ocorrência sem mudar o estado do frete

O sistema SHALL permitir ao prestador responsável ou ao motorista designado registrar uma ocorrência em `EM_EXECUCAO` ou `INTERROMPIDO`, exigindo descrição. A ação MUST acrescentar `OCORRENCIA` ao histórico e manter o estado vigente, com referência ao ciclo de execução ou à interrupção em aberto, conforme o estado.

#### Scenario: Registrar um atraso sem parar o serviço

- **GIVEN** um frete em `EM_EXECUCAO`
- **WHEN** um dos dois responsáveis autorizados confirma uma ocorrência com descrição válida
- **THEN** o estado anterior e o resultante são `EM_EXECUCAO`
- **AND** o histórico identifica tipo `OCORRENCIA`, descrição, data, horário e conta autora.

#### Scenario: Ocorrência sem descrição ou em estado inelegível

- **WHEN** o usuário confirma uma ocorrência sem descrição com conteúdo ou em um frete fora de `EM_EXECUCAO` e `INTERROMPIDO`
- **THEN** o sistema rejeita o registro e mantém a situação e os registros anteriores.

#### Scenario: Registrar ocorrência durante a interrupção vigente

- **GIVEN** um frete em `INTERROMPIDO` com interrupção verificável e designação vigente
- **WHEN** o prestador responsável ou motorista designado confirma ocorrência com descrição, data, horário e referência à interrupção em aberto
- **THEN** o sistema acrescenta um `OCORRENCIA` com autoria da sessão e recibo `INTERROMPIDO` → `INTERROMPIDO` vinculado à mesma interrupção
- **AND** preserva os recursos e o registro original, mantendo a interrupção aberta
- **AND** a ocorrência não gera retomada, encerramento ou conclusão.

#### Scenario: Ocorrência de uma interrupção anterior

- **GIVEN** um formulário aberto em uma interrupção que foi resolvida
- **WHEN** uma nova confirmação usa a referência antiga, inclusive se o frete já estiver interrompido novamente com a mesma designação
- **THEN** o sistema rejeita a confirmação, exige contexto vigente e preserva estado, histórico e avisos.

#### Scenario: Ocorrência concorre com o desfecho da interrupção

- **GIVEN** uma ocorrência e uma retomada ou encerramento concorrentes para a mesma interrupção
- **WHEN** as operações são processadas
- **THEN** se a ocorrência gravar primeiro, o desfecho ainda pode usar a mesma interrupção se cumprir suas demais condições
- **AND** se o desfecho gravar primeiro, a nova ocorrência com contexto antigo é recusada sem escrita.

#### Scenario: Reenvio de ocorrência em interrupção

- **GIVEN** uma ocorrência já registrada durante a interrupção e uma resposta perdida
- **WHEN** a mesma conta ainda autorizada reenvia a mesma confirmação, mesmo após o desfecho da interrupção
- **THEN** o sistema devolve evento, autoria e estados originais sem duplicar a ocorrência ou os avisos.

#### Scenario: Legado sem referência verificável

- **GIVEN** um frete legado em execução ou interrompido sem referência verificável exigida pelo comando
- **WHEN** uma conta autorizada consulta o frete ou tenta confirmar esse comando
- **THEN** o histórico existente permanece consultável, a ação dependente da referência fica indisponível e sua confirmação direta é recusada sem escrita.

### Requirement: Interromper a execução mediante justificativa

O sistema SHALL permitir ao prestador responsável ou ao motorista designado interromper um frete em `EM_EXECUCAO`, com justificativa obrigatória. A confirmação MUST mudar a situação para `INTERROMPIDO` e acrescentar `INTERRUPCAO` ao histórico sem concluir ou cancelar o frete.

#### Scenario: Confirmar a interrupção

- **GIVEN** um frete em `EM_EXECUCAO`
- **WHEN** um responsável autorizado confirma a interrupção com justificativa válida
- **THEN** o estado anterior é `EM_EXECUCAO` e o resultante é `INTERROMPIDO`
- **AND** o histórico registra `INTERRUPCAO`, motivo, conta autora, data e horário
- **AND** motorista e veículo continuam designados.

#### Scenario: Interrupção sem justificativa

- **WHEN** um autor autorizado tenta interromper em `EM_EXECUCAO` sem justificativa com conteúdo
- **THEN** o sistema rejeita a interrupção e preserva o estado e o histórico.

#### Scenario: Nova tentativa de interromper um frete já interrompido

- **GIVEN** um frete em `INTERROMPIDO`
- **WHEN** um autor autorizado confirma uma nova operação de interrupção, distinta da confirmação anterior
- **THEN** o sistema recusa a operação e preserva `INTERROMPIDO` e o histórico
- **AND** não produz efeito de integração.

### Requirement: Retomar um frete interrompido

O sistema SHALL permitir ao prestador responsável ou ao motorista designado retomar um frete em `INTERROMPIDO`, exigindo justificativa, recursos válidos conforme RF009, ausência de alteração de acordo pendente aplicável e confirmação de que é possível prosseguir. A confirmação MUST produzir `EM_EXECUCAO` e um evento `RETOMADA`, preservando a interrupção anterior.

#### Scenario: Confirmar a retomada da interrupção em aberto

- **GIVEN** um frete em `INTERROMPIDO` com motorista e veículo válidos e sem alteração de acordo pendente aplicável
- **WHEN** um responsável autorizado informa justificativa e confirma que é possível prosseguir
- **THEN** o estado anterior é `INTERROMPIDO` e o resultante é `EM_EXECUCAO`
- **AND** o histórico registra `RETOMADA` com conta autora, justificativa, data e horário, vinculada à interrupção em aberto
- **AND** conserva o registro original da interrupção.

#### Scenario: Retomada após substituição de recursos

- **GIVEN** novos recursos designados pelo RF009 durante a interrupção e o frete ainda em `INTERROMPIDO`
- **WHEN** o prestador responsável ou o novo motorista designado confirma a retomada com contexto atualizado e recursos válidos
- **THEN** o sistema passa para `EM_EXECUCAO` usando a designação vigente
- **AND** identifica o verdadeiro autor da retomada, preservando os autores dos eventos anteriores.

#### Scenario: Retomada sem condições de prosseguir

- **WHEN** falta justificativa ou confirmação explícita, os recursos são inválidos ou o frete já não está `INTERROMPIDO`
- **THEN** o sistema rejeita a retomada e preserva a situação atual, sem evento ou notificação novos.

### Requirement: Encerrar sem registrar conclusão

O sistema SHALL permitir ao prestador responsável ou ao motorista designado encerrar um frete em `INTERROMPIDO`, exigindo justificativa e confirmação de que o serviço não foi concluído. A confirmação MUST produzir `ENCERRADO_SEM_CONCLUSAO` e `ENCERRAMENTO_SEM_CONCLUSAO`, sem registrar entrega, conclusão ou cancelamento.

#### Scenario: Confirmar impossibilidade de retomar

- **GIVEN** um frete em `INTERROMPIDO`
- **WHEN** um responsável autorizado informa os dados obrigatórios e confirma que o frete não foi concluído
- **THEN** o estado anterior é `INTERROMPIDO` e o resultante é `ENCERRADO_SEM_CONCLUSAO`
- **AND** o histórico registra `ENCERRAMENTO_SEM_CONCLUSAO`, conta autora, justificativa, data e horário, vinculados à interrupção em aberto
- **AND** não preenche dados de conclusão ou recebimento da encomenda, não registra `CONCLUSAO` ou `CANCELAMENTO` e preserva valor e condições contratadas.

#### Scenario: Encerramento sem motivo ou confirmação

- **WHEN** falta justificativa com conteúdo, data, horário ou confirmação de que o frete não foi concluído
- **THEN** o sistema não encerra o frete e mantém `INTERROMPIDO`, sem acrescentar registros.

#### Scenario: Tentativa de encerrar diretamente uma execução ativa

- **WHEN** um responsável tenta encerrar sem conclusão um frete em `EM_EXECUCAO`
- **THEN** o sistema rejeita a operação e informa que é necessário registrar a interrupção antes do encerramento.

### Requirement: Preservar o histórico e a autoria de cada ação

O sistema MUST manter um histórico cronológico e imutável com identificador do evento e do frete, tipo, estados anterior e resultante, conta autora, data e horário e descrição ou justificativa exigida. A apresentação do papel histórico segue a decisão P1 no [design](../../design.md#open-questions). A identificação do autor MUST corresponder a quem confirmou, independentemente do prestador ou motorista atualmente responsável.

#### Scenario: Consultar uma sequência de ações de autores diferentes

- **WHEN** um usuário autorizado consulta início, ocorrência, interrupção, retomada e encerramento registrados por contas diferentes
- **THEN** o acompanhamento apresenta o autor e o horário de cada evento, e o recibo de confirmação preserva os estados da ação
- **AND** eventos anteriores não são reatribuídos a quem executou a última ação nem ao motorista atual.

#### Scenario: Registrar novo evento preservando os anteriores

- **WHEN** uma nova ação autorizada é confirmada
- **THEN** o sistema acrescenta um evento sem editar ou excluir ocorrências, interrupções ou justificativas anteriores
- **AND** uma retomada ou encerramento permite identificar a interrupção à qual se refere.

### Requirement: Validar os dados temporais e os textos obrigatórios

O sistema SHALL rejeitar textos obrigatórios vazios ou compostos somente por espaços, inclusive Unicode. A Correção 01 determina que o sistema MUST obter o horário UTC das novas operações do RF010 pelo relógio do servidor na confirmação bem-sucedida. A interface SHALL informar que o horário será registrado automaticamente. Horários civis legados MUST ser preservados e exibidos sem conversão, distintos da auditoria UTC conforme P03.

#### Scenario: Dados obrigatórios inválidos

- **WHEN** o usuário tenta confirmar uma ação com descrição ou justificativa obrigatória sem conteúdo
- **THEN** o sistema informa os campos a corrigir e não muda a situação nem acrescenta eventos ou notificações.

#### Scenario: Preencher os dados antes da confirmação

- **WHEN** o usuário abre ou preenche o formulário sem confirmar
- **THEN** o sistema preserva o estado e não grava evento.

#### Scenario: Confirmar com horário automático e recuperar o mesmo evento

- **GIVEN** uma ação autorizada e um contexto vigente
- **WHEN** a confirmação é aceita sem data ou horário enviados pelo navegador
- **THEN** o histórico exibe o instante UTC registrado pelo servidor
- **AND** o reenvio idempotente recupera o mesmo evento com o horário original, sem nova gravação nem notificação.

#### Scenario: Consultar horário informado e campos operacionais opcionais

- **WHEN** uma conta autorizada consulta uma ocorrência ou interrupção com local informado ou um encerramento de encomenda com situação informada
- **THEN** o acompanhamento exibe o respectivo campo opcional e, quando houver horário civil histórico, exibe-o separadamente da auditoria
- **AND** o local e a situação da encomenda ficam restritos à consulta operacional do RF010.

### Requirement: Confirmar o efeito da ação e permitir voltar sem registrar

A interface SHALL apresentar o frete, a ação selecionada, os campos exigidos e seu efeito sobre a situação antes da confirmação. O sistema MUST efetivar a ação somente após confirmação explícita. Voltar, cancelar o formulário ou sair antes de confirmar MUST preservar o estado e não criar evento ou notificação.

#### Scenario: Rever o efeito da interrupção

- **WHEN** o usuário escolhe interrupção no formulário de um frete em `EM_EXECUCAO`
- **THEN** a interface informa que a confirmação mudará a situação para `INTERROMPIDO`, preservará autor, motivo e recursos designados
- **AND** a simples seleção não grava a ocorrência nem interrompe o frete.

#### Scenario: Voltar sem registrar ocorrência ou interrupção

- **GIVEN** um formulário preenchido para ocorrência ou interrupção em `EM_EXECUCAO`
- **WHEN** o usuário aciona “Voltar sem registrar” ou sai sem confirmar
- **THEN** o frete permanece `EM_EXECUCAO` e nenhum evento ou notificação é criado por esse formulário.

#### Scenario: Voltar sem confirmar a retomada

- **GIVEN** um formulário de retomada preenchido e um frete em `INTERROMPIDO`
- **WHEN** o usuário aciona “Voltar ao acompanhamento” sem confirmar
- **THEN** o frete permanece `INTERROMPIDO` e a interrupção continua em aberto, sem novo evento ou notificação.

#### Scenario: Voltar e manter interrompido

- **GIVEN** um formulário de encerramento preenchido e um frete em `INTERROMPIDO`
- **WHEN** o usuário aciona “Voltar e manter interrompido” sem confirmar
- **THEN** o frete permanece `INTERROMPIDO`, sem evento de encerramento e sem notificação.

### Requirement: Registrar os fatos de execução nas confirmações aceitas

O RF010 SHALL gravar o evento e a situação resultante em uma única operação. Os eventos de interrupção, retomada e encerramento sem conclusão são os fatos para os quais as telas preveem aviso. O RF010 SHALL preservar a integração vigente com o RF013. Mudanças de política e de correlação dos avisos seguem P4 no [design](../../design.md#open-questions) e P10 da revisão atual.

#### Scenario: Interrupção registrada com sucesso

- **WHEN** um responsável autorizado confirma a interrupção
- **THEN** o RF010 grava o evento de interrupção com a autoria da sessão e o novo estado do frete
- **AND** a integração vigente é acionada somente para o novo evento confirmado.

#### Scenario: Falha ao persistir o fato de execução

- **WHEN** não é possível gravar a situação ou o evento
- **THEN** nenhuma das gravações da ação permanece e não há fato confirmado para integração.

### Requirement: Revalidar ações concorrentes e confirmações repetidas

O sistema MUST revalidar autorização, estado, designação e contexto do ciclo de execução ou da interrupção ao confirmar. Novas operações com contexto desatualizado MUST ser rejeitadas. O reenvio autorizado da mesma confirmação já processada SHALL recuperar seu resultado original sem duplicar o evento nem repetir efeitos de integração.

#### Scenario: Início disputa com cancelamento do RF011

- **WHEN** um início e um cancelamento concorrentes disputam um frete em `PRONTO_INICIO`
- **THEN** somente a primeira transição válida é aplicada após reavaliar o estado vigente
- **AND** `CANCELADO` impede o início e `EM_EXECUCAO` impede o cancelamento, sem retorno a estado pré-execução.

#### Scenario: Retomada disputa com encerramento

- **WHEN** retomada e encerramento disputam a mesma interrupção em aberto
- **THEN** somente uma transição baseada nessa interrupção é aplicada e a outra confirmação recebe conflito
- **AND** o sistema preserva a ação vencedora e seu autor.

#### Scenario: Interrupção foi substituída por outro ciclo

- **GIVEN** um formulário referente a uma interrupção já retomada e uma nova interrupção posterior
- **WHEN** o usuário confirma o formulário antigo mesmo encontrando novamente o estado `INTERROMPIDO`
- **THEN** o sistema rejeita o contexto antigo e exige atualização, sem aplicar a ação à nova interrupção.

#### Scenario: Formulário de ocorrência ou interrupção de um ciclo anterior

- **GIVEN** um formulário de ocorrência ou interrupção aberto em `EM_EXECUCAO`
- **AND** enquanto o formulário estava aberto o frete foi interrompido e retomado com a mesma designação
- **WHEN** o usuário confirma uma nova operação pelo formulário antigo
- **THEN** o sistema pede atualização, mesmo com o frete novamente em `EM_EXECUCAO`
- **AND** preserva o estado e o histórico atuais, sem efeito de integração.

#### Scenario: Reenvio autorizado da mesma confirmação após perda da resposta

- **GIVEN** uma confirmação já processada cuja resposta se perdeu, por exemplo após uma queda de conexão
- **WHEN** a mesma conta, ainda autorizada para aquele frete, reenvia a mesma confirmação com a mesma identidade de operação e conteúdo
- **THEN** o sistema devolve o resultado original mesmo que a situação já tenha mudado, inclusive se a primeira interrupção já deixou o frete em `INTERROMPIDO`
- **AND** não cria outro evento, não altera o estado vigente nem repete efeitos de integração.

### Requirement: Respeitar os limites do ciclo de vida do frete

O sistema SHALL preservar os sete estados oficiais do frete: `AGUARDANDO_DESIGNACAO`, `PRONTO_INICIO`, `EM_EXECUCAO`, `INTERROMPIDO`, `CONCLUIDO`, `CANCELADO` e `ENCERRADO_SEM_CONCLUSAO`. O sistema MUST impedir comandos RF010 em `CANCELADO`, `CONCLUIDO` e `ENCERRADO_SEM_CONCLUSAO`. Interrupção e encerramento sem conclusão MUST preservar a distinção em relação ao cancelamento pré-execução do RF011 e à conclusão efetiva do RF012, sem alterar automaticamente valores ou condições financeiras.

#### Scenario: Tentar alterar um frete terminal

- **WHEN** um usuário tenta iniciar, registrar ocorrência, interromper, retomar ou encerrar um frete em estado terminal
- **THEN** o sistema rejeita o novo comando e conserva situação, histórico e notificações anteriores.

#### Scenario: Tentar cancelar um frete interrompido

- **WHEN** o usuário solicita cancelamento pré-execução para um frete em `INTERROMPIDO`
- **THEN** o cancelamento é impedido conforme RF011
- **AND** o frete permanece interrompido e o RF010 oferece apenas as ações elegíveis de ocorrência, retomada e encerramento sem conclusão, conforme as permissões e validações aplicáveis.

### Requirement: Bloquear início e retomada por alteração de acordo pendente aplicável

O GET SHALL sinalizar a pendência aplicável e omitir início e retomada das ações elegíveis. O POST MUST revalidar a pendência sob o bloqueio compartilhado com RF009 e RF011 para cada nova confirmação. A pendência não cria estado de frete.

#### Scenario: Aplicabilidade por frete, estado e revisão

- **GIVEN** um frete em `PRONTO_INICIO` ou `INTERROMPIDO`
- **WHEN** o RF010 verifica a existência de uma alteração de acordo aplicável
- **THEN** apenas acordos do frete em `PENDENTE` com revisão de origem igual à revisão vigente da designação bloqueiam
- **AND** acordos aceitos, rejeitados ou a ausência de acordo aplicável não acrescentam impedimento.

#### Scenario: Consultar e tentar confirmar durante pendência

- **GIVEN** um frete em `PRONTO_INICIO` ou `INTERROMPIDO` com alteração de acordo pendente aplicável
- **WHEN** um autor autorizado consulta o acompanhamento ou tenta um novo início ou retomada pela API
- **THEN** a consulta não oferece a ação bloqueada e a API recusa sua confirmação
- **AND** estado, histórico, recibos e notificações permanecem intactos.

#### Scenario: Recursos propostos inelegíveis

- **GIVEN** um acordo pendente aplicável com recursos propostos inelegíveis
- **WHEN** uma conta autorizada tenta iniciar ou retomar
- **THEN** o bloqueio permanece enquanto o acordo estiver pendente e aplicável
- **AND** a ocorrência e o encerramento sem conclusão continuam sujeitos às suas condições próprias.

#### Scenario: Acordo pendente de uma revisão anterior

- **GIVEN** uma pendência do frete com revisão de origem diferente da revisão atual
- **WHEN** um autor autorizado consulta ou confirma uma ação com a revisão vigente
- **THEN** a pendência obsoleta não acrescenta impedimento, e as demais condições permanecem obrigatórias.

#### Scenario: Acordo criado após abrir a tela

- **GIVEN** uma ação elegível no momento da consulta
- **WHEN** o RF009 confirma uma pendência aplicável antes de o RF010 obter o bloqueio do frete
- **THEN** a nova confirmação é recusada após revalidação transacional, mesmo com estado e revisão iguais aos da consulta.

#### Scenario: Acordo resolvido e revisão vigente

- **GIVEN** que a pendência aplicável foi resolvida pelo RF009
- **WHEN** o autor consulta ou confirma uma nova ação
- **THEN** a elegibilidade é reavaliada com recursos, vínculo, estado e contexto vigentes
- **AND** uma confirmação com revisão antiga é rejeitada quando a resolução mudou a revisão da designação.

#### Scenario: Reenvio autorizado diante de pendência posterior

- **GIVEN** um início ou uma retomada já registrados e uma pendência aplicável posterior
- **WHEN** a mesma conta ainda autorizada reenvia a chave e o conteúdo originais
- **THEN** o sistema devolve o recibo original sem nova transição, evento ou aviso.

### Requirement: Apresentar linha do tempo operacional e horários de auditoria

A linha do tempo SHALL exibir tipo, conta autora e horários disponíveis. A auditoria MUST aparecer em UTC e o horário civil informado, sem conversão. A linha do tempo SHALL ordenar eventos pelo identificador decrescente, preservar registros por acréscimo e respeitar as permissões atuais. A apresentação MUST ser semântica, navegável por teclado e responsiva.

#### Scenario: Início com horário de auditoria e ocorrência com horário civil

- **GIVEN** um início registrado pelo servidor e uma ocorrência legada com horário civil informado
- **WHEN** uma conta autorizada abre a linha do tempo
- **THEN** o início exibe seu horário de auditoria e a ocorrência distingue horário civil de registro quando ambos estão disponíveis
- **AND** um horário legado indisponível não é preenchido por inferência.

#### Scenario: Ordem de registro com horário informado fora da sequência

- **GIVEN** dois eventos registrados em sequência e um horário civil informado fora dessa ordem
- **WHEN** a linha do tempo é consultada novamente
- **THEN** os mesmos IDs aparecem em ordem decrescente de registro, com tipo, autor e horários preservados.

#### Scenario: Linha do tempo em tela estreita

- **GIVEN** uma conta autorizada em tela estreita navegando pelo teclado
- **WHEN** ela consulta a linha do tempo
- **THEN** os registros continuam legíveis, em sequência semântica, e os controles de navegação ficam acessíveis
- **AND** nenhum dado operacional privado é acrescentado à projeção geral ou exposto a terceiros.

### Requirement: Preservar os pontos de entrada e os contratos entre requisitos

O RF010 MUST manter o portal do motorista, o histórico do prestador e o acesso direto autorizado como pontos de entrada com o identificador real do frete. O percurso do autônomo SHALL usar a conta e a habilitação profissional reais do ambiente de teste e a designação fornecida pelo RF009. O RF010 SHALL preservar a designação do RF009, o cancelamento pré-execução do RF011, a conclusão efetiva do RF012, a integração vigente com RF013 e a projeção geral do RF014.

#### Scenario: Abrir pelo portal do motorista ou histórico do prestador

- **GIVEN** um frete elegível no portal do motorista designado ou no histórico de seu prestador responsável
- **WHEN** o usuário segue o atalho ou abre a rota direta correspondente
- **THEN** o acompanhamento abre o mesmo frete pelo ID real e aplica a autorização vigente a cada consulta e confirmação.

#### Scenario: Autônomo habilitado percorre o fluxo normal

- **GIVEN** um autônomo cadastrado e habilitado pelo fluxo profissional em ambiente de teste e um frete contratado
- **WHEN** designa veículo elegível pelo RF009, acessa o acompanhamento, inicia como motorista próprio e executa ações RF010 em estados elegíveis
- **THEN** a designação corresponde ao titular e a autoria dos eventos corresponde à conta que confirmou
- **AND** cancelamento, conclusão, avisos e histórico geral mantêm os contratos vigentes dos requisitos responsáveis.
