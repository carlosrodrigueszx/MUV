package com.muv.backend.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.muv.backend.security.PassengerPrivacy;
import java.util.concurrent.Callable;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.jdbc.Sql;

@SpringBootTest
@ActiveProfiles("rf001-local")
@Sql(scripts = {"/db/rf009-clean.sql", "/db/rf009-designacao.sql"})
@Sql(scripts = "/db/rf009-clean.sql", executionPhase = Sql.ExecutionPhase.AFTER_TEST_METHOD)
class MotoristaAutonomoIntegrationTest {
    @Autowired MotoristaAutonomoService service;
    @Autowired PassengerPrivacy privacy;
    @Autowired JdbcClient db;

    @BeforeEach
    void habilitacaoLegada() {
        db.sql("UPDATE prestador_autonomo SET habilitacao_cifrada=:dados WHERE id=909008")
                .param("dados", privacy.encrypt("90900000808\nD", 909008L)).update();
    }

    @Test
    void esquemaAtualSuportaMotoristaDaMesmaContaEVinculoProprio() {
        long motoristaId = service.criarParaNovoCadastro(909008L, "90900000808", "D");

        assertThat(db.sql("SELECT usuario_id FROM motorista WHERE id=:id")
                .param("id", motoristaId).query(Long.class).single()).isEqualTo(909008L);
        assertThat(db.sql("""
                SELECT status_verificacao FROM vinculo_motorista
                WHERE prestador_id=909008 AND motorista_id=:motorista
                """).param("motorista", motoristaId).query(String.class).single())
                .isEqualTo("VERIFICADO");
    }

    @Test
    void materializacaoLegadaEIdempotenteSobConcorrencia() throws Exception {
        var pool = Executors.newFixedThreadPool(2);
        try {
            Callable<Long> resolver = () -> service.resolver(909008L);
            var primeiro = pool.submit(resolver);
            var segundo = pool.submit(resolver);

            assertThat(primeiro.get(10, TimeUnit.SECONDS))
                    .isEqualTo(segundo.get(10, TimeUnit.SECONDS));
            assertThat(db.sql("SELECT count(*) FROM motorista WHERE usuario_id=909008")
                    .query(Integer.class).single()).isOne();
            assertThat(db.sql("SELECT count(*) FROM vinculo_motorista WHERE prestador_id=909008")
                    .query(Integer.class).single()).isOne();
        } finally {
            pool.shutdownNow();
        }
    }
}
