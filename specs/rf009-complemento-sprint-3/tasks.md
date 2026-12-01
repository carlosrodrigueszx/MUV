# RF009 — Tarefas do complemento da sprint 3

Recorte das seções 9 e 10 do checklist existente. Marcações históricas, sem reexecução nesta reorganização.

## 9. Etapa 2 — Identidade e designação do autônomo

- [x] 9.1 Registrar e validar a decisão definitiva `motorista.usuario_id = prestador_autonomo.id`, com vínculo próprio `VERIFICADO`; verificar a relação contra as FKs de `frete`, as restrições de `motorista` e o contrato já entregue pelo RF002.
- [x] 9.2 Provar em PostgreSQL limpo e atualizado se o esquema e as sequências atuais suportam a identidade própria; criar migration aditiva somente se a prova encontrar uma lacuna, sem renumerar V1–V11 nem alterar dados aplicados silenciosamente.
- [x] 9.3 Implementar um resolvedor transacional de motorista autônomo e chamá-lo nos cadastros de autônomo do RF001 e na complementação de perfil do RF002; verificar que conta, prestador, motorista e vínculo são confirmados juntos ou sofrem rollback juntos.
- [x] 9.4 Materializar autônomos legados sob bloqueio da conta, de forma idempotente e sem dados decifrados em logs; verificar em integração e concorrência que duas chamadas produzem um único motorista por `usuario_id` e um único vínculo próprio.
- [x] 9.5 Substituir a rejeição temporária do RF009 pela resolução server-side do próprio motorista; verificar que organizações, estados, histórico, concorrência e contratos HTTP existentes permanecem inalterados.
- [x] 9.6 Adaptar designação e substituição direta do autônomo para receber somente o veículo e a revisão; verificar em unitário, MockMvc e PostgreSQL que tentativa de forçar outro motorista é recusada e que o frete válido referencia o titular e o veículo elegível.
- [x] 9.7 Cobrir a proposta de outro profissional somente por novo acordo e vínculo previamente verificado; verificar que não há alteração antes do aceite, que profissional sem vínculo é recusado e que o aceite válido produz `SUBSTITUICAO_COM_ACORDO` e notificações consistentes.
- [x] 9.8 Executar o fluxo Selenium do autônomo contra Vite, API e PostgreSQL reais, cobrindo conta nova e legada, designação somente com veículo, bloqueio sem veículo e atualização visual após a confirmação.

## 10. Integrações finais e encerramento

- [x] 10.1 Executar com o RF008 integrado o fluxo proposta aceita → frete aguardando designação → designação válida para organização e autônomo; verificar que o contrato não exige fixture nem ajuste manual de dados.
- [x] 10.2 Executar com o RF010 integrado os cenários em que o início falha sem recursos, funciona em `PRONTO_INICIO` para o responsável autorizado e exige interrupção antes de substituir durante execução.
- [x] 10.3 Revisar o diff completo, confirmar que somente arquivos necessários e autorizados foram alterados e anexar ao relatório endpoints, migrações, testes, limitações e pendências visuais.
- [x] 10.4 Confirmar que a regressão do RF002 e os testes integrados RF008/RF010 estão aprovados antes de declarar o RF009 completo; verificar que nenhuma tarefa obrigatória permanece desmarcada.

