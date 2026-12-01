package com.muv.backend.repository;

import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class MotoristaAutonomoRepository {
    private final JdbcClient db;

    public MotoristaAutonomoRepository(JdbcClient db) {
        this.db = db;
    }

    public record Cadastro(long id, String nome, String telefone, String habilitacaoCifrada) {}

    public Cadastro bloquearCadastro(long prestadorId) {
        return db.sql("""
                SELECT u.id, u.nome, u.telefone, pa.habilitacao_cifrada
                FROM usuario u
                JOIN prestador_autonomo pa ON pa.id = u.id
                WHERE u.id = :id
                FOR UPDATE OF u
                """).param("id", prestadorId).query((rs, row) -> new Cadastro(
                rs.getLong("id"), rs.getString("nome"), rs.getString("telefone"),
                rs.getString("habilitacao_cifrada"))).single();
    }

    public Optional<Long> motoristaDaConta(long prestadorId) {
        return db.sql("SELECT id FROM motorista WHERE usuario_id = :id")
                .param("id", prestadorId).query(Long.class).optional();
    }

    public long inserirMotorista(Cadastro cadastro, String cnh, String categoria) {
        return inserirMotorista(cadastro.id(), cadastro.nome(), cadastro.telefone(), cnh, categoria);
    }

    public long inserirMotorista(long usuarioId, String nome, String telefone, String cnh, String categoria) {
        return db.sql("""
                INSERT INTO motorista(nome, telefone, cnh, categoria_cnh, usuario_id)
                VALUES (:nome, :telefone, :cnh, :categoria, :id)
                RETURNING id
                """).param("nome", nome).param("telefone", telefone)
                .param("cnh", cnh).param("categoria", categoria).param("id", usuarioId)
                .query(Long.class).single();
    }

    public void garantirVinculoProprio(long prestadorId, long motoristaId) {
        db.sql("""
                INSERT INTO vinculo_motorista
                    (prestador_id, motorista_id, status_verificacao, verificado_por_id, data_verificacao)
                VALUES (:prestador, :motorista, 'VERIFICADO', :prestador, CURRENT_TIMESTAMP)
                ON CONFLICT (prestador_id, motorista_id) DO UPDATE
                SET status_verificacao = 'VERIFICADO',
                    verificado_por_id = EXCLUDED.verificado_por_id,
                    data_verificacao = COALESCE(vinculo_motorista.data_verificacao, EXCLUDED.data_verificacao)
                """).param("prestador", prestadorId).param("motorista", motoristaId).update();
    }
}
