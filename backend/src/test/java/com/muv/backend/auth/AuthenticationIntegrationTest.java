package com.muv.backend.auth;

import com.muv.backend.registration.RegistrationRequest;
import com.muv.backend.model.PerfilInicial;
import com.muv.backend.registration.RegistrationService;
import com.muv.backend.support.ExperimentalDatabaseTest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.MockMvcPrint;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

import java.util.Locale;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc(print = MockMvcPrint.NONE, printOnlyOnFailure = false)
class AuthenticationIntegrationTest extends ExperimentalDatabaseTest {
    private static final String PASSWORD = "ExemploSessaoFicticia9";
    private static final String AUTH = AuthenticationController.PATH;
    @Autowired private MockMvc mvc;
    @Autowired private RegistrationService registrations;
    @Autowired private JsonMapper json;

    @Test
    @Transactional
    void authenticatesAcrossRequestsAndRecognizesOnlyClientPermission() throws Exception {
        var account = registerAccount();
        var csrf = csrf(new MockHttpSession());
        String before = csrf.session().getId();
        mvc.perform(login(csrf, Map.of("email", " " + account.email().toUpperCase(Locale.ROOT) + " ",
                        "senha", PASSWORD)))
                .andExpect(status().isNoContent()).andExpect(content().string(""));
        assertFalse(before.equals(csrf.session().getId()), "O ID da sessão deve mudar no login");

        var saved = (SecurityContext) csrf.session().getAttribute(
                HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY);
        assertNotNull(saved);
        assertTrue(saved.getAuthentication().getCredentials() == null);
        assertTrue(((UserDetails) saved.getAuthentication().getPrincipal()).getPassword() == null);

        var response = mvc.perform(get(AUTH + "/me").session(csrf.session())).andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(account.id()))
                .andExpect(jsonPath("$.email").value(account.email()))
                .andExpect(jsonPath("$.permissoes.length()").value(1))
                .andExpect(jsonPath("$.permissoes[0]").value("ROLE_CLIENTE"))
                .andReturn().getResponse().getContentAsString();
        assertEquals(3, json.readTree(response).size());
        assertFalse(response.contains(PASSWORD));
        assertFalse(response.contains("$2"));
        mvc.perform(get("/api/prestadores/1/motoristas").session(csrf.session())).andExpect(status().isForbidden());

        mvc.perform(post(AUTH + "/logout").session(csrf.session()).header(csrf.header(), csrf.value()))
                .andExpect(status().isForbidden());
        mvc.perform(get(AUTH + "/me").session(csrf.session())).andExpect(status().isOk());
    }

    @Test
    @Transactional
    void returnsTheSameGenericFailureForWrongPasswordAndMissingAccount() throws Exception {
        var account = registerAccount();
        var csrf = csrf(new MockHttpSession());
        String wrongPassword = mvc.perform(login(csrf, Map.of("email", account.email(), "senha", "OutroExemplo9")))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.codigo").value("credenciais_invalidas"))
                .andExpect(jsonPath("$.mensagem").value("E-mail ou senha inválidos"))
                .andReturn().getResponse().getContentAsString();
        String missingAccount = mvc.perform(login(csrf, Map.of("email", email(), "senha", PASSWORD)))
                .andExpect(status().isUnauthorized()).andReturn().getResponse().getContentAsString();
        assertTrue(wrongPassword.equals(missingAccount));
        mvc.perform(get(AUTH + "/me").session(csrf.session())).andExpect(status().isUnauthorized());
    }

    @ParameterizedTest
    @ValueSource(strings = {"email", "senha"})
    void rejectsMissingCredentials(String omitted) throws Exception {
        var body = new java.util.HashMap<>(Map.of("email", email(), "senha", PASSWORD));
        body.remove(omitted);
        mvc.perform(login(csrf(new MockHttpSession()), body)).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.codigo").value("login_invalido"));
    }

    @Test
    void rejectsAnonymousProtectedRequestsAndPostsWithoutCsrf() throws Exception {
        mvc.perform(get(AUTH + "/me")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/prestadores/1/motoristas")).andExpect(status().isUnauthorized());
        for (String path : new String[]{"/login", "/logout", "/register"}) {
            mvc.perform(post(AUTH + path).contentType("application/json").content("{}"))
                    .andExpect(status().isForbidden());
        }
        var csrf = csrf(new MockHttpSession());
        mvc.perform(post(AUTH + "/logout").session(csrf.session()).header(csrf.header(), csrf.value()))
                .andExpect(status().isUnauthorized());
    }

    @Test
    @Transactional
    void logsOutWithFreshCsrfAndInvalidatesSession() throws Exception {
        var account = registerAccount();
        var initial = csrf(new MockHttpSession());
        mvc.perform(login(initial, Map.of("email", account.email(), "senha", PASSWORD)))
                .andExpect(status().isNoContent());
        String sessionId = initial.session().getId();
        var fresh = csrf(initial.session());
        mvc.perform(post(AUTH + "/logout").session(fresh.session()).header(fresh.header(), fresh.value()))
                .andExpect(status().isNoContent()).andExpect(cookie().maxAge("JSESSIONID", 0));
        assertTrue(fresh.session().isInvalid());
        mvc.perform(get(AUTH + "/me").cookie(new jakarta.servlet.http.Cookie("JSESSIONID", sessionId)))
                .andExpect(status().isUnauthorized());
    }

    private com.muv.backend.registration.RegistrationResponse registerAccount() {
        return registrations.register(new RegistrationRequest("Pessoa de Teste", "52998224725",
                "11987654321", com.muv.backend.model.Genero.PREFIRO_NAO_INFORMAR, java.time.LocalDate.of(2000, 5, 15), email(), PASSWORD, PASSWORD, PerfilInicial.CLIENTE, true));
    }

    private static String email() {
        return UUID.randomUUID() + "@example.invalid";
    }

    private org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder login(
            Csrf csrf, Map<String, String> body) {
        return post(AUTH + "/login").session(csrf.session()).header(csrf.header(), csrf.value())
                .with(request -> {
                    request.setRequestedSessionId(csrf.session().getId());
                    request.setRequestedSessionIdValid(true);
                    request.setRequestedSessionIdFromCookie(true);
                    return request;
                })
                .contentType("application/json").content(json.writeValueAsString(body));
    }

    private Csrf csrf(MockHttpSession session) throws Exception {
        MvcResult result = mvc.perform(get(AUTH + "/csrf").session(session)).andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store")).andReturn();
        var payload = json.readTree(result.getResponse().getContentAsString());
        return new Csrf(session, payload.get("cabecalho").asString(), payload.get("token").asString());
    }

    private record Csrf(MockHttpSession session, String header, String value) {}
}
