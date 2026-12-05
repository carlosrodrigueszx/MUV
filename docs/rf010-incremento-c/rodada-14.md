# Fechamento direcionado das lacunas de aceite

Base `c23a8fd`, branch `estudo/sprint-2-rf010-openspec-revisao`. A matriz passou de **48 cobertos e 10 parciais** para **55 cobertos e 3 parciais**. Os números abaixo seguem a ordem dos cenários do OpenSpec.

| ID e cenário | Classe e lacuna inicial | Ação e evidência desta rodada | Situação | Dependência restante |
| --- | --- | --- | --- | --- |
| 19 — Legado sem referência verificável | Lacuna de evidência. Faltava relacionar o GET e o POST no mesmo frete legado. | Reexecutado e identificado `recusaOcorrenciaEmContextoDeInterrupcaoInvalido`. O legado interrompido conserva o histórico e não oferece ações. A tentativa direta recebe 409, sem escrita. | Coberto | — |
| 24 — Retomada após substituição de recursos | Lacuna de testes. Faltava a retomada depois da substituição pelo RF009. | Estendido `exigeInterrupcaoAntesDeSubstituirDuranteExecucao`. O novo motorista usa referência vigente e revisão 2, retoma com HTTP 200 e recebe a autoria devida. A interrupção conserva o autor original. | Coberto | — |
| 28 — Tentativa de encerrar diretamente uma execução ativa | Divergência funcional. Recusa correta com orientação genérica. | Mudança em `TransicaoFreteService`. MockMvc confirmou 409 e a mensagem específica com estado, histórico, recibo e notificações preservados. Selenium exibiu a orientação em um formulário aberto antes da retomada. | Coberto | — |
| 32 — Preencher os dados antes da confirmação | Lacuna de testes. Faltava observar o banco com o formulário ainda aberto. | Selenium preencheu os formulários de ocorrência e interrupção e comparou a linha do frete e contagens de eventos, avisos e recibos no PostgreSQL. | Coberto | — |
| 34 — Rever o efeito da interrupção | Lacuna de evidência inicial. A inspeção direcionada mostrou uma divergência de apresentação. | Selenium e pranchas confirmam estado resultante, preservação de autoria e justificativa, recursos atuais visíveis e inexistência de gravação no preenchimento. O painel não afirma que a designação será mantida. | Parcial | Aprovação para explicitar a preservação dos recursos na interface. |
| 35 — Voltar sem registrar ocorrência ou interrupção | Lacuna de testes. Faltava verificar as duas rotas de retorno com formulário preenchido. | Selenium voltou ao resumo nos dois casos. O snapshot persistido permaneceu igual, com frete em execução. | Coberto | — |
| 46 — Tentar cancelar um frete interrompido | Lacuna de evidência. O caso RF011 já existia, sem execução localizada. | Executadas as cinco variantes de `FreightCancellationIntegrationTest#rejectsStateChangedAfterOpeningPage`, incluindo `INTERROMPIDO`. A tentativa recebeu 409 e preservou os registros. | Coberto | — |
| 47 — Aplicabilidade por frete, estado e revisão | Lacuna de testes. Faltava acordo pendente em outro frete. | `acordoDeOutroFreteNaoBloqueiaInicioNemRetomada` verifica GET e POST dos dois fretes nos dois estados. As verificações existentes de pendência vigente, revisão antiga, aceite e rejeição passaram na mesma seleção. | Coberto | — |
| 57 — Abrir pelo portal do motorista ou histórico do prestador | Dependência externa. Filtro padrão do RF014. | Conferidos o percurso e as capturas de D. O atalho com período explícito, o portal e a rota direta têm evidência. A correção do filtro padrão continua externa e não foi reexecutada como se estivesse disponível. | Parcial | RF014 |
| 58 — Autônomo habilitado percorre o fluxo normal | Lacuna de evidência inicial na interface. A tentativa encontrou limitação de ambiente no formulário de veículos e seguiu por APIs em parte da preparação. | Cadastro, habilitação profissional, autenticação e ações operacionais passaram no navegador. Pessoas e Encomendas chegaram a `CONCLUIDO`; uma terceira Encomenda chegou a `ENCERRADO_SEM_CONCLUSAO`. Estado e autoria foram reconferidos após recarregar. | Parcial | Percurso integral de preparação pela interface e verificações que dependem do RF014. |

## Jornada por canal

| Canal | Etapas e evidências |
| --- | --- |
| Interface real | Cadastro da conta autônoma, seleção de perfil e modalidades, envio da habilitação profissional e login. Em cada frete, início, ocorrência em execução, interrupção, ocorrência durante interrupção. Nos dois percursos de conclusão, retomada e conclusão pelo formulário RF012. No terceiro percurso, encerramento sem conclusão pelo formulário RF010. Reabertura da rota para verificar persistência. |
| APIs oficiais | Conferência da habilitação profissional e da sessão, solicitação e aprovação administrativa das duas modalidades, cadastro dos veículos depois de recusa do formulário local, conferência da elegibilidade por designação, solicitação, proposta, aceite e autodesignação, e leitura final da autoria e desfecho. O cadastro das contas auxiliares de cliente e administrador também usou a API. |
| Fixture | Atribuição da função de administrador à conta sintética no schema descartável. O autônomo, seus veículos, a designação e os fretes usados nos desfechos não foram inseridos diretamente no banco. |

No ambiente isolado, a submissão do formulário de veículos retornou **403 por CORS**. A API oficial registrou os veículos com 201 e o RF009 aceitou ambos no uso correspondente. É um impedimento observado no ambiente de teste, sem conclusão sobre outros ambientes. O percurso foi híbrido. Cancelamento, notificações e histórico geral conservaram a cobertura anterior por suíte, com cancelamento em interrupção reexecutado nesta rodada. A jornada do autônomo conferiu o histórico operacional RF010 e não repetiu a auditoria geral de RF014.

## Validações desta rodada

- **Java e PostgreSQL 16 descartável.** A seleção inicial teve 81 casos, 80 aprovados e uma falha. A fixture de substituição inseria IDs históricos manuais sem avançar a sequência. O novo evento da interrupção ficava com ID menor que os eventos históricos, e o GET não encontrava uma interrupção vigente. O teste passou isoladamente após alinhar a sequência da fixture, sem mudança em código de produção para esse cenário. Uma tentativa intermediária foi interrompida pelo ambiente. A seleção e a reexecução referem-se aos mesmos casos, sem soma.
- **Selenium.** A verificação isolada de preenchimento e retorno passou inicialmente. Na seleção final, dois casos passaram, incluindo a reapresentação da orientação de encerramento no formulário desatualizado. A repetição do primeiro caso não entra como teste distinto.
- **Node, build e lint.** Os 35 testes Node passaram. Build e ESLint passaram, com aviso de tamanho de chunk no build.
- **OpenSpec e Git.** Validação estrita e `git diff --check` passaram. O HEAD e o índice foram preservados.
- **Infraestrutura.** Houve aviso de correspondência CDP do Chromium 131. A inicialização manual passou a usar as classes compiladas por falta de dependências do plugin Maven offline. A execução visual usou a build servida localmente, após o Vite dev produzir uma página sem conteúdo na tentativa inicial.

## Inspeção visual

O [pacote visual](rodada-14-capturas.zip) reúne as capturas de página inteira e pranchas em 320, 390, 768, 1024 e 1360 px para interrupção, recusa do encerramento e desfechos. Foram abertas as oito pranchas e os originais selecionados, incluindo o formulário de interrupção em 390 px e as confirmações de cadastro e tentativa de veículo. A mensagem de recusa aparece antes do botão desabilitado, com foco no alerta verificado pelo Selenium. Os estados operacionais e a linha do tempo permanecem legíveis abaixo da dobra. O cabeçalho e o botão de retorno do formulário antigo ainda fazem referência à interrupção já superada. O ajuste desse contexto fica para aprovação humana.

A inspeção usou os JPEGs aprovados, os recortes disponíveis do Figma e o prototipomuv exclusivamente como referências visuais. Os frames editáveis do Figma seguiram indisponíveis. O corte preexistente da navegação compartilhada em 320 px ficou visível no portal do autônomo e permanece fora da responsabilidade desta mudança.
