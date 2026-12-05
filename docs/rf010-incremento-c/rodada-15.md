# Rodada 15 — Efeito da interrupção, conflito de formulário e jornada

O painel de efeito do registro de interrupção informa que o estado ficará interrompido, que o motorista e o veículo atuais serão mantidos e que a interrupção não cancela nem conclui o frete. A justificativa e a conta responsável continuam descritas no painel. O comportamento de gravação segue o contrato existente.

Após uma recusa que exige atualização, o formulário exibe “Confirmação recusada” e “A operação não foi realizada”, seguidas do motivo devolvido pela API. O cabeçalho deixa de exibir o estado antigo, e o retorno passa a se chamar “Voltar ao acompanhamento”. O cartão de efeito e as referências à interrupção anterior deixam de ser apresentados como atuais. O formulário mantém os campos preenchidos, desabilita a confirmação e oferece atualização explícita. Atualizar consulta novamente o frete e conserva o rascunho conforme o fluxo existente. Voltar descarta o rascunho e consulta o acompanhamento. Nenhuma dessas ações envia automaticamente o comando recusado.

## Diagnóstico do cadastro de veículos

O navegador anterior acessou a aplicação por `http://127.0.0.1:15191`. A API de veículos usa uma URL relativa por padrão. O preview Vite encaminha `/api` para o destino configurado por `MUV_API_PROXY_TARGET`. No ambiente normal de desenvolvimento a origem padrão aceita pela cadeia de segurança de veículos é `http://localhost:5173` e o destino padrão do proxy é `http://127.0.0.1:8080`. O banco e backend desta verificação eram descartáveis, e o proxy foi direcionado ao backend local na porta 18095.

A comparação controlada enviou `OPTIONS /api/veiculos` diretamente ao backend com `Access-Control-Request-Method: POST` e `Access-Control-Request-Headers: content-type,x-csrf-token`. Com a origem antiga, o servidor retornou 403 e `Invalid CORS request`. Com `http://localhost:5173`, retornou 200, `Access-Control-Allow-Origin` para essa origem, `Access-Control-Allow-Credentials: true`, os métodos GET/HEAD/POST/PUT e os cabeçalhos solicitados.

Na navegação real o frontend e o proxy compartilhavam a origem `http://localhost:5173`, por isso a captura de rede registrou POST diretamente, sem `OPTIONS` do navegador para esse caminho. Os dois POSTs para `http://localhost:5173/api/veiculos` levavam `Host: localhost:5173`, `Origin: http://localhost:5173`, sessão e cabeçalho CSRF presentes. Ambos retornaram 201 e os cabeçalhos de origem e credenciais. As credenciais e os tokens foram excluídos do recorte publicado.

O contraste das origens e o sucesso dos POSTs confirmam o impedimento de configuração local para o 403 reproduzido. Foi usada a origem normal do projeto no ambiente isolado, com o proxy apontando para o backend descartável. A configuração de segurança e o código do RF004 foram preservados.

## Percurso retomado do autônomo

| Canal | Verificação |
| --- | --- |
| Interface | A conta e sua habilitação foram criadas pelos formulários na rodada 14. Nesta rodada a conta se autenticou pelo formulário, cadastrou pela tela um veículo de passageiros e um de carga, e fez a autodesignação de ambos pela tela RF009. O cliente fictício aceitou pela tela a proposta de cada frete. As ações RF010 e os desfechos foram confirmados no navegador. |
| API oficial | Solicitação e envio de proposta nas duas modalidades, conferência da conta e da habilitação, e leitura da autoria, estado e eventos registrados. O percurso reutilizou as autorizações de Pessoas e Encomendas obtidas pela API oficial na rodada 14. |
| Fixture | A conta auxiliar de administração manteve o papel preparado no schema descartável. A conta do autônomo, os novos veículos e os fretes foram criados pelas interfaces e APIs da aplicação. |

Após recarregar a rota RF010, foi confirmada a conclusão pelo RF012 de Pessoas (FR-4) e Encomendas (FR-5). Um terceiro frete de Encomendas (FR-6) foi encerrado sem conclusão. Cada frete preservou duas ocorrências, uma em execução e a outra durante a interrupção, com a autoria da conta autônoma. As verificações integradas que dependem do RF014 continuam pendentes. O percurso desta rodada foi híbrido, com mais etapas pela interface do que na rodada 14.

## Inspeção visual

As capturas de página inteira mostram a nova explicação antes da interrupção, o estado de recusa do formulário antigo e os três percursos antes e depois do desfecho. A inspeção abriu as pranchas em 320, 390, 768, 1024 e 1360 px, incluindo o alerta, os campos preservados, os controles de atualização e retorno e a linha do tempo abaixo da dobra. O menu compartilhado continua cortando parte de item em 320 px. A comparação usa as capturas da rodada 14, os JPEGs aprovados e o prototipomuv exclusivamente como referência visual. Os frames editáveis do Figma continuaram indisponíveis.

## Validação desta rodada

| Verificação | Resultado |
| --- | --- |
| `mvn -o -B -ntp '-Dtest=RegrasExecucaoTest,TransicaoFreteIntegrationTest,ExecucaoFreteIntegrationTest,FreightCancellationIntegrationTest#rejectsStateChangedAfterOpeningPage' test` | Seleção completa reexecutada com Java 21 e PostgreSQL 16 isolado. 81 casos aprovados, sem falhas, erros ou ignorados. Distribuição 7 + 62 + 7 + 5. Inclui o caso de retomada após substituição que falhou na rodada 14 por causa da sequência da fixture. |
| Selenium | Quatro casos passaram, sem falhas, erros ou ignorados. Três no percurso de execução, cobrindo efeito, preservação da designação, retorno, recusa e atualização. Um na regressão do acordo, cobrindo início e retomada em conflito. Os avisos CDP para Chromium 131 não impediram a execução. |
| `node --test --test-isolation=none frontend/test/*.test.mjs` | 35 aprovados. |
| `npm --prefix frontend run build` e ESLint da feature de execução | Aprovados. O Vite manteve o aviso de chunk maior que 500 kB. |
| OpenSpec estrito, `git diff --check` e integridade do ZIP | Aprovados. |

A [matriz](matriz-rastreabilidade.md) passa a **56 de 58 cenários cobertos**. O cenário 34 foi coberto com asserções de texto e comparação da designação persistida antes e depois da interrupção. O cenário 57 permanece parcial pelo filtro padrão do RF014. O cenário 58 agora inclui os veículos, o aceite e a autodesignação pela interface, com cobertura parcial dos contratos integrados restantes. A exposição indevida de eventos no RF014 continua registrada separadamente. R9, R9.D e R10 permanecem abertas.
