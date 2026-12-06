# RF010 — Acompanhamento da execução e registro de ocorrências

Sprint 2 · Gustavo e Walison · referência `838f8d4`

## Why

O RF010 e a US-012 exigem acompanhamento autorizado e registro das ações de execução. A RN015 distingue retomada de encerramento sem conclusão. Na revisão de referência, o RF010 já tem consulta operacional, cinco comandos, eventos de auditoria, recibos idempotentes e integração com notificações. O domínio e o recibo ainda restringem ocorrências a `EM_EXECUCAO`. A elegibilidade de início e retomada ainda não verifica acordos pendentes do RF009. A lista operacional omite o horário de auditoria retornado pela API, deixando eventos como o início sem horário visível.

A revisão aprovada especifica essas mudanças, melhora a leitura da linha do tempo e atualiza os contratos documentados. O código de referência continua sendo a base da futura implementação. [Delta da capacidade](specs/acompanhamento-execucao-ocorrencias/spec.md) · [Design técnico](design.md#revisão-aprovada-p01-a-p06)

## What Changes

- Permitir ocorrência em `EM_EXECUCAO` e `INTERROMPIDO`, mantendo o estado. Durante a interrupção, vincular a ocorrência à interrupção vigente e preservar sua abertura e os recursos.
- Bloquear início e retomada enquanto houver alteração de acordo pendente aplicável, conforme contrato do RF009. Preservar os sete estados oficiais.
- Distinguir horário civil informado do instante de auditoria e apresentar o histórico operacional por acréscimo em linha do tempo responsiva, acessível e com ordenação estável.
- Preservar a matriz de permissões. O início exige motorista vigente. As outras ações do RF010 aceitam o prestador responsável ou o motorista vigente. Manter sessão, CSRF, privacidade, transações, revalidação de contexto e idempotência.
- Preservar os acessos do motorista pelo portal e do prestador pelo histórico, além dos acessos diretos autorizados com ID real. Registrar que o RF009 já resolve o motorista próprio do autônomo elegível. Verificar o percurso desde cadastro e habilitação profissional até o RF010 em etapa autorizada.

## Capabilities

### New Capabilities

- `acompanhamento-execucao-ocorrencias`: capacidade ainda descrita como adição no delta OpenSpec desta mudança. A revisão mantém sua consulta, início, ocorrência, interrupção, retomada e encerramento sem conclusão, com as extensões aprovadas.

### Modified Capabilities

A extensão do RF010 permanece no delta da capacidade acima. Os contratos consumidos de RF001, RF008, RF009, RF011, RF012, RF013 e RF014 permanecem sob os respectivos requisitos. A pendência de acordo do RF009 passa a ser consultada para elegibilidade do RF010 após alinhamento do contrato.

## Impact

| Integração | Implementação em `838f8d4` e fronteira da revisão |
| --- | --- |
| RF001, RF002 e RF003 | Sessão e identidade de RF001, perfil profissional habilitado e vínculo com o motorista. Preservar integridade da autoria e verificar o percurso do autônomo com dados controlados. |
| RF008 e RF009 | Contratação fornece o frete. Designação fornece recursos e revisão. RF009 já resolve o motorista próprio quando elegível. Alinhar leitura da pendência aplicável e manter a mesma fronteira de concorrência. |
| RF011 e RF012 | Preservar cancelamento pré-execução e conclusão efetiva. O encerramento RF010 conserva a distinção desses comandos e dos respectivos eventos e dados de entrega. |
| RF013 | O RF010 já emite avisos nas cinco ações para cliente e prestador responsável, conforme o caminho vigente. Reenvio recupera o recibo antes de emitir avisos. Mudanças de política e vínculo com evento dependem de alinhamento posterior. |
| RF014 | A leitura geral já consome os eventos compartilhados e o histórico do prestador contém atalho operacional. Preservar a projeção atual. O Incremento D confirmou em teste isolado a exposição de eventos operacionais a um proponente não contratado no RF014. O tratamento cabe ao RF014 e o encaminhamento foi entregue ao solicitante para repasse. |

A futura implementação afeta regras, serviços, DTOs, repositório JDBC, recibos PostgreSQL/Flyway, formulários e linha do tempo React e os testes correspondentes. A evolução de esquema será aditiva, com preservação de recibos, dados históricos e chaves. A aprovação atual cobre os documentos. A implementação requer nova autorização. [Plano de tarefas](tasks.md#revisão-aprovada-p01-a-p06)

## Decisões humanas desta revisão

Os IDs com zero à esquerda pertencem a esta rodada. Os registros anteriores P1 a P7 continuam no [design](design.md#open-questions).

| ID | Situação | Registro |
| --- | --- | --- |
| P01 · DEC-026.2 | Aprovada | Ocorrência em interrupção preserva `INTERROMPIDO` e a interrupção vigente. |
| P02 · DEC-024.3 | Aprovada | Bloquear início e retomada por alteração de acordo pendente aplicável, segundo o RF009. |
| P03 · DEC-030.1 | Aprovada | Exibir auditoria e horário civil informado com semânticas distintas. |
| P04 · DEC-032.2 | Aprovada | Melhorar a linha do tempo operacional. |
| P05 · DEC-025.2 | Aprovada | Preservar permissões por frete e vínculo vigente. O papel histórico continua pendente no P1 anterior. |
| P06 | Aprovada | Atualizar contratos, pontos de entrada e situação do autônomo. |
| P07 | Pendente | Categorias dependem de catálogo aprovado. |
| P08 | Pendente | Proibição de substituir o profissional autônomo depende de RF009. |
| P09 | Fora do escopo | Mecanismos de reserva, ocupação ou liberação de recursos. |
| P10 | Pendente | Mudanças de política de avisos e projeção geral dependem de RF013/RF014. |
| P11 | Fora do escopo | Unificação das páginas de detalhes de frete. |

Também estão fora do escopo GPS em tempo real, alterações financeiras, refatorações alheias ao RF010 e implementação de funcionalidades de outros requisitos.

## Aprovação da integração RF009 e RF010

Em 5 de dezembro de 2026, o solicitante comunicou a aprovação humana do contrato e autorizou o Incremento C. O comunicado não identifica nominalmente o responsável que aprovou nem informa a data original do aceite. O registro data a comunicação nesta rodada.

Em `PRONTO_INICIO` e `INTERROMPIDO`, um acordo do frete em `PENDENTE` com revisão de origem igual à revisão vigente da designação bloqueia início e retomada, mesmo com recursos propostos inelegíveis. Acordos obsoletos, aceitos ou rejeitados, assim como a ausência de acordo aplicável, deixam a confirmação sujeita às demais condições operacionais. O RF010 reutiliza uma consulta de leitura do RF009.

## Rastreabilidade da revisão

| Decisão | Requisito e cenário de referência | Seção do design | Tarefas |
| --- | --- | --- | --- |
| P01 | Registrar ocorrência sem mudar o estado do frete. Cenários de interrupção vigente, concorrência, reenvio e legado. | Domínio, API e componentes. Recibo e evolução incremental. | R2, R3, R5 a R10 |
| P02 | Bloquear início e retomada por alteração de acordo pendente aplicável. Cenários de consulta, API, corrida, resolução e reenvio. | Pendência de acordo e fronteira transacional. | R1, R4 a R10 |
| P03 | Apresentar linha do tempo operacional e horários de auditoria. Cenário de início com horário de auditoria. | Interface, horários e pontos de entrada. | R6, R9, R10 |
| P04 | Apresentar linha do tempo operacional e horários de auditoria. Cenários de ordem de registro e tela estreita. | Interface, horários e pontos de entrada. | R6, R9, R10 |
| P05 | Autorizar as ações pelo vínculo atual com o frete. Cenários de autor autorizado, colega, substituído e tentativa de falsificação. | Domínio, API e componentes. | R2, R5, R7 a R10 |
| P06 | Preservar os pontos de entrada e os contratos entre requisitos. Cenários de atalhos, rota direta e autônomo habilitado. | Interface, horários e pontos de entrada. Integrações, riscos e reversão. | R1, R5, R6, R8 a R10 |


## Correção 01 — Horários operacionais

A decisão aprovada durante os testes manuais retira o preenchimento de data e hora das novas confirmações do RF010. O horário de auditoria em UTC passa a ser o único horário desses novos registros. A distinção prevista em P03 permanece para registros legados. A adoção na conclusão do RF012 depende da autorização do responsável.
