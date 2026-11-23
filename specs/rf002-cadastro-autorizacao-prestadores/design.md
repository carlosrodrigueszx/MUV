# DESIGN-RF002 — Cadastro e Autorização de Prestadores

## 1. Objetivo técnico

Completar o RF002 sobre a base já entregue pelo RF001, sem duplicar cadastro, autenticação ou entidades. A solução deve manter a arquitetura React + TypeScript no frontend e Spring Boot + JDBC/JPA + Flyway + PostgreSQL no backend, usando a sessão e a proteção CSRF existentes.

Este documento descreve a implementação aprovada. As decisões da seção 12 de `requirements.md` fecham o escopo desta entrega.

## 2. Estado atual reutilizável

O repositório já contém:

- `usuario`, `prestador`, `prestador_autonomo` e `prestador_empresa`;
- cadastro inicial de empresa e autônomo em `/api/auth/cadastro/empresa` e `/api/auth/cadastro/autonomo`;
- conta única para o autônomo, que também recebe o perfil de passageiro;
- hash de senha e cifragem/indexação de dados pessoais pelo fluxo do RF001;
- `autorizacao_modalidade`, com unicidade por prestador/modalidade e situações usadas pelos requisitos consumidores;
- `regiao_atuacao`, com cidade e UF por prestador;
- bloqueio de propostas e consulta pública baseado em autorização `APROVADO`;
- página `/conta`, atualmente limitada à sessão e ao logout;
- `usuario.is_admin`, embora a autenticação ainda precise materializar essa permissão para proteger rotas administrativas.

Consequentemente, o RF002 deve evoluir essas estruturas e não criar uma segunda hierarquia de usuários, um token próprio ou listas simuladas.

## 3. Fluxos de interface

### 3.1 Conta — perfis e autorizações

Referência: `docs/interface/cadastro-e-autorizacao-de-prestadores/Conta · Perfis e autorizações.png`.

A rota de conta deve:

1. carregar a sessão, os perfis e as autorizações da conta autenticada;
2. exibir o perfil de cliente como preservado;
3. permitir completar o perfil de prestador quando ele ainda não existir;
4. permitir informar regiões e selecionar PESSOA e/ou ENCOMENDA;
5. enviar os dados reais à API, sem valores fixos;
6. exibir estados de carregamento, vazio, erro e sucesso;
7. exibir cada modalidade separadamente;
8. habilitar a navegação de prestador somente de acordo com as permissões efetivamente retornadas pela API.

O formulário deve ser adaptado ao tipo de prestador e não voltar a pedir dados que a conta já possui, salvo para confirmação exigida por regra validada.

### 3.2 Administração — autorizar prestadores

Referência: `docs/interface/cadastro-e-autorizacao-de-prestadores/Administração · Autorizar prestadores.png`.

A área administrativa deve:

1. carregar uma lista paginada de solicitações;
2. filtrar por termo, modalidade e situação;
3. apresentar as duas modalidades em painéis independentes;
4. exigir justificativa para qualquer decisão;
5. confirmar visualmente a decisão persistida;
6. mostrar o histórico auditável do registro selecionado;
7. tratar 401, 403, 404 e 409 sem mascarar falhas;
8. não expor a tela ou dados administrativos a usuários comuns.

## 4. Arquitetura proposta

```text
React pages/components
        |
        v
feature API clients (fetch + sessão + CSRF)
        |
        v
REST controllers
        |
        v
application services (@Transactional + autorização)
        |
        v
repositories / JdbcClient
        |
        v
PostgreSQL (Flyway)
```

Responsabilidades:

- **Controller:** contrato HTTP, validação estrutural e códigos de resposta.
- **Service:** titularidade, transições de situação, independência entre modalidades e transação.
- **Repository:** consultas e persistência parametrizadas, incluindo bloqueio/controle concorrente.
- **Frontend:** apresentação, formulários e estados de interação; nenhuma regra de autorização confiável deve existir somente no navegador.

## 5. Modelo de dados

### 5.1 Estruturas preservadas

- `prestador` continua compartilhando a chave da conta `usuario`;
- `prestador_autonomo` e `prestador_empresa` continuam especializando o prestador;
- `regiao_atuacao` continua pertencendo ao prestador;
- `autorizacao_modalidade` continua sendo a fonte do estado atual por modalidade.

### 5.2 Evolução necessária

A estrutura atual permite guardar a decisão mais recente, mas a interface exige histórico e justificativa. Uma migration do RF002 deve:

- garantir geração de identificadores para novas autorizações e regiões segundo o padrão atual;
- definir por constraint os valores válidos de situação: `PENDENTE`, `APROVADO` e `REJEITADO`;
- manter a unicidade `(id_prestador, modalidade)` para o estado corrente;
- acrescentar controle de versão ou atualização condicional para impedir dupla decisão;
- criar uma estrutura auditável de eventos/decisões de autorização com, no mínimo:
  - autorização e prestador relacionados;
  - modalidade;
  - situação anterior e nova situação;
  - justificativa;
  - usuário autor;
  - data e horário.

O nome final da tabela e das colunas deve seguir o padrão validado nas migrations existentes. Não se deve apagar ou reescrever uma migration já aplicada.

### 5.3 Transações

- criação/complementação do perfil, regiões e modalidades deve ser atômida;
- decisão deve atualizar apenas uma autorização pendente e inserir seu evento na mesma transação;
- a atualização deve possuir condição `status = 'PENDENTE'` (e versão, se adotada); zero linhas atualizadas representa conflito de estado.

## 6. Contratos REST propostos

Os caminhos abaixo organizam o contrato; devem ser confirmados contra as convenções da branch no início da implementação.

### 6.1 Conta do usuário

#### `GET /api/conta/perfis`

Retorna somente os perfis, regiões e autorizações da sessão atual.

Resposta conceitual:

```json
{
  "conta": { "id": 1, "nome": "...", "email": "..." },
  "clienteAtivo": true,
  "prestador": {
    "tipo": "AUTONOMO",
    "regioes": [{ "cidade": "Fortaleza", "estado": "CE" }],
    "autorizacoes": [
      {
        "modalidade": "PESSOA",
        "situacao": "PENDENTE",
        "solicitadaEm": "2026-11-22T12:00:00Z",
        "decididaEm": null
      }
    ]
  }
}
```

Dados sensíveis devem ser omitidos ou mascarados. O cliente não envia `idUsuario` para escolher a conta consultada.

#### `POST /api/conta/prestador/solicitacoes`

Cria ou completa o perfil da conta atual, substitui/adiciona regiões válidas e cria as modalidades solicitadas como PENDENTES.

O DTO deve ser discriminado pelo tipo do prestador, validar pelo Bean Validation e ignorar qualquer tentativa do cliente de definir situação, autorizador ou data de decisão.

#### `PUT /api/conta/prestador/regioes`

Atualiza as cidades/UF da própria conta. A operação deve ser transacional e eliminar duplicidades.

### 6.2 Administração

#### `GET /api/admin/autorizacoes`

Filtros opcionais:

- `termo` — nome, CPF ou CNPJ, com acesso restrito ao administrador;
- `modalidade` — PESSOA ou ENCOMENDA;
- `situacao` — PENDENTE, APROVADO ou REJEITADO;
- `pagina` e `tamanho` — paginação limitada no servidor.

#### `GET /api/admin/autorizacoes/{id}`

Retorna dados necessários à análise, estado atual e histórico. Não retorna senha, dados cifrados brutos ou informações pessoais sem finalidade na análise.

#### `POST /api/admin/autorizacoes/{id}/decisao`

Requisição:

```json
{
  "decisao": "APROVADO",
  "justificativa": "Documentação e dados verificados."
}
```

Regras:

- exige administrador autenticado e CSRF;
- aceita apenas APROVADO ou REJEITADO;
- exige justificativa após normalização de espaços;
- decide somente autorização PENDENTE;
- extrai o administrador da sessão, nunca do corpo;
- retorna 200 com estado atualizado ou 409 em decisão concorrente.

## 7. Autenticação e autorização

O `UserDetailsService` atual atribui apenas `ROLE_USUARIO`, mesmo quando `usuario.is_admin` é verdadeiro. Antes de disponibilizar os endpoints administrativos, a implementação deve:

- carregar a condição administrativa da conta autenticada;
- conceder a autoridade administrativa somente quando persistida no banco;
- proteger `/api/admin/**` no backend, não apenas por ocultação de links;
- manter as rotas de conta sob autenticação;
- manter CSRF nas operações mutáveis;
- testar 401 e 403 separadamente.

Não deve existir endpoint público para promover um usuário a administrador.

## 8. Integração com requisitos existentes

- A consulta de prestadores deve continuar exigindo `autorizacao_modalidade.status = 'APROVADO'` e considerar as regiões persistidas.
- A apresentação de propostas deve continuar bloqueada sem aprovação na mesma modalidade.
- A aprovação não cadastra motorista nem veículo.
- O RF009 pode usar o perfil autônomo criado, mas a relação definitiva com motorista deve respeitar o desenho acordado nesse requisito.
- O RF013 poderá consumir um evento de domínio/aplicação após a decisão; até lá, a interface consulta o estado persistido e não simula envio de notificação.

## 9. Organização sugerida dos arquivos

Nomes exatos podem ser ajustados ao padrão encontrado na implementação, mantendo responsabilidades separadas.

### Backend

```text
backend/src/main/java/com/muv/backend/
  controller/ProviderAuthorizationController.java
  controller/AdminProviderAuthorizationController.java
  dto/... autorização e perfil ...
  service/ProviderAuthorizationService.java
  repository/ProviderAuthorizationRepository.java
  config/... proteção administrativa existente ...
backend/src/main/resources/db/migration/Vxx__rf002_autorizacao_prestadores.sql
backend/src/test/java/com/muv/backend/... testes RF002 ...
```

### Frontend

```text
frontend/src/features/provider-authorization/
  api.ts
  types.ts
  AccountProfilesPage.tsx
  AdminProviderAuthorizationPage.tsx
  ... componentes específicos ...
```

Componentes compartilhados só devem ser alterados se a reutilização for real e após verificar conflitos com branches/PRs ativos. A rota global também exige verificação e autorização conforme as regras de trabalho em equipe.

## 10. Estratégia de testes

### 10.1 Backend unitário

- transições válidas e inválidas por modalidade;
- justificativa obrigatória;
- uma modalidade não altera a outra;
- titularidade de leitura/alteração;
- conflito em decisão concorrente;
- normalização e validação de regiões.

### 10.2 Backend integração/MockMvc

- criação de solicitações reais no PostgreSQL de teste;
- rollback quando parte do cadastro falha;
- filtros e paginação administrativos;
- decisão persistida com autor, data e histórico;
- 401 sem sessão, 403 sem papel administrativo e sucesso com administrador;
- manutenção do bloqueio do RF005/RF007 antes da aprovação e liberação após aprovação.

### 10.3 Frontend

- renderização de carregamento, vazio, pendente, aprovado e rejeitado;
- validação do formulário por tipo e modalidade;
- mensagens reais para 400, 401, 403 e 409;
- independência visual das modalidades;
- acessibilidade por teclado, rótulos e `role="alert"`/`role="status"` quando aplicável.

### 10.4 Sistema com Selenium

1. cliente autenticado completa perfil de prestador e solicita duas modalidades;
2. administrador vê as duas pendentes;
3. administrador aprova uma e rejeita outra;
4. prestador vê os dois resultados independentes;
5. modalidade aprovada aparece na consulta correspondente e aceita proposta;
6. modalidade rejeitada permanece indisponível;
7. usuário comum não acessa a administração.

Os testes devem criar e remover seus próprios dados em ambiente de teste.

## 11. Decisões e limites

- Reutilizar o cadastro do RF001; não substituir os endpoints existentes sem análise de compatibilidade.
- Tratar `autorizacao_modalidade` como fonte do estado atual e manter histórico persistente separado.
- Fazer as regras de acesso no backend.
- Não armazenar dados fictícios para preencher as telas.
- Não implementar cooperativa, associação a empresa de terceiro, reenvio após rejeição ou upload documental nesta entrega.
- Não implementar RF013 dentro do RF002.

## 12. Rastreabilidade

| Requisito | Elemento de design | Validação principal |
|---|---|---|
| RF002.2 | perfil ligado à conta da sessão | integração + sistema |
| RF002.4 | `regiao_atuacao` e API de regiões | integração |
| RF002.5–RF002.7 | estado por modalidade e página da conta | serviço + frontend |
| RF002.8 | consulta administrativa paginada | MockMvc + frontend |
| RF002.9–RF002.10 | decisão transacional e histórico | unitário + integração |
| RF002.11 | authorities e security chain | MockMvc 401/403 |
| RF002.12–RF002.13 | consumidores RF005/RF007 | integração + sistema |
| RF002.14 | update condicional/versão | integração concorrente |

