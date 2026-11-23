# Validação do RF002 — Cadastro e Autorização de Prestadores

## Resultado

O RF002 foi validado nos níveis unitário, integração HTTP/persistência e sistema.
O fluxo de sistema foi exercitado em navegador real contra frontend Vite, backend
Spring Boot e PostgreSQL de teste, sem dados estáticos no frontend.

## Testes executados

- **Backend unitário:** 5 testes aprovados, cobrindo modalidades independentes,
  normalização de regiões, reenvio, auditoria, conflito concorrente e autoridade
  administrativa persistida.
- **Backend de integração:** 7 testes aprovados, cobrindo migration e persistência,
  sessão/CSRF/401/403, autônomo, empresa, rollback transacional, concorrência e os
  consumidores RF005/RF007.
- **Sistema:** 1 teste Selenium aprovado com solicitação das duas modalidades,
  aprovação e rejeição independentes, justificativas, consulta pelo prestador e
  viewport móvel de 390 px sem rolagem horizontal.
- **Frontend:** `npm run build` aprovado.
- **Qualidade do diff:** `git diff --check` aprovado.

## Rastreabilidade dos critérios de aceitação

| Critério | Evidência principal | Resultado |
|---|---|---|
| CA01 | `ProviderAuthorizationControllerIntegrationTest.convertsCurrentClientIntoProviderWithoutCreatingAnotherAccount` | Aprovado |
| CA02 | testes de serviço e sistema criam PESSOA e ENCOMENDA como PENDENTE | Aprovado |
| CA03 | `ProviderAuthorizationSystemTest` exibe estados e decisões independentes | Aprovado |
| CA04 | `ProviderAuthorizationIntegrationTest.filtersAndDecidesOneModalityWithPersistentAudit` | Aprovado |
| CA05 | testes de serviço, integração e sistema verificam decisão, autoria, data e justificativa | Aprovado |
| CA06 | validação de decisão exige justificativa e preserva solicitação inválida | Aprovado |
| CA07 | `ProviderAuthorizationControllerIntegrationTest.protectsAccountAndAdministrativeDecisionWithSessionRoleAndCsrf` | Aprovado |
| CA08 | APIs de conta derivam o titular exclusivamente da sessão autenticada | Aprovado |
| CA09 | `ProviderAuthorizationConsumersIntegrationTest.approvalImmediatelyControlsProviderDisclosureAndProposalAccess` | Aprovado |
| CA10 | o mesmo teste confirma divulgação somente na modalidade aprovada | Aprovado |
| CA11 | `ProviderAuthorizationConcurrencyIntegrationTest.acceptsExactlyOneOfTwoConcurrentDecisions` | Aprovado |
| CA12 | controles nativos rotulados e teste Selenium desktop/móvel sem perda funcional | Aprovado |

## Limitações externas observadas

- A execução global de `./mvnw test` já apresentava, no baseline anterior ao RF002,
  111 erros em 215 testes por configurações de ambiente ausentes (JDBC, serviços E2E
  e credenciais). A suíte específica do RF002 foi executada com PostgreSQL isolado e
  passou integralmente.
- O lint global do frontend ainda acusa duas ocorrências preexistentes de
  `react-refresh/only-export-components` em
  `frontend/src/features/driver-linking/index.tsx`. Os arquivos do RF002 não geram
  erro de lint.

## Comandos de reexecução

```bash
cd frontend
npm run build
```

Para os testes de integração, configure `SPRING_DATASOURCE_URL`,
`SPRING_DATASOURCE_USERNAME` e `SPRING_DATASOURCE_PASSWORD` apontando para um banco
PostgreSQL exclusivo de teste. Em seguida, no diretório `backend`, execute:

```bash
./mvnw test -Dtest='AuthSecurityConfigTest,ProviderAuthorizationServiceTest,ProviderAuthorizationIntegrationTest,ProviderAuthorizationControllerIntegrationTest,ProviderAuthorizationRollbackIntegrationTest,ProviderAuthorizationConcurrencyIntegrationTest,ProviderAuthorizationConsumersIntegrationTest'
```

O teste de sistema também requer backend em `localhost:8080`, frontend em
`localhost:5173` e Chrome/Chromedriver disponíveis:

```bash
./mvnw test -Dtest=ProviderAuthorizationSystemTest
```
