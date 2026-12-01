# MUV

O **MUV** é uma plataforma web para conectar clientes a prestadores de serviços de transporte de pessoas e encomendas, incluindo motoristas autônomos e empresas. O projeto reúne o planejamento de fretes e viagens, a consulta de prestadores, a negociação de propostas, a contratação e o acompanhamento da execução do serviço. Além disso, o sistema oferece interfaces para clientes, prestadores, motoristas e administração, com responsabilidades e permissões próprias em cada etapa do atendimento.

## Documentação do projeto

A **documentação, o documento de requisitos, os vídeos e as transcrições estão na branch [`documents`](https://github.com/carlosrodrigueszx/MUV/tree/documents)**. Consulte essa branch para os materiais de referência do projeto. A branch `main` concentra o código da aplicação.

## Funcionalidades

- **Contas e acesso:** cadastro, autenticação, recuperação de senha e perfis de usuário.
- **Prestadores e motoristas:** cadastro e autorização de prestadores, definição de regiões atendidas e vinculação de motoristas.
- **Veículos:** cadastro e gestão dos veículos utilizados nos serviços.
- **Planejamento e consulta:** planejamento do transporte de pessoas ou encomendas, consulta de prestadores e estimativa de frete.
- **Negociação e contratação:** envio de solicitações, apresentação de propostas e confirmação da contratação.
- **Operação do frete:** designação de recursos, acompanhamento do percurso, início, interrupção, retomada, encerramento e conclusão do serviço.
- **Gestão e acompanhamento:** cancelamentos, notificações internas, histórico de fretes e achados e perdidos.

Alguns recursos dependem de configuração adicional, como o envio de e-mails, o mapa de fundo e os parâmetros de referência das estimativas.

## Tecnologias

### Frontend

| Tecnologia | Uso no projeto |
| --- | --- |
| React 19 e TypeScript | Interface e componentes da aplicação |
| Vite 8 | Servidor de desenvolvimento e build |
| React Router 7 | Navegação entre páginas no navegador |
| Tailwind CSS 4 | Estilização da interface |
| React Icons | Ícones |
| Leaflet | Exibição de mapas e percursos |
| npm | Gerenciamento de dependências e scripts |
| ESLint | Análise estática do código |

### Backend e persistência

| Tecnologia | Uso no projeto |
| --- | --- |
| Java 21 e Spring Boot 4.1.2 | Aplicação do servidor e API HTTP |
| Spring Web MVC | Controllers e endpoints REST |
| Spring Security | Autenticação, autorização, sessões e proteção CSRF |
| Jakarta Bean Validation | Validação dos dados recebidos |
| Spring Data JPA / Hibernate | Mapeamento de entidades e persistência por ORM |
| Spring JDBC / `JdbcClient` | Consultas SQL e operações específicas dos repositórios |
| PostgreSQL | Banco de dados relacional |
| Flyway | Versionamento e execução das migrações SQL |
| Spring Mail | Envio de e-mails de recuperação de senha por SMTP |
| Lombok | Redução de código repetitivo em classes Java |
| Maven e Maven Wrapper | Dependências, compilação e empacotamento |

### Testes e infraestrutura

- **JUnit, Mockito, Spring Boot Test e MockMvc:** testes unitários, de integração e de endpoints.
- **Selenium WebDriver:** testes de sistema com navegação no navegador.
- **Node.js Test Runner:** testes de lógica do frontend em `frontend/test/`.
- **Docker:** empacotamento do backend em uma imagem com build em múltiplas etapas.
- **Docker Compose:** PostgreSQL 16 em ambiente de testes, definido em `docker-compose.test.yaml`.
- **Vercel e Render:** a configuração do frontend contém regras para servir a SPA e encaminhar `/api/*` ao backend no Render.

As versões e dependências completas estão em [`frontend/package.json`](frontend/package.json) e [`backend/pom.xml`](backend/pom.xml).

## Arquitetura do sistema

O MUV adota uma arquitetura **cliente-servidor**, com frontend e backend separados no mesmo repositório. O frontend é uma **Single Page Application (SPA)** executada no navegador. O backend é uma aplicação **monolítica organizada em camadas**: os módulos de negócio são executados em um único processo Spring Boot e compartilham o banco PostgreSQL.

```mermaid
flowchart TD
    U[Usuário no navegador] --> F[Frontend: React + TypeScript]
    F -->|HTTP /api - JSON e sessão| C[API: controllers Spring MVC]
    C --> S[Services: regras de negócio]
    S --> R[Repositories: JPA e JDBC]
    R --> DB[(PostgreSQL)]
    S --> EXT[Photon, OSRM e API Combustível]
    S --> MAIL[Servidor SMTP]
    F --> ADDR[IBGE e ViaCEP]
    F --> TILES[Provedor de tiles configurável]
```

### Organização das responsabilidades

1. **Apresentação:** páginas, componentes, rotas e módulos funcionais do React apresentam os dados e recebem as interações do usuário.
2. **Entrada da API (`controller`):** os controllers recebem requisições HTTP, validam entradas e delegam as operações aos serviços. Os DTOs definem os dados de entrada e saída.
3. **Negócio (`service`):** os serviços implementam regras, coordenam operações e transações e acessam as integrações externas.
4. **Persistência (`repository` e `model`):** os repositórios acessam o PostgreSQL por JPA ou SQL via JDBC; os modelos representam as entidades persistidas.
5. **Configuração e segurança (`config` e `security`):** configuração da aplicação, regras de acesso e proteção de dados. Os módulos `auth`, `registration` e `recovery` agrupam autenticação, cadastro e recuperação de senha; `execucao` reúne os componentes relativos à execução dos fretes.

O backend utiliza autenticação por **sessão HTTP**, com cookie `JSESSIONID`, proteção CSRF e senhas armazenadas com BCrypt. Há também criptografia de dados pessoais de passageiros e motoristas, dependente de chaves configuradas no ambiente.

Durante o desenvolvimento, o Vite encaminha as chamadas de `/api` para `http://127.0.0.1:8080`, com destino configurável por `MUV_API_PROXY_TARGET`. Na configuração da Vercel, essas chamadas são encaminhadas ao backend no Render, e as demais rotas retornam `index.html` para a navegação da SPA.

## Serviços externos e integrações

| Serviço | Responsabilidade | Consumidor |
| --- | --- | --- |
| IBGE — API de localidades | Consulta de municípios para auxiliar o preenchimento de endereços | Frontend |
| ViaCEP | Consulta de CEP e sugestões de endereços | Frontend |
| Photon (`photon.komoot.io`) | Geocodificação: conversão de endereços em coordenadas | Backend |
| OSRM (`router.project-osrm.org`) | Cálculo de rotas, distâncias, tempos e geometria do percurso | Backend |
| API Combustível (`combustivelapi.com.br`) | Consulta de preços de gasolina e diesel por UF para estimativas | Backend |
| SMTP configurável | Envio de links para recuperação de senha | Backend |
| Provedor de tiles configurável | Imagens do mapa de fundo exibido pelo Leaflet | Frontend |
| Unsplash | Carregamento de imagens da página inicial | Frontend |

O formulário de endereços também disponibiliza um link para a busca de CEP dos Correios.

As URLs de Photon, OSRM e API Combustível podem ser alteradas pelas propriedades `muv.percurso.photon`, `muv.percurso.osrm` e `muv.estimativa.combustivel-api-url`. Os tiles e sua atribuição são definidos por `VITE_RF007_TILES` e `VITE_RF007_TILES_ATTRIBUTION`; não há provedor de mapa de fundo definido por padrão.

As consultas externas dependem de acesso à internet e da disponibilidade de cada serviço. As estimativas também exigem parâmetros de custo e referências de combustível válidos, conforme os comentários em [`application.properties`](backend/src/main/resources/application.properties).

## Estrutura do repositório

```text
MUV/
├── frontend/
│   ├── src/
│   │   ├── app/                 # Rotas e organização da aplicação
│   │   ├── components/          # Componentes compartilhados
│   │   ├── features/            # Módulos funcionais e acesso à API
│   │   └── pages/               # Páginas da interface
│   ├── test/                    # Testes de lógica do frontend
│   ├── vite.config.ts           # Vite e proxy local da API
│   └── vercel.json              # Regras de publicação do frontend
├── backend/
│   ├── src/main/java/com/muv/backend/
│   │   ├── auth/                # Autenticação e proteção das sessões
│   │   ├── config/              # Configurações e regras de segurança
│   │   ├── controller/          # Endpoints HTTP
│   │   ├── dto/                 # Contratos de entrada e saída
│   │   ├── execucao/            # Módulo de execução dos fretes
│   │   ├── model/               # Entidades
│   │   ├── recovery/            # Recuperação e troca de senha
│   │   ├── registration/        # Cadastro e dados profissionais
│   │   ├── repository/          # Acesso ao banco
│   │   ├── security/            # Proteção de dados pessoais
│   │   └── service/             # Regras de negócio e integrações
│   ├── src/main/resources/
│   │   ├── db/migration/        # Migrações Flyway
│   │   └── application*.properties
│   └── src/test/                # Testes Java e dados controlados
├── specs/                       # Especificações presentes nesta branch
├── Dockerfile                   # Imagem do backend
├── docker-compose.test.yaml     # Banco PostgreSQL de testes
└── README.md
```

## Execução local

### Pré-requisitos

- JDK 21.
- Node.js compatível com o Vite 8 e npm.
- PostgreSQL disponível e um banco criado para a aplicação.
- Docker com Compose, caso utilize o banco de testes fornecido.

Os exemplos abaixo utilizam **PowerShell**, em terminais abertos na raiz do repositório.

### 1. Configurar e iniciar o backend

Defina as credenciais do seu PostgreSQL e as chaves de proteção de dados antes de iniciar a aplicação:

```powershell
$env:DB_URL = "jdbc:postgresql://localhost:5432/muv"
$env:DB_USERNAME = "seu_usuario"
$env:DB_PASSWORD = "sua_senha"
$env:MUV_AUTH_PASSENGER_KEY = "sua_chave_de_64_bytes_em_base64"
$env:MUV_DRIVER_PERSONAL_KEY = "outra_chave_de_64_bytes_em_base64"
$env:MUV_SESSION_COOKIE_SECURE = "false"

cd backend
.\mvnw.cmd spring-boot:run
```

Substitua os valores de exemplo. Cada chave deve ser gerada aleatoriamente com **64 bytes codificados em Base64** e preservada entre execuções para permitir a leitura dos dados já gravados. O backend usa o perfil `dev` por padrão, escuta na porta `8080` e utiliza as migrações Flyway para preparar o esquema do banco.

O Spring Boot lê essas variáveis do ambiente do processo; os comandos acima as definem para o terminal atual.

`MUV_SESSION_COOKIE_SECURE=false` permite a sessão durante o desenvolvimento local por HTTP. Em um ambiente publicado com HTTPS, mantenha essa opção em `true`, seu valor padrão.

### 2. Iniciar o frontend

Em outro terminal:

```powershell
cd frontend
npm ci
npm run dev
```

Acesse o endereço exibido pelo Vite, normalmente `http://localhost:5173`. O proxy local já está configurado para acessar a API na porta `8080`.

### Configurações adicionais

- **Cadastro:** configure `muv.registration.terms-version` e `muv.registration.terms-url` com a versão e a URL HTTPS dos documentos de cadastro. Sem configuração válida, o cadastro oficial fica indisponível. Para demonstrações com dados controlados, `muv.registration.experimental=true` habilita o modo experimental, que exige e-mails terminados em `.invalid`.
- **Recuperação de senha:** configure `MUV_SMTP_HOST` (ou `spring.mail.host`), `spring.mail.port`, as credenciais e opções de segurança exigidas pelo servidor SMTP. Defina também `MUV_RECOVERY_FROM` para o remetente e `MUV_RECOVERY_RESET_PAGE` para a URL completa da página de redefinição, por exemplo `http://localhost:5173/redefinir-senha` no ambiente local. Essa URL deve usar HTTPS ou HTTP local, sem parâmetros de consulta ou fragmento.
- **Estimativas:** configure os parâmetros aprovados de `muv.estimativa.pessoa` e/ou `muv.estimativa.encomenda` em `application.properties` ou por configuração externa do Spring Boot.
- **Mapas:** configure `VITE_RF007_TILES` e `VITE_RF007_TILES_ATTRIBUTION` no ambiente do Vite para exibir o mapa de fundo.

## Validação e testes

Para validar o frontend, execute em `frontend/`:

```powershell
npm run lint
npm run build
node --test test/*.test.mjs
```

O repositório fornece um PostgreSQL exclusivo para testes. Para iniciá-lo, execute na raiz:

```powershell
docker compose -f docker-compose.test.yaml up -d
```

O serviço utiliza a porta `5432`, o banco `app_teste` e as credenciais locais `dev`/`dev`, conforme `application-test.properties`. Verifique se essa porta está disponível antes de iniciar o container.

Para executar um teste específico com o perfil de testes, em `backend/`:

```powershell
.\mvnw.cmd test "-Dspring.profiles.active=test" "-Dtest=NomeDaClasseDeTeste"
```

Substitua `NomeDaClasseDeTeste` pela classe desejada. Os testes de sistema com Selenium também exigem um navegador compatível e o frontend em execução; alguns testes declaram seus próprios perfis e configurações. Consulte a classe antes de executá-la e utilize um banco com dados controlados.

Para empacotar o backend sem executar os testes, em `backend/`:

```powershell
.\mvnw.cmd package -DskipTests
```

## Licença

Este projeto está disponível sob a [licença MIT](LICENSE).
