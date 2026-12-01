# RF009 — Relato histórico do complemento da sprint 3

Trecho acrescentado após a sprint 2. Os resultados são registros anteriores, não testes executados nesta reorganização. Menções ao OpenSpec descrevem o histórico do arquivo.

## Validação da identidade autônoma — 23/11/2026

- `DesignacaoSystemTest` passou com 2 testes Selenium, sem falhas ou erros, em 17,90 s, contra Chrome headless, Vite, API Spring e PostgreSQL reais.
- O cenário organizacional anterior continuou aprovado. O novo cenário cobre autônomo recém-cadastrado pelo RF001 e conta legada com habilitação cifrada, materializada sob demanda.
- Para ambos os autônomos, a interface apresentou apenas o seletor de veículo, manteve o salvamento bloqueado sem seleção e retirou visualmente o aviso de recursos pendentes após a confirmação.
- As consultas ao banco confirmaram `PRONTO_INICIO`, veículo escolhido, motorista cuja `usuario_id` é a conta titular e um único vínculo próprio `VERIFICADO`.
- O fixture de limpeza passou a remover também a conta nova e os recursos dinâmicos controlados pelo teste, sem atingir contas externas ao cenário.

## Integração real RF008 → RF009 — 23/11/2026

- Criado `ContratacaoDesignacaoIntegrationTest`, com preparação isolada apenas de contas e recursos; nenhum frete é inserido ou ajustado manualmente.
- Em cada cenário, `PropostaService` registra a proposta e `ContratacaoService` realiza o aceite, produzindo o frete real em `AGUARDANDO_DESIGNACAO`; o identificador devolvido é consumido diretamente pelo RF009.
- Organização e autônomo foram designados com sucesso, chegaram a `PRONTO_INICIO` e produziram um evento `DESIGNACAO` completo.
- Execução: 2 testes, sem falhas ou erros, em 5,847 s, no PostgreSQL com as 12 migrations disponíveis até a V11.

## Bloqueio da integração RF010 — 23/11/2026

- O RF010 ainda não está integrado à revisão atual: não existem endpoint, controller, serviço ou migration de início, interrupção e retomada da execução.
- O relatório do RF011 também registra expressamente que esta base ainda não possui o comando de início do RF010 e testa somente seu contrato SQL previsto.
- Por isso, as tarefas 10.2, 10.3 e 10.4 permanecem abertas. O RF009 não será declarado completo nem arquivado até o RF010 ser integrado e sua regressão real ser executada.

## Integração real RF009 → RF010 — 25/11/2026

- A `main` com o RF010 foi integrada à branch do RF002/RF009 no commit `31f91fc`; as migrations do RF010 ocupam V11–V16 e a migration ainda não publicada do RF002 foi renumerada para V17, sem alterar migrations já integradas.
- O fixture integrado do RF010 passou a fornecer veículo próprio ao autônomo e habilitação cifrada controlada pelo teste, eliminando a antiga expectativa temporária de que a identidade autônoma permaneceria bloqueada.
- Antes da designação, a conta autônoma não é motorista atual e recebe `403` ao tentar iniciar; o frete permanece em `AGUARDANDO_DESIGNACAO` sem escrita parcial.
- Depois da designação somente com veículo, o servidor materializa o próprio autônomo como motorista, muda o frete para `PRONTO_INICIO` e o RF010 permite o início pelo titular, resultando em `EM_EXECUCAO`.
- A substituição em `EM_EXECUCAO` retorna conflito e não altera recursos. Após uma interrupção válida pelo RF010, a substituição justificada muda o motorista, incrementa a revisão e conserva o estado `INTERROMPIDO`.
- Comando executado: `./mvnw test -Dtest=ExecucaoFreteIntegrationTest`, usando PostgreSQL isolado com as 19 migrations até V17. Resultado: 7 testes, 0 falhas, 0 erros, `BUILD SUCCESS`.

## Revisão final do escopo e do diff — 25/11/2026

- O diff contra `origin/main` contém o RF002 e a conclusão do RF009 na mesma branch, conforme a divisão de requisitos do responsável. Os únicos arquivos do RF010 alterados nesta conclusão são `ExecucaoFreteIntegrationTest` e `rf010-consulta.sql`, necessários para substituir a expectativa temporária pelo contrato definitivo do autônomo e validar a fronteira RF009/RF010.
- Arquivos compartilhados previamente autorizados permanecem limitados a `AuthService`, `AuthRepository`, `AuthSecurityConfig`, `Router.tsx`, `ProviderLayout` e ao teste/fixture integrado do RF010. A revisão não encontrou marcadores de conflito nem alterações nos `package-lock.json` locais.
- Endpoints entregues pelo RF009: `GET` e `POST /api/prestador/fretes/{id}/designacao`, `POST /api/prestador/fretes/{id}/substituicoes`, `GET /api/cliente/fretes/{id}/designacao` e `POST /api/cliente/fretes/{freteId}/acordos/{acordoId}/resposta`.
- Persistência do RF009 permanece na migration integrada `V9__rf009_designacao_recursos.sql`. Após a sincronização, o conjunto ordenado segue V10/V10.1, RF010 em V11–V16 e RF002 em V17, validado pelo Flyway em banco limpo.
- O portal do prestador mantém as rotas `/prestador/fretes/:id/designacao` e `/prestador/fretes/:id/substituicao`, sem dados demonstrativos no código de produção. A consulta do cliente permanece API-only porque não existe frame aprovado para uma tela própria do RF009.
- Volume, categoria veicular e conflito de agenda continuam fora da validação de compatibilidade porque o cadastro atual não possui dados suficientes. A substituição em execução ativa continua bloqueada até a interrupção pelo RF010.
- Arquivos locais não relacionados preservados fora do diff de implementação atual: lock temporário do documento e `package-lock.json` vazios na raiz e no backend.
- `git diff --check` foi aprovado e a busca por marcadores de conflito não encontrou ocorrências nos fontes ou artefatos versionados.

## Regressão final e conclusão — 25/11/2026

- Frontend: `npm run build` aprovado e `node --test test/*.test.mjs` aprovou 2 testes, sem falhas. O build emite somente o aviso informativo de chunk principal acima de 500 kB.
- RF002: 12 testes aprovados entre autorização, segurança, controller, persistência, rollback, concorrência e consumidores, sem falhas ou erros, em PostgreSQL exclusivo com Flyway até V17.
- RF008/RF009: a suíte consolidada de 11 classes aprovou 51 testes de compatibilidade, repositório, serviço, HTTP, persistência, substituição, acordo, cliente, identidade autônoma e contratação real, sem falhas ou erros.
- RF009/RF010: `RegrasExecucaoTest`, `ExecucaoFreteIntegrationTest` e `TransicaoFreteIntegrationTest` aprovaram 44 testes, incluindo início, interrupção, retomada, concorrência e a fronteira de substituição, sem falhas ou erros.
- Total da validação final: 109 testes automatizados aprovados, além do build do frontend. Nenhuma tarefa obrigatória do RF009 permanece aberta.
- O RF009 está implementado e validado. A sincronização da especificação principal e o arquivamento da mudança permanecem como etapa de governança do OpenSpec após a revisão da equipe.
