package com.muv.backend.repository;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class AgendaMotoristaRepository {
    private static final String FRETES = """
            SELECT f.id, s.data_hora_pretendida AS partida, s.retorno_previsto AS retorno,
                   o.cidade AS origem, d.cidade AS destino, u.nome AS passageiro, f.status,
                   COALESCE(m.usuario_id = :conta, FALSE) AS designado
            FROM frete f JOIN solicitacao_frete s ON s.id = f.solicitacao_id
            JOIN endereco o ON o.id = s.endereco_origem_id
            JOIN endereco d ON d.id = s.endereco_destino_id
            JOIN usuario u ON u.id = s.id_passageiro
            LEFT JOIN motorista m ON m.id = f.motorista_atual_id
            WHERE (m.usuario_id = :conta OR (:autonomo AND f.prestador_responsavel_id = :conta))
              AND f.status IN ('AGUARDANDO_DESIGNACAO', 'PRONTO_INICIO', 'EM_EXECUCAO', 'INTERROMPIDO')
            """;
    private static final RowMapper<Viagem> VIAGEM = (rs, row) -> new Viagem(
            rs.getLong("id"), rs.getObject("partida", LocalDateTime.class),
            rs.getObject("retorno", LocalDateTime.class), rs.getString("origem"),
            rs.getString("destino"), rs.getString("passageiro"), rs.getString("status"),
            rs.getBoolean("designado"));
    private static final RowMapper<Bloqueio> BLOQUEIO = (rs, row) -> new Bloqueio(rs.getObject("id", UUID.class),
            rs.getObject("data", LocalDate.class), rs.getObject("inicio", LocalTime.class),
            rs.getObject("fim", LocalTime.class), rs.getString("motivo"), rs.getBoolean("semanal"));

    private final JdbcClient db;

    public AgendaMotoristaRepository(JdbcClient db) {
        this.db = db;
    }

    public record Bloqueio(UUID id, LocalDate data, LocalTime inicio, LocalTime fim, String motivo, boolean semanal) {}
    public record Viagem(long id, LocalDateTime partida, LocalDateTime retorno, String origem,
                         String destino, String passageiro, String status, boolean designado) {}
    public record Negociacao(long id, LocalDateTime partida, LocalDateTime retorno, String destino) {}

    public void serializarAlteracoes(long conta) {
        db.sql("SELECT agenda_serializar(:conta)").param("conta", conta)
                .query((rs, row) -> Boolean.TRUE).single();
    }

    public List<Bloqueio> bloqueios(long conta, LocalDate inicio, LocalDate fim) {
        return db.sql("""
                SELECT id, data, inicio, fim, motivo, semanal FROM agenda_bloqueio
                WHERE usuario_id = :conta AND data < :fim AND (semanal OR data >= :inicio)
                ORDER BY data, inicio NULLS FIRST, id
                """).param("conta", conta).param("inicio", inicio).param("fim", fim)
                .query(BLOQUEIO).list();
    }

    public Optional<Bloqueio> bloqueio(long conta, UUID id) {
        return db.sql("""
                SELECT id, data, inicio, fim, motivo, semanal FROM agenda_bloqueio
                WHERE usuario_id = :conta AND id = :id
                """).param("conta", conta).param("id", id).query(BLOQUEIO).optional();
    }

    public boolean sobrepoeBloqueio(long conta, Bloqueio bloqueio) {
        return db.sql("""
                SELECT EXISTS (
                    SELECT 1 FROM agenda_bloqueio b
                    CROSS JOIN LATERAL (
                        SELECT CASE WHEN :semanal THEN GREATEST(:data, b.data) ELSE :data END AS dia
                    ) encontro
                    WHERE b.usuario_id = :conta AND b.id <> :id
                      AND (encontro.dia = b.data OR
                           (b.semanal AND encontro.dia >= b.data AND (encontro.dia - b.data) % 7 = 0))
                      AND (encontro.dia - :data) % 7 = 0
                      AND COALESCE(b.inicio, TIME '00:00') < COALESCE(:fim, TIME '24:00')
                      AND COALESCE(:inicio, TIME '00:00') < COALESCE(b.fim, TIME '24:00')
                )
                """).param("conta", conta).param("id", bloqueio.id()).param("data", bloqueio.data())
                .param("semanal", bloqueio.semanal()).param("inicio", bloqueio.inicio(), java.sql.Types.TIME)
                .param("fim", bloqueio.fim(), java.sql.Types.TIME).query(Boolean.class).single();
    }

    public boolean diaInteiroBloqueadoParaSolicitacao(long conta, long solicitacao) {
        return db.sql("""
                SELECT EXISTS (
                    SELECT 1 FROM solicitacao_frete s
                    JOIN agenda_bloqueio b ON b.usuario_id = :conta AND b.inicio IS NULL
                    CROSS JOIN LATERAL (
                        SELECT b.data + CASE WHEN b.semanal THEN
                            7 * GREATEST(0, (s.data_hora_pretendida::date - b.data + 6) / 7)
                            ELSE 0 END AS dia
                    ) ocorrencia
                    WHERE s.id = :solicitacao AND ocorrencia.dia >= s.data_hora_pretendida::date
                      AND CASE WHEN s.retorno_previsto > s.data_hora_pretendida
                               THEN ocorrencia.dia::timestamp < s.retorno_previsto
                               ELSE ocorrencia.dia = s.data_hora_pretendida::date END
                )
                """).param("conta", conta).param("solicitacao", solicitacao).query(Boolean.class).single();
    }

    public record Atribuicao(long conta, long solicitacao) {}

    public Optional<Atribuicao> novaAtribuicao(long frete, long motorista) {
        return db.sql("""
                SELECT m.usuario_id, f.solicitacao_id
                FROM frete f CROSS JOIN motorista m
                WHERE f.id = :frete AND m.id = :motorista AND m.usuario_id IS NOT NULL
                  AND f.motorista_atual_id IS DISTINCT FROM m.id
                  AND (f.prestador_responsavel_id <> m.usuario_id OR EXISTS (
                      SELECT 1 FROM prestador_empresa e WHERE e.id = f.prestador_responsavel_id
                  ))
                """).param("frete", frete).param("motorista", motorista)
                .query((rs, row) -> new Atribuicao(rs.getLong("usuario_id"), rs.getLong("solicitacao_id"))).optional();
    }

    public List<Viagem> viagens(long conta, boolean autonomo, LocalDateTime inicio, LocalDateTime fim) {
        return db.sql(FRETES + """
                 AND s.data_hora_pretendida < :fim
                 AND (s.data_hora_pretendida >= :inicio OR s.retorno_previsto > :inicio)
                 ORDER BY partida, f.id
                """).param("conta", conta).param("autonomo", autonomo)
                .param("inicio", inicio).param("fim", fim).query(VIAGEM).list();
    }

    public Viagem proximaViagem(long conta, boolean autonomo, LocalDateTime agora) {
        return db.sql(FRETES + """
                 AND s.data_hora_pretendida >= :agora
                 ORDER BY partida, f.id LIMIT 1
                """).param("conta", conta).param("autonomo", autonomo).param("agora", agora)
                .query(VIAGEM).optional().orElse(null);
    }

    public List<Negociacao> negociacoes(long conta, LocalDateTime inicio, LocalDateTime fim) {
        return db.sql("""
                SELECT s.id, s.data_hora_pretendida, s.retorno_previsto, d.cidade
                FROM solicitacao_frete s JOIN endereco d ON d.id = s.endereco_destino_id
                WHERE s.status = 'ABERTA' AND EXISTS (
                    SELECT 1 FROM proposta p WHERE p.id_solicitacao = s.id
                        AND p.id_prestador = :conta AND p.status = 'ENVIADA'
                )
                  AND s.data_hora_pretendida < :fim
                  AND (s.data_hora_pretendida >= :inicio OR s.retorno_previsto > :inicio)
                ORDER BY s.data_hora_pretendida, s.id
                """).param("conta", conta).param("inicio", inicio).param("fim", fim)
                .query((rs, row) -> new Negociacao(rs.getLong("id"),
                        rs.getObject("data_hora_pretendida", LocalDateTime.class),
                        rs.getObject("retorno_previsto", LocalDateTime.class), rs.getString("cidade"))).list();
    }

    public boolean salvar(long conta, Bloqueio bloqueio, boolean novo) {
        String sql = novo ? """
                INSERT INTO agenda_bloqueio (id, usuario_id, data, inicio, fim, motivo, semanal)
                VALUES (:id, :conta, :data, :inicio, :fim, :motivo, :semanal)
                ON CONFLICT (id) DO NOTHING
                """ : """
                UPDATE agenda_bloqueio SET data = :data, inicio = :inicio, fim = :fim,
                       motivo = :motivo, semanal = :semanal WHERE id = :id AND usuario_id = :conta
                """;
        int alterados = db.sql(sql).param("id", bloqueio.id()).param("conta", conta)
                .param("data", bloqueio.data()).param("inicio", bloqueio.inicio(), java.sql.Types.TIME)
                .param("fim", bloqueio.fim(), java.sql.Types.TIME).param("motivo", bloqueio.motivo())
                .param("semanal", bloqueio.semanal()).update();
        return alterados == 1 || (novo && db.sql("""
                SELECT EXISTS (SELECT 1 FROM agenda_bloqueio WHERE id = :id AND usuario_id = :conta)
                """).param("id", bloqueio.id()).param("conta", conta).query(Boolean.class).single());
    }

    public boolean remover(long conta, UUID id) {
        return db.sql("DELETE FROM agenda_bloqueio WHERE id = :id AND usuario_id = :conta")
                .param("conta", conta).param("id", id).update() == 1;
    }

    public boolean online(long conta) {
        return db.sql("SELECT online FROM agenda_disponibilidade WHERE usuario_id = :conta")
                .param("conta", conta).query(Boolean.class).optional().orElse(true);
    }

    public void atualizarDisponibilidade(long conta, boolean online) {
        db.sql("""
                INSERT INTO agenda_disponibilidade (usuario_id, online) VALUES (:conta, :online)
                ON CONFLICT (usuario_id) DO UPDATE SET online = EXCLUDED.online
                """).param("conta", conta).param("online", online).update();
    }
}
