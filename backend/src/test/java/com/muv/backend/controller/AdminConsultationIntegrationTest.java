package com.muv.backend.controller;

import com.muv.backend.testsupport.AdminConsultationFixture;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import tools.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("rf001-local")
@Transactional
class AdminConsultationIntegrationTest {
    private static final String ROOT = "/api/admin/consulta";
    private final String testPassword = UUID.randomUUID().toString();
    @Autowired MockMvc mvc;
    @Autowired JdbcClient db;
    @Autowired PasswordEncoder passwords;
    @Autowired ObjectMapper json;
    private MockHttpSession admin;
    private MockHttpSession client;

    @BeforeEach
    void loginAccounts() throws Exception {
        AdminConsultationFixture.insert(db, passwords.encode(testPassword));
        admin = login("admin.consulta@example.test");
        client = login("cliente.consulta@example.test");
    }

    private MockHttpSession login(String email) throws Exception {
        var session = new MockHttpSession();
        var csrf = csrf(session);
        var login = mvc.perform(post("/api/auth/login").session(session)
                        .header(csrf.header(), csrf.token())
                        .contentType("application/x-www-form-urlencoded")
                        .param("email", email).param("senha", testPassword))
                .andExpect(status().isNoContent()).andReturn();
        return (MockHttpSession) login.getRequest().getSession(false);
    }

    private Csrf csrf(MockHttpSession session) throws Exception {
        var result = mvc.perform(get("/api/auth/csrf").session(session)).andExpect(status().isOk()).andReturn();
        var body = json.readTree(result.getResponse().getContentAsString());
        return new Csrf(body.get("headerName").stringValue(), body.get("token").stringValue());
    }

    private record Csrf(String header, String token) {}

    @Test
    void requiresAdminForEveryReadAndDeniesWritesEvenWithCsrf() throws Exception {
        for (String route : List.of("/visao-geral", "/usuarios", "/usuarios/32103", "/fretes/ativos",
                "/fretes/ativos/32234", "/fretes/historico", "/fretes/historico/32236")) {
            mvc.perform(get(ROOT + route)).andExpect(status().isUnauthorized());
            mvc.perform(get(ROOT + route).session(client)).andExpect(status().isForbidden());
        }
        var csrf = csrf(admin);
        mvc.perform(post(ROOT + "/usuarios").session(admin).header(csrf.header(), csrf.token()))
                .andExpect(status().isForbidden());
    }

    @Test
    void countsPersistedStatesAndReturnsMinimalUserDetails() throws Exception {
        mvc.perform(get(ROOT + "/visao-geral").session(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.usuarios").value(4))
                .andExpect(jsonPath("$.autorizacoesPendentes").value(2))
                .andExpect(jsonPath("$.fretesAtivos").value(4))
                .andExpect(jsonPath("$.fretesConcluidos").value(1))
                .andExpect(jsonPath("$.situacoes.CANCELADO").value(1));
        mvc.perform(get(ROOT + "/usuarios").param("tamanho", "1").param("pagina", "1")
                        .session(admin))
                .andExpect(status().isOk()).andExpect(jsonPath("$.total").value(4))
                .andExpect(jsonPath("$.itens.length()").value(1));
        mvc.perform(get(ROOT + "/usuarios").param("perfil", "MOTORISTA").param("termo", "Autônomo")
                        .session(admin))
                .andExpect(status().isOk()).andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.itens[0].id").value(32104))
                .andExpect(jsonPath("$.itens[0].email").doesNotHaveJsonPath())
                .andExpect(jsonPath("$.itens[0].cpf").doesNotHaveJsonPath());
        mvc.perform(get(ROOT + "/usuarios/32103").session(admin))
                .andExpect(status().isOk()).andExpect(jsonPath("$.autorizacoes.length()").value(2))
                .andExpect(jsonPath("$.usuario.documentoMascarado").value(org.hamcrest.Matchers.is("**.***.***/****-03")));
        mvc.perform(get(ROOT + "/usuarios").param("tamanho", "51").session(admin))
                .andExpect(status().isBadRequest());
    }

    @Test
    void filtersAndPaginatesFreightAndWithholdsPrivateRecordContent() throws Exception {
        mvc.perform(get(ROOT + "/fretes/ativos").param("tamanho", "1").session(admin))
                .andExpect(status().isOk()).andExpect(jsonPath("$.total").value(4))
                .andExpect(jsonPath("$.itens[0].id").value(32234));
        mvc.perform(get(ROOT + "/fretes/historico").param("inicio", "2026-12-06").param("fim", "2026-12-06")
                        .param("modalidade", "ENCOMENDA").session(admin))
                .andExpect(status().isOk()).andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.itens[0].id").value(32236));
        mvc.perform(get(ROOT + "/fretes/ativos").param("situacao", "CANCELADO").session(admin))
                .andExpect(status().isBadRequest());
        mvc.perform(get(ROOT + "/fretes/ativos/32236").session(admin))
                .andExpect(status().isNotFound());
        mvc.perform(get(ROOT + "/fretes/ativos/32234").param("tamanho", "1").session(admin))
                .andExpect(status().isOk()).andExpect(jsonPath("$.frete.motorista").value("Motorista Fictício"))
                .andExpect(jsonPath("$.frete.valor").doesNotHaveJsonPath())
                .andExpect(jsonPath("$.registros.total").value(2))
                .andExpect(jsonPath("$.registros.itens[0].tipo").value("INTERRUPCAO"))
                .andExpect(jsonPath("$.registros.itens[0].registradoEmUtc").exists())
                .andExpect(jsonPath("$.registros.itens[0].descricao").doesNotHaveJsonPath())
                .andExpect(jsonPath("$.registros.itens[0].justificativa").doesNotHaveJsonPath());
    }

    @Test
    void distinguishesCivilCompletionUtcRegistrationAndLegacyReference() throws Exception {
        mvc.perform(get(ROOT + "/fretes/historico/32235").session(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.frete.origemReferencia").value("EVENTO_TERMINAL"))
                .andExpect(jsonPath("$.frete.conclusaoInformadaEm").exists())
                .andExpect(jsonPath("$.frete.referenciaUtc").value(true));
        mvc.perform(get(ROOT + "/fretes/historico/32236").session(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.frete.referenciaUtc").value(true))
                .andExpect(jsonPath("$.registros.itens[0].horarioUtc").value(true));
        mvc.perform(get(ROOT + "/fretes/historico/32237").session(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.frete.referenciaUtc").value(false));
        db.sql("DELETE FROM historico_execucao_frete WHERE frete_id = 32236").update();
        mvc.perform(get(ROOT + "/fretes/historico/32236").session(admin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.frete.origemReferencia").value("CONTRATACAO"))
                .andExpect(jsonPath("$.frete.referenciaUtc").value(false));
    }

    @Test
    void reflectsCancellationByTheContractingClientInListsIndicatorsAndTimeline() throws Exception {
        mvc.perform(get(ROOT + "/fretes/ativos/32232").session(admin)).andExpect(status().isOk());
        var csrf = csrf(client);
        mvc.perform(post("/api/fretes/32232/cancelamento").session(client)
                        .header(csrf.header(), csrf.token()).contentType("application/json")
                        .content("""
                                {"justificativa":"Cancelamento fictício de auditoria."}
                                """))
                .andExpect(status().isNoContent());
        mvc.perform(get(ROOT + "/visao-geral").session(admin))
                .andExpect(status().isOk()).andExpect(jsonPath("$.fretesAtivos").value(3))
                .andExpect(jsonPath("$.situacoes.CANCELADO").value(2));
        mvc.perform(get(ROOT + "/fretes/ativos/32232").session(admin)).andExpect(status().isNotFound());
        mvc.perform(get(ROOT + "/fretes/historico/32232").session(admin))
                .andExpect(status().isOk()).andExpect(jsonPath("$.frete.situacao").value("CANCELADO"))
                .andExpect(jsonPath("$.registros.itens[0].tipo").value("CANCELAMENTO"))
                .andExpect(jsonPath("$.registros.itens[0].justificativa").doesNotHaveJsonPath());
    }
}
