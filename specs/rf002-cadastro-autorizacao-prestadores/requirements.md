# SPEC-RF002 — Cadastro e Autorização de Prestadores

## 1. Objetivo

Permitir que uma conta MUV seja usada para cadastrar um perfil de prestador autônomo ou empresa, informar suas regiões de atuação e solicitar autorização separada para frete de pessoas e frete de encomendas. Permitir também que um administrador analise cada modalidade de forma independente, aprovando-a ou rejeitando-a sem conceder permissões além da modalidade decidida.

## 2. Fontes e prioridade

Esta especificação foi derivada, nesta ordem, de:

1. `Documento - Figma, Modelos e Arquitetura do Software.docx`: RF002, RN002, RN003, RN004, RU008, RU012 e US-016;
2. regras e estruturas já implementadas no repositório;
3. interfaces em `docs/interface/cadastro-e-autorizacao-de-prestadores/`.

Em caso de divergência, prevalece a fonte de maior prioridade.

## 3. Escopo

### 3.1 Incluído

- cadastro de prestador autônomo e de prestador empresa;
- aproveitamento da mesma conta para os perfis de cliente e prestador, sem duplicação de credenciais;
- consulta e atualização das regiões de atuação do prestador;
- solicitação de autorização para pessoas, encomendas ou ambas;
- manutenção independente da situação de cada modalidade;
- consulta, pelo prestador, das autorizações vinculadas à própria conta;
- listagem e filtragem das solicitações para o administrador;
- aprovação ou rejeição de cada modalidade pelo administrador;
- registro do administrador, data, horário e justificativa da decisão;
- restrição da divulgação e da apresentação de propostas às modalidades aprovadas;
- interfaces responsivas de conta/autorização e administração.

### 3.2 Fora do escopo

- cadastro e vinculação de motoristas de empresas, pertencentes ao RF003;
- cadastro e gestão de veículos, pertencentes ao RF004;
- consulta pública de prestadores, pertencente ao RF005;
- apresentação de propostas, pertencente ao RF007, exceto a preservação da regra de autorização consumida por esse requisito;
- envio de notificações internas, pertencente ao RF013;
- criação de um segundo usuário ou de uma segunda senha para habilitar o perfil de prestador;
- autorização automática baseada apenas no cadastro ou no envio da solicitação.

## 4. Atores

- **Usuário autenticado:** consulta a própria conta e pode solicitar atuação como prestador.
- **Prestador autônomo:** mantém seus dados de prestador e solicita autorização por modalidade.
- **Prestador empresa:** mantém os dados da organização e solicita autorização por modalidade.
- **Administrador MUV:** consulta solicitações e decide cada modalidade separadamente.
- **Cliente:** encontra apenas modalidades e regiões que possam ser divulgadas segundo as autorizações concedidas.

## 5. Histórias de usuário

### US-RF002-01 — Solicitar atuação como prestador

Como usuário autenticado, quero usar minha conta atual para cadastrar um perfil de prestador e solicitar as modalidades em que pretendo atuar, para não precisar manter outro acesso ao MUV.

### US-RF002-02 — Acompanhar autorizações

Como prestador, quero consultar a situação de cada modalidade solicitada, para saber em quais serviços já posso atuar e quais ainda dependem de análise.

### US-RF002-03 — Analisar uma modalidade

Como administrador, quero analisar pessoas e encomendas de forma independente, para conceder apenas as permissões verificadas para cada prestador.

## 6. Requisitos funcionais detalhados

### RF002.1 — Tipos de prestador

O sistema deve permitir perfis de prestador dos tipos **autônomo** e **empresa**, conforme RN003.

### RF002.2 — Conta única

O sistema deve adicionar o perfil de prestador à conta autenticada quando o usuário já possuir uma conta, preservando seu perfil de cliente e suas credenciais, conforme RN002.

### RF002.3 — Dados de identificação

O sistema deve validar e persistir os dados necessários ao tipo escolhido:

- autônomo: dados da conta, CPF e dados da CNH;
- empresa: razão social, nome fantasia, CNPJ e dados de contato da organização.

Os dados já presentes e válidos na conta não devem ser solicitados ou duplicados sem necessidade.

### RF002.4 — Regiões de atuação

O prestador deve conseguir informar e atualizar uma ou mais regiões atendidas. Regiões repetidas para o mesmo prestador não devem ser cadastradas em duplicidade.

### RF002.5 — Solicitação por modalidade

O prestador deve conseguir solicitar autorização para **PESSOA**, **ENCOMENDA** ou ambas. Cada modalidade solicitada deve possuir registro e situação próprios.

### RF002.6 — Situação inicial

Uma modalidade recém-solicitada deve iniciar como **PENDENTE**. O cadastro do perfil, isoladamente, não deve criar autorização aprovada nem liberar a apresentação de propostas.

### RF002.7 — Consulta do próprio estado

O prestador deve visualizar, para cada modalidade solicitada, ao menos a modalidade, a situação e a data da solicitação. Quando houver decisão, deve visualizar a data da decisão e seu resultado.

### RF002.8 — Consulta administrativa

O administrador deve conseguir listar solicitações e filtrá-las por prestador, CPF ou CNPJ, modalidade e situação. A consulta deve apresentar somente os dados necessários à análise.

### RF002.9 — Decisão independente

O administrador deve conseguir aprovar ou rejeitar uma solicitação pendente de uma modalidade sem alterar a situação da outra modalidade do mesmo prestador, conforme RN004.

### RF002.10 — Justificativa e auditoria

Toda decisão administrativa deve possuir justificativa não vazia e registrar, de modo auditável, o administrador responsável, a data e o horário. Uma decisão anterior não deve ser perdida por atualização silenciosa.

### RF002.11 — Controle de acesso

Somente administradores podem consultar a fila administrativa e decidir solicitações. Prestadores podem consultar e alterar apenas os dados e solicitações vinculados à própria conta.

### RF002.12 — Efeito da aprovação

Somente uma autorização com situação **APROVADO** deve habilitar a divulgação do prestador e a apresentação de propostas naquela modalidade. A aprovação de PESSOA não aprova ENCOMENDA, e vice-versa.

### RF002.13 — Efeito da rejeição

Uma autorização **REJEITADA** não deve permitir divulgação nem apresentação de propostas naquela modalidade. A rejeição não deve remover o perfil de cliente nem eventuais autorizações aprovadas em outras modalidades.

### RF002.14 — Consistência concorrente

O sistema deve impedir que duas decisões concorrentes sejam aplicadas à mesma solicitação pendente. Depois da primeira decisão válida, uma tentativa baseada em estado desatualizado deve ser recusada sem sobrescrever o registro existente.

## 7. Requisitos não funcionais aplicáveis

- **RNF001 — Usabilidade e responsividade:** as telas devem funcionar em navegadores de computador e dispositivos móveis, preservando os padrões visuais do MUV.
- **RNF002 — Desempenho:** listagens administrativas devem ser filtráveis e pagináveis no servidor; as condições e o volume do teste devem ser documentados.
- **RNF003 — Segurança e LGPD:** senha deve permanecer em hash; CPF, CNPJ e CNH devem receber o tratamento seguro já adotado no projeto; respostas não devem expor dados sensíveis além do necessário; operações mutáveis devem manter proteção CSRF.
- **Controle de acesso:** endpoints de conta exigem sessão autenticada e endpoints administrativos exigem a permissão administrativa persistida em `usuario.is_admin`.
- **Auditabilidade:** decisões devem ser rastreáveis sem depender de logs de aplicação voláteis.

## 8. Fluxo principal

1. O usuário autenticado acessa a área de perfis e autorizações.
2. O sistema apresenta seus perfis e suas autorizações atuais.
3. O usuário seleciona autônomo ou empresa e completa os dados ainda necessários.
4. O usuário informa as regiões atendidas e seleciona uma ou ambas as modalidades.
5. O sistema valida a titularidade, os dados e a ausência de solicitação conflitante.
6. O sistema cria o perfil de prestador quando necessário e registra cada modalidade como PENDENTE.
7. Um administrador consulta a fila e abre a análise do prestador.
8. O administrador informa uma justificativa e aprova ou rejeita uma modalidade.
9. O sistema registra a decisão e mantém a outra modalidade inalterada.
10. O prestador consulta o resultado em sua conta.
11. Os consumidores de autorização consideram somente modalidades APROVADAS.

## 9. Fluxos alternativos e erros

- **Conta não autenticada:** retornar 401 e direcionar a interface para login.
- **Usuário sem permissão administrativa:** retornar 403 na consulta ou decisão administrativa.
- **CPF, CNPJ ou e-mail já associado de forma incompatível:** retornar 409 sem revelar dados de outra conta.
- **Dados inválidos ou modalidade ausente:** retornar 400 com mensagem de validação.
- **Modalidade já pendente ou aprovada:** não criar solicitação duplicada; retornar 409.
- **Justificativa vazia:** rejeitar a decisão com 400.
- **Solicitação inexistente:** retornar 404.
- **Solicitação já decidida ou decisão concorrente:** retornar 409 e preservar a primeira decisão.
- **Falha transacional:** não deixar perfil, regiões e modalidades parcialmente gravados.

## 10. Critérios de aceitação

- **CA01:** dado um cliente autenticado sem perfil de prestador, quando concluir uma solicitação válida como autônomo, então a mesma conta mantém o perfil de cliente e recebe perfil de prestador, regiões e modalidades PENDENTES.
- **CA02:** dado um cadastro válido de empresa, quando solicitar pessoas e encomendas, então são criadas duas autorizações independentes e nenhuma inicia aprovada.
- **CA03:** dado um prestador com PESSOA aprovada e ENCOMENDA pendente, quando consultar suas autorizações, então cada modalidade apresenta sua própria situação e datas.
- **CA04:** dado um administrador, quando filtrar solicitações por situação e modalidade, então recebe somente registros compatíveis com os filtros.
- **CA05:** dado um administrador e uma modalidade pendente, quando aprová-la com justificativa, então são registrados resultado, administrador, data e horário, sem modificar a outra modalidade.
- **CA06:** dado um administrador e uma modalidade pendente, quando rejeitá-la sem justificativa, então a operação é recusada e a modalidade permanece pendente.
- **CA07:** dado um usuário comum, quando acessar qualquer endpoint administrativo, então recebe 403 e nenhuma informação administrativa é exposta.
- **CA08:** dado um prestador, quando tentar consultar ou alterar o perfil de outra conta, então a operação é recusada.
- **CA09:** dado um prestador não aprovado em uma modalidade, quando tentar apresentar proposta nessa modalidade, então a operação é impedida pela regra já consumida pelo RF007.
- **CA10:** dado um prestador aprovado apenas em PESSOA, quando for consultado para ENCOMENDA, então não é divulgado como autorizado nessa modalidade.
- **CA11:** dadas duas decisões concorrentes sobre a mesma solicitação, quando a primeira for confirmada, então a segunda recebe conflito e não sobrescreve o histórico.
- **CA12:** dadas as telas de conta e administração em larguras de celular e computador, quando forem utilizadas, então seus campos e ações permanecem legíveis, acessíveis por teclado e sem perda funcional.

## 11. Dependências

- RF001: conta, login, sessão, cadastro inicial de autônomo/empresa e proteção de dados;
- RF003: relação futura entre empresa e seus motoristas, fora desta entrega;
- RF005: divulgação deve consumir somente modalidades aprovadas e regiões cadastradas;
- RF007: apresentação de proposta já consulta `autorizacao_modalidade` com situação aprovada;
- RF013: eventual notificação interna da decisão deve ser integrada por esse requisito, não simulada no RF002.

## 12. Decisões validadas para esta entrega

1. **Tipos de prestador:** somente autônomos e empresas. Cooperativas ficam fora do RF002 desta sprint.
2. **Empresa em conta existente:** uma conta pode cadastrar a própria empresa, mas não se vincular a empresa de terceiros.
3. **Reenvio após rejeição:** uma modalidade rejeitada não pode ser reenviada nesta entrega.
4. **Comprovações da análise:** não haverá upload de documentos. A análise é administrativa e exige justificativa persistida.
5. **Regiões:** a unidade persistida e consultada será cidade e UF; agrupamentos informais, como “Grande ABC”, não fazem parte do contrato.

