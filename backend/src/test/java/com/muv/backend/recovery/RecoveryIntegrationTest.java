package com.muv.backend.recovery;

import com.muv.backend.support.ExperimentalDatabaseTest;
import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.MockMvcPrint;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.HashSet;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import java.util.regex.Pattern;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc(print = MockMvcPrint.NONE, printOnlyOnFailure = false)
class RecoveryIntegrationTest extends ExperimentalDatabaseTest {
    private static final String OLD = "SenhaAntigaFicticia7";
    private static final String NEW = "SenhaNovaFicticia8";
    private static final String AUTH = "/api/auth";
    private static final String RESET_PAGE = "http://localhost:5173/redefinir-senha";

    @Autowired private MockMvc mvc;
    @Autowired private JsonMapper json;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private EntityManager entities;
    @Autowired private PasswordEncoder passwords;
    @Autowired private RecoveryTransactions transactions;
    @MockitoSpyBean private RecoveryTokenRepository tokens;

    @DynamicPropertySource
    static void localSmtp(DynamicPropertyRegistry properties) {
        properties.add("spring.mail.host", () -> "127.0.0.1");
        properties.add("spring.mail.port", () -> "1025");
        properties.add("muv.recovery.reset-page", () -> RESET_PAGE);
        properties.add("muv.recovery.from", () -> "recuperacao@example.invalid");
        properties.add("muv.recovery.token-ttl", () -> "30m");
    }

    @Test
    @EnabledIfEnvironmentVariable(named = "MUV_TEST_MAILPIT", matches = "true")
    void sendsOnlyToExistingFictitiousAccountAndRevokesOldTokenAndSessions() throws Exception {
        Account account = account();
        String missing = email();
        var sessionOne = new MockHttpSession();
        var sessionTwo = new MockHttpSession();
        login(sessionOne, account.email(), OLD).andExpect(status().isNoContent());
        login(sessionTwo, account.email(), OLD).andExpect(status().isNoContent());
        mvc.perform(get(AUTH + "/me").session(sessionOne)).andExpect(status().isOk());
        mvc.perform(get(AUTH + "/me").session(sessionTwo)).andExpect(status().isOk());
        mvc.perform(get("/api/conta/perfis").session(sessionTwo)).andExpect(status().isOk());

        try (var client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build()) {
            String generic = postJson("/forgot-password", new MockHttpSession(), Map.of("email", missing))
                    .andExpect(status().isAccepted()).andReturn().getResponse().getContentAsString();
            String accepted = postJson("/forgot-password", new MockHttpSession(),
                            Map.of("email", " " + account.email().toUpperCase(Locale.ROOT) + " "))
                    .andExpect(status().isAccepted()).andExpect(jsonPath("$.codigo").value("solicitacao_recebida"))
                    .andReturn().getResponse().getContentAsString();
            assertTrue(generic.equals(accepted));
            assertEquals(2, json.readTree(accepted).size());
            assertFalse(accepted.contains(account.email()));
            String firstId = awaitMessage(client, account.email(), Set.of());
            String first = messageToken(client, firstId);
            assertFalse(accepted.contains(first));
            assertStoredDigest(account.id(), first);
            LocalDateTime expires = jdbc.queryForObject(
                    "SELECT expira_em FROM token_recuperacao WHERE token = ?", LocalDateTime.class, RecoverySecrets.digest(first));
            long seconds = Duration.between(LocalDateTime.now(ZoneOffset.UTC), expires).toSeconds();
            assertTrue(seconds > 1740 && seconds <= 1800);

            postJson("/forgot-password", new MockHttpSession(), Map.of("email", account.email()))
                    .andExpect(status().isAccepted());
            String secondId = awaitMessage(client, account.email(), Set.of(firstId));
            String second = messageToken(client, secondId);
            assertFalse(first.equals(second));
            assertStoredDigest(account.id(), second);
            assertTrue(messageIds(client, missing).isEmpty());
            reset(new MockHttpSession(), first, NEW, NEW).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.codigo").value("token_invalido"));

            var resetSession = new MockHttpSession();
            reset(resetSession, second, NEW, NEW).andExpect(status().isNoContent()).andExpect(content().string(""));
            mvc.perform(get(AUTH + "/me").session(resetSession)).andExpect(status().isUnauthorized());
            mvc.perform(get(AUTH + "/me").session(sessionOne)).andExpect(status().isUnauthorized());
            mvc.perform(get("/api/conta/perfis").session(sessionTwo)).andExpect(status().isUnauthorized());
            assertTrue(sessionOne.isInvalid());
            assertTrue(sessionTwo.isInvalid());
            assertNewPassword(account);
            login(new MockHttpSession(), account.email(), OLD).andExpect(status().isUnauthorized());
            login(new MockHttpSession(), account.email(), NEW).andExpect(status().isNoContent());
            reset(new MockHttpSession(), second, NEW, NEW).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.codigo").value("token_invalido"));
            assertEquals(0L, outstanding(account.id()));
        }
    }

    @Test
    @EnabledIfEnvironmentVariable(named = "MUV_TEST_MAILPIT", matches = "true")
    void throttlesRecoveryAcrossSessionsAndKeepsTheLatestLink() throws Exception {
        Account account = account();
        var known = new java.util.HashSet<String>();
        try (var client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build()) {
            String latest = null;
            String generic = null;
            for (int i = 0; i < 3; i++) {
                generic = postJson("/forgot-password", new MockHttpSession(), Map.of("email", account.email()))
                        .andExpect(status().isAccepted()).andReturn().getResponse().getContentAsString();
                String message = awaitMessage(client, account.email(), known);
                known.add(message);
                latest = messageToken(client, message);
            }
            var limited = postJson("/forgot-password", new MockHttpSession(),
                    Map.of("email", " " + account.email().toUpperCase(Locale.ROOT) + " "))
                    .andExpect(status().isAccepted()).andReturn().getResponse().getContentAsString();
            assertEquals(generic, limited);
            assertEquals(1L, outstanding(account.id()));
            reset(new MockHttpSession(), latest, NEW, NEW).andExpect(status().isNoContent());
            assertEquals(known, messageIds(client, account.email()));
        }
    }

    @Test
    @Transactional
    void rejectsUnknownExpiredAndUsedTokensAndInvalidPasswords() throws Exception {
        Account account = account();
        String token = transactions.issue(account.email()).orElseThrow().token();
        reset(new MockHttpSession(), token, "12345678", "12345678").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("senha_invalida"));
        reset(new MockHttpSession(), token, NEW, OLD).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("confirmacao_divergente"));
        assertEquals(1L, outstanding(account.id()));
        reset(new MockHttpSession(), RecoverySecrets.generate(), NEW, NEW).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("token_invalido"));
        jdbc.update("UPDATE token_recuperacao SET expira_em = ? WHERE id_usuario = ?",
                LocalDateTime.now(ZoneOffset.UTC).minusMinutes(1), account.id());
        entities.clear();
        reset(new MockHttpSession(), token, NEW, NEW).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("token_invalido"));
        jdbc.update("UPDATE token_recuperacao SET expira_em = ?, usado_em = ? WHERE id_usuario = ?",
                LocalDateTime.now(ZoneOffset.UTC).plusMinutes(1), LocalDateTime.now(ZoneOffset.UTC), account.id());
        entities.clear();
        reset(new MockHttpSession(), token, NEW, NEW).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("token_invalido"));
        assertTrue(passwords.matches(OLD, storedPassword(account.id())));
    }

    @Test
    void allowsOnlyOneConcurrentReset() throws Exception {
        Account account = account();
        String token = transactions.issue(account.email()).orElseThrow().token();
        var ready = new CountDownLatch(2);
        var start = new CountDownLatch(1);
        try (var pool = Executors.newFixedThreadPool(2)) {
            var first = pool.submit(() -> concurrentReset(token, ready, start));
            var second = pool.submit(() -> concurrentReset(token, ready, start));
            try {
                assertTrue(ready.await(5, TimeUnit.SECONDS), "As duas tarefas devem estar prontas");
            } finally {
                start.countDown();
            }
            assertEquals(Set.of(204, 400), new HashSet<>(java.util.List.of(first.get(10, TimeUnit.SECONDS), second.get(10, TimeUnit.SECONDS))));
        }
        assertEquals(0L, outstanding(account.id()));
        assertNewPassword(account);
    }

    @Test
    void rollsBackPasswordVersionAndTokenOnFailure() {
        Account account = account();
        String token = transactions.issue(account.email()).orElseThrow().token();
        doThrow(new IllegalStateException("Falha fictícia depois do flush"))
                .when(tokens).retireOutstanding(eq(account.id()), any());
        assertThrows(IllegalStateException.class, () -> transactions.reset(token, NEW));
        assertEquals(0L, credentialVersion(account.id()));
        assertTrue(passwords.matches(OLD, storedPassword(account.id())));
        assertEquals(1L, outstanding(account.id()));
    }

    @Test
    void retainsCsrfProtectionForBothPublicEndpoints() throws Exception {
        for (String path : new String[]{"/forgot-password", "/reset-password"}) {
            mvc.perform(post(AUTH + path).contentType("application/json").content("{}"))
                    .andExpect(status().isForbidden());
            postJson(path, new MockHttpSession(), Map.of()).andExpect(status().isBadRequest());
        }
    }

    private int concurrentReset(String token, CountDownLatch ready, CountDownLatch start) throws Exception {
        var session = new MockHttpSession();
        var csrf = csrf(session);
        ready.countDown();
        if (!start.await(5, TimeUnit.SECONDS)) {
            throw new IllegalStateException("Barreira de teste expirou");
        }
        return postJson("/reset-password", session, Map.of("token", token, "novaSenha", NEW, "confirmacaoSenha", NEW), csrf)
                .andReturn().getResponse().getStatus();
    }

    private ResultActions reset(MockHttpSession session, String token, String password, String confirmation) throws Exception {
        return postJson("/reset-password", session,
                Map.of("token", token, "novaSenha", password, "confirmacaoSenha", confirmation));
    }

    private ResultActions login(MockHttpSession session, String email, String password) throws Exception {
        return postJson("/login", session, Map.of("email", email, "senha", password));
    }

    private ResultActions postJson(String path, MockHttpSession session, Map<String, String> body) throws Exception {
        return postJson(path, session, body, csrf(session));
    }

    private JsonNode csrf(MockHttpSession session) throws Exception {
        return json.readTree(mvc.perform(get(AUTH + "/csrf").session(session)).andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString());
    }

    private ResultActions postJson(String path, MockHttpSession session, Map<String, String> body, JsonNode csrf)
            throws Exception {
        return mvc.perform(post(AUTH + path).session(session)
                .header(csrf.get("cabecalho").asString(), csrf.get("token").asString())
                .contentType("application/json").content(json.writeValueAsString(body)));
    }

    private Account account() {
        String email = email();
        var id = jdbc.queryForObject("INSERT INTO usuario (nome, telefone, email, senha) VALUES (?, ?, ?, ?) RETURNING id",
                Long.class, "Fixture fictícia RF001c", "11987654321", email, passwords.encode(OLD));
        return new Account(id, email);
    }

    private static String email() {
        return "rf001c-" + UUID.randomUUID() + "@example.invalid";
    }

    private void assertStoredDigest(long id, String token) {
        var stored = jdbc.queryForList("SELECT token FROM token_recuperacao WHERE id_usuario = ?", String.class, id);
        assertTrue(stored.contains(RecoverySecrets.digest(token)));
        assertFalse(stored.contains(token));
    }

    private void assertNewPassword(Account account) {
        String encoded = storedPassword(account.id());
        assertFalse(NEW.equals(encoded));
        assertTrue(passwords.matches(NEW, encoded));
        assertEquals(1L, credentialVersion(account.id()));
    }

    private long credentialVersion(long id) {
        return jdbc.queryForObject("SELECT credential_version FROM usuario WHERE id = ?", Long.class, id);
    }

    private String storedPassword(long id) {
        return jdbc.queryForObject("SELECT senha FROM usuario WHERE id = ?", String.class, id);
    }

    private long outstanding(long id) {
        return jdbc.queryForObject("""
                SELECT count(*) FROM token_recuperacao WHERE id_usuario = ? AND usado_em IS NULL
                """, Long.class, id);
    }

    private String awaitMessage(HttpClient client, String email, Set<String> ignoredIds) throws Exception {
        long deadline = System.nanoTime() + Duration.ofSeconds(10).toNanos();
        while (System.nanoTime() < deadline) {
            for (String id : messageIds(client, email)) {
                if (!ignoredIds.contains(id)) {
                    return id;
                }
            }
            Thread.sleep(100);
        }
        throw new AssertionError("Mailpit não recebeu a mensagem esperada");
    }

    private Set<String> messageIds(HttpClient client, String email) throws Exception {
        var messages = mailpit(client, "/api/v1/messages").get("messages");
        var ids = new HashSet<String>();
        for (JsonNode message : messages) {
            for (JsonNode recipient : message.get("To")) {
                if (email.equals(recipient.get("Address").asString())) {
                    ids.add(message.get("ID").asString());
                }
            }
        }
        return ids;
    }

    private String messageToken(HttpClient client, String id) throws Exception {
        var body = mailpit(client, "/api/v1/message/" + id).get("Text").asString();
        var match = Pattern.compile(Pattern.quote(RESET_PAGE + "#token=") + "([A-Za-z0-9_-]{43})").matcher(body);
        assertTrue(match.find(), "A mensagem deve conter o link confiável");
        return match.group(1);
    }

    private JsonNode mailpit(HttpClient client, String path) throws Exception {
        var request = HttpRequest.newBuilder(URI.create("http://127.0.0.1:8025" + path))
                .timeout(Duration.ofSeconds(3)).build();
        var response = client.send(request, HttpResponse.BodyHandlers.ofString());
        assertEquals(200, response.statusCode());
        return json.readTree(response.body());
    }

    private record Account(long id, String email) {}
}
