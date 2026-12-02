# Telas do protótipo MUV

O protótipo traduz os requisitos do MUV em **37 telas**, organizadas em fluxos para clientes, motoristas, empresas, prestadores e administradores. As interfaces apresentam o percurso de uso da plataforma: acesso à conta, planejamento e contratação do frete, preparação dos recursos, execução e consulta dos registros do serviço.

Esta pasta reúne as referências visuais que apoiam a discussão das funcionalidades, a validação com usuários e o desenvolvimento da aplicação. Os arquivos `.png` apresentam as interfaces; quando disponível, o `.json` de mesmo nome contém a estrutura exportada da tela para apoiar a implementação e a validação visual.

## Relação entre telas e requisitos

A tabela permite localizar a tela que representa cada requisito funcional (RF) e explicita as regras de negócio (RN) associadas aos principais fluxos. A referência é o [Documento de Especificação de Requisitos](<../../requisitos/Documento - Figma, Modelos e Arquitetura do Software.pdf>), nas seções 5 e 7 (páginas 19–22).

Cada link abre a imagem correspondente. O termo “Passageiro”, utilizado nas telas, corresponde ao cliente que solicita o frete. As telas de entrada e de visão geral apoiam a navegação entre as funcionalidades; as demais detalham as ações e informações dos respectivos requisitos.

| Tela do protótipo | RF / RN relacionado | Relação com os requisitos |
| --- | --- | --- |
| [MUV · Boas-vindas](<boas-vindas/MUV · Boas-vindas.png>) | RF001 (apoio) | Apresenta a plataforma e conduz o usuário aos fluxos de cadastro e autenticação previstos no RF001. |
| [Autenticação](<cadastro-e-autenticacao/Autenticação.png>) | RF001 | Tela de entrada na conta, com os dados necessários para autenticar o usuário. |
| [Cadastro de passageiro](<cadastro-e-autenticacao/Cadastro - Passageiro.png>) | RF001 | Formulário para criação do perfil de cliente que solicitará e acompanhará fretes. |
| [Cadastro de motorista autônomo](<cadastro-e-autenticacao/Cadastro - Motorista autonomo.png>) | RF001, RF002 | Cadastro do prestador que atuará em nome próprio como motorista. |
| [Cadastro de motorista de empresa](<cadastro-e-autenticacao/Cadastro - Motorista empresa.png>) | RF001, RF003 (apoio ao vínculo) | Cadastro da conta do motorista de empresa; a vinculação e a verificação pela organização são tratadas nas telas de RF003 abaixo. |
| [Conta · Recuperar senha](<recuperar-e-redefinir-senha/Conta · Recuperar senha.png>) | RF001 | Início da recuperação de acesso por meio da identificação da conta. |
| [Conta · Redefinir senha](<recuperar-e-redefinir-senha/Conta · Redefinir senha.png>) | RF001 | Definição de uma nova senha após a validação da recuperação. |
| [Conta · Perfis e autorizações](<cadastro-e-autorizacao-de-prestadores/Conta · Perfis e autorizações.png>) | RF001, RF002, RN002, RN003, RN004 | Central da conta para consultar os perfis disponíveis e a situação das autorizações solicitadas pelo prestador. |
| [Administração · Autorizar prestadores](<cadastro-e-autorizacao-de-prestadores/Administração · Autorizar prestadores.png>) | RF002, RN002, RN003, RN004 | Área administrativa destinada à análise e à decisão sobre solicitações de autorização por modalidade. |
| [Passageiro · Planejar viagem](<planejar-viagem/Passageiro · Planejar viagem.png>) | RN001, RN006, RN007, RN008 | Organiza a solicitação por modalidade, origem, destino e data, com os dados de passageiros, bagagens ou encomendas previstos nas regras de negócio e na US-003. |
| [Passageiro · Resultados de busca](<resultados-busca/Passageiro · Resultados de busca.png>) | RF005 | Listagem dos prestadores encontrados conforme a modalidade e a região pesquisadas pelo cliente. |
| [Passageiro · Detalhes do veículo](<detalhes-veiculo/Passageiro · Detalhes do veículo.png>) | RF005 | Visualização das informações e características relevantes de um veículo apresentado ao cliente. |
| [Passageiro · Propostas](<propostas/Passageiro · Propostas.png>) | RF008 | Acompanhamento das propostas relacionadas às solicitações do cliente. |
| [Cliente · Comparar propostas recebidas](<cliente-comparar-propostas/Cliente · Comparar propostas recebidas.png>) | RF008 | Comparação dos prestadores, valores e condições antes da escolha de uma proposta. |
| [Cliente · Contratação confirmada](<confirmar-contratacao/Cliente · Contratação confirmada.png>) | RF008, RN010, RN011 | Confirmação do aceite, com o resumo do serviço e das condições contratadas. |
| [Prestador · Solicitações disponíveis](<prestador-solicitacoes-disponiveis/Prestador · Solicitações disponíveis.png>) | RF006 | Painel no qual o prestador autorizado consulta solicitações abertas compatíveis com sua atuação. |
| [Motorista · Avaliar itinerário](<avaliar-itinerario/Motorista · Avaliar itinerário.png>) | RF006, RF007 | Detalhamento da solicitação e do percurso para apoiar a decisão do prestador antes de responder ao cliente. |
| [Motorista · Enviar contraproposta](<enviar-contraproposta/Motorista · Enviar contraproposta.png>) | RF007, RN009 | Formulário para informar o valor e as condições oferecidas pelo prestador. |
| [Empresa · Vincular e verificar motorista](<vincular-e-verificar-motorista/Empresa · Vincular e verificar motorista.png>) | RF003, RN005 | Gestão dos profissionais vinculados à empresa e acompanhamento da situação de cada vínculo. |
| [Empresa · Modal para adicionar motorista](<vincular-e-verificar-motorista/Empresa · Vincular e verificar motorista - Modal adicionar motorista.png>) | RF003, RN005 | Janela utilizada para localizar ou informar o motorista que será associado à organização. |
| [Prestador · Gestão de veículos](<gestao-de-veiculos/Prestador · Gestão de veículos.png>) | RF004 | Cadastro e consulta dos veículos sob responsabilidade do prestador. |
| [Motorista · Veículo e tarifas](<veiculo-e-tarifas/Motorista · Veículo e tarifas.png>) | RF004 (dados do veículo) | Permite configurar os dados do veículo previstos no RF004; a associação ao requisito se refere a esses dados, enquanto as tarifas são uma referência complementar da tela. |
| [Prestador · Designar motorista e veículo](<designar-prestadores/Prestador · Designar motorista e veículo.png>) | RF009, RN011, RN012 | Seleção dos recursos compatíveis que serão responsáveis por um frete contratado. |
| [Prestador · Substituir recursos](<designar-prestadores/Prestador · Substituir recursos.png>) | RF009, RN012, RN013 | Alteração do motorista ou do veículo designado, preservando o registro da substituição. |
| [Motorista · Dashboard operacional](<dashboard-operacional/Motorista · Dashboard operacional.png>) | RF010, RF014 (apoio) | Reúne informações dos serviços em uma visão operacional que facilita o acesso ao acompanhamento da execução e ao histórico de fretes. |
| [Prestador · Iniciar execução](<iniciar-e-acompanhar-execucao/Prestador · Iniciar execução.png>) | RF010 | Confirmação do início do frete após a definição dos recursos necessários. |
| [Prestador · Acompanhar execução](<iniciar-e-acompanhar-execucao/Prestador · Acompanhar execução.png>) | RF010 | Acompanhamento da situação atual e dos acontecimentos registrados durante o serviço. |
| [Frete · Cancelar antes da execução](<registro-de-ocorrencia-e-interrupcao/Frete · Cancelar antes da execução.png>) | RF011, RN014 | Cancelamento de um serviço ainda não iniciado, mediante justificativa. |
| [Prestador · Registrar ocorrência e interrupção](<registro-de-ocorrencia-e-interrupcao/Prestador · Registrar ocorrência e interrupção.png>) | RF010 | Registro de um acontecimento operacional e, quando necessário, da interrupção do frete. |
| [Prestador · Retomar execução](<registro-de-ocorrencia-e-interrupcao/Prestador · Retomar execução.png>) | RF010, RN015 | Confirmação da retomada de um frete anteriormente interrompido. |
| [Prestador · Encerrar sem conclusão](<registro-de-ocorrencia-e-interrupcao/Prestador · Encerrar sem conclusão.png>) | RF010, RN015 | Encerramento justificado do serviço quando não for possível concluí-lo. |
| [Prestador · Concluir transporte de pessoas](<concluir-frete-pessoas/Prestador · Concluir transporte de pessoas.png>) | RF012 | Registro da conclusão de um frete de passageiros. |
| [Prestador · Concluir entrega](<concluir-entrega/Prestador · Concluir entrega.png>) | RF012, RN016 | Conclusão de um frete de encomenda, incluindo os dados necessários sobre o recebimento. |
| [Conta · Histórico de fretes](<historico-de-fretes/Conta · Histórico de fretes.png>) | RF014, RN017 | Consulta das solicitações, propostas e serviços vinculados à conta, com situação e informações resumidas de cada registro. |
| [Conta · Central de notificações](<notificacoes-internas/Conta · Central de notificações.png>) | RF013 | Reunião dos avisos relacionados a propostas, contratações e mudanças relevantes nos fretes. |
| [Achados e Perdidos](<gestao-de-achados-e-perdidos/Achados e Perdidos.png>) | RF015 | Consulta dos objetos encontrados nos veículos e acompanhamento de sua situação. |
| [Prestador · Registrar objeto encontrado](<gestao-de-achados-e-perdidos/Prestador · Registrar objeto encontrado.png>) | RF015 | Formulário para registrar o item, a data, o veículo e a imagem correspondente. |

## Fluxos representados

O conjunto de telas contempla os **15 requisitos funcionais, de RF001 a RF015**, com ao menos uma referência visual para cada um. A sequência das interfaces ajuda a compreender como os requisitos se conectam durante o uso da plataforma:

- **Acesso e preparação:** cadastro, autenticação e recuperação de senha (RF001), autorização dos prestadores (RF002), vínculo de motoristas (RF003) e gestão de veículos (RF004).
- **Solicitação e contratação:** planejamento do frete conforme as RN001 e RN006–RN008, busca de prestadores (RF005), consulta de solicitações (RF006), apresentação de propostas (RF007) e confirmação da contratação (RF008).
- **Execução do serviço:** designação e substituição de recursos (RF009), acompanhamento e registro de ocorrências (RF010), cancelamento antes do início (RF011) e conclusão do transporte ou da entrega (RF012).
- **Comunicação e continuidade:** notificações internas (RF013), histórico de fretes (RF014) e gestão de achados e perdidos (RF015).

## Apoio à validação e à implementação

A matriz oferece um ponto de partida para revisar os fluxos com os usuários e orientar o desenvolvimento de cada funcionalidade. Para cada tela, o RF ou a RN indicado permite consultar os comportamentos, dados e permissões que devem ser considerados na aplicação.

Na validação, as imagens ajudam a discutir a sequência das ações e a clareza das informações. Na implementação, servem como referência de interface, em conjunto com as regras e os critérios da especificação. A correspondência visual documentada aqui deve ser complementada pelas evidências de funcionamento da aplicação, como a página ou rota implementada e a verificação do fluxo correspondente.
