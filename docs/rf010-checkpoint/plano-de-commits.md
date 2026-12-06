# Divisão proposta dos commits do RF010

Execute somente após autorização humana, na ordem abaixo. Use os caminhos relativos à raiz do repositório. As variáveis agrupam os caminhos para leitura e seleção do índice.

```bash
git branch --show-current
git status --short --untracked-files=all
git diff --check
openspec validate rf010-acompanhamento-execucao-ocorrencias --strict

fe=frontend/src/features/execucao
be=backend/src/main/java/com/muv/backend/execucao
testes=backend/src/test/java/com/muv/backend
os=openspec/changes/rf010-acompanhamento-execucao-ocorrencias
```

1. **`feat(rf010): distinguir horários e estruturar o histórico operacional`**

   Selecionar em `AcompanhamentoExecucaoPage.tsx` o formatador UTC, os horários de registro e civil, o link de registros, a semântica da lista, o foco e a ordem proveniente do GET. A estilização incidental da linha do tempo pode integrar este commit. Reservar os cartões de carregamento e erro e a mensagem de recibo para seus respectivos commits.

   ```bash
   git add -p -- "$fe/AcompanhamentoExecucaoPage.tsx"
   ```

2. **`feat(rf010): registrar ocorrência durante interrupção`**

   Incluir os três arquivos de domínio e persistência, a V29, o contrato tipado, a escolha da referência no formulário de transição e os testes unitários de regras. Incluir também a atualização da expectativa do GET em `ExecucaoFreteIntegrationTest.java` para manter a regressão coerente com a alteração de elegibilidade neste commit. Em `AcompanhamentoExecucaoPage.tsx`, selecionar a mensagem de recibo para estados iguais. Em `FormularioExecucao.tsx`, selecionar o aviso de estado, a permanência em interrupção e a apresentação dos controles dessa ação. Deixar os ajustes de foco e altura que também afetam ações anteriores para o commit visual.

   ```bash
   git add -- "$be/ExecucaoFreteRepository.java" "$be/RegrasExecucao.java" "$be/TransicaoFreteService.java" \
     backend/src/main/resources/db/migration/V29__rf010_ocorrencia_em_interrupcao.sql \
     "$fe/api.ts" "$fe/TransicaoFormulario.tsx" "$testes/execucao/RegrasExecucaoTest.java" \
     "$testes/execucao/ExecucaoFreteIntegrationTest.java"
   git add -p -- "$fe/AcompanhamentoExecucaoPage.tsx" "$fe/FormularioExecucao.tsx"
   ```

3. **`style(rf010): uniformizar ações de formulário e estados de consulta`**

   Selecionar o restante dos dois arquivos. Inclui cartões e botão de nova tentativa em `AcompanhamentoExecucaoPage.tsx`, altura mínima e foco visível nas ações de `FormularioExecucao.tsx`.

   ```bash
   git add -p -- "$fe/AcompanhamentoExecucaoPage.tsx" "$fe/FormularioExecucao.tsx"
   ```

4. **`test(rf010): cobrir migração, autorização e percursos integrados`**

   Incluir as regressões MockMvc, a migração com dados legados e os percursos Selenium de A e B. O teste D de contas alheias com CSRF válido está em `TransicaoFreteIntegrationTest.java`, junto dos testes B.

   ```bash
   git add -- "$testes/execucao/TransicaoFreteIntegrationTest.java" \
     "$testes/execucao/ReciboOcorrenciaMigrationTest.java" \
     "$testes/system/InicioFreteNavigationTest.java" "$testes/system/PercursoExecucaoNavigationTest.java"
   ```

5. **`docs(rf010): registrar decisões, validações e evidências do checkpoint`**

   O plano histórico incluía os seis artefatos rastreados do OpenSpec e material acadêmico. Os índices e ZIPs foram retirados da árvore de trabalho na preparação manual, com cópia externa. Os artefatos locais com detalhes do RF014 permanecem no diretório ignorado.

   ```bash
   git add -u -- "$os/proposal.md" "$os/design.md" "$os/tasks.md" "$os/prompts.md" \
     "$os/implementation-report.md" "$os/specs/acompanhamento-execucao-ocorrencias/spec.md"
   git add -- docs/rf010-checkpoint/plano-de-commits.md docs/rf010-checkpoint/resultados-extraidos.txt
   ```

Nos blocos mistos de `git add -p`, usar `s` para separar e `e` para editar o patch destinado ao índice. Os blocos do formatador e do estilo do painel podem aparecer juntos. Em cada passo, revisar o conteúdo selecionado e os arquivos que ficaram de fora. Se a divisão dos trechos exigir uma versão intermediária, validar sua compilação antes do commit.

```bash
git diff --cached --check
git diff --cached --stat
git diff --cached
git diff --name-only
git status --short --untracked-files=all
# Após revisar o índice e somente com autorização:
git commit -m "<mensagem proposta para este passo>"
```
