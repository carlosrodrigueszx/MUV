# RF009 — Complemento da sprint 3

## Origem e recorte

Recorte preparado para entrega a partir dos documentos existentes na main; não é um novo documento alegadamente usado durante o desenvolvimento. A sprint 2 entregou o núcleo organizacional (tarefas 1 a 8), mas manteve abertas as tarefas 9 e 10. Esta pasta contém somente o complemento do autônomo e as integrações finais.

Fontes: `openspec/changes/rf009-designacao-recursos/{proposal,design,tasks,implementation-report}.md` na revisão indicada no manifesto da entrega. O requisito completo continua preservado no histórico e na pasta original.

## Requisitos do complemento

- Resolver o prestador autônomo como motorista da própria execução, usando a mesma conta, sem duplicar credenciais.
- Garantir identidade e vínculo próprio para cadastros novos e legados, de forma transacional, idempotente e protegida contra concorrência.
- Na designação inicial e substituição direta do autônomo, selecionar somente o veículo, resolvendo o motorista no servidor e respeitando a revisão do frete.
- Exigir novo acordo e vínculo previamente verificado para propor outro profissional; não alterar o frete antes do aceite.
- Validar a contratação real RF008 → RF009 para organização e autônomo, e os bloqueios e transições RF009 → RF010.

## Critérios e evidências

Os critérios verificáveis deste recorte são as tarefas 9.1 a 9.8 e 10.1 a 10.4 em [tasks.md](tasks.md). As decisões existentes estão em [design.md](design.md), e os acréscimos ao relatório posteriores à sprint 2 estão em [implementation-report.md](implementation-report.md).
