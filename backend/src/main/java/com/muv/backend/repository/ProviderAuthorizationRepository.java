package com.muv.backend.repository;

import com.muv.backend.dto.ProviderAuthorizationDtos.*;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Locale;
import java.util.Optional;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

@Repository
public class ProviderAuthorizationRepository {
    private final JdbcClient db;

    public ProviderAuthorizationRepository(JdbcClient db) {
        this.db = db;
    }

    public record AccountBase(long id, String nome, String email, boolean cliente, boolean admin,
                              String providerType, String razaoSocial, String nomeFantasia,
                              String cpf, String cnpj) {}

    public Optional<AccountBase> account(long id) {
        return db.sql("""
                SELECT u.id, u.nome, u.email, u.is_admin,
                       (pa.id IS NOT NULL) cliente,
                       CASE WHEN pe.id IS NOT NULL THEN 'EMPRESA'
                            WHEN pauto.id IS NOT NULL THEN 'AUTONOMO' END provider_type,
                       pe.razao_social, pe.nome_fantasia, pauto.cpf, pe.cnpj
                FROM usuario u
                LEFT JOIN passageiro pa ON pa.id=u.id
                LEFT JOIN prestador p ON p.id=u.id
                LEFT JOIN prestador_autonomo pauto ON pauto.id=p.id
                LEFT JOIN prestador_empresa pe ON pe.id=p.id
                WHERE u.id=:id
                """).param("id", id).query((rs, row) -> new AccountBase(
                rs.getLong("id"), rs.getString("nome"), rs.getString("email"),
                rs.getBoolean("cliente"), rs.getBoolean("is_admin"),
                rs.getString("provider_type"), rs.getString("razao_social"),
                rs.getString("nome_fantasia"), rs.getString("cpf"), rs.getString("cnpj"))).optional();
    }

    public boolean passengerOwnsCpf(long id, String cpf, String index) {
        return db.sql("""
                SELECT EXISTS(SELECT 1 FROM passageiro WHERE id=:id AND
                    (cpf_indice=:indice OR regexp_replace(cpf, '[^0-9]', '', 'g')=:cpf))
                """).param("id", id).param("indice", index).param("cpf", cpf)
                .query(Boolean.class).single();
    }

    public boolean companyDocumentExists(String cnpj) {
        return db.sql("SELECT EXISTS(SELECT 1 FROM prestador_empresa WHERE regexp_replace(cnpj,'[^0-9]','','g')=:cnpj)")
                .param("cnpj", cnpj).query(Boolean.class).single();
    }

    public void insertProvider(long id) {
        db.sql("INSERT INTO prestador(id, conformidade_declarada_em) VALUES (:id, CURRENT_TIMESTAMP)")
                .param("id", id).update();
    }

    public void insertIndependent(long id, String encryptedLicense) {
        db.sql("INSERT INTO prestador_autonomo(id, habilitacao_cifrada) VALUES (:id,:license)")
                .param("id", id).param("license", encryptedLicense).update();
    }

    public void insertCompany(long id, String cnpj, String legalName, String tradeName) {
        db.sql("""
                INSERT INTO prestador_empresa(id,cnpj,razao_social,nome_fantasia)
                VALUES (:id,:cnpj,:legal,:trade)
                """).param("id", id).param("cnpj", cnpj).param("legal", legalName)
                .param("trade", tradeName).update();
    }

    public List<Region> regions(long providerId) {
        return db.sql("SELECT cidade,estado FROM regiao_atuacao WHERE id_prestador=:id ORDER BY estado,cidade")
                .param("id", providerId).query((rs, row) -> new Region(rs.getString("cidade"), rs.getString("estado"))).list();
    }

    public void replaceRegions(long providerId, List<Region> regions) {
        db.sql("DELETE FROM regiao_atuacao WHERE id_prestador=:id").param("id", providerId).update();
        regions.forEach(region -> db.sql("INSERT INTO regiao_atuacao(cidade,estado,id_prestador) VALUES (:city,:state,:id)")
                .param("city", region.cidade()).param("state", region.estado()).param("id", providerId).update());
    }

    public List<Authorization> authorizations(long providerId) {
        return db.sql("""
                SELECT id,modalidade,status,data_solicitacao,data_autorizacao,justificativa_decisao
                FROM autorizacao_modalidade WHERE id_prestador=:id ORDER BY modalidade
                """).param("id", providerId).query((rs, row) -> new Authorization(
                rs.getLong("id"), rs.getString("modalidade"), rs.getString("status"),
                timestamp(rs, "data_solicitacao"), timestamp(rs, "data_autorizacao"),
                rs.getString("justificativa_decisao"))).list();
    }

    public boolean hasAuthorization(long providerId, String modality) {
        return db.sql("SELECT EXISTS(SELECT 1 FROM autorizacao_modalidade WHERE id_prestador=:id AND modalidade=:modality)")
                .param("id", providerId).param("modality", modality).query(Boolean.class).single();
    }

    public long insertAuthorization(long providerId, String modality) {
        return db.sql("""
                INSERT INTO autorizacao_modalidade(modalidade,status,id_prestador)
                VALUES (:modality,'PENDENTE',:provider) RETURNING id
                """).param("modality", modality).param("provider", providerId).query(Long.class).single();
    }

    public void insertHistory(long authorizationId, long providerId, String modality,
                              String previous, String next, String justification, long author) {
        db.sql("""
                INSERT INTO historico_autorizacao_modalidade
                    (autorizacao_id,id_prestador,modalidade,status_anterior,status_novo,justificativa,id_autor)
                VALUES (:authorization,:provider,:modality,:previous,:next,:justification,:author)
                """).param("authorization", authorizationId).param("provider", providerId)
                .param("modality", modality).param("previous", previous).param("next", next)
                .param("justification", justification).param("author", author).update();
    }

    public List<AdminItem> adminList(String term, String documentIndex, String modality, String status,
                                     int limit, int offset) {
        return db.sql(adminSelect() + adminConditions() + " GROUP BY a.id,u.id,pe.id,pauto.id,pass.cpf_indice ORDER BY a.data_solicitacao,a.id LIMIT :limit OFFSET :offset")
                .param("term", like(term)).param("digits", digits(term)).param("index", documentIndex)
                .param("modality", modality).param("status", status).param("limit", limit).param("offset", offset)
                .query(this::mapAdminItem).list();
    }

    public long adminCount(String term, String documentIndex, String modality, String status) {
        return db.sql("SELECT COUNT(DISTINCT a.id) " + adminFrom() + adminConditions())
                .param("term", like(term)).param("digits", digits(term)).param("index", documentIndex)
                .param("modality", modality).param("status", status).query(Long.class).single();
    }

    public Optional<AdminItem> adminItem(long authorizationId) {
        return db.sql(adminSelect() + " WHERE a.id=:id GROUP BY a.id,u.id,pe.id,pauto.id,pass.cpf_indice")
                .param("id", authorizationId).query(this::mapAdminItem).optional();
    }

    public List<History> history(long authorizationId) {
        return db.sql("""
                SELECT h.id,h.status_anterior,h.status_novo,h.justificativa,u.nome,h.data_hora
                FROM historico_autorizacao_modalidade h JOIN usuario u ON u.id=h.id_autor
                WHERE h.autorizacao_id=:id ORDER BY h.data_hora,h.id
                """).param("id", authorizationId).query((rs, row) -> new History(
                rs.getLong("id"), rs.getString("status_anterior"), rs.getString("status_novo"),
                rs.getString("justificativa"), rs.getString("nome"), timestamp(rs, "data_hora"))).list();
    }

    public boolean decide(long id, long adminId, String decision, String justification) {
        return db.sql("""
                UPDATE autorizacao_modalidade SET status=:decision,data_autorizacao=CURRENT_TIMESTAMP,
                    id_autorizador=:admin,justificativa_decisao=:justification
                WHERE id=:id AND status='PENDENTE'
                """).param("decision", decision).param("admin", adminId)
                .param("justification", justification).param("id", id).update() == 1;
    }

    private String adminSelect() {
        return """
                SELECT a.id,a.id_prestador,u.nome,
                    CASE WHEN pe.id IS NOT NULL THEN 'EMPRESA' ELSE 'AUTONOMO' END tipo,
                    COALESCE(pe.cnpj,pauto.cpf) documento,a.modalidade,a.status,a.data_solicitacao,
                    COALESCE(string_agg(r.cidade || '/' || r.estado, '; ' ORDER BY r.estado,r.cidade)
                        FILTER (WHERE r.id IS NOT NULL),'') regioes
                """ + adminFrom();
    }

    private String adminFrom() {
        return """
                FROM autorizacao_modalidade a JOIN prestador p ON p.id=a.id_prestador
                JOIN usuario u ON u.id=p.id
                LEFT JOIN prestador_empresa pe ON pe.id=p.id
                LEFT JOIN prestador_autonomo pauto ON pauto.id=p.id
                LEFT JOIN passageiro pass ON pass.id=p.id
                LEFT JOIN regiao_atuacao r ON r.id_prestador=p.id
                """;
    }

    private String adminConditions() {
        return """
                WHERE (:term='' OR lower(u.nome) LIKE :term OR (:digits<>'' AND regexp_replace(COALESCE(pe.cnpj,pauto.cpf,''),'[^0-9]','','g') LIKE :digits)
                    OR (:index<>'' AND pass.cpf_indice=:index))
                  AND (:modality='' OR a.modalidade=:modality) AND (:status='' OR a.status=:status)
                """;
    }

    private AdminItem mapAdminItem(java.sql.ResultSet rs, int row) throws java.sql.SQLException {
        List<Region> regions = parseRegions(rs.getString("regioes"));
        return new AdminItem(rs.getLong("id"), rs.getLong("id_prestador"), rs.getString("nome"),
                rs.getString("tipo"), mask(rs.getString("documento")), rs.getString("modalidade"),
                rs.getString("status"), timestamp(rs, "data_solicitacao"), regions);
    }

    private static List<Region> parseRegions(String value) {
        if (value == null || value.isBlank()) return List.of();
        return java.util.Arrays.stream(value.split("; ")).map(item -> {
            int separator = item.lastIndexOf('/');
            return new Region(item.substring(0, separator), item.substring(separator + 1));
        }).toList();
    }

    private static String mask(String value) {
        if (value == null || value.isBlank()) return "Documento protegido";
        String digits = value.replaceAll("[^0-9]", "");
        if (digits.length() == 14) return "**.***.***/****-" + digits.substring(12);
        if (digits.length() == 11) return "***.***.***-" + digits.substring(9);
        return "Documento protegido";
    }

    private static String like(String value) { return value == null ? "" : "%" + value.trim().toLowerCase(Locale.ROOT) + "%"; }
    private static String digits(String value) {
        if (value == null) return "";
        String digits = value.replaceAll("[^0-9]", "");
        return digits.isEmpty() ? "" : "%" + digits + "%";
    }
    private static LocalDateTime timestamp(java.sql.ResultSet rs, String field) throws java.sql.SQLException {
        var value = rs.getTimestamp(field); return value == null ? null : value.toLocalDateTime();
    }
}
