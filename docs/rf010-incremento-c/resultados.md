# Resultados verificados na consolidação

## Rodada do Incremento C

| Grupo | Suítes e cobertura | Resultado observado |
| --- | --- | --- |
| Java · domínio | `RegrasExecucaoTest` (7), matriz de estado, vínculo, contexto, campos e pendências. | 7 aprovados |
| Java · RF009 | `DesignacaoServiceTest` (6) e `CompatibilidadeDesignacaoServiceTest` (7), designação e compatibilidade. | 13 aprovados |
| Java · RF010 e transições integradas | `TransicaoFreteIntegrationTest` (60), sessão/CSRF, ações, acordos, disputas PostgreSQL, cancelamento, conclusão, recibos e rollback. `ExecucaoFreteIntegrationTest` (7), consulta, autorização, recursos e legado. `ReciboOcorrenciaMigrationTest` (1), atualização de base com recibo histórico. | 68 aprovados |
| Java · RF013/RF014 | `NotificacaoApiIntegrationTest` (2) e `FreightHistoryApiIntegrationTest` (5), contratos exercitados pelas suítes existentes. A investigação externa isolada de D continua registrada à parte. | 7 aprovados |
| Selenium · grupo inicial com resultado confirmado por classe | Início (1), encerramento (3), portal (3), conclusão (2). | 9 aprovados |
| Selenium · rodada isolada | Percurso (5), cancelamento (3) e acordo pendente (1, com dois percursos no navegador). | 9 aprovados |
| Node · frontend | Estado da designação (2), erros de motorista (3), identificadores (4), máscara (2), seletor regional (1), acessibilidade de planejamento (6), planejamento (12), busca de veículo (5). A cobertura específica da interface do RF010 vem do Selenium. | 35 aprovados |

O resultado escalar Maven foi **95 aprovados, zero falhas, erros ou ignorados**, confirmado em `maven-final.log`. Os **18 casos Selenium são distintos**. O resumo conta somente os cinco casos aprovados de Percurso da reexecução e exclui da contagem a repetição de Acordo após a correção visual. As quatro classes do grupo inicial tiveram sucesso individual embora a primeira execução conjunta tenha registrado falha de infraestrutura em Percurso. As fontes conferidas foram `selenium.log`, `selenium-final.log` e `selenium-visual.log`.

## Reexecuções, instabilidade e avisos

- No Incremento C, a seleção Java foi reexecutada após correções na preparação de dados e no tratamento do rollback esperado pelo teste. A suíte final passou. Uma aba Chromium caiu na primeira execução de Percurso e a reexecução isolada da classe passou. O caso de Acordo também passou após a correção visual final.
- No Incremento D, a criação da sessão Chromium falhou inicialmente por acesso às bibliotecas. Após a correção do ambiente, foram registrados 17 casos Selenium aprovados em D. Os testes RF013/RF014 com erro inicial de configuração foram reexecutados com configuração isolada. Os totais de A, B, auditoria e D estão no checkpoint e contêm suítes repetidas.
- O Selenium avisou sobre correspondência CDP do Chromium 131. A execução Java registrou aviso de carregamento dinâmico do agente Mockito/Byte Buddy. O Vite emitiu aviso de chunk acima de 500 kB.

## Reexecução da consolidação

| Comando | Resultado |
| --- | --- |
| `npm --prefix frontend run build` | Sucesso com aviso de tamanho de chunk. |
| `./node_modules/.bin/eslint src/features/execucao/{AcompanhamentoExecucaoPage.tsx,FormularioExecucao.tsx,TransicaoFormulario.tsx,api.ts}` em `frontend` | Sucesso, sem diagnósticos. |
| `node --test --test-isolation=none frontend/test/*.test.mjs` | 35 passaram, zero falhas, cancelados ou ignorados. É repetição da mesma seleção. |
| `openspec validate rf010-acompanhamento-execucao-ocorrencias --strict` e `git diff --check` | Sucesso. |

Maven e Selenium foram auditados pelos logs reais de C. Esta etapa documental repetiu as verificações acima. As lacunas por cláusula estão na [matriz final](matriz-rastreabilidade.md). Permanece pendente o aceite integrado do acesso pelo histórico RF014. No percurso do autônomo as APIs oficiais executaram cadastro e habilitações, com cliente e administrador de fixture. Faltam evidências de uma jornada iniciada pelos formulários de cadastro e habilitação. A matriz de sistema de C usa início em Pessoas e retomada em Encomendas pelo motorista designado, com cobertura adicional de vínculo no backend. O cruzamento completo de ações, perfis e modalidades no navegador não foi executado.
