# Checkpoint de desenvolvimento do RF010

Branch `estudo/sprint-2-rf010-openspec-revisao`, base local `838f8d4`. O checkpoint reúne os incrementos A e B, a auditoria visual e o recorte independente de D. R1 e R9.D seguem abertas. C depende do aceite formal do contrato RF009.

## Evidências preservadas

| Rodada | Resultados registrados | Seleção preservada |
| --- | --- | --- |
| A — P03 e P04 | 48 testes Java, 8 Selenium e 35 Node aprovados, conforme o relatório da rodada. | Três imagens da linha do tempo em 320, 390 e 1360 px. Os arquivos disponíveis em `target` foram atualizados pela reexecução Selenium de D. |
| B — P01 | 57 testes Java, 8 Selenium e 35 Node aprovados. | Três imagens da ocorrência durante interrupção em 320, 390 e 1360 px, também atualizadas pela reexecução de D. |
| Auditoria visual | 56 testes Java e 35 Node aprovados na auditoria principal. A coleta produziu 110 capturas antes e 110 depois. Todas foram vistas em pranchas e oito originais por rodada foram abertos individualmente. | Cinco variações em cinco larguras, com pares antes/depois de ocorrência interrompida, interrupção, linha do tempo, carregamento e erro. A matriz selecionada distingue os métodos de inspeção. |
| D — P05 e P06 | 78 testes Java, 17 Selenium e 35 Node aprovados nas execuções registradas. | As 40 capturas, oito pranchas, matriz visual e o recorte Flyway que comprova V26 a V29 no PostgreSQL descartável. |

Os números são por rodada e incluem suítes repetidas. Os testes não foram reexecutados no checkpoint. Os [resultados extraídos](resultados-extraidos.txt) preservam apenas contagens, suítes e marcadores de sucesso dos logs disponíveis. As evidências de A que não tinham log independente disponível foram mantidas como registros no [relatório de implementação](../../openspec/changes/rf010-acompanhamento-execucao-ocorrencias/implementation-report.md). O [ZIP](capturas-e-matrizes.zip) contém 96 capturas, oito pranchas e três arquivos de evidência textual. As matrizes indicam os caminhos relativos aos seus diretórios após a extração.

As capturas selecionadas são da aplicação oficial com contas e dados fictícios. As referências JPEG já versionadas permanecem nos [artefatos OpenSpec](../../openspec/changes/rf010-acompanhamento-execucao-ocorrencias/evidencias/referencias/). A cópia para versionamento reúne somente imagens de execução e recortes textuais. Logs brutos, cookies, chaves, scripts de ambiente, dependências e referências visuais externas com avatares ficam fora do pacote.

## Achados e dependências

- **RF014.** O teste isolado confirmou a exposição de dois eventos operacionais a um prestador com proposta encerrada. Para a mesma conta e o mesmo frete, o acompanhamento RF010 retornou 403. O encaminhamento foi entregue ao solicitante para repasse ao responsável. A cópia detalhada e o retorno sintético da API ficaram em `docs/testes/rf010-checkpoint-reservado/`, caminho local ignorado pelo Git.
- **RF014, período.** A entrada padrão não exibiu o frete de dezembro. O atalho funcionou com o período explícito na URL. O seletor continuou exibindo novembro.
- **Navegação compartilhada.** A faixa do menu em 320 px ainda exibe parte do próximo item. A correção é externa ao RF010.
- **Flyway.** A sequência V26–V28 de `main` mais V29 local foi validada em esquema descartável. Reconferir a sequência na base de integração. A colisão histórica de V23 do PR #42 permanece registrada como risco.
- **Depois de C.** Repetir as verificações de início, retomada, revisão, concorrência com acordos e cancelamento, reenvio, histórico e notificações nas duas modalidades.
