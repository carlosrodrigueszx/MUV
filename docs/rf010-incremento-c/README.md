# Evidências do Incremento C

O [arquivo de capturas](capturas.zip) contém a matriz CSV, 30 capturas finais de página inteira, 10 capturas anteriores aos ajustes dos formulários e oito pranchas de comparação. Inclui início em Pessoas e retomada em Encomendas pelo motorista designado, com e sem pendência e após recusa de formulário aberto antes do acordo.

As capturas foram produzidas pelo teste Selenium da aplicação oficial com dados fictícios. O teste verificou as larguras de 320, 390, 768, 1024 e 1360 px e a ausência de estouro horizontal no documento. A inspeção visual abriu as pranchas de página inteira e originais selecionados para conferir o aviso, os controles e o conteúdo abaixo da dobra. A navegação compartilhada apresenta corte parcial de item em tela estreita, registrado à parte do RF010.

A comparação usou os JPEGs aprovados, os recortes versionados do Figma e as referências visuais do protótipo preservadas na auditoria anterior. A sessão ao vivo do Figma estava indisponível. Nos formulários recusados, o atalho de atualização passou a ficar junto da mensagem e o painel deixou de anunciar o efeito de uma confirmação indisponível.

Os resultados da execução e a matriz de aceite estão no [relatório de implementação](../../openspec/changes/rf010-acompanhamento-execucao-ocorrencias/implementation-report.md#incremento-c--bloqueio-por-acordo-pendente).

## Consolidação acadêmica

1. A implementação original já incluía a consulta operacional e os cinco comandos. O [relatório](../../openspec/changes/rf010-acompanhamento-execucao-ocorrencias/implementation-report.md) separa as bases originais da revisão posterior.
2. A [proposta](../../openspec/changes/rf010-acompanhamento-execucao-ocorrencias/proposal.md) documenta as divergências, as decisões humanas P01–P11 e a aprovação posterior do contrato RF009. A sequência das interações consta em [prompts.md](../../openspec/changes/rf010-acompanhamento-execucao-ocorrencias/prompts.md).
3. A [especificação](../../openspec/changes/rf010-acompanhamento-execucao-ocorrencias/specs/acompanhamento-execucao-ocorrencias/spec.md), o [design](../../openspec/changes/rf010-acompanhamento-execucao-ocorrencias/design.md) e as [tarefas](../../openspec/changes/rf010-acompanhamento-execucao-ocorrencias/tasks.md) ligam requisitos, arquitetura e incrementos. A [matriz final](matriz-rastreabilidade.md) registra a evidência e a situação dos 58 cenários.
4. O [checkpoint A/B/D](../rf010-checkpoint/README.md) preserva capturas de linha do tempo e ocorrência em 320, 390 e 1360 px, as 40 capturas de D nas cinco larguras, suas pranchas e matrizes. A [auditoria A/B completa](auditoria-ab.zip) conserva a matriz original e 110 pares antes/depois em 320, 390, 768, 1024 e 1360 px. A matriz distingue pranchas e originais abertos, e documenta as correções em estados de consulta, alinhamento e ações de formulário.
5. As evidências de C estão no [pacote de capturas](capturas.zip) e no [resumo de execução](resultados.md). Foram feitas com dados fictícios. Os três ZIPs foram verificados por CRC, e todos os caminhos da matriz da auditoria A/B constam no arquivo. As evidências detalhadas do RF014 permanecem em área local ignorada. Os pacotes acadêmicos não contêm os logs brutos nem os arquivos de reprodução do RF014.

Os JPEGs aprovados estão nos [artefatos de referência](../../openspec/changes/rf010-acompanhamento-execucao-ocorrencias/evidencias/referencias/). Os frames editáveis do Figma estavam indisponíveis. As rodadas visuais usaram recortes disponíveis, os estilos oficiais e o prototipomuv exclusivamente como referência visual de formulário, sistema de design e linha do tempo. O corte do menu compartilhado em 320 px continua documentado como pendência externa.

## Proposta de commits locais

| Ordem | Mensagem proposta | Arquivos |
| --- | --- | --- |
| 1 | `feat(rf010): bloquear início e retomada com acordo pendente aplicável` | Backend `execucao/{ExecucaoFreteService,RegrasExecucao,TransicaoFreteService}.java` e `repository/DesignacaoRepository.java`. Frontend `features/execucao/{AcompanhamentoExecucaoPage,FormularioExecucao,TransicaoFormulario}.tsx` e `features/execucao/api.ts`. Incluir `execucao/RegrasExecucaoTest.java` no mesmo commit, pois o diff adapta chamadas à assinatura modificada. |
| 2 | `test(rf010): verificar concorrência e regressão de acordos pendentes` | `backend/src/test/java/com/muv/backend/execucao/TransicaoFreteIntegrationTest.java` e `backend/src/test/java/com/muv/backend/system/AcordoExecucaoNavigationTest.java`. |
| 3 | `docs(rf010): consolidar rastreabilidade, validação e evidências` | `proposal.md`, `design.md`, `specs/acompanhamento-execucao-ocorrencias/spec.md`, `tasks.md`, `implementation-report.md`, `prompts.md` na mudança e `docs/rf010-incremento-c/{README.md,matriz-rastreabilidade.md,resultados.md,capturas.zip,auditoria-ab.zip}`. |

## Rodada 14 — Lacunas de aceite

A [comparação dos dez cenários](rodada-14.md) relaciona a correção de mensagem, as novas verificações, a jornada híbrida e as dependências restantes. O [pacote visual da rodada](rodada-14-capturas.zip) preserva capturas das ações, do alerta de encerramento e dos três desfechos. A matriz geral agora indica **55 cenários cobertos e 3 parciais**. As evidências de C e dos incrementos anteriores continuam nos pacotes originais.

No versionamento futuro, a orientação de encerramento e seus testes podem formar um commit próprio após C, selecionando os trechos correspondentes em `TransicaoFreteService.java` e `TransicaoFreteIntegrationTest.java`, além do caso de navegador em `PercursoExecucaoNavigationTest.java`. As demais asserções de lacunas ficam no commit de testes e os dois novos artefatos desta rodada no commit documental.

## Rodada 15 — Ajustes de interface e configuração local

O [relatório desta rodada](rodada-15.md) documenta a explicação da interrupção, os formulários recusados, o diagnóstico CORS e o percurso com veículos, contratação e autodesignação pelo navegador. O [pacote da rodada](rodada-15-capturas.zip) preserva 40 capturas, oito pranchas e dois recortes de rede e jornada, sem valores de cookies ou tokens. A matriz registra **56 cenários cobertos e 2 parciais**.

## Checkpoint local — Rodada 16

A divisão proposta durante C e refinada na rodada 14 é histórica. O versionamento aprovado na rodada 16 separa o bloqueio e o aviso de elegibilidade, a regressão de acordos, os ajustes do formulário e da orientação de conflito, os testes adicionais de aceite e a documentação com as evidências. O teste unitário da assinatura de elegibilidade acompanha o commit funcional.

| Evidência | Entradas verificadas |
| --- | --- |
| [Checkpoint A/B/D](../rf010-checkpoint/capturas-e-matrizes.zip) | 107 |
| [Auditoria A/B](auditoria-ab.zip) | 221 |
| [Incremento C](capturas.zip) | 49 |
| [Rodada 14](rodada-14-capturas.zip) | 51 |
| [Rodada 15](rodada-15-capturas.zip) | 50 |

Os registros de [C](resultados.md), da [rodada 14](rodada-14.md) e da [rodada 15](rodada-15.md) mantêm falhas iniciais, reexecuções e limitações. O pacote final preserva o prototipomuv exclusivamente como referência visual. A [matriz final](matriz-rastreabilidade.md) distingue os 56 cenários cobertos dos dois parciais, 57 e 58. Os critérios integrados de R9, R9.D e R10 permanecem abertos.
