package com.muv.backend.execucao;

import static org.assertj.core.api.Assertions.assertThat;

import java.sql.DriverManager;
import java.util.UUID;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.datasource.init.ScriptUtils;

class ReciboOcorrenciaMigrationTest {
    @Test
    void atualizaBancoDaMainComAgendaEReciboSemReescreverHistorico() throws Exception {
        var url = System.getenv("MUV_RF010_DB_URL");
        if (url == null) throw new IllegalStateException("Configure o PostgreSQL isolado do RF010.");
        var usuario = System.getenv("MUV_RF010_DB_USER");
        var senha = System.getenv().getOrDefault("MUV_RF010_DB_PASSWORD", "");
        var esquema = "rf010_upgrade_" + UUID.randomUUID().toString().replace("-", "");
        var flyway = Flyway.configure().dataSource(url, usuario, senha).schemas(esquema);
        flyway.target("29").load().migrate();
        try (var conexao = DriverManager.getConnection(url, usuario, senha);
             var sql = conexao.createStatement()) {
            conexao.setSchema(esquema);
            ScriptUtils.executeSqlScript(conexao, new ClassPathResource("db/rf010-consulta.sql"));
            sql.executeUpdate("""
                    INSERT INTO rf010_recibo_ocorrencia
                        (frete_id, chave_operacao, evento_id, ciclo_execucao_id, revisao_designacao,
                         estado_anterior, estado_resultante, data_hora_informada, local_ocorrencia)
                    VALUES (910063, '366f8afc-ada4-4c16-90a9-693f10270bbb', 910074, 910073, 1,
                            'EM_EXECUCAO', 'EM_EXECUCAO', '2026-11-23 08:08', 'Ponto anterior')
                    """);
            sql.executeUpdate("INSERT INTO agenda_disponibilidade (usuario_id, online) VALUES (910003, false)");
            var migracao = flyway.target("30").load();
            assertThat(migracao.migrate().migrationsExecuted).isEqualTo(2);
            migracao.validate();
            try (var agenda = sql.executeQuery("SELECT online FROM agenda_disponibilidade WHERE usuario_id = 910003")) {
                assertThat(agenda.next()).isTrue();
                assertThat(agenda.getBoolean(1)).isFalse();
            }
            try (var recibos = sql.executeQuery("""
                    SELECT r.interrupcao_id, r.ciclo_execucao_id, h.usuario_autor_id,
                           r.chave_operacao::text, r.local_ocorrencia, r.revisao_designacao,
                           r.estado_anterior, r.estado_resultante, r.data_hora_informada::text,
                           h.data_hora::text
                    FROM rf010_recibo_ocorrencia r JOIN historico_execucao_frete h ON h.id = r.evento_id
                    WHERE r.frete_id = 910063 AND r.evento_id = 910074
                    """)) {
                assertThat(recibos.next()).isTrue();
                assertThat(recibos.getObject(1)).isNull();
                assertThat(recibos.getLong(2)).isEqualTo(910073);
                assertThat(recibos.getLong(3)).isEqualTo(910002);
                assertThat(recibos.getString(4)).isEqualTo("366f8afc-ada4-4c16-90a9-693f10270bbb");
                assertThat(recibos.getString(5)).isEqualTo("Ponto anterior");
                assertThat(recibos.getLong(6)).isEqualTo(1);
                assertThat(recibos.getString(7)).isEqualTo("EM_EXECUCAO");
                assertThat(recibos.getString(8)).isEqualTo("EM_EXECUCAO");
                assertThat(recibos.getString(9)).isEqualTo("2026-11-23 08:08:00");
                assertThat(recibos.getString(10)).isEqualTo("2026-11-23 08:10:00");
                assertThat(recibos.next()).isFalse();
            }
        }
    }
}
