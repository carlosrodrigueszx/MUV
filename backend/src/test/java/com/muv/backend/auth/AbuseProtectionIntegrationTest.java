package com.muv.backend.auth;

import com.muv.backend.support.ExperimentalDatabaseTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.boot.webmvc.test.autoconfigure.MockMvcPrint;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.json.JsonMapper;

import java.util.Map;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc(print = MockMvcPrint.NONE, printOnlyOnFailure = false)
class AbuseProtectionIntegrationTest extends ExperimentalDatabaseTest {
    @Autowired private MockMvc mvc;
    @Autowired private JsonMapper json;

    @Test
    void loginVariationSharesBudgetAndCsrfStillRunsFirst() throws Exception {
        String email = UUID.randomUUID() + "@example.invalid";
        var csrf = csrf();
        for (int i = 0; i < 5; i++) {
            var body = json.writeValueAsString(Map.of("email", email, "senha", "ExemploFicticio7"));
            mvc.perform(post("/api/auth/login").session(csrf.session()).header(csrf.header(), csrf.value())
                            .contentType("application/json").content(body))
                    .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.codigo").value("credenciais_invalidas"));
        }
        String body = json.writeValueAsString(Map.of("email", " " + email.toUpperCase(java.util.Locale.ROOT) + " ",
                "senha", "ExemploFicticio7"));
        mvc.perform(post("/api/auth/login").session(csrf.session()).contentType("application/json").content(body))
                .andExpect(status().isForbidden());
        mvc.perform(post("/api/auth/login").session(csrf.session()).header(csrf.header(), csrf.value())
                        .contentType("application/json").content(body))
                .andExpect(status().isTooManyRequests()).andExpect(header().string("Retry-After", "900"))
                .andExpect(jsonPath("$.codigo").value("muitas_tentativas"));
    }

    @Test
    void rejectsOversizedBodyAndEmitsSecurityHeaders() throws Exception {
        var csrf = csrf();
        mvc.perform(post("/api/auth/register").session(csrf.session()).header(csrf.header(), csrf.value())
                        .contentType("application/json").content(" ".repeat(8193)))
                .andExpect(status().isPayloadTooLarge()).andExpect(jsonPath("$.codigo").value("corpo_excessivo"))
                .andExpect(header().string("Referrer-Policy", "no-referrer"))
                .andExpect(header().string("Cache-Control", "no-store"));
    }

    private Csrf csrf() throws Exception {
        var session = new MockHttpSession();
        var body = mvc.perform(get("/api/auth/csrf").session(session))
                .andExpect(status().isOk()).andExpect(header().string("Cache-Control", "no-store"))
                .andReturn().getResponse().getContentAsString();
        var node = json.readTree(body);
        return new Csrf(session, node.get("cabecalho").asString(), node.get("token").asString());
    }

    private record Csrf(MockHttpSession session, String header, String value) {}
}
