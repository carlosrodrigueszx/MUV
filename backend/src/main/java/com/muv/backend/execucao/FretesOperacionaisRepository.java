package com.muv.backend.execucao;

import com.muv.backend.execucao.FretesOperacionaisService.Contexto;
import com.muv.backend.execucao.FretesOperacionaisService.Cursor;
import com.muv.backend.execucao.FretesOperacionaisService.Situacao;
import java.sql.Types;
import java.time.LocalDateTime;
import java.util.List;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
class FretesOperacionaisRepository {
    private static final String VINCULO_EMPRESARIAL = """
            SELECT 1 FROM vinculo_motorista vm
            JOIN prestador_empresa pe ON pe.id = vm.prestador_id
            WHERE vm.motorista_id = m.id AND vm.status_verificacao = 'VERIFICADO'
            """;

    private final JdbcClient db;

    FretesOperacionaisRepository(JdbcClient db) {
        this.db = db;
    }

    boolean podeConsultar(long conta, Contexto contexto) {
        String escopo = switch (contexto) {
            case AUTONOMO -> "SELECT 1 FROM prestador_autonomo WHERE id = :conta";
            case EMPRESA -> "SELECT 1 FROM prestador_empresa WHERE id = :conta";
            case MOTORISTA_VINCULADO -> """
                    SELECT 1 FROM motorista m WHERE m.usuario_id = :conta AND EXISTS (
                    """ + VINCULO_EMPRESARIAL + ")";
        };
        return db.sql("SELECT EXISTS (" + escopo + ")").param("conta", conta).query(Boolean.class).single();
    }

    List<FreteOperacionalDto> listar(long conta, Contexto contexto, Situacao situacao, Cursor cursor, int limite) {
        String escopo = contexto == Contexto.MOTORISTA_VINCULADO
                ? "m.usuario_id = :conta AND EXISTS (" + VINCULO_EMPRESARIAL
                    + "AND vm.prestador_id = f.prestador_responsavel_id)"
                : "f.prestador_responsavel_id = :conta";
        // O esquema exige data_hora_pretendida. O identificador desempata partidas iguais.
        return db.sql("""
                SELECT f.id, s.modalidade, f.status, s.data_hora_pretendida,
                       concat_ws(' - ', o.cidade, o.estado) AS origem,
                       concat_ws(' - ', d.cidade, d.estado) AS destino,
                       CASE WHEN :mostrarValor THEN f.valor_atual END AS valor,
                       m.nome AS motorista, concat_ws(' ', v.marca, v.modelo) AS veiculo, v.placa
                FROM frete f
                JOIN solicitacao_frete s ON s.id = f.solicitacao_id
                JOIN endereco o ON o.id = s.endereco_origem_id
                JOIN endereco d ON d.id = s.endereco_destino_id
                LEFT JOIN motorista m ON m.id = f.motorista_atual_id
                LEFT JOIN veiculo v ON v.id = f.veiculo_atual_id
                WHERE f.status IN ('AGUARDANDO_DESIGNACAO', 'PRONTO_INICIO', 'EM_EXECUCAO', 'INTERROMPIDO')
                  AND (:situacao IS NULL OR f.status = :situacao)
                  AND (CAST(:partida AS TIMESTAMP) IS NULL OR (s.data_hora_pretendida, f.id) > (:partida, :freteId))
                  AND
                """ + escopo + "\n" + """
                ORDER BY s.data_hora_pretendida, f.id
                LIMIT :limite
                """)
                .param("conta", conta)
                .param("mostrarValor", contexto != Contexto.MOTORISTA_VINCULADO)
                .param("situacao", situacao == null ? null : situacao.name(), Types.VARCHAR)
                .param("partida", cursor == null ? null : cursor.partida(), Types.TIMESTAMP)
                .param("freteId", cursor == null ? null : cursor.freteId(), Types.BIGINT)
                .param("limite", limite)
                .query((rs, row) -> {
                    Situacao estado = Situacao.valueOf(rs.getString("status"));
                    String motorista = rs.getString("motorista");
                    String placa = rs.getString("placa");
                    return new FreteOperacionalDto(rs.getLong("id"), rs.getString("modalidade"),
                            rs.getString("origem"), rs.getString("destino"),
                            rs.getObject("data_hora_pretendida", LocalDateTime.class), estado,
                            rs.getBigDecimal("valor"), motorista == null || placa == null ? null
                                    : new DesignacaoOperacionalDto(motorista, rs.getString("veiculo"), placa),
                            FretesOperacionaisService.acao(contexto, estado));
                }).list();
    }
}
