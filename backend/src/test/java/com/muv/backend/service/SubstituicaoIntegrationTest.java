package com.muv.backend.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.muv.backend.dto.DesignacaoFrete.ComandoSubstituicao;
import com.muv.backend.dto.DesignacaoFrete.ComandoDesignacao;
import com.muv.backend.security.PassengerPrivacy;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.jdbc.Sql;

@SpringBootTest(properties = "selenium.browser=chrome")
@ActiveProfiles("rf001-local")
@Sql(scripts = {"/db/rf009-clean.sql", "/db/rf009-designacao.sql"})
@Sql(scripts = "/db/rf009-clean.sql", executionPhase = Sql.ExecutionPhase.AFTER_TEST_METHOD)
class SubstituicaoIntegrationTest {

    @Autowired
    private DesignacaoService service;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private PassengerPrivacy privacy;

    @BeforeEach
    void prepararHabilitacaoDoAutonomo() {
        jdbc.update("UPDATE prestador_autonomo SET habilitacao_cifrada=? WHERE id=909008",
                privacy.encrypt("90900000808\nD", 909008L));
    }

    @Test
    void registraParResultanteHistoricoENotificacaoDoCliente() {
        var resultado = service.substituir(909061L, 909002L,
                new ComandoSubstituicao(
                        null, 909021L, "Manutenção preventiva", 1L, null, null));

        assertThat(resultado.status()).isEqualTo("PRONTO_INICIO");
        assertThat(resultado.revisao()).isEqualTo(2L);
        assertThat(jdbc.queryForMap("""
                SELECT status, motorista_atual_id, veiculo_atual_id, revisao_designacao
                FROM frete WHERE id = 909061
                """))
                .containsEntry("status", "PRONTO_INICIO")
                .containsEntry("motorista_atual_id", 909010L)
                .containsEntry("veiculo_atual_id", 909021L)
                .containsEntry("revisao_designacao", 2L);
        assertThat(jdbc.queryForMap("""
                SELECT tipo_evento, usuario_autor_id, justificativa,
                       motorista_id, veiculo_id, data_hora
                FROM historico_execucao_frete
                WHERE frete_id = 909061 AND tipo_evento = 'SUBSTITUICAO_SEM_ALTERACAO'
                """))
                .containsEntry("tipo_evento", "SUBSTITUICAO_SEM_ALTERACAO")
                .containsEntry("usuario_autor_id", 909002L)
                .containsEntry("justificativa", "Manutenção preventiva")
                .containsEntry("motorista_id", 909010L)
                .containsEntry("veiculo_id", 909021L)
                .doesNotContainEntry("data_hora", null);
        assertThat(jdbc.queryForMap("""
                SELECT usuario_destino_id, frete_id, titulo
                FROM notificacao WHERE frete_id = 909061
                """))
                .containsEntry("usuario_destino_id", 909001L)
                .containsEntry("frete_id", 909061L)
                .containsEntry("titulo", "Recursos do frete atualizados");
    }

    @Test
    void falhaNaNotificacaoDesfazFreteEHistorico() {
        jdbc.execute("""
                ALTER TABLE notificacao
                ADD CONSTRAINT rf009_falha_notificacao CHECK (frete_id <> 909061)
                """);
        try {
            assertThrows(DataAccessException.class, () -> service.substituir(909061L, 909002L,
                    new ComandoSubstituicao(
                            null, 909021L, "Manutenção preventiva", 1L, null, null)));

            assertThat(jdbc.queryForMap("""
                    SELECT status, motorista_atual_id, veiculo_atual_id, revisao_designacao
                    FROM frete WHERE id = 909061
                    """))
                    .containsEntry("status", "PRONTO_INICIO")
                    .containsEntry("motorista_atual_id", 909010L)
                    .containsEntry("veiculo_atual_id", 909024L)
                    .containsEntry("revisao_designacao", 1L);
            assertThat(jdbc.queryForObject("""
                    SELECT count(*) FROM historico_execucao_frete
                    WHERE frete_id = 909061 AND tipo_evento = 'SUBSTITUICAO_SEM_ALTERACAO'
                    """, Integer.class)).isZero();
            assertThat(jdbc.queryForObject(
                    "SELECT count(*) FROM notificacao WHERE frete_id = 909061",
                    Integer.class)).isZero();
        } finally {
            jdbc.execute("""
                    ALTER TABLE notificacao DROP CONSTRAINT rf009_falha_notificacao
                    """);
        }
    }

    @Test
    void alteracaoDeValorCriaAcordoSemMudarDesignacaoVigente() {
        var resultado = service.substituir(909061L, 909002L,
                new ComandoSubstituicao(
                        909018L, 909021L, "Nova composição", 1L,
                        new java.math.BigDecimal("800.00"), "Nova condição de embarque"));

        assertThat(resultado.solicitacaoAcordoId()).isNotNull();
        assertThat(resultado.revisao()).isEqualTo(1L);
        assertThat(jdbc.queryForMap("""
                SELECT valor_atual, condicoes_atuais, motorista_atual_id,
                       veiculo_atual_id, revisao_designacao
                FROM frete WHERE id = 909061
                """))
                .containsEntry("valor_atual", new java.math.BigDecimal("740.00"))
                .containsEntry("condicoes_atuais", "Três passageiros")
                .containsEntry("motorista_atual_id", 909010L)
                .containsEntry("veiculo_atual_id", 909024L)
                .containsEntry("revisao_designacao", 1L);
        assertThat(jdbc.queryForMap("""
                SELECT status, novo_valor, novas_condicoes, novo_motorista_id,
                       novo_veiculo_id, revisao_origem
                FROM solicitacao_alteracao_acordo WHERE id = ?
                """, resultado.solicitacaoAcordoId()))
                .containsEntry("status", "PENDENTE")
                .containsEntry("novo_valor", new java.math.BigDecimal("800.00"))
                .containsEntry("novas_condicoes", "Nova condição de embarque")
                .containsEntry("novo_motorista_id", 909018L)
                .containsEntry("novo_veiculo_id", 909021L)
                .containsEntry("revisao_origem", 1L);
        assertThat(jdbc.queryForObject("""
                SELECT count(*) FROM notificacao
                WHERE frete_id = 909061 AND usuario_destino_id = 909001
                  AND titulo = 'Nova proposta de alteração do frete'
                """, Integer.class)).isEqualTo(1);
    }

    @Test
    void autonomoSoTrocaProfissionalVerificadoDepoisDoAcordoAceito() {
        service.designar(909066L, 909008L,
                new ComandoDesignacao(null, 909026L, 0L));
        long motoristaProprio = jdbc.queryForObject(
                "SELECT id FROM motorista WHERE usuario_id=909008", Long.class);

        var semVinculo = assertThrows(org.springframework.web.server.ResponseStatusException.class,
                () -> service.substituir(909066L, 909008L,
                        new ComandoSubstituicao(909010L, 909026L,
                                "Troca de profissional", 1L, null, null)));
        assertThat(semVinculo.getStatusCode().value()).isEqualTo(422);

        jdbc.update("""
                INSERT INTO vinculo_motorista
                    (prestador_id,motorista_id,status_verificacao,verificado_por_id,data_verificacao)
                VALUES (909008,909013,'VERIFICADO',909008,CURRENT_TIMESTAMP)
                """);
        var proposta = service.substituir(909066L, 909008L,
                new ComandoSubstituicao(909013L, 909026L,
                        "Troca de profissional", 1L, null, null));

        assertThat(proposta.solicitacaoAcordoId()).isNotNull();
        assertThat(jdbc.queryForObject(
                "SELECT motorista_atual_id FROM frete WHERE id=909066", Long.class))
                .isEqualTo(motoristaProprio);

        var resposta = service.responderAcordo(
                909066L, proposta.solicitacaoAcordoId(), 909001L, true);
        assertThat(resposta.status()).isEqualTo("ACEITA");
        assertThat(jdbc.queryForObject(
                "SELECT motorista_atual_id FROM frete WHERE id=909066", Long.class))
                .isEqualTo(909013L);
        assertThat(jdbc.queryForObject("""
                SELECT COUNT(*) FROM historico_execucao_frete
                WHERE frete_id=909066 AND tipo_evento='SUBSTITUICAO_COM_ACORDO'
                  AND motorista_id=909013
                """, Integer.class)).isOne();
        assertThat(jdbc.query("""
                SELECT usuario_destino_id, titulo FROM notificacao WHERE frete_id=909066
                """, (row, index) -> new NotificacaoEsperada(row.getLong(1), row.getString(2))))
                .containsExactlyInAnyOrder(
                        new NotificacaoEsperada(909001L, "Designação confirmada"),
                        new NotificacaoEsperada(909001L, "Nova proposta de alteração do frete"),
                        new NotificacaoEsperada(909008L, "Alteração aceita"));
    }

    private record NotificacaoEsperada(long destinatario, String titulo) {}
}
