package com.muv.backend.registration;

import com.muv.backend.model.Passageiro;
import com.muv.backend.model.Prestador;
import com.muv.backend.model.VinculoMotorista;
import com.muv.backend.repository.PassageiroRepository;
import com.muv.backend.support.ExperimentalDatabaseTest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.MockMvcPrint;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;
import java.util.Set;
import java.time.Instant;
import java.time.Clock;
import java.time.ZoneId;
import org.springframework.test.context.bean.override.convention.TestBean;
import java.time.OffsetDateTime;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc(print = MockMvcPrint.NONE, printOnlyOnFailure = false)
class RegistrationIntegrationTest extends ExperimentalDatabaseTest {
    private static final String CPF = "52998224725";
    private static final String FIXTURE_PASSWORD = "ExemploFicticio9";

    @TestBean(methodName = "fixedRegistrationClock")
    private Clock registrationClock;

    static Clock fixedRegistrationClock() {
        return Clock.fixed(Instant.parse("2026-12-01T02:59:59Z"), ZoneId.of("America/Fortaleza"));
    }

    @Autowired private MockMvc mvc;
    @jakarta.persistence.PersistenceContext private jakarta.persistence.EntityManager entityManager;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private com.muv.backend.security.PassengerPrivacy privacy;
    @Autowired private PasswordEncoder encoder;
    @Autowired private JsonMapper json;
    @MockitoSpyBean private PassageiroRepository passageiros;

    @Test
    @Transactional
    void createsAccountAndSharedPassengerIdWithHashedPassword() throws Exception {
        String email = email();
        var body = request(" " + email.toUpperCase(java.util.Locale.ROOT) + " ", "529.982.247-25");

        var response = register(body).andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").isNumber())
                .andExpect(jsonPath("$.nome").value("Pessoa de Teste"))
                .andExpect(jsonPath("$.email").value(email))
                .andExpect(jsonPath("$.senha").doesNotExist())
                .andExpect(jsonPath("$.confirmacaoSenha").doesNotExist())
                .andReturn().getResponse().getContentAsString();
        long id = json.readTree(response).get("id").asLong();
        assertTrue(id > 0);
        assertFalse(response.contains(FIXTURE_PASSWORD));
        assertEquals(4, json.readTree(response).size());
        assertNull(jdbc.queryForObject("SELECT cpf FROM passageiro WHERE id = ?", String.class, id));
        assertEquals(privacy.cpfIndex(CPF), jdbc.queryForObject("SELECT cpf_indice FROM passageiro WHERE id = ?", String.class, id));
        assertEquals(CPF, privacy.decrypt(jdbc.queryForObject("SELECT dados_cifrados FROM passageiro WHERE id = ?", String.class, id), id).split("\n")[0]);
        assertEquals("11987654321", jdbc.queryForObject("SELECT telefone FROM usuario WHERE id = ?", String.class, id));
        assertEquals(Boolean.FALSE, jdbc.queryForObject("SELECT is_admin FROM usuario WHERE id = ?", Boolean.class, id));
        assertEquals(0L, jdbc.queryForObject("SELECT count(*) FROM prestador WHERE id = ?", Long.class, id));
        String storedPassword = jdbc.queryForObject("SELECT senha FROM usuario WHERE id = ?", String.class, id);
        assertFalse(FIXTURE_PASSWORD.equals(storedPassword));
        assertFalse(response.contains(storedPassword));
        assertTrue(encoder.matches(FIXTURE_PASSWORD, storedPassword));
    }

    @ParameterizedTest
    @ValueSource(booleans = {false, true})
    @Transactional
    void rejectsDuplicateEmail(boolean changeCase) throws Exception {
        String email = email();
        register(request(email, CPF)).andExpect(status().isCreated());
        String duplicate = changeCase ? email.toUpperCase(java.util.Locale.ROOT) : email;

        register(request(duplicate, "12345678909")).andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("cadastro_duplicado"))
                .andExpect(jsonPath("$.campos.email").exists());
    }

    @ParameterizedTest
    @ValueSource(strings = {"52998224725", "529.982.247-25"})
    @Transactional
    void rejectsDuplicateCpf(String duplicate) throws Exception {
        register(request(email(), CPF)).andExpect(status().isCreated());

        register(request(email(), duplicate)).andExpect(status().isConflict())
                .andExpect(jsonPath("$.campos.cpf").exists());
    }

    @Test
    @Transactional
    void rejectsCanonicalEmailWhenLegacyAccountUsesUppercase() throws Exception {
        String email = email();
        insertLegacyUser(email.toUpperCase(java.util.Locale.ROOT));

        register(request(email, CPF)).andExpect(status().isConflict())
                .andExpect(jsonPath("$.campos.email").exists());
    }

    @Test
    @Transactional
    void rejectsCanonicalCpfWhenLegacyPassengerUsesMask() throws Exception {
        jdbc.update("INSERT INTO passageiro (id, cpf) VALUES (?, ?)", insertLegacyUser(email()), "529.982.247-25");

        register(request(email(), CPF)).andExpect(status().isConflict())
                .andExpect(jsonPath("$.campos.cpf").exists());
    }

    @ParameterizedTest
    @CsvSource({
            "cpf,52998224726",
            "email,invalido",
            "telefone,12345",
            "senha,12345678",
            "senha,abc1234",
            "confirmacaoSenha,OutraSenha9"
    })
    void rejectsInvalidFields(String field, String value) throws Exception {
        var body = request(email(), CPF);
        body.put(field, value);

        register(body).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("cadastro_invalido"))
                .andExpect(jsonPath("$.campos." + field).exists());
    }

    @ParameterizedTest
    @ValueSource(strings = {"nome", "cpf", "telefone", "email", "senha", "confirmacaoSenha", "perfilInicial", "aceiteTermos", "genero", "dataNascimento"})
    void rejectsMissingRequiredField(String field) throws Exception {
        var body = request(email(), CPF);
        body.remove(field);
        register(body).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos." + field).exists());
    }

    @ParameterizedTest
    @ValueSource(strings = {"admin", "isAdmin", "prestador", "perfil"})
    void rejectsPrivilegeAssignment(String field) throws Exception {
        String email = email();
        var body = request(email, CPF);
        body.put(field, true);
        register(body).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.corpo").exists());
        assertNoUser(email);
    }

    @Test
    void rollsBackUserWhenPassengerPersistenceFails() throws Exception {
        String email = email();
        doThrow(new DataIntegrityViolationException("Falha fictícia no perfil"))
                .when(passageiros).saveAndFlush(any(Passageiro.class));

        register(request(email, CPF)).andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.codigo").value("falha_no_cadastro"));
        assertNoUser(email);
    }

    @Test
    void refusesAnonymousAccessAndKeepsCsrfOnOtherRoutes() throws Exception {
        mvc.perform(get("/api/prestadores/1/motoristas")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/prestadores/1/motoristas")).andExpect(status().isForbidden());
        mvc.perform(get(RegistrationController.PATH)).andExpect(status().isUnauthorized());
    }

    @Test
    void omitsPasswordFromNestedLegacyResponse() {
        var prestador = new Prestador();
        prestador.setSenha("valor-ficticio-de-serializacao");
        var vinculo = new VinculoMotorista();
        vinculo.setPrestador(prestador);
        var nested = json.valueToTree(vinculo).get("prestador");
        assertNotNull(nested);
        assertFalse(nested.has("senha"));
        assertFalse(nested.toString().contains("valor-ficticio-de-serializacao"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"CLIENTE", "AUTONOMO", "EMPRESA", "MOTORISTA_VINCULADO"})
    @Transactional
    void persistsProfileAndServerAcceptanceWithoutGrantingOperationalAuthorization(String intent) throws Exception {
        String email = email();
        var payload = request(email, CPF);
        payload.put("perfilInicial", intent);
        if ("AUTONOMO".equals(intent) || "MOTORISTA_VINCULADO".equals(intent)) {
            payload.put("dadosProfissionais", Map.of("habilitacao",
                    Map.of("cnh", "90123013451", "categoria", "D", "validade", "2032-03-01", "ear", false)));
        } else if ("EMPRESA".equals(intent)) {
            payload.put("dadosProfissionais", companyData("11222333000181"));
        }
        Instant before = Instant.now();
        var result = register(payload).andExpect(status().isCreated())
                .andExpect(jsonPath("$.perfilInicial").value(intent))
                .andExpect(jsonPath("$.aceiteDocumentosEm").doesNotExist())
                .andReturn();
        long id = json.readTree(result.getResponse().getContentAsString()).get("id").asLong();
        assertEquals(intent, jdbc.queryForObject("SELECT perfil_inicial FROM passageiro WHERE id = ?", String.class, id));
        assertEquals("MUV-ACADEMICO-P012-V1", jdbc.queryForObject(
                "SELECT aceite_documentos_versao FROM passageiro WHERE id = ?", String.class, id));
        Instant accepted = jdbc.queryForObject("SELECT aceite_documentos_em FROM passageiro WHERE id = ?",
                (rs, row) -> rs.getObject(1, OffsetDateTime.class).toInstant(), id);
        assertFalse(accepted.isBefore(before));
        assertFalse(accepted.isAfter(Instant.now()));
        assertEquals(!"CLIENTE".equals(intent), jdbc.queryForObject(
                "SELECT dados_profissionais_cifrados IS NOT NULL FROM passageiro WHERE id = ?", Boolean.class, id));
        assertEquals(Set.of("AUTONOMO", "EMPRESA").contains(intent) ? 1L : 0L,
                jdbc.queryForObject("SELECT count(*) FROM prestador WHERE id = ?", Long.class, id));
        assertEquals(Set.of("AUTONOMO", "MOTORISTA_VINCULADO").contains(intent) ? 1L : 0L,
                jdbc.queryForObject("SELECT count(*) FROM motorista WHERE usuario_id = ?", Long.class, id));
        assertEquals("EMPRESA".equals(intent) ? 1L : 0L,
                jdbc.queryForObject("SELECT count(*) FROM prestador_empresa WHERE id = ?", Long.class, id));
        assertEquals(0L, jdbc.queryForObject("SELECT count(*) FROM vinculo_motorista v JOIN motorista m "
                + "ON m.id = v.motorista_id WHERE m.usuario_id = ? AND v.prestador_id <> ?", Long.class, id, id));
        assertEquals(Boolean.FALSE, jdbc.queryForObject("SELECT is_admin FROM usuario WHERE id = ?", Boolean.class, id));
        var session = (MockHttpSession) result.getRequest().getSession(false);
        mvc.perform(get("/api/auth/me").session(session)).andExpect(status().isUnauthorized());
        var csrf = json.readTree(mvc.perform(get("/api/auth/csrf").session(session)).andReturn().getResponse().getContentAsString());
        mvc.perform(post("/api/auth/login").session(session)
                .header(csrf.get("cabecalho").asString(), csrf.get("token").asString())
                .contentType("application/json")
                .content(json.writeValueAsString(Map.of("email", email, "senha", FIXTURE_PASSWORD))))
                .andExpect(status().isNoContent());
        mvc.perform(get("/api/auth/me").session(session)).andExpect(status().isOk())
                .andExpect(jsonPath("$.permissoes.length()").value(1))
                .andExpect(jsonPath("$.permissoes[0]").value("ROLE_CLIENTE"));
        mvc.perform(get("/api/auth/register/professional")).andExpect(status().isUnauthorized());
        var ownData = mvc.perform(get("/api/auth/register/professional").session(session));
        if ("CLIENTE".equals(intent)) {
            ownData.andExpect(status().isNoContent());
        } else {
            ownData.andExpect(status().isOk()).andExpect(header().string("Cache-Control", "no-store"));
            if ("EMPRESA".equals(intent)) {
                ownData.andExpect(jsonPath("$.empresa.razaoSocial").value("Empresa Fictícia"))
                        .andExpect(jsonPath("$.empresa.email").value("comercial@example.invalid"));
            } else {
                ownData.andExpect(jsonPath("$.habilitacao.validade").value("2032-03-01"))
                        .andExpect(jsonPath("$.habilitacao.ear").value(false));
            }
        }
        if (Set.of("AUTONOMO", "EMPRESA").contains(intent)) {
            mvc.perform(get("/api/prestador/solicitacoes/perfil").session(session))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.modalidades.length()").value(0));
            var request = Map.of("tipo", intent, "regioes", java.util.List.of(Map.of("cidade", "Quixadá", "estado", "CE")),
                    "modalidades", java.util.List.of("PESSOA"));
            var pending = authenticatedPost("/api/conta/prestador/solicitacoes", session, request)
                    .andExpect(status().isOk()).andExpect(jsonPath("$.prestador.autorizacoes[0].situacao").value("PENDENTE"))
                    .andReturn();
            long authorizationId = json.readTree(pending.getResponse().getContentAsString())
                    .get("prestador").get("autorizacoes").get(0).get("id").asLong();
            var decision = Map.of("decisao", "APROVADO", "justificativa", "Verificação fictícia.");
            String action = "/api/admin/autorizacoes/" + authorizationId + "/decisao";
            authenticatedPost(action, session, decision).andExpect(status().isForbidden());
            String adminEmail = email();
            long admin = insertLegacyUser(adminEmail);
            jdbc.update("UPDATE usuario SET is_admin = true, senha = ? WHERE id = ?", encoder.encode(FIXTURE_PASSWORD), admin);
            authenticatedPost(action, loginAccount(adminEmail), decision)
                    .andExpect(status().isOk()).andExpect(jsonPath("$.autorizacao.situacao").value("APROVADO"));
            mvc.perform(get("/api/prestador/solicitacoes/perfil").session(session))
                    .andExpect(status().isOk()).andExpect(jsonPath("$.modalidades[0]").value("PESSOA"));
            assertEquals(1L, jdbc.queryForObject("SELECT count(*) FROM prestador WHERE id = ?", Long.class, id));
        }

    }

    private static Map<String, Object> companyData(String cnpj) {
        return Map.of("empresa", Map.ofEntries(
                    Map.entry("cnpj", cnpj), Map.entry("razaoSocial", "Empresa Fictícia"),
                    Map.entry("telefone", "(85) 90234-5432"), Map.entry("email", "comercial@example.invalid"),
                    Map.entry("cep", "63900-000"), Map.entry("logradouro", "Rua Fictícia"), Map.entry("numero", "1"),
                    Map.entry("bairro", "Centro"), Map.entry("municipio", "Quixadá"), Map.entry("uf", "CE"),
                    Map.entry("declarouResponsabilidade", true)));
    }

    private ResultActions authenticatedPost(String path, MockHttpSession session, Object body) throws Exception {
        var csrf = json.readTree(mvc.perform(get("/api/auth/csrf").session(session)).andReturn().getResponse().getContentAsString());
        return mvc.perform(post(path).session(session).header(csrf.get("cabecalho").asString(), csrf.get("token").asString())
                .contentType("application/json").content(json.writeValueAsString(body)));
    }

    private MockHttpSession loginAccount(String email) throws Exception {
        var session = new MockHttpSession();
        authenticatedPost("/api/auth/login", session, Map.of("email", email, "senha", FIXTURE_PASSWORD))
                .andExpect(status().isNoContent());
        return session;
    }

    @Test
    @Transactional
    void allowsOnlyCompanyToLinkItsRegisteredDriverThroughRf003() throws Exception {
        String companyEmail = email();
        var company = request(companyEmail, generatedCpf());
        company.put("perfilInicial", "EMPRESA");
        company.put("dadosProfissionais", companyData("11222333000181"));
        long companyId = json.readTree(register(company).andExpect(status().isCreated()).andReturn()
                .getResponse().getContentAsString()).get("id").asLong();

        String driverEmail = email();
        var driver = request(driverEmail, generatedCpf());
        driver.put("perfilInicial", "MOTORISTA_VINCULADO");
        driver.put("dadosProfissionais", Map.of("habilitacao",
                Map.of("cnh", "90123013452", "categoria", "D", "validade", "2032-03-01", "ear", true)));
        register(driver).andExpect(status().isCreated());

        // Each authenticated HTTP request normally starts with a fresh persistence context.
        entityManager.flush();
        entityManager.clear();
        var manager = loginAccount(companyEmail);
        var driverSession = loginAccount(driverEmail);
        String root = "/api/prestadores/" + companyId + "/motoristas";
        var found = mvc.perform(get(root + "/busca").session(manager).param("identifier", driverEmail))
                .andExpect(status().isOk()).andReturn();
        long driverId = json.readTree(found.getResponse().getContentAsString()).get("id").asLong();
        authenticatedPost(root + "/" + driverId, driverSession, Map.of()).andExpect(status().isForbidden());
        authenticatedPost(root + "/" + driverId, manager, Map.of()).andExpect(status().isCreated())
                .andExpect(jsonPath("$.statusVerificacao").value("PENDENTE"));
        mvc.perform(get(root).session(manager).param("aptos", "true"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(0));
        authenticatedPost(root + "/" + driverId, manager, Map.of()).andExpect(status().isConflict());

        var csrf = json.readTree(mvc.perform(get("/api/auth/csrf").session(manager)).andReturn().getResponse().getContentAsString());
        mvc.perform(patch(root + "/" + driverId + "/verificacao").session(manager)
                .header(csrf.get("cabecalho").asString(), csrf.get("token").asString())
                .contentType("application/json").content("{\"statusVerificacao\":\"VERIFICADO\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.statusVerificacao").value("VERIFICADO"));
        mvc.perform(get(root).session(manager).param("aptos", "true"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    @Transactional
    void updatesOnlyOwnAccountAndAddsDriverWithoutGrantingAuthorization() throws Exception {
        String address = email();
        var receipt = register(request(address, generatedCpf())).andExpect(status().isCreated()).andReturn();
        long owner = json.readTree(receipt.getResponse().getContentAsString()).get("id").asLong();
        var first = loginAccount(address);
        mvc.perform(get("/api/auth/account")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/auth/account").session(first)).andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store")).andExpect(jsonPath("$.id").doesNotExist());
        mvc.perform(post("/api/auth/account").session(first).contentType("application/json")
                .content("{}")).andExpect(status().isForbidden());
        authenticatedPost("/api/auth/account", first, Map.of("nome", "Nome atualizado", "telefone", "85900112244"))
                .andExpect(status().isNoContent());
        entityManager.flush();
        assertEquals("Nome atualizado", jdbc.queryForObject("SELECT nome FROM usuario WHERE id = ?", String.class, owner));

        var details = Map.of("habilitacao", Map.of("cnh", "87123456109", "categoria", "D", "validade", "2032-03-01", "ear", true));
        authenticatedPost("/api/auth/account/professional/add", first,
                Map.of("perfil", "MOTORISTA_VINCULADO", "dadosProfissionais", details, "senhaAtual", "Incorreta9"))
                .andExpect(status().isBadRequest());
        var add = Map.of("perfil", "MOTORISTA_VINCULADO", "dadosProfissionais", details, "senhaAtual", FIXTURE_PASSWORD);
        authenticatedPost("/api/auth/account/professional/add", first, add).andExpect(status().isNoContent());
        authenticatedPost("/api/auth/account/professional/add", first, add).andExpect(status().isConflict());
        assertEquals(1L, jdbc.queryForObject("SELECT count(*) FROM motorista WHERE usuario_id = ?", Long.class, owner));
        assertEquals(0L, jdbc.queryForObject("SELECT count(*) FROM prestador WHERE id = ?", Long.class, owner));
        authenticatedPost("/api/auth/account/professional", first, Map.of("senhaAtual", FIXTURE_PASSWORD,
                "dadosProfissionais", Map.of("habilitacao", Map.of("cnh", "87123456109", "categoria", "D",
                        "validade", "2033-03-01", "ear", false)))).andExpect(status().isNoContent());
        mvc.perform(get("/api/auth/register/professional").session(first)).andExpect(status().isOk())
                .andExpect(jsonPath("$.habilitacao.validade").value("2033-03-01"))
                .andExpect(jsonPath("$.habilitacao.ear").value(false));
    }

    @Test
    @Transactional
    void changesPasswordOnlyWithCurrentCredentialAndRevokesBothSessions() throws Exception {
        String address = email();
        register(request(address, generatedCpf())).andExpect(status().isCreated());
        var first = loginAccount(address);
        var second = loginAccount(address);
        var change = new java.util.HashMap<String, String>();
        change.put("senhaAtual", "Incorreta9");
        change.put("novaSenha", "NovaSenhaExemplo546");
        change.put("confirmacaoSenha", change.get("novaSenha"));
        authenticatedPost("/api/auth/change-password", first, change).andExpect(status().isBadRequest());
        change.put("senhaAtual", FIXTURE_PASSWORD);
        authenticatedPost("/api/auth/change-password", first, change).andExpect(status().isNoContent());
        mvc.perform(get("/api/auth/account").session(first)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/auth/account").session(second)).andExpect(status().isUnauthorized());
        authenticatedPost("/api/auth/login", new MockHttpSession(), Map.of("email", address, "senha", change.get("novaSenha")))
                .andExpect(status().isNoContent());
    }

    @Test
    void rejectsProfessionalIntentWithoutRequiredDetails() throws Exception {
        String email = email();
        var payload = request(email, CPF);
        payload.put("perfilInicial", "MOTORISTA_VINCULADO");
        register(payload).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.dadosProfissionais").exists());
        assertEquals(0L, jdbc.queryForObject("SELECT count(*) FROM usuario WHERE email = ?", Long.class, email));
    }

    @Test
    void rollsBackTheSecondAccountWhenTheLicenseIsAlreadyRegistered() throws Exception {
        String license = java.util.concurrent.ThreadLocalRandom.current()
                .nextLong(10_000_000_000L, 100_000_000_000L) + "";
        var professional = Map.of("habilitacao",
                Map.of("cnh", license, "categoria", "D", "validade", "2032-03-01", "ear", true));
        var initial = request(email(), generatedCpf());
        initial.put("perfilInicial", "AUTONOMO");
        initial.put("dadosProfissionais", professional);
        register(initial).andExpect(status().isCreated());

        String email = email();
        String cpf = generatedCpf();
        var duplicate = request(email, cpf);
        duplicate.put("perfilInicial", "MOTORISTA_VINCULADO");
        duplicate.put("dadosProfissionais", professional);
        register(duplicate).andExpect(status().isConflict())
                .andExpect(jsonPath("$.campos['dadosProfissionais.habilitacao.cnh']").exists());
        assertEquals(0L, jdbc.queryForObject("SELECT count(*) FROM usuario WHERE email = ?", Long.class, email));
        assertEquals(0L, jdbc.queryForObject("SELECT count(*) FROM passageiro WHERE cpf_indice = ?",
                Long.class, privacy.cpfIndex(cpf)));
    }

    @Test
    @Transactional
    void leavesLegacyPassengerWithoutRetroactiveAcceptance() {
        long id = insertLegacyUser(email());
        jdbc.update("INSERT INTO passageiro (id, cpf) VALUES (?, ?)", id, CPF);
        assertEquals(1L, jdbc.queryForObject("""
                SELECT count(*) FROM passageiro WHERE id = ? AND perfil_inicial IS NULL
                  AND aceite_documentos_em IS NULL AND aceite_documentos_versao IS NULL
                """, Long.class, id));
    }

    @Test
    void rejectsFalseAcceptanceAndInvalidIntent() throws Exception {
        String email = email();
        var payload = request(email, CPF);
        payload.put("aceiteTermos", false);
        register(payload).andExpect(status().isBadRequest()).andExpect(jsonPath("$.campos.aceiteTermos").exists());
        payload.put("aceiteTermos", true);
        for (Object invalid : new Object[]{"ADMIN", 0}) {
            payload.put("perfilInicial", invalid);
            register(payload).andExpect(status().isBadRequest());
        }
        assertNoUser(email);
    }

    @Test
    void rejectsRealEmailDomainsInTheExperimentalFlow() throws Exception {
        register(request("registro@example.com", CPF)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos.email").exists());
    }

    @ParameterizedTest
    @ValueSource(booleans = {true, false})
    void allowsOnlyOneConcurrentRegistrationOnUniqueConflict(boolean duplicateCpf) throws Exception {
        String email = email();
        String secondEmail = duplicateCpf ? email() : email;
        String cpf = generatedCpf();
        String secondCpf = duplicateCpf ? cpf : generatedCpf();
        var ready = new CountDownLatch(2);
        var go = new CountDownLatch(1);
        try (var workers = Executors.newFixedThreadPool(2)) {
            var first = workers.submit(() -> race(request(email, cpf), ready, go));
            var second = workers.submit(() -> race(request(secondEmail, secondCpf), ready, go));
            try {
                assertTrue(ready.await(5, TimeUnit.SECONDS));
            } finally {
                go.countDown();
            }
            assertEquals(Set.of(201, 409), new java.util.HashSet<>(java.util.List.of(
                    first.get(12, TimeUnit.SECONDS), second.get(12, TimeUnit.SECONDS))));
        }
        assertEquals(1L, jdbc.queryForObject("SELECT count(*) FROM usuario WHERE email IN (?, ?)",
                Long.class, email, secondEmail));
    }

    private int race(Map<String, Object> payload, CountDownLatch ready, CountDownLatch go) throws Exception {
        ready.countDown();
        if (!go.await(5, TimeUnit.SECONDS)) throw new IllegalStateException("Barreira de teste expirou");
        return register(payload).andReturn().getResponse().getStatus();
    }

    private static String generatedCpf() {
        var random = java.util.concurrent.ThreadLocalRandom.current();
        var digits = new StringBuilder();
        for (int i = 0; i < 9; i++) digits.append(random.nextInt(10));
        for (int length = 9; length <= 10; length++) {
            int sum = 0;
            for (int i = 0; i < length; i++) sum += (digits.charAt(i) - '0') * (length + 1 - i);
            digits.append(sum % 11 < 2 ? 0 : 11 - sum % 11);
        }
        return digits.toString();
    }

    @Test
    void exposesOnlyTheBusinessDateReferenceWithoutCaching() throws Exception {
        mvc.perform(get("/api/auth/register/reference")).andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.hoje").value("2026-11-30"))
                .andExpect(jsonPath("$.dataNascimentoLimite").value("2008-11-30"));
    }

    @ParameterizedTest
    @CsvSource({
            "2008-11-29,FEMININO", "2008-11-30,PREFIRO_NAO_INFORMAR", "2008-02-29,NAO_BINARIO"
    })
    @Transactional
    void createsAndPersistsAdultDemographicsWithoutExposingThem(String birth, String gender) throws Exception {
        var payload = request(email(), CPF);
        payload.put("dataNascimento", birth);
        payload.put("genero", gender);
        var result = register(payload).andExpect(status().isCreated())
                .andExpect(jsonPath("$.genero").doesNotExist())
                .andExpect(jsonPath("$.dataNascimento").doesNotExist())
                .andExpect(jsonPath("$.idade").doesNotExist()).andReturn();
        long id = json.readTree(result.getResponse().getContentAsString()).get("id").asLong();
        String[] demographics = privacy.decrypt(jdbc.queryForObject(
                "SELECT dados_cifrados FROM passageiro WHERE id = ?", String.class, id), id).split("\n");
        assertEquals(birth, demographics[1]);
        assertEquals(gender, demographics[2]);
        assertEquals(0L, jdbc.queryForObject("""
                SELECT count(*) FROM information_schema.columns
                WHERE table_schema = 'public' AND table_name = 'usuario' AND column_name = 'idade'
                """, Long.class));
    }

    @ParameterizedTest
    @CsvSource({
            "dataNascimento,2008-12-01", "dataNascimento,2010-01-01", "dataNascimento,2026-12-01",
            "dataNascimento,2008-02-30", "dataNascimento,30/11/2008", "dataNascimento,0000-01-01",
            "genero,INVALIDO"
    })
    void rejectsDirectInvalidDemographicsWithoutPersistence(String field, String input) throws Exception {
        String email = email();
        var payload = request(email, CPF);
        payload.put(field, input);
        String response = register(payload).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.campos." + field).exists()).andReturn().getResponse().getContentAsString();
        assertFalse(response.contains(input));
        assertNoUser(email);
    }

    @Test
    @Transactional
    void preservesLegacyNullsAndDoesNotSerializeDemographicsFromProfessionalEntities() {
        long id = insertLegacyUser(email());
        assertEquals(1L, jdbc.queryForObject("""
                SELECT count(*) FROM usuario WHERE id = ? AND NOT EXISTS (SELECT 1 FROM passageiro WHERE passageiro.id = usuario.id AND dados_cifrados IS NOT NULL)
                """, Long.class, id));
        var prestador = new Prestador();
        var serialized = json.valueToTree(prestador);
        assertFalse(serialized.has("genero"));
        assertFalse(serialized.has("dataNascimento"));
    }

    private long insertLegacyUser(String email) {
        return jdbc.queryForObject("""
                INSERT INTO usuario (nome, telefone, email, senha) VALUES (?, ?, ?, ?) RETURNING id
                """, Long.class, "Pessoa de Teste", "11987654321", email, "marcador-ficticio");
    }

    private void assertNoUser(String email) {
        assertEquals(0L, jdbc.queryForObject("SELECT count(*) FROM usuario WHERE email = ?", Long.class, email));
    }

    private static String email() {
        return UUID.randomUUID() + "@example.invalid";
    }

    private Map<String, Object> request(String email, String cpf) {
        return new LinkedHashMap<>(Map.of(
                "nome", "Pessoa de Teste",
                "cpf", cpf,
                "telefone", "+55 (11) 98765-4321",
                "email", email,
                "senha", FIXTURE_PASSWORD,
                "confirmacaoSenha", FIXTURE_PASSWORD,
                "perfilInicial", "CLIENTE", "aceiteTermos", true,
                "genero", "PREFIRO_NAO_INFORMAR", "dataNascimento", "2000-05-15"));
    }

    private ResultActions register(Map<String, Object> body) throws Exception {
        var csrf = mvc.perform(get("/api/auth/csrf")).andExpect(status().isOk()).andReturn();
        var token = json.readTree(csrf.getResponse().getContentAsString());
        return mvc.perform(post(RegistrationController.PATH)
                .session((MockHttpSession) csrf.getRequest().getSession(false))
                .header(token.get("cabecalho").asString(), token.get("token").asString())
                .contentType("application/json").content(json.writeValueAsString(body)));
    }
}
