package com.muv.backend.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("rf001-local")
@Transactional
class ProviderAuthorizationControllerIntegrationTest {
    private static final String PASSWORD = "SenhaRF002!24";
    @Autowired MockMvc mvc;
    @Autowired JdbcClient db;
    @Autowired PasswordEncoder passwords;
    @Autowired ObjectMapper json;

    @BeforeEach
    void fixture() {
        String hash = passwords.encode(PASSWORD);
        db.sql("""
                INSERT INTO usuario(id,nome,telefone,email,senha,is_admin) VALUES
                (902101,'Admin HTTP RF002','85902100101','admin-http-rf002@example.test',:hash,true),
                (902102,'Usuário HTTP RF002','85902100102','user-http-rf002@example.test',:hash,false),
                (902103,'Cliente RF002','85902100103','client-http-rf002@example.test',:hash,false),
                (902104,'Cliente Empresa RF002','85902100104','company-http-rf002@example.test',:hash,false)
                """).param("hash", hash).update();
        db.sql("INSERT INTO passageiro(id,cpf) VALUES (902102,'529.982.247-25'),(902103,'123.456.789-09'),(902104,'111.444.777-35')").update();
        db.sql("INSERT INTO prestador(id) VALUES (902102)").update();
        db.sql("INSERT INTO prestador_autonomo(id,cpf) VALUES (902102,'529.982.247-25')").update();
        db.sql("INSERT INTO autorizacao_modalidade(id,modalidade,status,id_prestador) VALUES (902110,'PESSOA','PENDENTE',902102)").update();
    }

    @Test
    void protectsAccountAndAdministrativeDecisionWithSessionRoleAndCsrf() throws Exception {
        mvc.perform(get("/api/conta/perfis")).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/admin/autorizacoes")).andExpect(status().isUnauthorized());

        MockHttpSession user = login("user-http-rf002@example.test");
        mvc.perform(get("/api/conta/perfis").session(user))
                .andExpect(status().isOk()).andExpect(jsonPath("$.nome").value("Usuário HTTP RF002"));
        mvc.perform(get("/api/admin/autorizacoes").session(user)).andExpect(status().isForbidden());

        MockHttpSession admin = login("admin-http-rf002@example.test");
        mvc.perform(get("/api/admin/autorizacoes").session(admin))
                .andExpect(status().isOk()).andExpect(jsonPath("$.total").value(1));
        mvc.perform(post("/api/admin/autorizacoes/902110/decisao").session(admin)
                .contentType("application/json")
                .content("{\"decisao\":\"APROVADO\",\"justificativa\":\"Conferido.\"}"))
                .andExpect(status().isForbidden());

        Csrf csrf = csrf(admin);
        mvc.perform(post("/api/admin/autorizacoes/902110/decisao").session(admin)
                        .header(csrf.header(), csrf.token()).contentType("application/json")
                        .content("{\"decisao\":\"APROVADO\",\"justificativa\":\"Conferido.\"}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.autorizacao.situacao").value("APROVADO"));
    }

    @Test
    void convertsCurrentClientIntoProviderWithoutCreatingAnotherAccount() throws Exception {
        MockHttpSession client = login("client-http-rf002@example.test");
        Csrf csrf = csrf(client);
        String body = """
                {"tipo":"AUTONOMO","cpf":"123.456.789-09","cnh":"12345678901","categoriaCnh":"D",
                 "regioes":[{"cidade":"Fortaleza","estado":"CE"}],
                 "modalidades":["PESSOA","ENCOMENDA"]}
                """;

        mvc.perform(post("/api/conta/prestador/solicitacoes").session(client)
                        .header(csrf.header(), csrf.token()).contentType("application/json").content(body))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(902103))
                .andExpect(jsonPath("$.prestador.tipo").value("AUTONOMO"))
                .andExpect(jsonPath("$.prestador.autorizacoes.length()").value(2));

        var saved = db.sql("""
                SELECT (SELECT COUNT(*) FROM usuario WHERE id=902103) usuarios,
                       (SELECT COUNT(*) FROM prestador WHERE id=902103) prestadores,
                       (SELECT COUNT(*) FROM motorista WHERE usuario_id=902103) motoristas,
                       (SELECT COUNT(*) FROM vinculo_motorista WHERE prestador_id=902103 AND status_verificacao='VERIFICADO') vinculos,
                       (SELECT COUNT(*) FROM autorizacao_modalidade WHERE id_prestador=902103 AND status='PENDENTE') autorizacoes
                """).query().singleRow();
        org.assertj.core.api.Assertions.assertThat(saved.get("usuarios")).isEqualTo(1L);
        org.assertj.core.api.Assertions.assertThat(saved.get("prestadores")).isEqualTo(1L);
        org.assertj.core.api.Assertions.assertThat(saved.get("motoristas")).isEqualTo(1L);
        org.assertj.core.api.Assertions.assertThat(saved.get("vinculos")).isEqualTo(1L);
        org.assertj.core.api.Assertions.assertThat(saved.get("autorizacoes")).isEqualTo(2L);
        org.assertj.core.api.Assertions.assertThat(db.sql("SELECT habilitacao_cifrada FROM prestador_autonomo WHERE id=902103")
                .query(String.class).single()).doesNotContain("12345678901");
    }

    @Test
    void registersOwnCompanyAndUpdatesRegionsFromSameAccount() throws Exception {
        MockHttpSession company = login("company-http-rf002@example.test");
        Csrf csrf = csrf(company);
        String body = """
                {"tipo":"EMPRESA","cnpj":"12.345.678/0001-95","razaoSocial":"Empresa RF002 Ltda",
                 "nomeFantasia":"Empresa RF002","regioes":[{"cidade":"Recife","estado":"PE"}],
                 "modalidades":["ENCOMENDA"]}
                """;
        mvc.perform(post("/api/conta/prestador/solicitacoes").session(company)
                        .header(csrf.header(), csrf.token()).contentType("application/json").content(body))
                .andExpect(status().isOk()).andExpect(jsonPath("$.prestador.tipo").value("EMPRESA"));

        csrf = csrf(company);
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put("/api/conta/prestador/regioes")
                        .session(company).header(csrf.header(), csrf.token()).contentType("application/json")
                        .content("{\"regioes\":[{\"cidade\":\"Olinda\",\"estado\":\"PE\"}]}"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.prestador.regioes[0].cidade").value("Olinda"));

        org.assertj.core.api.Assertions.assertThat(db.sql("SELECT razao_social FROM prestador_empresa WHERE id=902104")
                .query(String.class).single()).isEqualTo("Empresa RF002 Ltda");
        org.assertj.core.api.Assertions.assertThat(db.sql("SELECT COUNT(*) FROM regiao_atuacao WHERE id_prestador=902104 AND cidade='Olinda'")
                .query(Long.class).single()).isEqualTo(1L);
    }

    private MockHttpSession login(String email) throws Exception {
        MockHttpSession session = new MockHttpSession();
        Csrf csrf = csrf(session);
        var result = mvc.perform(post("/api/auth/login").session(session).header(csrf.header(), csrf.token())
                        .contentType("application/x-www-form-urlencoded").param("email", email).param("senha", PASSWORD))
                .andExpect(status().isNoContent()).andReturn();
        return (MockHttpSession) result.getRequest().getSession(false);
    }

    private Csrf csrf(MockHttpSession session) throws Exception {
        var result = mvc.perform(get("/api/auth/csrf").session(session)).andExpect(status().isOk()).andReturn();
        var body = json.readTree(result.getResponse().getContentAsString());
        return new Csrf(body.get("headerName").stringValue(), body.get("token").stringValue());
    }

    private record Csrf(String header, String token) {}
}
