# Sprint 3 — Integração da base e ajustes compartilhados

A branch `feat/sprint-3-rf011-cancelamento-fretes` avançou por fast-forward de `359e6681aaf10a9963f601a6de96a57fac1ca1a7` para `c516cae54373cea4b0cbf464aef01950948b2e2c`, a main verificada nesta rodada. O PR #56 fornece o filtro por período do RF014. O diff do RF011 foi verificado byte a byte antes e depois do avanço, junto com a especificação manual. Este registro separa a integração compartilhada dos critérios RF011 e segue o SDD em Markdown.

## Recorte dos ajustes compartilhados

- `AccountDetails.tsx` usa atualização funcional do rascunho de dados profissionais para compor mudanças de campos a partir do último estado. O fluxo de edição e a política de endereço cadastral permanecem os mesmos.
- `PortalTopbar.tsx` adapta o ajuste de largura à arquitetura atual. Em desktop o breadcrumb pode truncar rótulos longos e os controles têm espaço reservado. Em telas estreitas os controles podem quebrar linha. O breadcrumb compacto da agenda, disponibilidade, notificações e menu da conta continuam no componente atual.
- Os ajustes antigos de designação e conclusão permanecem na worktree RF010 para alinhamento. A correção antiga de período do histórico foi substituída pelo PR #56.

## RF002 — decisão de navegação para alinhamento

O destino desejado para o prestador é **Minha conta → Meus perfis → Autorizações**. O atalho lateral de empresa e autônomo ainda aponta para `/conta#meus-perfis`. A aba já tem o formulário que chama `requestAuthorization` ou `updateRegions`, e o fragmento `#area-do-prestador` abre a seção correspondente. A redundância é de navegação. A fila de autorizações administrativas usa `/admin/prestadores` e tem finalidade própria.

Antes de remover o atalho de `providerNav.tsx`, alinhar com o responsável pelo RF002 a orientação em `ProfessionalFields.tsx` e os testes de entrada da empresa e do autônomo. Nesta rodada, os menus, os textos do cadastro, as rotas administrativas e o contrato do RF002 foram preservados.

## Validação

- Build do frontend, ESLint de `PortalTopbar.tsx` e `AccountDetails.tsx`, dez testes Node e `git diff --check` passaram.
- No banco novo de testes, 68 casos Java passaram nas suítes selecionadas de RF011 e histórico. Dois contextos de integração de histórico precisaram da propriedade `selenium.browser` para inicializar e aprovaram os dez casos na reexecução. O banco do ambiente manual não foi usado nos testes.
- Chromium com autenticação real verificou a barra em 320, 375, 768 e 1440 px. Um título longo aplicado no navegador para medir o layout foi truncado em desktop com espaço reservado aos controles. A verificação navegou até a seção de autorizações do RF002 e confirmou o fluxo de rascunho ao adicionar o perfil de empresa, com dois campos preenchidos e cancelamento sem gravar.
- O link HTTPS privado da porta 15198 autenticou as três contas fictícias e consultou os fretes pela API real. O intervalo do PR #56 retornou o frete esperado e o backend recusou a combinação incompatível de parâmetros. O Spring Boot recarregou as classes atualizadas na porta 18098 com o mesmo banco PostgreSQL na 15433.
- O patch do RF011, a especificação manual do requisito e o patch e a lista de arquivos locais do RF010 conferiram com as capturas anteriores à integração. Nenhum commit ou push foi realizado.
