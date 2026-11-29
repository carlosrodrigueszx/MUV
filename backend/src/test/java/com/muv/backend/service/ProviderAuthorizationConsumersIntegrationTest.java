package com.muv.backend.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.muv.backend.dto.ProviderAuthorizationDtos.DecisionRequest;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@SpringBootTest
@ActiveProfiles("rf001-local")
@Transactional
class ProviderAuthorizationConsumersIntegrationTest {
    @Autowired JdbcClient db;
    @Autowired ProviderAuthorizationService authorizations;
    @Autowired PrestadorConsultaService providers;
    @Autowired PropostaService proposals;

    @BeforeEach
    void fixture() {
        db.sql("""
                INSERT INTO usuario(id,nome,telefone,email,senha,is_admin) VALUES
                (902401,'Admin Consumidores','85902400401','admin-consumidores@example.test','hash',true),
                (902402,'Prestador Consumidores','85902400402','prestador-consumidores@example.test','hash',false),
                (902403,'Cliente Consumidores','85902400403','cliente-consumidores@example.test','hash',false)
                """).update();
        db.sql("INSERT INTO passageiro(id,cpf) VALUES (902403,'902.000.403-00')").update();
        db.sql("INSERT INTO prestador(id) VALUES (902402)").update();
        db.sql("INSERT INTO prestador_autonomo(id,cpf) VALUES (902402,'902.000.402-00')").update();
        db.sql("INSERT INTO regiao_atuacao(cidade,estado,id_prestador) VALUES ('Fortaleza','CE',902402)").update();
        db.sql("INSERT INTO autorizacao_modalidade(id,modalidade,status,id_prestador) VALUES (902410,'PESSOA','PENDENTE',902402)").update();
        db.sql("""
                INSERT INTO veiculo(id,modelo,ano,cor,placa,capacidade_passageiros,capacidade_carga_kg,marca,modalidade,ativo,id_prestador)
                VALUES (902420,'Van RF002',2026,'Branca','RF2A420',16,0,'MUV','PESSOA',true,902402)
                """).update();
        db.sql("""
                INSERT INTO endereco(id,cep,logradouro,numero,bairro,cidade,estado) VALUES
                (902430,'60000-000','Origem','1','Centro','Fortaleza','CE'),
                (902431,'60100-000','Destino','2','Centro','Caucaia','CE')
                """).update();
        db.sql("""
                INSERT INTO solicitacao_frete(id,modalidade,data_hora_pretendida,status,id_passageiro,endereco_origem_id,endereco_destino_id,valor_cliente,condicoes_cliente)
                VALUES (902440,'PESSOA',CURRENT_TIMESTAMP + INTERVAL '1 day','ABERTA',902403,902430,902431,300.00,'Viagem direta')
                """).update();
        db.sql("INSERT INTO solicitacao_pessoa(id,quantidade_pessoas) VALUES (902440,8)").update();
    }

    @Test
    void approvalImmediatelyControlsProviderDisclosureAndProposalAccess() {
        assertThat(providers.buscar("PESSOA", "Fortaleza", "CE", null)).isEmpty();
        assertThatThrownBy(() -> proposals.avaliar(902440L, 902402L))
                .isInstanceOf(ResponseStatusException.class).hasMessageContaining("indisponível");

        authorizations.decide(902410L, 902401L, new DecisionRequest("APROVADO", "Cadastro conferido."));

        assertThat(providers.buscar("PESSOA", "Fortaleza", "CE", null))
                .extracting(response -> response.id()).containsExactly(902402L);
        assertThat(proposals.avaliar(902440L, 902402L).modalidade()).isEqualTo("PESSOA");
    }
}
