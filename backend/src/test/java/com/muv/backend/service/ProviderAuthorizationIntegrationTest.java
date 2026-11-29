package com.muv.backend.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.muv.backend.dto.ProviderAuthorizationDtos.DecisionRequest;
import com.muv.backend.repository.ProviderAuthorizationRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;

@SpringBootTest
@ActiveProfiles("rf001-local")
@Transactional
class ProviderAuthorizationIntegrationTest {
    @Autowired JdbcClient db;
    @Autowired ProviderAuthorizationRepository repository;
    @Autowired ProviderAuthorizationService service;

    @BeforeEach
    void fixture() {
        db.sql("""
                INSERT INTO usuario(id,nome,telefone,email,senha,is_admin) VALUES
                (902001,'Admin RF002','85902000001','admin-rf002@example.test','hash',true),
                (902002,'Prestador RF002','85902000002','prestador-rf002@example.test','hash',false)
                """).update();
        db.sql("INSERT INTO prestador(id) VALUES (902002)").update();
        db.sql("INSERT INTO prestador_autonomo(id,cpf) VALUES (902002,'902.000.002-02')").update();
        db.sql("INSERT INTO regiao_atuacao(cidade,estado,id_prestador) VALUES ('Fortaleza','CE',902002),('Caucaia','CE',902002)").update();
        db.sql("INSERT INTO autorizacao_modalidade(id,modalidade,status,id_prestador) VALUES (902010,'PESSOA','PENDENTE',902002)").update();
        db.sql("""
                INSERT INTO historico_autorizacao_modalidade
                    (autorizacao_id,id_prestador,modalidade,status_novo,id_autor)
                VALUES (902010,902002,'PESSOA','PENDENTE',902002)
                """).update();
    }

    @Test
    void filtersAndDecidesOneModalityWithPersistentAudit() {
        var page = service.adminList("Prestador", "PESSOA", "PENDENTE", 0, 20);
        assertThat(page.total()).isEqualTo(1);
        assertThat(page.itens()).singleElement().satisfies(item -> {
            assertThat(item.id()).isEqualTo(902010L);
            assertThat(item.regioes()).extracting(region -> region.cidade() + "/" + region.estado())
                    .containsExactly("Caucaia/CE", "Fortaleza/CE");
        });

        var detail = service.decide(902010L, 902001L,
                new DecisionRequest("APROVADO", "Dados conferidos."));

        assertThat(detail.autorizacao().situacao()).isEqualTo("APROVADO");
        assertThat(detail.historico()).hasSize(2).last().satisfies(event -> {
            assertThat(event.situacaoAnterior()).isEqualTo("PENDENTE");
            assertThat(event.situacaoNova()).isEqualTo("APROVADO");
            assertThat(event.autor()).isEqualTo("Admin RF002");
        });
        assertThat(db.sql("SELECT justificativa_decisao FROM autorizacao_modalidade WHERE id=902010")
                .query(String.class).single()).isEqualTo("Dados conferidos.");
    }
}
