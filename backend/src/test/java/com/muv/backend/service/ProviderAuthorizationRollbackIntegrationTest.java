package com.muv.backend.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.muv.backend.dto.ProviderAuthorizationDtos.ProviderRequest;
import com.muv.backend.dto.ProviderAuthorizationDtos.Region;
import java.util.List;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.support.TransactionTemplate;

@SpringBootTest
@ActiveProfiles("rf001-local")
class ProviderAuthorizationRollbackIntegrationTest {
    @Autowired JdbcClient db;
    @Autowired ProviderAuthorizationService service;
    @Autowired TransactionTemplate transactions;

    @BeforeEach
    void fixture() {
        db.sql("INSERT INTO usuario(id,nome,telefone,email,senha) VALUES (902201,'Rollback RF002','85902200201','rollback-rf002@example.test','hash')").update();
        db.sql("INSERT INTO passageiro(id,cpf) VALUES (902201,'123.456.789-09')").update();
        db.sql("ALTER TABLE autorizacao_modalidade ADD CONSTRAINT rf002_forcar_rollback_ck CHECK (modalidade <> 'ENCOMENDA')").update();
    }

    @AfterEach
    void cleanup() {
        db.sql("ALTER TABLE autorizacao_modalidade DROP CONSTRAINT IF EXISTS rf002_forcar_rollback_ck").update();
        db.sql("DELETE FROM historico_autorizacao_modalidade WHERE id_prestador=902201").update();
        db.sql("DELETE FROM autorizacao_modalidade WHERE id_prestador=902201").update();
        db.sql("DELETE FROM regiao_atuacao WHERE id_prestador=902201").update();
        db.sql("DELETE FROM vinculo_motorista WHERE prestador_id=902201").update();
        db.sql("DELETE FROM motorista WHERE usuario_id=902201").update();
        db.sql("DELETE FROM prestador_autonomo WHERE id=902201").update();
        db.sql("DELETE FROM prestador WHERE id=902201").update();
        db.sql("DELETE FROM passageiro WHERE id=902201").update();
        db.sql("DELETE FROM usuario WHERE id=902201").update();
    }

    @Test
    void rollsBackProfileRegionsAndFirstModalityWhenSecondInsertFails() {
        ProviderRequest request = new ProviderRequest("AUTONOMO", "123.456.789-09", "12345678901", "D",
                null, null, null, List.of(new Region("Fortaleza", "CE")), List.of("PESSOA", "ENCOMENDA"));

        assertThatThrownBy(() -> transactions.executeWithoutResult(status -> service.request(902201L, request)))
                .isInstanceOf(DataIntegrityViolationException.class);

        assertThat(count("prestador", "id=902201")).isZero();
        assertThat(count("regiao_atuacao", "id_prestador=902201")).isZero();
        assertThat(count("autorizacao_modalidade", "id_prestador=902201")).isZero();
        assertThat(count("motorista", "usuario_id=902201")).isZero();
        assertThat(count("vinculo_motorista", "prestador_id=902201")).isZero();
    }

    private long count(String table, String condition) {
        return db.sql("SELECT COUNT(*) FROM " + table + " WHERE " + condition).query(Long.class).single();
    }
}
