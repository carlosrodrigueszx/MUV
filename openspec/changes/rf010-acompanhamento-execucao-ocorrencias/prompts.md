# Prompts do RF010

Copie o bloco correspondente à etapa desejada. Use o primeiro após a aprovação da proposta e a autorização para implementar o RF010. Use o segundo quando houver uma implementação para revisar.

## 1. Implementar o RF010

```text
Implemente o RF010 (Acompanhamento da execução e registro de ocorrências) conforme a proposta aprovada. Antes de alterar código, leia integralmente AGENTS.md e os seguintes arquivos da mudança:

- openspec/changes/rf010-acompanhamento-execucao-ocorrencias/proposal.md
- openspec/changes/rf010-acompanhamento-execucao-ocorrencias/design.md
- openspec/changes/rf010-acompanhamento-execucao-ocorrencias/specs/acompanhamento-execucao-ocorrencias/spec.md
- openspec/changes/rf010-acompanhamento-execucao-ocorrencias/tasks.md

Use as referências anexadas conforme o fluxo de interface do projeto: 1000407677.jpg para registro de ocorrência e interrupção, 1000407679.jpg para retomada e 1000407681.jpg para encerramento sem conclusão. Se faltar uma referência, indique qual e avance nas tarefas autorizadas que independem dela.

Confira a branch, as mudanças locais e as integrações com RF009 e RF011. Valide a mudança com openspec validate rf010-acompanhamento-execucao-ocorrencias --strict. Descreva brevemente a ordem de execução. Antes de executar a parte afetada, leve para decisão qualquer divergência que altere os critérios de aceite. Respeite o escopo autorizado, inclusive a exigência de autorização explícita para alterações no backend. Preserve os artefatos da proposta, atualizando o checklist somente após verificar cada tarefa concluída.

Implemente as tarefas aprovadas do RF010 na ordem das dependências. Use o registro Open Questions de design.md para identificar o trabalho independente. Encaminhe mudanças em módulos, tabelas ou contratos de RF002, RF003, RF009, RF011, RF012, RF013 e RF014 aos responsáveis. Para avisos e consulta geral do histórico, siga os limites de RF013 (Rafael) e RF014 (Josué). Verifique que o início exige o motorista designado e os recursos válidos. Para ocorrência, interrupção, retomada e encerramento, autorize o prestador responsável ou o motorista atualmente designado para aquele frete. Aplique os estados de origem e destino da especificação, registre o autor autenticado e grave os fatos de execução conforme o contrato aprovado. Teste o reenvio autorizado após perda de resposta, a nova interrupção em frete já interrompido e a confirmação de um formulário de ciclo anterior após retomada. Cubra a rejeição de outro motorista da mesma empresa e de um motorista substituído. Nos formulários, mostre o efeito da ação antes da confirmação e preserve estado, histórico e notificações ao voltar sem confirmar. Use os dados reais do frete em lugar dos exemplos das capturas.

Execute as verificações previstas em tasks.md que correspondem às entregas realizadas, incluindo os testes de transições, autoria, concorrência e navegação. Ao final, informe o que foi entregue, arquivos alterados, comandos executados com seus resultados e tarefas pendentes ou bloqueadas.
```

## 2. Revisar a implementação do RF010

```text
Após a implementação, revise o RF010 (Acompanhamento da execução e registro de ocorrências) somente por leitura. Apresente correções sugeridas e aguarde autorização para editar código, artefatos da proposta ou checklist. Leia AGENTS.md e os seguintes arquivos da mudança:

- openspec/changes/rf010-acompanhamento-execucao-ocorrencias/proposal.md
- openspec/changes/rf010-acompanhamento-execucao-ocorrencias/design.md
- openspec/changes/rf010-acompanhamento-execucao-ocorrencias/specs/acompanhamento-execucao-ocorrencias/spec.md
- openspec/changes/rf010-acompanhamento-execucao-ocorrencias/tasks.md

Compare o diff e os testes com os requisitos e cenários da especificação. Confirme que cada tarefa marcada tem evidência. Use ambiente e dados de teste para exercitar os fluxos disponíveis.

Verifique o início apenas após designação válida e os pares de estados das quatro ações: ocorrência mantém EM_EXECUCAO, interrupção passa de EM_EXECUCAO para INTERROMPIDO, retomada volta de INTERROMPIDO para EM_EXECUCAO e encerramento passa de INTERROMPIDO para ENCERRADO_SEM_CONCLUSAO. Confirme a permissão do prestador responsável e do motorista atualmente designado e a rejeição de outro motorista da mesma empresa ou de um motorista substituído. Verifique autoria no histórico, descrição ou justificativa, horários, referência à interrupção e os fatos previstos para RF013, conforme o contrato aprovado. Confira os três cenários distintos de reenvio autorizado, nova interrupção em frete interrompido e formulário antigo após retomada. Use Open Questions de design.md para identificar o que ficou pendente e verifique os limites com RF009, RF011, RF013 e RF014. Confirme que o encerramento não registra uma conclusão ou entrega.

Compare as telas implementadas com 1000407677.jpg (registro de ocorrência e interrupção), 1000407679.jpg (retomada) e 1000407681.jpg (encerramento sem conclusão). Em desktop e em tela estreita, confira campos, avisos de efeito, ações de confirmação, estados exibidos e os botões de retorno. Exercite o retorno sem confirmar em cada tela e verifique que não há gravação de evento, mudança de estado ou notificação. Se faltar uma referência ou o ambiente impedir um teste, registre a limitação e faça as demais verificações.

Apresente primeiro os achados por gravidade, com arquivo e linha, cenário afetado, comportamento observado e esperado e correção sugerida. Depois indique, por requisito, o que foi atendido, não atendido ou não verificado, com a evidência disponível. Liste os comandos executados e seus resultados, as limitações e eventuais tarefas marcadas sem evidência. Trate a validação estrutural do OpenSpec como distinta da verificação dos fluxos da aplicação.
```

## 3. Terceira interação da rodada de revisão do RF010 com OpenSpec

Os dois blocos anteriores registram a implementação original e sua revisão. Este bloco registra a autorização posterior para atualizar os artefatos de especificação.

```text
RF010 — Atualização da especificação OpenSpec após aprovação humana

Contexto

Projeto MUV — Sprint 2, utilizando Spec-Driven Development com OpenSpec.

Requisito: RF010 — Acompanhamento da Execução e Registro de Ocorrências.

Responsáveis: Gustavo e Walison.

Diretório de trabalho: "/workspaces/MUV-rf010".

Commit de referência: "838f8d4".

A proposta consolidada foi revisada e recebeu aprovação humana para a atualização dos artefatos de especificação, conforme as decisões abaixo.

1\. Decisões aprovadas

\- P01 — DEC-026.2: permitir o registro de ocorrência durante uma interrupção, mantendo o estado "INTERROMPIDO" e preservando a interrupção em aberto.
\- P02 — DEC-024.3: bloquear início e retomada enquanto existir alteração de acordo pendente aplicável ao frete.
\- P03 — DEC-030.1: corrigir a apresentação do horário de auditoria, distinguindo-o do horário civil informado pelo usuário.
\- P04 — DEC-032.2: melhorar a apresentação do histórico operacional em formato de linha do tempo.
\- P05 — DEC-025.2: preservar as permissões atuais do prestador responsável e do motorista designado.
\- P06: atualizar os contratos, a documentação dos pontos de entrada e a situação da integração com o prestador autônomo.

Esses identificadores pertencem à revisão atual. Preserve os identificadores P1 a P7 do design anterior, sem renumerá-los ou confundi-los com as novas decisões.

2\. Decisões pendentes

Não implementar nem transformar em critérios obrigatórios desta entrega:

\- P07: categorias padronizadas de ocorrências, até aprovação do catálogo.
\- P08: proibição de substituição do profissional autônomo, dependente do RF009.
\- P10: alteração da política de notificações e da projeção geral do histórico, dependente dos RF013 e RF014.

Preserve também as pendências existentes sobre a apresentação do papel histórico do autor.

Registre o possível acesso indevido ao histórico por prestador não contratado como achado a verificar e encaminhar ao responsável pelo RF014. Não declare a falha comprovada sem teste.

3\. Fora do escopo

\- P09: criação de mecanismos de reserva, ocupação ou liberação de recursos.
\- P11: unificação de todas as páginas de detalhes do frete.
\- Rastreamento por GPS em tempo real.
\- Alterações financeiras.
\- Refatorações não relacionadas ao RF010.
\- Implementação de funcionalidades pertencentes aos demais requisitos.

4\. Matriz funcional aprovada

Ação| Estado anterior| Estado resultante
Iniciar| PRONTO_INICIO| EM_EXECUCAO
Registrar ocorrência| EM_EXECUCAO| EM_EXECUCAO
Registrar ocorrência| INTERROMPIDO| INTERROMPIDO
Interromper| EM_EXECUCAO| INTERROMPIDO
Retomar| INTERROMPIDO| EM_EXECUCAO
Encerrar sem conclusão| INTERROMPIDO| ENCERRADO_SEM_CONCLUSAO

O início exige o motorista atualmente designado. As demais ações do RF010 podem ser realizadas pelo prestador responsável ou pelo motorista designado, conforme autorização vigente.

Início e retomada exigem recursos elegíveis e ausência de alteração de acordo pendente aplicável.

Preserve os sete estados oficiais do frete. Não crie um novo estado para representar acordo pendente.

5\. Atualizar os artefatos

Leia novamente o AGENTS.md e atualize exclusivamente os seguintes arquivos da mudança "openspec/changes/rf010-acompanhamento-execucao-ocorrencias/".

5.1. proposal.md

Atualize:

\- Motivação e problemas encontrados.
\- Objetivos da revisão.
\- Escopo aprovado.
\- Capacidades afetadas.
\- Dependências entre requisitos.
\- Itens pendentes e fora do escopo.
\- Impactos técnicos e funcionais.
\- Registro das decisões humanas P01 a P11.

Diferencie o comportamento já implementado das alterações propostas.

5.2. specs/acompanhamento-execucao-ocorrencias/spec.md

Atualize os requisitos e cenários utilizando a sintaxe do OpenSpec, com MUST, SHALL e cenários GIVEN, WHEN e THEN.

Inclua critérios verificáveis para:

Ocorrência durante interrupção:

\- Registrar ocorrência vinculada à interrupção vigente.
\- Manter o estado INTERROMPIDO.
\- Preservar a interrupção original e os recursos designados.
\- Não produzir retomada, encerramento ou conclusão.
\- Rejeitar confirmações de contextos antigos.
\- Preservar idempotência e autoria.
\- Tratar concorrência com retomada e encerramento.
\- Manter legados sem referência verificável consultáveis, sem liberar comandos incompatíveis.

Bloqueio por alteração de acordo pendente:

\- Impedir início e retomada na consulta de ações elegíveis.
\- Rejeitar confirmação direta pela API.
\- Revalidar a pendência dentro da transação.
\- Preservar estado, histórico e notificações após recusa.
\- Reavaliar elegibilidade após resolução do acordo.
\- Exigir contexto atualizado quando a revisão da designação mudar.
\- Preservar o resultado original de reenvios autorizados.

A semântica de acordo pendente aplicável deve respeitar o contrato do RF009. Caso exista ambiguidade, registre a dependência sem inventar uma regra.

Histórico operacional:

\- Exibir autor, tipo de evento e horários disponíveis.
\- Exibir o horário de auditoria do evento de início.
\- Distinguir horário civil informado e instante de registro.
\- Utilizar ordenação estável e explícita.
\- Preservar os eventos históricos por acréscimo.
\- Apresentar a linha do tempo de forma responsiva e acessível.
\- Não ampliar a exposição de informações privadas.

Navegação e integração:

\- Preservar o acesso pelo portal do motorista.
\- Preservar o acesso pelo histórico do prestador.
\- Preservar a rota direta mediante autorização.
\- Utilizar identificadores reais do frete.
\- Validar o percurso completo do autônomo a partir do cadastro e da habilitação profissional.
\- Preservar o comportamento dos RF009, RF011, RF012, RF013 e RF014.

5.3. design.md

Descreva a solução técnica planejada, considerando a arquitetura existente.

Inclua:

\- Componentes e arquivos realmente afetados.
\- Alterações necessárias nas regras de domínio.
\- Contratos de API e DTOs.
\- Estratégia de validação de acordos pendentes.
\- Bloqueio transacional compartilhado com RF009 e RF011.
\- Estratégia de persistência de ocorrências em interrupção.
\- Compatibilidade com recibos e registros históricos.
\- Estratégia de migração incremental, sem modificar migrations já aplicadas.
\- Preservação das chaves de idempotência.
\- Tratamento de concorrência e formulários desatualizados.
\- Apresentação dos horários e da linha do tempo.
\- Estratégia de responsividade e acessibilidade.
\- Riscos, dependências e estratégia de reversão.

Não reserve uma versão Flyway sem verificar as migrations existentes e as mudanças concorrentes.

Não crie uma nova arquitetura paralela para o RF010. Reutilize os componentes e contratos existentes sempre que possível.

5.4. tasks.md

Preserve as tarefas históricas, seus identificadores e respectivas evidências.

Acrescente uma seção específica para a revisão aprovada, com tarefas novas, inicialmente desmarcadas, organizadas por dependência:

1\. Preparação e contratos.
2\. Regras de domínio.
3\. Persistência e migração.
4\. Validação de acordos pendentes.
5\. API e autorização.
6\. Interface e linha do tempo.
7\. Testes unitários.
8\. Testes de integração com PostgreSQL.
9\. Testes de sistema e regressão.
10\. Documentação e validação final.

Cada tarefa deve identificar:

\- Decisão ou requisito atendido.
\- Objetivo verificável.
\- Dependências.
\- Arquivos previstos.
\- Critério de conclusão.
\- Evidência esperada.

Não marque nenhuma tarefa nova como concluída sem execução e verificação reais.

6\. Registro acadêmico

Acrescente este prompt integralmente ao "prompts.md" existente, identificando-o como a terceira interação da rodada de revisão do RF010 com OpenSpec.

Preserve os prompts históricos e diferencie a implementação original da revisão posterior.

Não invente interações, resultados ou evidências.

7\. Validação documental

Execute:

openspec status --change rf010-acompanhamento-execucao-ocorrencias

openspec validate rf010-acompanhamento-execucao-ocorrencias --strict

git diff --check

git diff --stat

git status --short

Revise integralmente o diff dos documentos.

Verifique se existe rastreabilidade entre decisões aprovadas, requisitos, cenários, design e tarefas.

8\. Entrega desta etapa

Apresente:

\- Resumo das alterações documentais.
\- Matriz de rastreabilidade P01 a P06.
\- Relação dos arquivos modificados.
\- Quantidade de tarefas novas.
\- Dependências e decisões ainda pendentes.
\- Resultados reais dos comandos executados.
\- Eventuais inconsistências ou limitações.

Restrições obrigatórias

Esta autorização cobre exclusivamente a atualização dos artefatos OpenSpec e o registro do prompt.

Não altere frontend, backend, testes da aplicação ou banco de dados.

Não crie migrations.

Não execute OpenSpec apply ou archive.

Não crie branches, commits, merges ou pushes.

Não inicie a implementação.

Aguarde a aprovação humana dos artefatos revisados antes de executar qualquer tarefa de desenvolvimento.
```

## 4. Quarta interação da rodada de revisão do RF010 com OpenSpec

Este bloco registra a análise de preparação e contratos da tarefa R1, anterior à implementação.

```text
RF010 — Preparação da implementação orientada pelo OpenSpec

Continue a revisão do RF010 no diretório "/workspaces/MUV-rf010", utilizando os artefatos OpenSpec atualizados após aprovação humana das decisões P01 a P11.

Nesta etapa, trabalhe exclusivamente na tarefa R1 — Preparação e contratos, respeitando as dependências definidas em tasks.md.

Objetivos

1\. Releia o AGENTS.md e os cinco artefatos atualizados do RF010.
2\. Revise o diff documental e confirme a rastreabilidade das decisões P01 a P06.
3\. Identifique os arquivos e contratos existentes que serão utilizados na implementação.
4\. Verifique o estado do Git, worktrees, branches remotas, pull requests e migrations concorrentes.
5\. Identifique uma estratégia segura de trabalho, considerando que o worktree está com HEAD destacado.
6\. Analise integralmente o contrato de alteração de acordo do RF009.

Contrato de acordos pendentes

Identifique:

\- Entidade e tabela responsáveis pelo acordo.
\- Estados existentes do acordo.
\- Relacionamento entre acordo e frete.
\- Condições que caracterizam uma pendência aplicável.
\- Operações que criam, aceitam, rejeitam ou invalidam o acordo.
\- Bloqueios transacionais existentes.
\- Efeitos sobre a revisão da designação.
\- Possibilidade de consultar a pendência sem duplicar regras do RF009.
\- Comportamento concorrente entre abertura de acordo, início e retomada.

Apresente uma proposta técnica para implementar P02, reutilizando o contrato existente e sem modificar funcionalidades do RF009 sem autorização.

Persistência das ocorrências

Revise também as migrations e os recibos do RF010 para determinar como P01 poderá ser implementada preservando:

\- Ocorrências anteriores.
\- Interrupção vigente.
\- Autoria.
\- Idempotência.
\- Integridade referencial.
\- Compatibilidade com bancos já migrados.

Não crie a migration nesta etapa.

Ambiente de testes

Verifique a disponibilidade de Java, Maven, Node.js, PostgreSQL, Docker, Selenium e OpenSpec.

Compare as versões instaladas com as exigências reais do repositório.

Identifique os comandos necessários para preparar um banco isolado e executar os testes do RF010, sem utilizar ou modificar o banco de produção.

Entrega

Apresente:

\- Resultado da revisão dos artefatos.
\- Contrato identificado do RF009.
\- Estratégia técnica para P01 e P02.
\- Arquivos previstos para alteração.
\- Dependências e riscos.
\- Situação do ambiente de testes.
\- Estratégia de branch ou worktree.
\- Evidências necessárias para concluir R1.
\- Decisões que ainda exigem aprovação.

Registre este prompt integralmente no prompts.md como a quarta interação da rodada de revisão.

Marque R1 como concluída somente se todos os critérios definidos em tasks.md forem efetivamente atendidos.

Restrições

Não implemente ainda as tarefas R2 a R10.

Não altere código do frontend, backend ou testes da aplicação.

Não crie migrations, branches ou commits.

Não execute merges, pushes ou OpenSpec archive.

Não modifique requisitos pertencentes aos demais integrantes.

Aguarde aprovação humana antes de iniciar as alterações de código.
```

## 5. Quinta interação da rodada de revisão do RF010 com OpenSpec

Este bloco registra a reorganização do planejamento em incrementos, antes da autorização para implementar o Incremento A.

```text
RF010 — Reorganização incremental das tarefas OpenSpec

A análise da R1 foi revisada.

Mantenha R1 aberta enquanto não houver aprovação formal do contrato de integração com RF009.

O PR #42 foi consultado diretamente no GitHub e encontra-se fechado, sem merge. Preserve o registro da colisão de versões Flyway como risco de integração futura.

Reorganize as dependências das tarefas R1–R10 para permitir o desenvolvimento incremental das decisões aprovadas que não dependam do contrato de acordos pendentes.

Separe o trabalho nos seguintes incrementos:

Incremento A — Histórico operacional

\- P03: apresentação do horário de auditoria.
\- P04: apresentação semântica e responsiva da linha do tempo.
\- Preservar a distinção entre horário civil informado e instante de registro.
\- Preservar autoria, privacidade e ordenação dos eventos.
\- Não alterar RF014.

Incremento B — Ocorrência durante interrupção

\- P01: permitir ocorrência em INTERROMPIDO.
\- Preservar a interrupção vigente.
\- Preservar idempotência, concorrência e autoria.
\- Planejar a migração incremental sem alterar migrations existentes.

Incremento C — Acordos pendentes

\- P02: bloquear início e retomada.
\- Manter bloqueado até aprovação formal do contrato com RF009.
\- Não presumir aprovação do responsável pelo requisito.

Incremento D — Integração e regressão

\- P05 e P06.
\- Preservar permissões, pontos de entrada, cadastro profissional e percurso do autônomo.
\- Verificar integração com os demais requisitos.

Preserve os identificadores históricos e os critérios de aceite existentes. Se necessário, acrescente subtarefas sem excluir ou renumerar tarefas.

Apresente um plano de implementação específico para o Incremento A, indicando componentes, alterações previstas, testes, evidências e critérios de conclusão.

Registre este prompt como a quinta interação da rodada de revisão em prompts.md.

Execute a validação estrita do OpenSpec e git diff --check.

Não altere código da aplicação nesta etapa. Não crie branches, migrations ou commits. Não faça push ou merge.

Aguarde autorização para iniciar o Incremento A.
```

## 6. Sexta interação da rodada de revisão do RF010 com OpenSpec

Este bloco registra a autorização para implementar exclusivamente o Incremento A.

```text
RF010 — Implementação do Incremento A

O planejamento incremental foi revisado. Execute exclusivamente o Incremento A — Histórico operacional, correspondente às decisões P03 e P04 e às subtarefas R6.A e R9.A.

1\. Preparação

Trabalhe exclusivamente em "/workspaces/MUV-rf010".

Leia o AGENTS.md e os artefatos OpenSpec atualizados.

Confira o estado do Git e preserve todas as alterações documentais existentes.

Solicite autorização específica para criar uma branch local exclusiva denominada "estudo/sprint-2-rf010-openspec-revisao", partindo da revisão atual e preservando os documentos modificados.

Não altere os outros worktrees.

2\. Implementação

Utilize o contrato existente do GET do RF010.

Modifique "AcompanhamentoExecucaoPage.tsx" e, somente quando necessário, os arquivos próprios da feature de execução.

Implemente:

\- Linha do tempo operacional com estrutura semântica e acessível.
\- Identificação do tipo de evento.
\- Identificação da conta autora.
\- Exibição do horário de registro em UTC, quando disponível.
\- Exibição do horário civil informado, quando disponível, sem conversão de fuso.
\- Exibição do horário de auditoria do evento de início.
\- Tratamento adequado de registros legados sem horários disponíveis.
\- Apresentação dos eventos em ordem estável, preservando a sequência fornecida pela API.
\- Responsividade a partir de 320 px, com verificação específica a 390 px.
\- Foco visível e navegação por teclado.

Reutilize os componentes, ícones, estilos e tokens existentes.

Preserve a identidade visual do MUV e as referências aprovadas.

Não introduza valores fictícios para preencher informações ausentes.

3\. Restrições

Não altere:

\- Regras de autorização.
\- Contratos da API.
\- Transições de estado.
\- Banco de dados ou migrations.
\- Política de notificações.
\- Consulta geral do RF014.
\- Funcionalidades dos demais requisitos.

Não implemente os incrementos B, C ou D.

Não instale novas dependências da aplicação sem necessidade comprovada.

4\. Testes

Inspecione e adapte, quando autorizado e necessário, os testes existentes do RF010, especialmente "InicioFreteNavigationTest" e "PercursoExecucaoNavigationTest".

Verifique:

\- Evento de início com horário de auditoria.
\- Eventos com horário civil e horário de auditoria distintos.
\- Eventos legados sem horário disponível.
\- Ordem dos registros.
\- Autoria preservada.
\- Navegação por teclado.
\- Responsividade.
\- Ausência de regressões nas ações existentes.

Execute o build do frontend, o lint dos arquivos afetados, os testes disponíveis e a validação estrita do OpenSpec.

Utilize exclusivamente ambientes e dados de teste isolados.

Se PostgreSQL, Selenium ou Docker estiverem indisponíveis, registre o impedimento e execute as verificações independentes. Não simule resultados nem declare os testes aprovados sem execução.

5\. Documentação e entrega

Registre este prompt integralmente como a sexta interação da rodada de revisão em "prompts.md".

Atualize "implementation-report.md" com os resultados efetivamente obtidos.

Marque R6.A e R9.A como concluídas somente quando seus respectivos critérios de aceite forem integralmente atendidos.

Apresente:

\- Arquivos modificados.
\- Resumo do diff.
\- Comandos executados.
\- Resultados reais dos testes.
\- Capturas da interface, quando disponíveis.
\- Limitações e pendências.

Não faça commit, push, merge ou archive sem autorização.

Ao concluir o Incremento A, interrompa o desenvolvimento para revisão humana.
```

## 7. Sétima interação da rodada de revisão do RF010 com OpenSpec

Este bloco registra a autorização para implementar exclusivamente o Incremento B.

```text
RF010 — Implementação do Incremento B

O Incremento A foi concluído e revisado com base no relatório de implementação apresentado.

Autorizo a implementação do Incremento B — Ocorrência durante interrupção, incluindo as alterações necessárias no frontend, backend, testes e uma migration incremental do RF010.

1\. Preparação

Trabalhe exclusivamente em "/workspaces/MUV-rf010", na branch "estudo/sprint-2-rf010-openspec-revisao".

Preserve integralmente as alterações locais do Incremento A.

Leia o AGENTS.md e os artefatos OpenSpec atualizados.

Identifique as subtarefas do Incremento B e seus critérios de aceite.

Antes de editar, confira o Git, worktrees, migrations e arquivos compartilhados. Verifique novamente a disponibilidade da versão Flyway pretendida.

Não modifique migrations existentes.

Caso não seja possível atualizar as referências remotas, registre a limitação e não declare que a versão escolhida está livre de conflitos remotos.

2\. Regras de domínio — P01

Permita registrar ocorrências nos estados:

\- EM_EXECUCAO, mantendo EM_EXECUCAO.
\- INTERROMPIDO, mantendo INTERROMPIDO.

Preserve a autorização do prestador responsável e do motorista atualmente designado.

Em execução, utilize a referência do ciclo vigente.

Durante interrupção, utilize a referência da interrupção em aberto.

A ocorrência não deve:

\- Alterar o estado do frete.
\- Resolver a interrupção.
\- Gerar retomada.
\- Gerar encerramento.
\- Registrar conclusão ou cancelamento.
\- Alterar recursos, valor ou condições contratadas.

Preserve a autoria baseada na sessão autenticada.

3\. Persistência

Implemente a evolução aditiva dos recibos de ocorrência conforme o design aprovado.

Preserve:

\- IDs históricos.
\- Chaves de idempotência.
\- Autoria.
\- Horários.
\- Referências anteriores.
\- Integridade referencial.
\- Compatibilidade com bancos já migrados.

Garanta exatamente uma referência válida para cada ocorrência, conforme seu estado original.

Permita múltiplas ocorrências relacionadas à mesma interrupção.

Não modifique ou exclua dados históricos.

Valide a migration tanto em um banco novo quanto em um banco de teste previamente migrado contendo recibos de ocorrência.

4\. API, concorrência e idempotência

Preserve o bloqueio transacional compartilhado com RF009 e RF011.

Revalide autorização, estado, revisão da designação e referência vigente antes de aceitar uma nova confirmação.

Cubra os seguintes cenários:

\- Ocorrência durante interrupção válida.
\- Duas ocorrências independentes na mesma interrupção.
\- Referência de outro frete.
\- Referência de interrupção anterior.
\- Motorista substituído.
\- Formulário desatualizado.
\- Reenvio autorizado após retomada.
\- Reenvio autorizado após encerramento.
\- Reutilização indevida da chave de operação.
\- Concorrência entre ocorrência e retomada.
\- Concorrência entre ocorrência e encerramento.
\- Registros legados sem referência verificável.

O reenvio autorizado de uma operação existente deve recuperar o resultado original sem duplicar eventos, recibos ou notificações.

Preserve a política vigente de notificações, sem redefinir relevância ou destinatários. Caso alguma mudança nessa política seja necessária, registre a dependência com RF013 e interrompa a parte afetada.

5\. Interface

Disponibilize a ação de registrar ocorrência em fretes interrompidos quando a API indicar elegibilidade.

O formulário deve deixar claro que o registro mantém o frete interrompido.

Preserve as opções de retomada e encerramento quando elegíveis.

Utilize os componentes e padrões existentes da feature de execução.

Preserve a linha do tempo implementada no Incremento A.

Mantenha responsividade a partir de 320 px, acessibilidade, foco visível, validação de campos e retorno sem gravação.

6\. Restrições

Não implemente P02 ou o Incremento C.

Não implemente categorias padronizadas de ocorrências.

Não altere as regras de substituição do autônomo.

Não crie mecanismos de reserva de recursos.

Não altere RF009, RF011, RF012, RF013 ou RF014 sem autorização específica.

Não introduza refatorações não relacionadas.

7\. Testes e validação

Utilize o ambiente isolado preparado durante o Incremento A.

Implemente ou adapte os testes unitários, MockMvc, PostgreSQL e Selenium necessários aos critérios de aceite do Incremento B.

Execute as regressões pertinentes do Incremento A.

Verifique explicitamente o comportamento transacional, as restrições do banco, a concorrência e a ausência de eventos duplicados.

Execute build, lint dos arquivos afetados, validação estrita do OpenSpec e git diff --check.

Não utilize banco de produção.

8\. Documentação e entrega

Registre este prompt integralmente como a sétima interação da rodada de revisão em prompts.md.

Atualize implementation-report.md com os comandos, resultados, arquivos modificados, decisões técnicas, evidências e limitações.

Marque apenas as subtarefas efetivamente concluídas e verificadas.

Preserve R1 aberta e o Incremento C bloqueado até a aprovação formal do contrato com RF009.

Não faça commit, push, merge ou archive.

Ao concluir o Incremento B, interrompa o desenvolvimento para revisão humana.
```

## Retificação complementar da referência visual do RF010

A decisão desta interação restringe o uso do protótipo à apresentação visual complementar. As cinco larguras confirmadas nesta rodada são 320, 390, 768, 1024 e 1360 px.

```text
Referência exclusivamente visual — Protótipo MUV

Consulte o repositório:

[https://github.com/GustavoSousa2917/prototipomuv](https://github.com/GustavoSousa2917/prototipomuv)

Utilize esse projeto exclusivamente como referência visual complementar ao Figma e aos JPEGs aprovados.

Elementos que podem ser aproveitados

\- Identidade visual.
\- Design System.
\- Paleta de cores.
\- Tipografia.
\- Iconografia.
\- Espaçamentos e alinhamentos.
\- Composição de cartões.
\- Organização dos formulários.
\- Apresentação da linha do tempo.
\- Hierarquia das informações.
\- Estilos de botões, alertas e indicadores de estado.
\- Responsividade.
\- Padrões visuais de acessibilidade.

Restrições

Não reutilize nem importe:

\- Regras de negócio.
\- Máquina de estados.
\- Serviços e repositórios.
\- Modelos de domínio.
\- Persistência simulada.
\- Lógica de autorização.
\- Categorias de ocorrências.
\- Contratos de operações.
\- Arquitetura do protótipo.

O comportamento funcional deve seguir exclusivamente os requisitos oficiais, as decisões aprovadas e os artefatos OpenSpec do RF010.

Não substitua componentes compartilhados do repositório oficial nem altere interfaces de outros requisitos.

Inspeção visual

Caso possível, execute o protótipo em ambiente separado, sem interferir na aplicação oficial.

Compare visualmente as interfaces correspondentes, identifique oportunidades de melhoria e adapte somente os elementos compatíveis com o escopo autorizado dos incrementos A e B.

Realize capturas, inspeção individual, correções e reinspeção nas cinco larguras anteriormente determinadas.

Registre as referências consultadas, os elementos visuais aproveitados, as diferenças encontradas e as evidências reais em implementation-report.md.

Registre esta retificação em prompts.md, tornando explícito que o aproveitamento do protótipo está restrito à dimensão visual.

Não amplie o escopo funcional aprovado.
```

## Auditoria visual dos incrementos A e B — oitava interação da rodada de revisão

Este bloco registra a autorização para auditar e corrigir exclusivamente a apresentação visual dos incrementos A e B.

```text
RF010 — Auditoria visual dos incrementos A e B

Os resultados funcionais dos incrementos A e B foram recebidos. Antes de avançar para o próximo incremento, realize a auditoria visual completa das interfaces implementadas.

Trabalhe exclusivamente em "/workspaces/MUV-rf010", na branch "estudo/sprint-2-rf010-openspec-revisao".

Preserve todas as alterações existentes.

Referências

Consulte:

\- Os JPEGs originais versionados nos artefatos OpenSpec do RF010.
\- Os frames correspondentes do Figma, quando acessíveis.
\- O protótipo [https://github.com/GustavoSousa2917/prototipomuv](https://github.com/GustavoSousa2917/prototipomuv), exclusivamente como referência visual.
\- O Design System do protótipo.
\- Os componentes e estilos já existentes no repositório oficial.

Não importe regras de negócio ou arquitetura do protótipo.

Inspeção das interfaces

Execute a aplicação oficial com dados fictícios em ambiente isolado e inspecione:

1\. Acompanhamento antes do início.
2\. Acompanhamento durante execução.
3\. Acompanhamento durante interrupção.
4\. Registro de ocorrência durante execução.
5\. Registro de ocorrência durante interrupção.
6\. Registro de interrupção.
7\. Registro de retomada.
8\. Encerramento sem conclusão.
9\. Linha do tempo com múltiplos eventos.
10\. Estados de erro, carregamento e confirmação.

Verifique as duas modalidades e os perfis autorizados, conforme aplicável.

Responsividade

Realize a inspeção nas larguras de 320, 390, 768, 1024 e 1360 px.

Não se limite à geração de screenshots.

Abra individualmente as capturas e examine também o conteúdo abaixo da primeira dobra.

Verifique:

\- Hierarquia visual.
\- Consistência de cores e tipografia.
\- Alinhamentos e espaçamentos.
\- Organização dos cartões e formulários.
\- Indicadores de situação.
\- Legibilidade dos registros históricos.
\- Botões e confirmações.
\- Contraste.
\- Foco visível.
\- Navegação por teclado.
\- Ausência de sobreposição e cortes.
\- Ausência de rolagem horizontal indevida.
\- Consistência entre as interfaces do RF010.

Correções

Autorizo exclusivamente correções visuais nos componentes próprios do RF010.

Não altere regras de negócio, API, banco, migrations, permissões ou funcionalidades de outros requisitos.

Se encontrar problemas funcionais, registre-os separadamente para aprovação.

Após cada correção visual, gere novas capturas e realize a reinspeção.

Evidências

Organize as evidências em:

"backend/target/rf010-auditoria-visual/"

Inclua capturas anteriores e posteriores às correções, quando aplicável.

Produza uma matriz contendo:

\- Tela.
\- Perfil.
\- Modalidade.
\- Resolução.
\- Referência utilizada.
\- Problema encontrado.
\- Correção realizada.
\- Resultado da inspeção.
\- Caminho da evidência.

Diferencie captura automatizada de inspeção visual efetivamente realizada.

Se não conseguir acessar o Figma, executar o protótipo ou abrir as imagens, registre a limitação.

Validação final

Execute build, lint dos arquivos modificados, testes pertinentes, validação estrita do OpenSpec e git diff --check.

Atualize implementation-report.md e registre este prompt integralmente como a oitava interação da rodada de revisão em prompts.md.

Preserve R1 aberta e o Incremento C bloqueado.

Não inicie o Incremento D.

Não faça commit, push, merge ou archive.

Apresente os resultados e interrompa o desenvolvimento para revisão humana.
```

## Nona interação da rodada de revisão

```text
RF010 — Incremento D: Integração e regressão

A auditoria visual dos incrementos A e B foi revisada. Execute o Incremento D no recorte independente do Incremento C, conforme as decisões P05 e P06 e as subtarefas correspondentes do OpenSpec.

1\. Preparação

Trabalhe exclusivamente em "/workspaces/MUV-rf010", na branch "estudo/sprint-2-rf010-openspec-revisao".

Leia o AGENTS.md e os artefatos OpenSpec atualizados.

Preserve todas as alterações locais dos incrementos A e B e da auditoria visual.

Confira o estado do Git, as tarefas pendentes e os contratos vigentes dos requisitos integrados.

Mantenha R1 aberta e o Incremento C bloqueado.

2\. Autorização e permissões — P05

Verifique, com contas fictícias distintas:

\- Prestador responsável.
\- Motorista atualmente designado.
\- Prestador autônomo.
\- Conta com múltiplos vínculos.
\- Motorista anteriormente designado.
\- Motorista da mesma organização sem designação.
\- Cliente contratante.
\- Prestador não contratado.
\- Terceiro sem vínculo.

Verifique tanto a interface quanto as chamadas diretas à API.

Confirme que ocultar ações na interface não é o único mecanismo de autorização.

Preserve a matriz de permissões aprovada, a autenticação por sessão e a proteção CSRF.

3\. Navegação e integração — P06

Valide:

\- Entrada pelo portal do motorista.
\- Entrada pelo histórico do prestador.
\- Acesso direto à rota do frete.
\- Retorno e navegação por teclado.
\- Identificadores reais do frete.
\- Atualização da interface após confirmação.
\- Persistência após recarregar a página.
\- Coerência entre os diferentes pontos de entrada.

4\. Percurso integrado do autônomo

Execute, quando os contratos existentes permitirem, um percurso real utilizando dados fictícios e as interfaces e APIs disponíveis:

1\. Cadastro da conta.
2\. Habilitação profissional.
3\. Cadastro e habilitação do veículo.
4\. Contratação do frete.
5\. Designação do próprio motorista e veículo.
6\. Início da execução.
7\. Registro de ocorrência.
8\. Interrupção.
9\. Registro de ocorrência durante interrupção.
10\. Retomada.
11\. Conclusão pelo RF012.

Execute também um cenário independente de encerramento sem conclusão.

Verifique as modalidades Pessoas e Encomendas.

Diferencie os percursos executados integralmente daqueles iniciados com dados preparados por fixtures.

Não declare uma jornada completa quando suas etapas iniciais tiverem sido substituídas por preparação direta do banco.

5\. Integração com outros requisitos

Verifique a preservação dos contratos existentes:

\- RF001 — identidade e autenticação.
\- RF009 — designação, revisão e substituição.
\- RF011 — cancelamento anterior ao início.
\- RF012 — conclusão efetiva.
\- RF013 — notificações conforme a política vigente.
\- RF014 — consulta e histórico conforme as permissões vigentes.

Investigue por teste isolado a hipótese de exposição do histórico a um prestador não contratado.

Caso seja confirmada, registre a evidência e encaminhe o achado ao responsável pelo RF014. Não altere o requisito sem autorização.

6\. Migrações

Confira novamente as referências remotas e a situação das migrations V26 a V29.

Se for possível verificar a sequência integrada em ambiente descartável, registre o resultado.

Não faça merge entre branches nem altere migrations pertencentes a outros integrantes.

Se a sequência integrada não estiver disponível, preserve essa validação como pendência.

7\. Inspeção visual

Preserve os resultados da auditoria anterior.

Inspecione visualmente os percursos integrados nas interfaces afetadas, nas larguras de 320, 390, 768, 1024 e 1360 px.

Utilize o prototipomuv exclusivamente como referência visual.

Registre novas capturas, defeitos encontrados e eventuais correções autorizadas.

Mantenha a inconsistência da navegação compartilhada em 320 px como pendência externa ao RF010.

8\. Testes e documentação

Execute os testes unitários, de integração, de sistema e de regressão pertinentes.

Execute build, lint, OpenSpec estrito e git diff --check.

Utilize exclusivamente bancos e dados de teste isolados.

Atualize:

\- tasks.md
\- implementation-report.md
\- prompts.md

Registre este prompt integralmente como a nona interação da rodada de revisão.

Marque apenas as subtarefas efetivamente concluídas.

Identifique as verificações que deverão ser repetidas após a futura implementação do Incremento C.

9\. Restrições

Não implemente P02.

Não implemente categorias de ocorrências.

Não altere contratos de outros requisitos sem autorização.

Não introduza novas regras de negócio a partir do protótipo.

Não encerre R1 nem declare o RF010 integralmente concluído enquanto existirem critérios obrigatórios pendentes.

Não faça commit, push, merge ou archive.

Apresente os resultados, evidências, limitações e pendências. Interrompa o desenvolvimento para revisão humana.
```

## Décima interação da rodada de revisão

```text
RF010 — Preparação do checkpoint de desenvolvimento

Os resultados dos incrementos A, B, da auditoria visual e do recorte independente do Incremento D foram revisados.

Trabalhe exclusivamente em "/workspaces/MUV-rf010", na branch "estudo/sprint-2-rf010-openspec-revisao".

Nesta etapa:

1\. Confira o estado do Git e revise o diff acumulado.
2\. Identifique todos os arquivos modificados e não rastreados.
3\. Confirme que nenhuma alteração de outros requisitos foi introduzida indevidamente.
4\. Verifique a consistência entre proposal.md, spec.md, design.md, tasks.md, prompts.md e implementation-report.md.
5\. Preserve R1 e R9.D abertas e o Incremento C bloqueado.
6\. Consolide as evidências dos testes, das inspeções visuais e dos achados encaminhados ao RF014.
7\. Prepare uma cópia das evidências acadêmicas relevantes fora de backend/target, para evitar sua perda em futuras limpezas do build.
8\. Verifique que não existem credenciais, dados pessoais reais, dependências instaladas ou arquivos temporários entre os arquivos destinados ao versionamento.
9\. Execute OpenSpec estrito e git diff --check.
10\. Proponha uma divisão lógica em commits pequenos, separando documentação, histórico operacional, ocorrência durante interrupção, refinamento visual e testes de integração.

Registre este prompt como a décima interação da rodada de revisão.

Apresente os comandos recomendados, os arquivos de cada commit e as mensagens propostas.

Não altere funcionalidades.

Não execute git add, commit, push, merge ou archive sem autorização humana.

Não declare o RF010 integralmente concluído.
```

## Décima primeira interação da rodada de revisão

```text
RF010 — Versionamento do checkpoint OpenSpec

Autorizo a criação dos commits locais referentes aos incrementos A, B, à auditoria visual e ao recorte concluído do Incremento D.

Trabalhe exclusivamente em "/workspaces/MUV-rf010", na branch "estudo/sprint-2-rf010-openspec-revisao".

1\. Preparação

\- Leia o AGENTS.md.
\- Confira a branch, o HEAD, o estado do Git e os worktrees.
\- Consulte o plano em "docs/rf010-checkpoint/plano-de-commits.md".
\- Preserve todas as alterações locais.
\- Registre este prompt integralmente como a décima primeira interação da rodada de revisão em prompts.md.

2\. Commits autorizados

Siga a divisão proposta:

1\. "feat(rf010): distinguir horários e estruturar o histórico operacional"
2\. "feat(rf010): registrar ocorrência durante interrupção"
3\. "style(rf010): uniformizar ações de formulário e estados de consulta"
4\. "test(rf010): cobrir migração, autorização e percursos integrados"
5\. "docs(rf010): registrar decisões, validações e evidências do checkpoint"

Utilize caminhos explícitos para adicionar arquivos ao índice e staging parcial nos arquivos compartilhados entre commits.

Antes de cada commit, execute:

git diff --cached --check
git diff --cached --stat
git diff --cached

Verifique a coerência do conteúdo de cada commit.

Se a divisão planejada produzir commits inconsistentes ou não compiláveis, apresente uma alternativa antes de prosseguir.

Não utilize git add . indiscriminadamente.

3\. Preservação das evidências

Verifique novamente a integridade dos arquivos destinados ao versionamento.

Não inclua:

\- Credenciais.
\- Dados pessoais reais.
\- Dependências instaladas.
\- Artefatos temporários.
\- Bancos de teste.
\- Evidências sensíveis da falha de autorização do RF014.

Preserve as evidências detalhadas do RF014 no diretório local separado.

Mantenha os registros históricos do OpenSpec e os resultados reais dos testes.

4\. Validação final

Após os commits, execute:

git status --short --branch
git log -6 --oneline
git diff --check
git diff --stat 838f8d4 HEAD
openspec status --change rf010-acompanhamento-execucao-ocorrencias
openspec validate rf010-acompanhamento-execucao-ocorrencias --strict

Execute também o build do frontend e o lint dos arquivos afetados.

Identifique qualquer alteração residual não versionada.

Diferencie as verificações executadas nesta rodada dos resultados históricos.

5\. Entrega

Apresente:

\- Hash e mensagem de cada commit.
\- Arquivos incluídos em cada commit.
\- Resultado das validações.
\- Estado final da árvore de trabalho.
\- Pendências funcionais e documentais.
\- Situação das evidências acadêmicas.

Restrições obrigatórias

\- Não faça push.
\- Não faça merge.
\- Não execute rebase ou reset destrutivo.
\- Não modifique outras branches ou worktrees.
\- Não altere funcionalidades.
\- Não execute OpenSpec archive.
\- Não implemente o Incremento C.
\- Mantenha R1 e R9.D abertas.
\- Não declare o RF010 integralmente concluído.

Interrompa o trabalho após o versionamento local e apresente os resultados para revisão humana.
```

## Décima segunda interação da rodada de revisão

```text
RF010 — Implementação do Incremento C após aprovação do RF009

Foi obtida a aprovação humana para o contrato de integração entre RF009 e RF010 referente ao bloqueio por alteração de acordo pendente.

Autorizo a implementação do Incremento C, incluindo as alterações necessárias no frontend, backend e testes do RF010.

1\. Contexto e preparação

\- Repositório: carlosrodrigueszx/MUV.
\- Diretório: "/workspaces/MUV-rf010".
\- Branch: "estudo/sprint-2-rf010-openspec-revisao".
\- HEAD de referência: "c23a8fd".

Leia o AGENTS.md e os artefatos OpenSpec atualizados.

Confira o estado do Git, worktrees, referências remotas, pull requests e arquivos compartilhados.

Preserve integralmente os cinco commits existentes.

Não publique a branch nesta etapa.

2\. Formalização da aprovação

Registre nos artefatos OpenSpec a aprovação do contrato com RF009, conforme comunicado pelo responsável humano.

O contrato aprovado estabelece:

\- Acordo PENDENTE com revisão de origem igual à revisão vigente bloqueia início e retomada.
\- Acordo PENDENTE com revisão obsoleta não bloqueia.
\- Acordo vigente com recursos propostos inelegíveis permanece bloqueante até resolução ou até deixar de ser aplicável.
\- Acordos ACEITA e REJEITADA não bloqueiam novas confirmações, desde que as demais condições sejam atendidas.
\- A inexistência de acordo pendente aplicável não acrescenta impedimento à execução.

Registre somente a autoria, a data e os detalhes de aprovação efetivamente fornecidos pelo usuário.

Se a confirmação humana divergir de algum ponto desse contrato, informe a divergência antes de implementar a regra afetada.

Conclua R1 somente após verificar todos os seus critérios de aceite.

3\. Backend — P02

Implemente o bloqueio de início e retomada quando existir acordo pendente aplicável.

Reutilize o contrato de leitura compartilhado do RF009.

Evite duplicação das regras de negócio.

Caso seja necessário modificar um arquivo pertencente ao RF009, limite-se ao contrato de leitura aprovado e respeite as exigências de autorização do AGENTS.md. Não altere seus fluxos de criação, aceite, rejeição ou substituição.

A consulta deve considerar:

\- Identificador do frete.
\- Estado PENDENTE do acordo.
\- Revisão de origem.
\- Revisão vigente da designação.
\- Aplicabilidade ao estado operacional.

Não crie um novo estado do frete.

Não introduza uma migration se o esquema existente for suficiente.

4\. Elegibilidade e confirmação

Aplique o bloqueio em dois níveis:

Consulta GET

O RF010 deve identificar a pendência e informar adequadamente a indisponibilidade das ações de início e retomada.

Confirmação POST

Preserve a seguinte sequência:

1\. Bloquear a linha do frete.
2\. Revalidar a autorização vigente.
3\. Consultar eventual recibo da operação.
4\. Recuperar o resultado original quando se tratar de reenvio autorizado.
5\. Para uma nova confirmação, verificar a pendência aplicável.
6\. Revalidar estado, revisão, contexto e recursos.
7\. Executar a transição somente quando todas as condições forem satisfeitas.

Não adquira bloqueios adicionais sobre acordos sem análise de necessidade e risco de deadlock.

Uma confirmação recusada por pendência não deve modificar o frete, criar eventos, emitir notificações ou gravar recibos de sucesso.

5\. Concorrência

Valide explicitamente:

\- Abertura de acordo antes da tentativa de início.
\- Início antes da tentativa de abertura de acordo.
\- Abertura de acordo antes da tentativa de retomada.
\- Retomada antes da tentativa de abertura de acordo.
\- Aceite concorrente com tentativa de execução.
\- Rejeição concorrente com tentativa de execução.
\- Alteração da revisão da designação.
\- Acordos pendentes obsoletos.
\- Reenvio de operação já confirmada.

Preserve a integridade transacional e o bloqueio compartilhado entre RF009, RF010 e RF011.

6\. Frontend

Quando houver acordo pendente aplicável, apresente uma mensagem clara:

“Há uma alteração de acordo pendente. O início ou a retomada da execução somente poderá ocorrer após sua resolução.”

Adapte a mensagem ao contexto da ação, quando necessário.

A interface deve:

\- Respeitar a elegibilidade retornada pela API.
\- Informar o motivo do impedimento.
\- Preservar as demais ações autorizadas.
\- Atualizar as informações após recarregamento.
\- Tratar corretamente formulários que ficaram desatualizados.
\- Não apresentar uma operação recusada como bem-sucedida.

Não bloqueie indiscriminadamente ocorrência, interrupção ou encerramento sem conclusão.

Preserve a linha do tempo e os refinamentos visuais dos incrementos A e B.

Utilize o prototipomuv exclusivamente como referência visual.

7\. Testes obrigatórios

Implemente e execute testes unitários, MockMvc, integração PostgreSQL e testes de sistema para:

\- Início com acordo vigente.
\- Retomada com acordo vigente.
\- Acordo pendente obsoleto.
\- Acordo vigente com recursos propostos inelegíveis.
\- Acordo aceito.
\- Acordo rejeitado.
\- Inexistência de acordo.
\- Confirmação direta pela API.
\- Formulário aberto antes da criação de um acordo.
\- Concorrência nas duas ordens.
\- Idempotência.
\- Ausência de efeitos colaterais após recusa.
\- Preservação das demais ações operacionais.

Verifique as modalidades Pessoas e Encomendas e os perfis autorizados.

8\. Regressão dos incrementos anteriores

Reexecute os testes pertinentes dos incrementos A, B e D.

Verifique:

\- Histórico e horários.
\- Ocorrência durante interrupção.
\- Permissões.
\- Navegação.
\- Percurso do autônomo.
\- Cancelamento anterior ao início.
\- Conclusão pelo RF012.
\- Encerramento sem conclusão.
\- Notificações vigentes.
\- Persistência após recarregamento.

Não altere o RF014 para corrigir os achados anteriormente encaminhados ao seu responsável.

Preserve R9.D aberta caso os problemas externos ainda não estejam resolvidos.

9\. Inspeção visual

Inspecione efetivamente as interfaces afetadas em:

\- 320 px.
\- 390 px.
\- 768 px.
\- 1024 px.
\- 1360 px.

Inclua os estados com e sem acordo pendente, antes do início e durante interrupção.

Gere capturas reais, abra as imagens, examine o conteúdo abaixo da dobra e corrija problemas visuais pertencentes ao RF010.

Registre as comparações antes e depois, quando aplicável.

Utilize exclusivamente como referências visuais os JPEGs aprovados, o Figma disponível e o repositório prototipomuv.

10\. Validação e documentação

Execute:

\- Build do frontend.
\- Lint dos arquivos afetados.
\- Testes unitários.
\- Testes de integração.
\- Testes de sistema.
\- OpenSpec validate em modo estrito.
\- git diff --check.

Atualize os artefatos OpenSpec conforme o impacto real:

\- proposal.md.
\- design.md.
\- spec.md.
\- tasks.md.
\- implementation-report.md.
\- prompts.md.

Registre este prompt integralmente como a décima segunda interação da rodada de revisão.

Marque somente as tarefas efetivamente concluídas e verificadas.

Preserve as evidências acadêmicas relevantes fora de diretórios temporários.

11\. Entrega

Apresente:

\- Contrato de integração registrado.
\- Arquivos modificados.
\- Solução técnica implementada.
\- Resultado de cada cenário de aceite.
\- Resultados reais dos testes.
\- Evidências visuais.
\- Situação atualizada das tarefas R1–R10.
\- Pendências externas.
\- Diff acumulado em relação a c23a8fd.

Restrições

Não implemente categorias de ocorrências.

Não altere a política de substituição do autônomo.

Não introduza mecanismos de reserva de recursos.

Não modifique a política de notificações.

Não importe regras de negócio do protótipo.

Não faça commit, push, merge, rebase ou archive.

Não declare critérios pendentes como concluídos.

Interrompa o desenvolvimento após a implementação e validação do Incremento C, para revisão humana.
```

## Décima terceira interação da rodada de revisão

```text
RF010 — Validação final e consolidação da implementação OpenSpec

Os resultados do Incremento C foram recebidos e revisados. Todas as decisões funcionais aprovadas P01 a P06 foram implementadas ou verificadas no recorte do RF010.

Execute a etapa de consolidação final da implementação.

1\. Preparação

Trabalhe exclusivamente em "/workspaces/MUV-rf010".

Branch: "estudo/sprint-2-rf010-openspec-revisao".

HEAD de referência: "c23a8fd".

Leia o AGENTS.md e preserve todas as alterações locais do Incremento C e os cinco commits anteriores.

2\. Rastreabilidade final

Revise os artefatos:

\- proposal.md
\- design.md
\- specs/acompanhamento-execucao-ocorrencias/spec.md
\- tasks.md
\- implementation-report.md
\- prompts.md

Produza uma matriz final relacionando:

\- Requisito oficial.
\- Regra de negócio.
\- Decisão aprovada.
\- Requisito OpenSpec.
\- Cenário de aceite.
\- Código responsável.
\- Teste correspondente.
\- Evidência.
\- Situação.

Verifique a cobertura de todos os cenários obrigatórios da especificação.

Não invente evidências ou resultados.

3\. Revisão técnica do Incremento C

Revise integralmente o diff em relação a c23a8fd.

Confirme:

\- Ausência de alterações não autorizadas no RF009.
\- Limitação da alteração em DesignacaoRepository ao contrato de leitura aprovado.
\- Preservação da autorização e da proteção CSRF.
\- Bloqueio transacional correto.
\- Revalidação da revisão da designação.
\- Preservação do replay idempotente.
\- Ausência de efeitos colaterais em confirmações recusadas.
\- Ausência de migrations desnecessárias.
\- Preservação dos incrementos A e B.
\- Preservação das integrações existentes.

Não altere funcionalidades nesta etapa. Caso encontre defeitos, apresente-os para aprovação.

4\. Consolidação da validação

Verifique os resultados reais das rodadas anteriores e da última rodada.

Identifique a cobertura dos 95 testes Java, 18 casos Selenium distintos e 35 testes Node.

Registre separadamente:

\- Testes aprovados.
\- Testes reexecutados.
\- Instabilidades de infraestrutura.
\- Avisos não bloqueantes.
\- Cenários não executados.
\- Critérios ainda pendentes.

Não some resultados de rodadas diferentes como se fossem testes exclusivos.

Execute novamente as verificações necessárias para confirmar a consistência do estado atual, incluindo OpenSpec estrito, git diff --check, build e lint dos arquivos afetados.

5\. Evidências visuais

Consolide as evidências dos incrementos A, B, C e D.

Preserve:

\- Capturas reais.
\- Comparações antes e depois.
\- Matrizes de inspeção.
\- Referências consultadas.
\- Resoluções verificadas.
\- Defeitos encontrados e corrigidos.
\- Limitações.

O prototipomuv deve permanecer identificado exclusivamente como referência visual.

Preserve o registro da indisponibilidade dos frames editáveis do Figma e da inconsistência do menu compartilhado em 320 px.

6\. Pendências externas

Mantenha identificados:

\- Exposição indevida de eventos operacionais pelo RF014.
\- Comportamento do filtro padrão de período do RF014.
\- Corte visual no menu compartilhado em 320 px.
\- Decisões P07, P08 e P10.

Diferencie pendências impeditivas de aceite, melhorias futuras e itens fora do escopo.

Não encerre R9 ou R9.D enquanto seus critérios obrigatórios não forem satisfeitos.

Não modifique funcionalidades pertencentes aos responsáveis pelos demais requisitos.

7\. Entrega acadêmica

Organize a documentação para demonstrar o processo de desenvolvimento com OpenSpec:

\- Contexto anterior à revisão.
\- Proposta inicial.
\- Decisões humanas.
\- Especificações e cenários.
\- Design técnico.
\- Decomposição das tarefas.
\- Implementação incremental.
\- Validação automatizada.
\- Inspeção visual.
\- Revisões e correções.
\- Evidências.
\- Limitações.

Preserve a sequência cronológica das interações reais.

Diferencie a implementação original do RF010 da rodada posterior de revisão.

Registre este prompt integralmente como a décima terceira interação em prompts.md.

8\. Preparação do checkpoint final

Apresente uma proposta de commits locais para o Incremento C e a documentação final.

Identifique os arquivos que pertencem a cada commit.

Verifique que as evidências relevantes estão preservadas fora de backend/target.

Apresente a situação final das tarefas R1–R10 e das respectivas subtarefas.

Marque R10 somente se todos os seus critérios estiverem efetivamente atendidos.

Restrições

\- Não implemente funcionalidades adicionais.
\- Não altere regras de negócio.
\- Não modifique o RF014.
\- Não implemente P07, P08 ou P10.
\- Não faça git add, commit, push, merge, rebase ou archive.
\- Não declare o RF010 integralmente concluído enquanto houver critérios obrigatórios pendentes.

Apresente o relatório consolidado e interrompa o trabalho para revisão humana.
```

## Décima quarta interação da rodada de revisão

```text
RF010 — Fechamento das lacunas de aceite OpenSpec

A consolidação final identificou 48 cenários integralmente cobertos e 10 parcialmente cobertos, de um total de 58 cenários obrigatórios.

Antes do versionamento final, execute uma rodada direcionada exclusivamente à resolução das lacunas internas do RF010.

1\. Preparação

Trabalhe exclusivamente em "/workspaces/MUV-rf010", na branch "estudo/sprint-2-rf010-openspec-revisao".

Preserve os cinco commits existentes e todas as alterações locais do Incremento C.

Leia o AGENTS.md, os artefatos OpenSpec e a matriz:

"docs/rf010-incremento-c/matriz-rastreabilidade.md"

Identifique nominalmente os dez cenários parcialmente cobertos.

Classifique cada um como:

\- Divergência funcional do RF010.
\- Lacuna de testes.
\- Lacuna de evidência.
\- Dependência de outro requisito.
\- Limitação de infraestrutura.

Não faça uma nova auditoria geral. Trabalhe diretamente sobre as lacunas identificadas.

2\. Correção autorizada — Encerramento durante execução

Autorizo a correção da mensagem apresentada quando alguém tenta encerrar sem conclusão um frete ainda em execução.

Preserve a recusa da operação e o contrato HTTP existente.

A mensagem deve orientar explicitamente o usuário:

“Para encerrar o frete sem conclusão, registre primeiro uma interrupção da execução.”

Adapte a redação aos padrões existentes, mantendo o significado exigido pela especificação.

Não permita a transição direta de EM_EXECUCAO para ENCERRADO_SEM_CONCLUSAO.

Preserve autorização, validação transacional, idempotência e ausência de efeitos colaterais.

Crie ou adapte os testes necessários para verificar a mensagem e a preservação do estado do frete.

3\. Jornada do autônomo pela interface

Execute uma jornada integrada iniciada pelos formulários reais da aplicação.

Utilize exclusivamente dados fictícios e ambiente isolado.

Verifique, conforme os fluxos disponíveis:

1\. Cadastro da conta.
2\. Autenticação.
3\. Cadastro e habilitação profissional.
4\. Cadastro e habilitação do veículo.
5\. Autorizações necessárias.
6\. Contratação.
7\. Autodesignação.
8\. Início da execução.
9\. Registro de ocorrência.
10\. Interrupção.
11\. Ocorrência durante interrupção.
12\. Retomada.
13\. Conclusão pelo RF012.

Verifique Pessoas e Encomendas e um cenário independente de encerramento sem conclusão.

Identifique expressamente quais etapas foram realizadas pela interface, quais utilizaram APIs e quais dependeram de fixtures.

Não declare a jornada integralmente executada pela interface caso alguma etapa obrigatória tenha sido substituída por preparação direta.

Se encontrar um impedimento pertencente a outro requisito, registre a evidência e preserve a funcionalidade existente.

4\. Demais cenários parcialmente cobertos

Para cada cenário da matriz:

\- Identifique o critério ainda não comprovado.
\- Consulte a implementação correspondente.
\- Execute os testes ou verificações que faltam.
\- Registre evidências reais.
\- Atualize sua classificação somente quando houver comprovação suficiente.

Autorizo a ampliação dos testes próprios do RF010.

Caso seja identificada outra divergência funcional, apresente-a para aprovação antes de alterar o comportamento.

Não modifique especificações apenas para fazer o código existente parecer correto.

5\. Inspeção visual

Inspecione as interfaces afetadas pelas correções e os percursos realizados.

Verifique as larguras de 320, 390, 768, 1024 e 1360 px, conforme aplicável.

Abra efetivamente as capturas produzidas.

Utilize os JPEGs aprovados, o Figma disponível e o prototipomuv exclusivamente como referências visuais.

Registre os resultados e as limitações.

6\. Validação final

Execute os testes pertinentes às alterações e aos cenários anteriormente parciais.

Execute:

\- Build do frontend.
\- ESLint dos arquivos afetados.
\- Testes Java e integração com PostgreSQL isolado.
\- Testes de sistema pertinentes.
\- Testes Node pertinentes.
\- OpenSpec estrito.
\- git diff --check.

Preserve as evidências relevantes fora de backend/target.

Diferencie resultados desta rodada de resultados históricos.

7\. Atualização documental

Atualize:

\- Matriz de rastreabilidade.
\- tasks.md.
\- implementation-report.md.
\- prompts.md.
\- Índice das evidências acadêmicas.

Registre este prompt integralmente como a décima quarta interação da rodada de revisão.

Apresente uma tabela comparativa dos dez cenários inicialmente parciais, mostrando:

\- Identificador.
\- Lacuna inicial.
\- Ação executada.
\- Evidência obtida.
\- Situação final.
\- Dependência restante.

Informe a nova quantidade de cenários integralmente cobertos e parcialmente cobertos.

Restrições

Não altere o RF014.

Não modifique componentes compartilhados de outros requisitos sem autorização.

Não implemente P07, P08 ou P10.

Não importe regras de negócio do prototipomuv.

Não encerre R9, R9.D ou R10 artificialmente.

Não faça commit, push, merge, rebase ou OpenSpec archive.

Interrompa o desenvolvimento após esta rodada direcionada e apresente os resultados para revisão humana.
```

## Décima quinta interação da rodada de revisão

```text
RF010 — Ajustes finais de interface e critérios de aceite

A rodada anterior fechou sete dos dez cenários parciais. A matriz registra 55 de 58 cenários integralmente cobertos.

Execute uma rodada final direcionada aos problemas remanescentes que estejam dentro da responsabilidade do RF010.

1\. Preparação

Trabalhe exclusivamente em "/workspaces/MUV-rf010", na branch "estudo/sprint-2-rf010-openspec-revisao".

Preserve o HEAD de referência c23a8fd, os cinco commits existentes e todas as alterações locais posteriores.

Leia o AGENTS.md, os artefatos OpenSpec, a matriz de rastreabilidade e o relatório da rodada 14.

Não realize uma nova auditoria geral.

2\. Cenário 34 — Efeito da interrupção

Autorizo a correção textual da interface para explicitar que a interrupção mantém a designação vigente.

Antes da confirmação, informe claramente que:

\- A execução ficará interrompida.
\- O motorista e o veículo atualmente designados serão mantidos.
\- A interrupção não representa cancelamento nem conclusão.

Adapte o texto aos padrões existentes da interface.

Não introduza regras de reserva ou ocupação de recursos.

Não altere o comportamento funcional da interrupção.

Crie ou adapte os testes necessários para verificar a mensagem e a preservação da designação.

3\. Formulário desatualizado

Autorizo a correção da inconsistência contextual identificada no formulário aberto antes da retomada.

Quando uma operação for recusada porque o contexto do frete mudou:

\- Informe claramente que a operação não foi realizada.
\- Disponibilize a atualização do acompanhamento.
\- Evite apresentar cabeçalhos ou botões de retorno que sugiram uma interrupção ainda vigente quando ela já foi resolvida.
\- Preserve os dados informados até uma ação explícita de descarte ou atualização, conforme os contratos existentes.
\- Preserve autorização, idempotência e validação transacional.

Não reaplique automaticamente uma operação recusada.

Verifique o comportamento do retorno e da atualização após o conflito.

4\. Diagnóstico do CORS no cadastro de veículos

Investigue o HTTP 403 encontrado durante a jornada do autônomo.

Identifique:

\- Origem utilizada pelo frontend.
\- Destino da requisição.
\- Configuração do proxy.
\- Requisição preflight, quando aplicável.
\- Cabeçalhos de origem e resposta.
\- Configuração CORS vigente.
\- Autenticação e proteção CSRF.
\- Diferenças entre o ambiente isolado e o ambiente normal da aplicação.

Determine se a recusa decorre do ambiente de testes ou de uma divergência funcional do cadastro de veículos.

Autorizo ajustes exclusivamente na preparação do ambiente de testes, quando necessários e compatíveis com o contrato existente.

Não desabilite CORS, CSRF ou autenticação.

Não amplie origens permitidas indiscriminadamente.

Não modifique o RF004 sem autorização específica.

Caso seja identificado um defeito no requisito vizinho, produza evidência e encaminhamento para seu responsável.

5\. Cenário 58 — Jornada do autônomo

Se o impedimento do ambiente puder ser resolvido dentro do escopo autorizado, retome a jornada do autônomo pelos formulários reais.

Procure substituir as etapas anteriormente realizadas por APIs por interações reais na interface, quando disponíveis.

Registre separadamente:

\- Etapas realizadas pela interface.
\- Etapas realizadas pela API oficial.
\- Etapas preparadas por fixtures.
\- Impedimentos externos.

Verifique os desfechos nas modalidades Pessoas e Encomendas.

Não declare cobertura integral sem atender efetivamente todos os critérios do cenário.

6\. Pendências RF014

Preserve os achados relacionados à exposição de eventos operacionais e ao filtro padrão de período.

Não altere o RF014.

Mantenha o cenário 57 parcial enquanto o critério obrigatório permanecer insatisfeito.

7\. Validação funcional e visual

Execute os testes pertinentes às alterações.

Reexecute integralmente a seleção Java anteriormente afetada pela falha na sequência de IDs da fixture.

Não considere uma reexecução isolada suficiente para afirmar que a seleção completa está aprovada.

Verifique a interface nas larguras de 320, 390, 768, 1024 e 1360 px, conforme aplicável.

Abra efetivamente as capturas.

Utilize o prototipomuv exclusivamente como referência visual.

Execute build, lint, testes pertinentes, OpenSpec estrito e git diff --check.

8\. Documentação

Atualize:

\- Matriz de rastreabilidade.
\- tasks.md.
\- implementation-report.md.
\- prompts.md.
\- Índice das evidências.

Registre este prompt integralmente como a décima quinta interação da rodada de revisão.

Preserve as evidências relevantes fora de backend/target.

Apresente a classificação atualizada dos cenários 34, 57 e 58, os resultados dos testes e as pendências externas.

Restrições

Não amplie o escopo funcional do RF010.

Não implemente P07, P08 ou P10.

Não modifique requisitos de outros integrantes sem autorização.

Não altere a especificação para ocultar lacunas de implementação.

Não faça commit, push, merge, rebase ou archive.

Não encerre artificialmente R9, R9.D ou R10.

Interrompa o desenvolvimento após esta rodada para revisão humana.
```

## Décima sexta interação da rodada de revisão

```text
RF010 — Checkpoint final da implementação com OpenSpec

Os resultados da rodada 15 foram revisados.

Autorizo o versionamento local das alterações restantes do RF010, referentes ao Incremento C, às regressões, aos ajustes dos critérios de aceite e à consolidação das evidências acadêmicas.

1\. Preparação

Trabalhe exclusivamente em "/workspaces/MUV-rf010".

Branch: "estudo/sprint-2-rf010-openspec-revisao".

HEAD de referência: "c23a8fd".

Leia o AGENTS.md.

Preserve os cinco commits existentes e todas as alterações locais das rodadas posteriores.

Confira o estado do Git, os worktrees, o índice, os arquivos modificados e os arquivos não rastreados.

2\. Revisão do checkpoint

Revise integralmente o diff desde c23a8fd.

Confirme que:

\- P01 a P06 estão implementadas ou verificadas no recorte autorizado.
\- A matriz registra 56 cenários cobertos e dois parciais.
\- Os cenários 57 e 58 permanecem parciais pelas dependências e lacunas documentadas.
\- A correção do cenário 34 está acompanhada de evidência.
\- O tratamento do formulário desatualizado preserva os dados, evita reenvio automático e informa que a operação não foi realizada.
\- O diagnóstico de CORS não introduziu alterações indevidas no RF004 ou nas políticas de segurança.
\- A alteração no RF009 se restringe ao contrato de leitura aprovado.
\- Não foram introduzidas funcionalidades fora do escopo.

Não altere funcionalidades nesta etapa.

3\. Documentação e evidências

Consolide os registros das rodadas 12 a 15.

Preserve todos os resultados reais, incluindo falhas iniciais, reexecuções e limitações.

Registre este prompt integralmente como a décima sexta interação em prompts.md.

Confira a integridade das evidências acadêmicas e dos arquivos ZIP.

Preserve as evidências relevantes fora de backend/target.

Não inclua credenciais, dados pessoais reais, bancos de teste, dependências instaladas, arquivos temporários ou evidências sensíveis da falha de autorização do RF014.

Mantenha o prototipomuv identificado exclusivamente como referência visual.

4\. Commits locais autorizados

Organize o trabalho em commits pequenos e coerentes.

Utilize como referência a seguinte divisão:

1\. "feat(rf010): bloquear início e retomada com acordo pendente"
2\. "test(rf010): validar concorrência e regressão de acordos"
3\. "fix(rf010): aprimorar mensagens e tratamento de contexto desatualizado"
4\. "test(rf010): ampliar cobertura dos cenários de aceite"
5\. "docs(rf010): consolidar implementação OpenSpec e evidências finais"

Ajuste a divisão, se necessário, para preservar a coerência entre código e testes.

Utilize caminhos explícitos e staging parcial quando necessário.

Antes de cada commit, revise:

\- git diff --cached --check
\- git diff --cached --stat
\- git diff --cached

Não utilize git add . indiscriminadamente.

5\. Validação final do checkpoint

Após os commits, execute:

git status --short --branch
git log --oneline 838f8d4..HEAD
git diff --check
git diff --stat 838f8d4 HEAD
openspec status --change rf010-acompanhamento-execucao-ocorrencias
openspec validate rf010-acompanhamento-execucao-ocorrencias --strict

Execute também build, lint dos arquivos afetados e compilação Maven de código e testes.

Confirme a integridade dos pacotes de evidências.

Diferencie as verificações executadas nesta rodada dos testes realizados nas rodadas anteriores.

6\. Situação do aceite

Preserve:

\- R9 aberta.
\- R9.D aberta.
\- R10 aberta enquanto seus critérios obrigatórios não estiverem integralmente satisfeitos.
\- Cenários 57 e 58 parcialmente cobertos.
\- Achados do RF014 encaminhados para resolução externa.
\- Pendência visual do menu compartilhado em 320 px.
\- P07, P08 e P10 pendentes.
\- P09 e P11 fora do escopo.

Diferencie a conclusão da implementação do recorte próprio do RF010 do aceite integral do requisito no sistema integrado.

7\. Entrega

Apresente:

\- Hash e mensagem dos novos commits.
\- Arquivos incluídos em cada commit.
\- HEAD final.
\- Estado da árvore de trabalho.
\- Resultados reais das validações.
\- Matriz final de cobertura.
\- Situação dos artefatos OpenSpec.
\- Localização das evidências acadêmicas.
\- Pendências externas.

Restrições

Não faça push, merge, rebase ou reset destrutivo.

Não execute OpenSpec archive.

Não modifique outros requisitos ou worktrees.

Não implemente novas funcionalidades.

Não declare 100% de cobertura ou aceite integral do RF010.

Interrompa o trabalho após o versionamento local para revisão humana.
```

## Décima sétima interação da rodada de revisão

```text
RF010 — Publicação do checkpoint final OpenSpec

Autorizo exclusivamente a publicação da branch de estudo da revisão do RF010.

Contexto

\- Repositório: carlosrodrigueszx/MUV.
\- Diretório: "/workspaces/MUV-rf010".
\- Branch: "estudo/sprint-2-rf010-openspec-revisao".
\- HEAD de referência: "4fa30e0".

Procedimento

1\. Leia o AGENTS.md.
2\. Confira a branch atual, o HEAD, os worktrees, a árvore de trabalho e o endereço do remote origin.
3\. Confirme a preservação dos dez commits da revisão.
4\. Verifique a existência da branch remota e possíveis divergências.
5\. Confira a integridade e o tamanho dos pacotes acadêmicos.
6\. Verifique que não serão publicadas credenciais, dados pessoais reais, bancos de teste, arquivos temporários ou evidências sensíveis da falha de autorização do RF014.
7\. Registre este prompt integralmente como a décima sétima interação em prompts.md.
8\. Valide o OpenSpec em modo estrito e execute git diff --check.
9\. Crie um commit exclusivamente documental para registrar esta interação.
10\. Publique somente a branch autorizada:

git push -u origin estudo/sprint-2-rf010-openspec-revisao

11\. Confirme a correspondência entre o HEAD local e a referência remota após a publicação.

Situação do aceite

Preserve:

\- 56 dos 58 cenários integralmente cobertos.
\- Cenários 57 e 58 parcialmente cobertos.
\- R9, R9.D e R10 abertas.
\- Pendências externas do RF014.
\- Pendência visual do menu compartilhado em 320 px.
\- P07, P08 e P10 pendentes.
\- P09 e P11 fora do escopo.

Diferencie a conclusão funcional do recorte aprovado do aceite integral do RF010.

Restrições

Não publique alterações na main.

Não utilize force push.

Não abra pull request.

Não execute merge, rebase ou reset destrutivo.

Não execute OpenSpec archive.

Não modifique outros requisitos, branches ou worktrees.

Não implemente novas funcionalidades.

Entrega

Apresente:

\- URL da branch publicada.
\- Hash do HEAD local.
\- Hash da referência remota.
\- Histórico dos commits publicados.
\- Estado final da árvore de trabalho.
\- Resultados reais das verificações.
\- Pendências restantes.

Interrompa o trabalho após a publicação.
```
