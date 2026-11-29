package com.muv.backend.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.muv.backend.dto.ProviderAuthorizationDtos.DecisionRequest;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("rf001-local")
class ProviderAuthorizationConcurrencyIntegrationTest {
    @Autowired JdbcClient db;
    @Autowired ProviderAuthorizationService service;

    @BeforeEach
    void fixture() {
        db.sql("""
                INSERT INTO usuario(id,nome,telefone,email,senha,is_admin) VALUES
                (902301,'Admin Concorrência','85902300301','admin-concorrencia@example.test','hash',true),
                (902302,'Prestador Concorrência','85902300302','prestador-concorrencia@example.test','hash',false)
                """).update();
        db.sql("INSERT INTO prestador(id) VALUES (902302)").update();
        db.sql("INSERT INTO prestador_autonomo(id,cpf) VALUES (902302,'902.000.302-00')").update();
        db.sql("INSERT INTO autorizacao_modalidade(id,modalidade,status,id_prestador) VALUES (902310,'PESSOA','PENDENTE',902302)").update();
    }

    @AfterEach
    void cleanup() {
        db.sql("DELETE FROM historico_autorizacao_modalidade WHERE autorizacao_id=902310").update();
        db.sql("DELETE FROM autorizacao_modalidade WHERE id=902310").update();
        db.sql("DELETE FROM prestador_autonomo WHERE id=902302").update();
        db.sql("DELETE FROM prestador WHERE id=902302").update();
        db.sql("DELETE FROM usuario WHERE id IN (902301,902302)").update();
    }

    @Test
    void acceptsExactlyOneOfTwoConcurrentDecisions() throws Exception {
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        List<Object> results = java.util.Collections.synchronizedList(new ArrayList<>());
        try (var executor = Executors.newFixedThreadPool(2)) {
            for (String decision : List.of("APROVADO", "REJEITADO")) executor.submit(() -> {
                ready.countDown();
                try {
                    start.await();
                    results.add(service.decide(902310L, 902301L, new DecisionRequest(decision, "Decisão concorrente.")));
                } catch (Exception exception) {
                    results.add(exception);
                }
            });
            ready.await();
            start.countDown();
            executor.shutdown();
            assertThat(executor.awaitTermination(10, java.util.concurrent.TimeUnit.SECONDS)).isTrue();
        }

        assertThat(results).hasSize(2);
        assertThat(results.stream().filter(value -> value instanceof com.muv.backend.dto.ProviderAuthorizationDtos.AdminDetail).count()).isEqualTo(1);
        assertThat(results.stream().filter(value -> value instanceof org.springframework.web.server.ResponseStatusException).count()).isEqualTo(1);
        assertThat(db.sql("SELECT COUNT(*) FROM historico_autorizacao_modalidade WHERE autorizacao_id=902310 AND status_anterior='PENDENTE'")
                .query(Long.class).single()).isEqualTo(1L);
    }
}
