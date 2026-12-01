# RF009 — Decisão do complemento da sprint 3

Extração da seção 4 do design existente na main. As decisões gerais da etapa organizacional não são repetidas nesta entrega.

## Identidade de motorista do prestador autônomo

O núcleo organizacional permanece inalterado. Para o autônomo, a relação definitiva será `motorista.usuario_id = prestador_autonomo.id`, preservando a conta única do RF002. A identidade terá um `vinculo_motorista` do prestador consigo mesmo em estado `VERIFICADO`, porque o executor é o próprio titular já autorizado e não um motorista de terceiro aguardando análise organizacional.

Um resolvedor próprio localizará essa identidade por `usuario_id`. Para novos autônomos, ele será chamado dentro da mesma transação que cria o perfil no cadastro inicial do RF001 ou na complementação de perfil do RF002. Nome e telefone virão de `usuario`; CNH e categoria serão obtidas do valor já validado antes da cifragem. Nenhuma senha ou segunda conta será criada.

Contas legadas serão materializadas de forma idempotente quando a identidade for necessária: o resolvedor bloqueia a conta, relê por `usuario_id`, decifra `habilitacao_cifrada` apenas em memória, cria no máximo um motorista e garante no máximo um vínculo próprio. As restrições únicas e uma releitura após conflito protegem chamadas concorrentes. Dados decifrados não entram em logs, respostas ou mensagens de erro. Essa compatibilização usa as colunas existentes; uma migration só será criada se a validação em PostgreSQL demonstrar uma restrição de esquema realmente ausente.

Na designação inicial, o autônomo envia apenas o veículo e a revisão; o servidor ignora qualquer tentativa de escolher outro motorista e resolve o titular. Em substituição direta, ele pode trocar somente o veículo. Um profissional diferente só pode ser considerado por meio do fluxo de novo acordo e precisa possuir vínculo verificado com o prestador; sem essa relação preexistente, a proposta é recusada. As alternativas de deixar `motorista_atual_id` vazio, usar o id do prestador como motorista sem linha correspondente ou criar identificador fictício foram rejeitadas por quebrarem integridade referencial.

