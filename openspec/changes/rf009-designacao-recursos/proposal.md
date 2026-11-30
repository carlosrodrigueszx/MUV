# RF009 — Designação de motoristas e veículos

## Why

Depois da contratação, o MUV precisa vincular ao frete os recursos que efetivamente executarão o serviço. A US-011, a RN011, a RN012 e a RN013 exigem que essa designação seja autorizada, compatível, rastreável e concluída antes do início da execução.

## What Changes

- Disponibilizar ao prestador responsável o contexto do frete contratado e os motoristas e veículos elegíveis para a designação.
- Validar no servidor propriedade, vínculo, verificação, atividade, modalidade e capacidade dos recursos selecionados.
- Registrar a designação de forma transacional, atualizar o frete para pronto para início e manter o evento correspondente no histórico.
- Permitir substituições que preservem as condições contratadas, com justificativa, histórico e notificação ao cliente.
- Impedir a aplicação imediata de substituições que alterem as condições; elas dependem de novo acordo com o cliente.
- Identificar o próprio prestador autônomo como motorista da execução e alinhar seu vínculo técnico ao modelo de motoristas.
- Permitir ao cliente consultar o motorista e o veículo atualmente designados para seu frete.
- Bloquear o início da execução enquanto a designação válida não estiver completa.
- Cobrir as regras com testes unitários, de API, de integração com PostgreSQL e de sistema no navegador.
- Concluir a integração do prestador autônomo como motorista da própria execução, aproveitando a conta, a habilitação cifrada e a autorização entregues pelo RF002, sem criar uma segunda conta.
- Validar o fluxo completo com os fretes reais produzidos pelo RF008 e com o bloqueio de início e a interrupção implementados pelo RF010.

## Capabilities

### New Capabilities

- `designacao-motoristas-veiculos`: cobre a consulta de recursos elegíveis, designação inicial, substituição, auditoria, notificação e consulta da designação de um frete contratado.

### Modified Capabilities

Nenhuma. A apresentação de propostas continua terminando antes da contratação; o RF009 consome o frete que será produzido pelo RF008.

## Impact

A mudança envolve o portal React do prestador, consulta da designação pelo cliente, endpoints Spring Boot, persistência PostgreSQL e histórico/notificações. Reutiliza a sessão atual, os motoristas vinculados do RF003, os veículos do RF004, o cadastro e as autorizações do RF002, os fretes criados pelo RF008 e os estados de execução consumidos pelo RF010.

O núcleo organizacional já está implementado. O RF002 também foi concluído, mas preservou `prestador_autonomo` como perfil da conta e não criou automaticamente uma linha em `motorista` nem o vínculo necessário às FKs de `frete`. A parte restante do RF009 materializará essa identidade usando as estruturas definitivas existentes, de forma transacional e idempotente, inclusive para contas autônomas legadas.

A conclusão não presumirá capacidade volumétrica, categoria veicular, agenda ou novos tipos de prestador que ainda não existam no modelo. Alterações nos fluxos compartilhados de cadastro/autorização serão mínimas, reutilizarão a transação existente e permanecerão cobertas por regressão do RF002; qualquer necessidade real de esquema será aditiva e confirmada contra as migrations já aplicadas.
