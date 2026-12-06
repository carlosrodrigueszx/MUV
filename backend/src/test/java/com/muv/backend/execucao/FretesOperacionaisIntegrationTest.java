package com.muv.backend.execucao;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("rf010-test")
@Transactional
@Sql("/db/rf010-consulta.sql")
class FretesOperacionaisIntegrationTest {
    private static final String SCHEMA = "rf010_operacionais_" + UUID.randomUUID().toString().replace("-", "");
    private static final String ENDPOINT = "/api/fretes/operacionais";

    @DynamicPropertySource
    static void esquemaIsolado(DynamicPropertyRegistry properties) {
        properties.add("spring.flyway.schemas", () -> SCHEMA);
        properties.add("spring.flyway.default-schema", () -> SCHEMA);
        properties.add("spring.datasource.hikari.connection-init-sql", () -> "SET search_path TO " + SCHEMA);
    }

    @Autowired MockMvc mvc;
    @Autowired JdbcClient db;
    @Autowired PasswordEncoder senhas;
    @Autowired ObjectMapper json;

    @Test
    void exigeSessaoEContextoCompativel() throws Exception {
        mvc.perform(get(ENDPOINT).param("contexto", "EMPRESA")).andExpect(status().isUnauthorized());
        mvc.perform(consulta(login("cliente"), "EMPRESA")).andExpect(status().isForbidden());
        mvc.perform(consulta(login("empresa"), "AUTONOMO")).andExpect(status().isForbidden());
        mvc.perform(consulta(login("atual"), "EMPRESA")).andExpect(status().isForbidden());
        mvc.perform(consulta(login("autonomo"), "MOTORISTA_VINCULADO")).andExpect(status().isForbidden());
    }

    @Test
    void listaSomenteFretesDoPrestadorResponsavel() throws Exception {
        var autonomo = login("autonomo");
        mvc.perform(consulta(autonomo, "AUTONOMO"))
                .andExpect(status().isOk()).andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.itens[*].freteId").value(org.hamcrest.Matchers.contains(910064)))
                .andExpect(jsonPath("$.itens[0].acao").value("DESIGNAR_VEICULO"))
                .andExpect(jsonPath("$.itens[0].valorContratado").value(100))
                .andExpect(jsonPath("$.itens[0].designacao").isEmpty());
        mvc.perform(consulta(login("outra"), "EMPRESA"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.itens").isEmpty());
        mvc.perform(consulta(login("empresa"), "EMPRESA"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.itens[*].freteId").value(org.hamcrest.Matchers.contains(910061, 910062, 910063)))
                .andExpect(jsonPath("$.itens[0].designacao.placa").value("RF1A021"))
                .andExpect(jsonPath("$.itens[0].acao").value("ACOMPANHAR_EXECUCAO"));
        db.sql("""
                UPDATE frete SET status='AGUARDANDO_DESIGNACAO', motorista_atual_id=NULL, veiculo_atual_id=NULL
                WHERE id=910061
                """).update();
        mvc.perform(consulta(login("empresa"), "EMPRESA").param("situacao", "AGUARDANDO_DESIGNACAO"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.itens[0].acao").value("DESIGNAR_RECURSOS"));
    }

    @Test
    void separaFreteProprioDaDesignacaoEmpresarialNaMesmaConta() throws Exception {
        db.sql("""
                INSERT INTO motorista(id,nome,telefone,cnh,categoria_cnh,usuario_id)
                VALUES (910014,'Autônomo Teste','85910000007','91000000014','D',910007)
                """).update();
        db.sql("""
                INSERT INTO vinculo_motorista(prestador_id,motorista_id,status_verificacao)
                VALUES (910007,910014,'VERIFICADO'), (910002,910014,'VERIFICADO')
                """).update();
        db.sql("UPDATE frete SET motorista_atual_id=910014 WHERE id=910061").update();
        db.sql("""
                UPDATE frete SET status='PRONTO_INICIO', motorista_atual_id=910014, veiculo_atual_id=910023,
                    revisao_designacao=1 WHERE id=910064
                """).update();
        var conta = login("autonomo");
        mvc.perform(consulta(conta, "AUTONOMO"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.itens[*].freteId").value(org.hamcrest.Matchers.contains(910064)));
        mvc.perform(consulta(conta, "MOTORISTA_VINCULADO"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.itens[*].freteId").value(org.hamcrest.Matchers.contains(910061)))
                .andExpect(jsonPath("$.itens[0].valorContratado").isEmpty())
                .andExpect(jsonPath("$.itens[0].designacao.motorista").value("Autônomo Teste"))
                .andExpect(jsonPath("$.itens[0].designacao.cnh").doesNotExist())
                .andExpect(jsonPath("$.itens[0].acao").value("ACOMPANHAR_EXECUCAO"));

        db.sql("""
                UPDATE vinculo_motorista SET status_verificacao='PENDENTE'
                WHERE prestador_id=910002 AND motorista_id=910014
                """).update();
        mvc.perform(consulta(conta, "MOTORISTA_VINCULADO")).andExpect(status().isForbidden());
        mvc.perform(get("/api/fretes/910061/execucao").session(conta))
                .andExpect(status().isOk()).andExpect(jsonPath("$.acoesElegiveis").isEmpty());
    }

    @Test
    void vinculoEmOutraEmpresaNaoAutorizaDesignacaoComVinculoAlterado() throws Exception {
        var motorista = login("atual");
        db.sql("""
                INSERT INTO vinculo_motorista(prestador_id,motorista_id,status_verificacao)
                VALUES (910005,910011,'VERIFICADO')
                """).update();
        db.sql("""
                UPDATE vinculo_motorista SET status_verificacao='PENDENTE'
                WHERE prestador_id=910002 AND motorista_id=910011
                """).update();
        mvc.perform(consulta(motorista, "MOTORISTA_VINCULADO"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.itens").isEmpty());
        mvc.perform(get("/api/fretes/910063/execucao").session(motorista))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.acoesElegiveis[0]").value("OCORRENCIA"));
        mvc.perform(consulta(login("colega"), "MOTORISTA_VINCULADO"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.itens").isEmpty());
        mvc.perform(get("/api/fretes/910063/execucao").session(login("colega"))).andExpect(status().isForbidden());
    }

    @Test
    void filtraEPaginaPorPartidaEIdExcluindoTerminais() throws Exception {
        var empresa = login("empresa");
        db.sql("UPDATE frete SET status='CANCELADO' WHERE id=910063").update();
        var resposta = mvc.perform(consulta(empresa, "EMPRESA").param("tamanho", "1"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.itens[0].freteId").value(910061))
                .andExpect(jsonPath("$.itens.length()").value(1))
                .andExpect(jsonPath("$.proximoCursor").isNotEmpty()).andReturn();
        String cursor = json.readTree(resposta.getResponse().getContentAsString()).get("proximoCursor").asString();
        mvc.perform(consulta(empresa, "EMPRESA").param("tamanho", "1").param("cursor", cursor))
                .andExpect(status().isOk()).andExpect(jsonPath("$.itens[0].freteId").value(910062))
                .andExpect(jsonPath("$.itens.length()").value(1)).andExpect(jsonPath("$.proximoCursor").isEmpty());
        mvc.perform(consulta(empresa, "EMPRESA").param("situacao", "INTERROMPIDO"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.itens.length()").value(1))
                .andExpect(jsonPath("$.itens[0].situacao").value("INTERROMPIDO"));
        mvc.perform(consulta(empresa, "EMPRESA").param("situacao", "EM_EXECUCAO"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.itens").isEmpty());
    }

    @Test
    void rejeitaParametrosInvalidos() throws Exception {
        var empresa = login("empresa");
        mvc.perform(get(ENDPOINT).session(empresa)).andExpect(status().isBadRequest());
        mvc.perform(consulta(empresa, "CLIENTE")).andExpect(status().isBadRequest());
        mvc.perform(consulta(empresa, "EMPRESA").param("situacao", "CONCLUIDO")).andExpect(status().isBadRequest());
        mvc.perform(consulta(empresa, "EMPRESA").param("situacao", "")).andExpect(status().isBadRequest());
        mvc.perform(consulta(empresa, "EMPRESA").param("cursor", "cursor-invalido")).andExpect(status().isBadRequest());
        mvc.perform(consulta(empresa, "EMPRESA").param("tamanho", "0")).andExpect(status().isBadRequest());
        mvc.perform(consulta(empresa, "EMPRESA").param("tamanho", "101")).andExpect(status().isBadRequest());
        mvc.perform(consulta(empresa, "EMPRESA").param("tamanho", "")).andExpect(status().isBadRequest());
        mvc.perform(consulta(empresa, "EMPRESA").param("tamanho", "20.5")).andExpect(status().isBadRequest());
    }

    private MockHttpServletRequestBuilder consulta(MockHttpSession sessao, String contexto) {
        return get(ENDPOINT).session(sessao).param("contexto", contexto);
    }

    private MockHttpSession login(String conta) throws Exception {
        String email = conta + "910@example.test";
        db.sql("UPDATE usuario SET senha = :senha WHERE email = :email")
                .param("senha", senhas.encode("Teste_RF010#")).param("email", email).update();
        var csrf = mvc.perform(get("/api/auth/csrf")).andExpect(status().isOk()).andReturn();
        var token = json.readTree(csrf.getResponse().getContentAsString());
        var sessao = (MockHttpSession) csrf.getRequest().getSession(false);
        var autenticado = mvc.perform(post("/api/auth/login").session(sessao)
                        .header(token.get("headerName").asString(), token.get("token").asString())
                        .contentType("application/x-www-form-urlencoded")
                        .param("email", email).param("senha", "Teste_RF010#"))
                .andExpect(status().isNoContent()).andReturn();
        return (MockHttpSession) autenticado.getRequest().getSession(false);
    }
}
