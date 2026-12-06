package com.muv.backend.service;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
@Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
public class AdminConsultationService {
    private static final List<String> ACTIVE = List.of(
            "AGUARDANDO_DESIGNACAO", "PRONTO_INICIO", "EM_EXECUCAO", "INTERROMPIDO");
    private static final List<String> TERMINAL = List.of("CONCLUIDO", "CANCELADO", "ENCERRADO_SEM_CONCLUSAO");
    private static final Map<String, String> PROFILE_COLUMNS = Map.of(
            "CLIENTE", "cliente", "EMPRESA", "empresa", "AUTONOMO", "autonomo",
            "MOTORISTA", "motorista", "ADMINISTRADOR", "administrador");

    private static final String USERS = """
            WITH contas AS (
              SELECT u.id, u.nome, u.criado_em, u.is_admin AS administrador,
                     p.id IS NOT NULL AS cliente, e.id IS NOT NULL AS empresa,
                     a.id IS NOT NULL AS autonomo,
                     EXISTS (SELECT 1 FROM motorista m WHERE m.usuario_id = u.id) AS motorista,
                     CASE
                       WHEN e.cnpj IS NOT NULL THEN '**.***.***/****-' || right(regexp_replace(e.cnpj, '[^0-9]', '', 'g'), 2)
                       WHEN COALESCE(p.cpf, a.cpf) IS NOT NULL THEN '***.***.***-' ||
                           right(regexp_replace(COALESCE(p.cpf, a.cpf), '[^0-9]', '', 'g'), 2)
                     END AS documento
              FROM usuario u
              LEFT JOIN passageiro p ON p.id = u.id
              LEFT JOIN prestador_empresa e ON e.id = u.id
              LEFT JOIN prestador_autonomo a ON a.id = u.id
            )
            """;

    private static final String FREIGHT_FROM = """
            FROM frete f
            JOIN solicitacao_frete s ON s.id = f.solicitacao_id
            JOIN endereco o ON o.id = s.endereco_origem_id
            JOIN endereco d ON d.id = s.endereco_destino_id
            JOIN usuario c ON c.id = s.id_passageiro
            JOIN usuario p ON p.id = f.prestador_responsavel_id
            LEFT JOIN motorista m ON m.id = f.motorista_atual_id
            LEFT JOIN veiculo v ON v.id = f.veiculo_atual_id
            """;

    // RF010 receipts identify automatic UTC records. RF011 cancellation and RF012
    // conclusion also write UTC explicitly. Other historical timestamps lack that guarantee.
    private static final String EVENT_UTC = """
            (h.tipo_evento IN ('CANCELAMENTO', 'CONCLUSAO')
             OR EXISTS (SELECT 1 FROM rf010_recibo_inicio r WHERE r.evento_id = h.id AND r.frete_id = h.frete_id)
             OR EXISTS (SELECT 1 FROM rf010_recibo_ocorrencia r WHERE r.evento_id = h.id AND r.frete_id = h.frete_id)
             OR EXISTS (SELECT 1 FROM rf010_recibo_interrupcao r WHERE r.evento_id = h.id AND r.frete_id = h.frete_id)
             OR EXISTS (SELECT 1 FROM rf010_recibo_retomada r WHERE r.evento_id = h.id AND r.frete_id = h.frete_id)
             OR EXISTS (SELECT 1 FROM rf010_recibo_encerramento r WHERE r.evento_id = h.id AND r.frete_id = h.frete_id))
            """;
    private static final String TERMINAL_EVENT = """
            LEFT JOIN LATERAL (
                SELECT h.data_hora, %s AS utc FROM historico_execucao_frete h
                WHERE h.frete_id = f.id AND h.tipo_evento = CASE f.status
                    WHEN 'CONCLUIDO' THEN 'CONCLUSAO'
                    WHEN 'CANCELADO' THEN 'CANCELAMENTO'
                    WHEN 'ENCERRADO_SEM_CONCLUSAO' THEN 'ENCERRAMENTO_SEM_CONCLUSAO'
                END ORDER BY h.data_hora DESC, h.id DESC LIMIT 1
            ) terminal ON true
            """.formatted(EVENT_UTC);
    private static final String CIVIL_COMPLETION =
            "CASE WHEN f.status = 'CONCLUIDO' THEN f.data_hora_conclusao END";

    private final JdbcClient db;

    public AdminConsultationService(JdbcClient db) { this.db = db; }

    public record Page<T>(List<T> itens, int pagina, int tamanho, long total) {}
    public record Overview(long usuarios, long autorizacoesPendentes, long fretesAtivos,
                           long fretesConcluidos, Map<String, Long> situacoes) {}
    public record User(long id, String nome, LocalDateTime cadastradoEm, List<String> perfis,
                       String documentoMascarado) {}
    public record Authorization(String modalidade, String situacao) {}
    public record UserDetail(User usuario, List<Authorization> autorizacoes) {}
    public record Freight(long id, String modalidade, String situacao, String origem, String destino,
                          LocalDateTime previstoEm, LocalDateTime contratadoEm, LocalDateTime referenciaEm,
                          String cliente, String prestador, String motorista, String veiculo, String placa,
                          LocalDateTime conclusaoInformadaEm, String origemReferencia, boolean referenciaUtc) {}
    public record Event(long id, String tipo, String autor, LocalDateTime registradoEmUtc, boolean horarioUtc) {}
    public record FreightDetail(Freight frete, Page<Event> registros) {}

    public Overview overview() {
        long users = db.sql("SELECT count(*) FROM usuario").query(Long.class).single();
        long pending = db.sql("SELECT count(*) FROM autorizacao_modalidade WHERE status = 'PENDENTE'")
                .query(Long.class).single();
        Map<String, Long> states = new LinkedHashMap<>();
        ACTIVE.forEach(state -> states.put(state, 0L));
        TERMINAL.forEach(state -> states.put(state, 0L));
        db.sql("SELECT status, count(*) AS total FROM frete GROUP BY status")
                .query((rs, row) -> Map.entry(rs.getString("status"), rs.getLong("total")))
                .list().forEach(row -> states.put(row.getKey(), row.getValue()));
        return new Overview(users, pending, ACTIVE.stream().mapToLong(states::get).sum(),
                states.get("CONCLUIDO"), states);
    }

    public Page<User> users(String term, String profile, int page, int size) {
        validatePage(page, size);
        String selected = filter(profile, PROFILE_COLUMNS.keySet(), "Perfil inválido.");
        String where = " FROM contas WHERE (strpos(lower(nome), lower(:term)) > 0 OR id::text = :term)"
                + (selected.isEmpty() ? "" : " AND " + PROFILE_COLUMNS.get(selected));
        String search = term.trim();
        long total = db.sql(USERS + "SELECT count(*)" + where).param("term", search).query(Long.class).single();
        var rows = db.sql(USERS + "SELECT *" + where + " ORDER BY lower(nome), id LIMIT :size OFFSET :offset")
                .param("term", search).param("size", size).param("offset", (long) page * size)
                .query(AdminConsultationService::mapUser).list();
        return new Page<>(rows, page, size, total);
    }

    public UserDetail user(long id) {
        var user = db.sql(USERS + "SELECT * FROM contas WHERE id = :id").param("id", id)
                .query(AdminConsultationService::mapUser).optional().orElseThrow(() -> missing("Usuário"));
        var authorizations = db.sql("""
                SELECT modalidade, status AS situacao FROM autorizacao_modalidade
                WHERE id_prestador = :id ORDER BY modalidade
                """).param("id", id).query(Authorization.class).list();
        return new UserDetail(user, authorizations);
    }

    public Page<Freight> freights(boolean history, Long id, String modality, String status, LocalDate from, LocalDate to,
                                 int page, int size) {
        validatePage(page, size);
        var states = history ? TERMINAL : ACTIVE;
        String selected = filter(status, Set.copyOf(states), "Situação indisponível neste módulo.");
        String mode = filter(modality, Set.of("PESSOA", "ENCOMENDA"), "Modalidade inválida.");
        if (from != null && to != null && from.isAfter(to)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "A data inicial deve anteceder a final.");
        }

        String where = """
                FROM selecao WHERE (:status = '' OR situacao = :status) AND (:mode = '' OR modalidade = :mode)
                  AND (CAST(:id AS bigint) IS NULL OR id = :id)
                  AND (CAST(:start AS timestamp) IS NULL OR "referenciaEm" >= :start)
                  AND (CAST(:end AS timestamp) IS NULL OR "referenciaEm" < :end)
                """;
        var params = new LinkedHashMap<String, Object>();
        params.put("states", states);
        params.put("status", selected);
        params.put("mode", mode);
        params.put("id", id);
        params.put("start", from == null ? null : from.atStartOfDay());
        params.put("end", to == null ? null : to.plusDays(1).atStartOfDay());
        String selection = freightSelection(history);
        long total = db.sql(selection + "SELECT count(*) " + where).params(params).query(Long.class).single();
        var items = db.sql(selection + "SELECT * " + where + """
                 ORDER BY "referenciaEm" DESC, id DESC LIMIT :size OFFSET :offset
                """).params(params).param("size", size).param("offset", (long) page * size).query(Freight.class).list();
        return new Page<>(items, page, size, total);
    }

    public FreightDetail freight(boolean history, long id, int page, int size) {
        validatePage(page, size);
        var freight = db.sql(freightSelection(history) + "SELECT * FROM selecao WHERE id = :id")
                .param("states", history ? TERMINAL : ACTIVE).param("id", id).query(Freight.class)
                .optional().orElseThrow(() -> missing("Frete"));
        long total = db.sql("SELECT count(*) FROM historico_execucao_frete WHERE frete_id = :id")
                .param("id", id).query(Long.class).single();
        var events = db.sql("""
                SELECT h.id, h.tipo_evento AS tipo, u.nome AS autor, h.data_hora AS "registradoEmUtc",
                       %s AS "horarioUtc"
                FROM historico_execucao_frete h JOIN usuario u ON u.id = h.usuario_autor_id
                WHERE h.frete_id = :id ORDER BY h.data_hora DESC, h.id DESC LIMIT :size OFFSET :offset
                """.formatted(EVENT_UTC)).param("id", id).param("size", size).param("offset", (long) page * size).query(Event.class).list();
        return new FreightDetail(freight, new Page<>(events, page, size, total));
    }

    private static String freightSelection(boolean history) {
        String reference = history ? "COALESCE(terminal.data_hora, " + CIVIL_COMPLETION + ", f.criado_em)"
                : "s.data_hora_pretendida";
        String source = history ? """
                CASE WHEN terminal.data_hora IS NOT NULL THEN 'EVENTO_TERMINAL'
                     WHEN f.status = 'CONCLUIDO' AND f.data_hora_conclusao IS NOT NULL THEN 'CONCLUSAO_INFORMADA'
                     ELSE 'CONTRATACAO' END
                """ : "'PREVISAO'";
        return """
                WITH selecao AS (
                  SELECT f.id, s.modalidade, f.status AS situacao,
                         o.cidade || ' / ' || o.estado AS origem, d.cidade || ' / ' || d.estado AS destino,
                         s.data_hora_pretendida AS "previstoEm", f.criado_em AS "contratadoEm",
                         %s AS "referenciaEm", c.nome AS cliente, p.nome AS prestador,
                         m.nome AS motorista, v.marca || ' ' || v.modelo AS veiculo, v.placa,
                         %s AS "conclusaoInformadaEm", %s AS "origemReferencia", %s AS "referenciaUtc"
                  %s %s WHERE f.status IN (:states)
                )
                """.formatted(reference, CIVIL_COMPLETION, source, history ? "COALESCE(terminal.utc, false)" : "false",
                        FREIGHT_FROM, history ? TERMINAL_EVENT : "");
    }

    private static User mapUser(ResultSet rs, int row) throws SQLException {
        var profiles = new ArrayList<String>();
        for (String profile : List.of("CLIENTE", "EMPRESA", "AUTONOMO", "MOTORISTA", "ADMINISTRADOR")) {
            if (rs.getBoolean(PROFILE_COLUMNS.get(profile))) profiles.add(profile);
        }
        return new User(rs.getLong("id"), rs.getString("nome"), rs.getObject("criado_em", LocalDateTime.class),
                profiles, rs.getString("documento"));
    }

    private static String filter(String value, Set<String> choices, String message) {
        if (!value.isEmpty() && !choices.contains(value)) throw new ResponseStatusException(HttpStatus.BAD_REQUEST, message);
        return value;
    }

    private static void validatePage(int page, int size) {
        if (page < 0 || size < 1 || size > 50) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Use página não negativa e tamanho de 1 a 50.");
        }
    }

    private static ResponseStatusException missing(String entity) {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, entity + " não encontrado.");
    }
}
