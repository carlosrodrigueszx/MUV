package com.muv.backend.execucao;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.util.List;
import java.util.UUID;
import com.muv.backend.dto.DesignacaoFrete.ComandoSubstituicao;
import com.muv.backend.security.PassengerPrivacy;
import com.muv.backend.service.DesignacaoService;
import org.junit.jupiter.api.BeforeEach;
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
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("rf010-test")
@Transactional
@Sql("/db/rf010-consulta.sql")
class ExecucaoFreteIntegrationTest {
    private static final String SCHEMA = "rf010_" + UUID.randomUUID().toString().replace("-", "");

    @DynamicPropertySource
    static void esquemaIsolado(DynamicPropertyRegistry properties) {
        properties.add("spring.flyway.schemas", () -> SCHEMA);
        properties.add("spring.flyway.default-schema", () -> SCHEMA);
        properties.add("spring.datasource.hikari.connection-init-sql", () -> "SET search_path TO " + SCHEMA);
    }

    @Autowired MockMvc mvc;
    @Autowired JdbcClient db;
    @Autowired PasswordEncoder passwords;
    @Autowired ObjectMapper json;
    @Autowired PassengerPrivacy privacy;
    @Autowired DesignacaoService designacao;

    @BeforeEach
    void prepararHabilitacaoDoAutonomo() {
        db.sql("UPDATE prestador_autonomo SET habilitacao_cifrada=:habilitacao WHERE id=910007")
                .param("habilitacao", privacy.encrypt("91000000007\nD", 910007L))
                .update();
    }

    private String execucao(long frete) {
        return "/api/fretes/" + frete + "/execucao";
    }

    @Test
    void consultaComSessaoRecursosEEstadoExato() throws Exception {
        mvc.perform(get(execucao(910061)).session(login("atual")))
                .andExpect(status().isOk())
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.freteId").value(910061))
                .andExpect(jsonPath("$.modalidade").value("PESSOA"))
                .andExpect(jsonPath("$.estado").value("PRONTO_INICIO"))
                .andExpect(jsonPath("$.usuarioAutenticado").value("Motorista Atual"))
                .andExpect(jsonPath("$.recursos.motorista").value("Motorista Atual"))
                .andExpect(jsonPath("$.recursos.placa").value("RF1A021"))
                .andExpect(jsonPath("$.recursos.telefone").doesNotExist())
                .andExpect(jsonPath("$.recursos.cnh").doesNotExist())
                .andExpect(jsonPath("$.cpf").doesNotExist())
                .andExpect(jsonPath("$.prestadorResponsavel").value(false))
                .andExpect(jsonPath("$.resumo.valor").doesNotHaveJsonPath())
                .andExpect(jsonPath("$.resumo.quantidadePessoas").value(4))
                .andExpect(jsonPath("$.resumo.origem").isNotEmpty())
                .andExpect(jsonPath("$.resumo.destino").isNotEmpty())
                .andExpect(jsonPath("$.acoesElegiveis[0]").value("INICIO"));
        mvc.perform(get(execucao(910061)).session(login("empresa")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.prestadorResponsavel").value(true))
                .andExpect(jsonPath("$.resumo.valor").value(100))
                .andExpect(jsonPath("$.acoesElegiveis").isEmpty());
    }

    @Test
    void separaInterrupcaoECicloDeOcorrenciasDoMesmoFrete() throws Exception {
        var prestador = login("empresa");
        mvc.perform(get(execucao(910062)).session(prestador))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("INTERROMPIDO"))
                .andExpect(jsonPath("$.revisaoDesignacao").value(2))
                .andExpect(jsonPath("$.interrupcaoId").value(910072))
                .andExpect(jsonPath("$.eventos[0].justificativa").value("Via bloqueada"))
                .andExpect(jsonPath("$.eventos[0].autor").value("Empresa Teste"))
                .andExpect(jsonPath("$.acoesElegiveis[0]").value("OCORRENCIA"))
                .andExpect(jsonPath("$.acoesElegiveis[1]").value("RETOMADA"))
                .andExpect(jsonPath("$.acoesElegiveis[2]").value("ENCERRAMENTO_SEM_CONCLUSAO"));
        mvc.perform(get(execucao(910063)).session(prestador))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("EM_EXECUCAO"))
                .andExpect(jsonPath("$.eventos[0].tipo").value("OCORRENCIA"))
                .andExpect(jsonPath("$.cicloExecucaoId").value(910073))
                .andExpect(jsonPath("$.acoesElegiveis[0]").value("OCORRENCIA"))
                .andExpect(jsonPath("$.acoesElegiveis[1]").value("INTERRUPCAO"));
        assertThat(db.sql("SELECT count(*) FROM historico_execucao_frete").query(Long.class).single())
                .isEqualTo(4L);
        assertThat(db.sql("SELECT count(*) FROM notificacao").query(Long.class).single()).isZero();
    }

    @Test
    void recusaTerceirosEMotoristaSubstituido() throws Exception {
        mvc.perform(get(execucao(910062))).andExpect(status().isUnauthorized());
        for (String conta : List.of("cliente", "colega", "outra", "externo")) {
            mvc.perform(get(execucao(910062)).param("autorId", "910002").session(login(conta)))
                    .andExpect(status().isForbidden())
                    .andExpect(jsonPath("$.resumo").doesNotHaveJsonPath())
                    .andExpect(jsonPath("$.eventos").doesNotExist());
        }
        var motoristaAnterior = login("atual");
        db.sql("UPDATE frete SET motorista_atual_id = 910012, revisao_designacao = 3 WHERE id = 910062").update();
        mvc.perform(get(execucao(910062)).session(motoristaAnterior)).andExpect(status().isForbidden());
        mvc.perform(get(execucao(910062)).session(login("colega"))).andExpect(status().isOk())
                .andExpect(jsonPath("$.eventos[1].autor").value("Motorista Atual"));
        mvc.perform(get(execucao(999)).session(login("empresa"))).andExpect(status().isNotFound());
    }

    @Test
    void consultaRespeitaRecursosInelegiveisEDependenciaDoAutonomo() throws Exception {
        db.sql("UPDATE veiculo SET ativo = false WHERE id = 910021").update();
        mvc.perform(get(execucao(910061)).session(login("atual")))
                .andExpect(status().isOk()).andExpect(jsonPath("$.acoesElegiveis").isEmpty());
        mvc.perform(get(execucao(910064)).session(login("autonomo")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("AGUARDANDO_DESIGNACAO"))
                .andExpect(jsonPath("$.resumo.valor").value(100))
                .andExpect(jsonPath("$.acoesElegiveis").isEmpty());
    }

    @Test
    void separaValorDoFreteProprioEDoFreteDesignadoNaMesmaSessao() throws Exception {
        db.sql("""
                INSERT INTO motorista(id,nome,telefone,cnh,categoria_cnh,usuario_id)
                VALUES (910014,'Autônomo Teste','85910000007','91000000014','D',910007)
                """).update();
        db.sql("""
                INSERT INTO vinculo_motorista(prestador_id,motorista_id,status_verificacao)
                VALUES (910007,910014,'VERIFICADO'), (910002,910014,'VERIFICADO')
                """).update();
        db.sql("UPDATE frete SET motorista_atual_id=910014 WHERE id=910063").update();
        var sessao = login("autonomo");

        mvc.perform(get(execucao(910064)).session(sessao))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.prestadorResponsavel").value(true))
                .andExpect(jsonPath("$.resumo.valor").value(100));
        mvc.perform(get(execucao(910063)).session(sessao))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.prestadorResponsavel").value(false))
                .andExpect(jsonPath("$.resumo.valor").doesNotHaveJsonPath())
                .andExpect(jsonPath("$.resumo.origem").isNotEmpty())
                .andExpect(jsonPath("$.recursos.placa").value("RF1A022"))
                .andExpect(jsonPath("$.eventos[0].descricao").value("Trânsito lento"))
                .andExpect(jsonPath("$.acoesElegiveis[0]").value("OCORRENCIA"));
        mvc.perform(get(execucao(910062)).session(sessao))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.resumo").doesNotHaveJsonPath());
    }

    @Test
    void consultaLegadoEmExecucaoSemEventoDeAbertura() throws Exception {
        db.sql("DELETE FROM historico_execucao_frete WHERE id = 910073").update();
        mvc.perform(get(execucao(910063)).session(login("empresa")))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("EM_EXECUCAO"))
                .andExpect(jsonPath("$.cicloExecucaoId").doesNotExist())
                .andExpect(jsonPath("$.acoesElegiveis").isEmpty())
                .andExpect(jsonPath("$.eventos[0].id").value(910074))
                .andExpect(jsonPath("$.eventos[0].horarioRegistro").doesNotExist());
    }

    @Test
    void autonomoSemRecursosNaoIniciaEDepoisDaDesignacaoPodeIniciar() throws Exception {
        var sessao = login("autonomo");
        var csrf = mvc.perform(get("/api/auth/csrf").session(sessao)).andExpect(status().isOk()).andReturn();
        var token = json.readTree(csrf.getResponse().getContentAsString());

        mvc.perform(post(execucao(910064) + "/inicio").session(sessao)
                        .header(token.get("headerName").asString(), token.get("token").asString())
                        .contentType("application/json")
                        .content("""
                                {"chaveOperacao":"00000000-0000-0000-0000-000000910064",
                                 "estadoEsperado":"AGUARDANDO_DESIGNACAO","revisaoDesignacao":0}
                                """))
                .andExpect(status().isForbidden());
        assertThat(db.sql("SELECT status FROM frete WHERE id=910064")
                .query(String.class).single()).isEqualTo("AGUARDANDO_DESIGNACAO");

        mvc.perform(post("/api/prestador/fretes/910064/designacao").session(sessao)
                        .header(token.get("headerName").asString(), token.get("token").asString())
                        .contentType("application/json")
                        .content("""
                                {"veiculoId":910023,"revisao":0}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("PRONTO_INICIO"));

        mvc.perform(post(execucao(910064) + "/inicio").session(sessao)
                        .header(token.get("headerName").asString(), token.get("token").asString())
                        .contentType("application/json")
                        .content("""
                                {"chaveOperacao":"00000000-0000-0000-0000-000000910065",
                                 "estadoEsperado":"PRONTO_INICIO","revisaoDesignacao":1}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estadoResultante").value("EM_EXECUCAO"));

        mvc.perform(get(execucao(910064)).session(sessao))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("EM_EXECUCAO"))
                .andExpect(jsonPath("$.recursos.placa").value("RF1A023"));
    }

    @Test
    void exigeInterrupcaoAntesDeSubstituirDuranteExecucao() throws Exception {
        assertThatThrownBy(() -> designacao.substituir(910063L, 910002L,
                new ComandoSubstituicao(910012L, 910022L,
                        "Troca preventiva", 1L, null, null)))
                .isInstanceOf(org.springframework.web.server.ResponseStatusException.class)
                .hasMessageContaining("não permite substituição");

        db.sql("""
                SELECT setval('historico_execucao_frete_id_seq', (SELECT max(id) FROM historico_execucao_frete))
                """).query(Long.class).single();

        var sessao = login("empresa");
        var csrf = mvc.perform(get("/api/auth/csrf").session(sessao)).andExpect(status().isOk()).andReturn();
        var token = json.readTree(csrf.getResponse().getContentAsString());
        mvc.perform(post(execucao(910063) + "/interrupcoes").session(sessao)
                        .header(token.get("headerName").asString(), token.get("token").asString())
                        .contentType("application/json")
                        .content("""
                                {"chaveOperacao":"00000000-0000-0000-0000-000000910066",
                                 "estadoEsperado":"EM_EXECUCAO","revisaoDesignacao":1,
                                 "cicloExecucaoId":910073,"justificativa":"Troca preventiva",
                                 "data":"2026-11-23","horario":"08:20"}
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estadoResultante").value("INTERROMPIDO"));

        var resultado = designacao.substituir(910063L, 910002L,
                new ComandoSubstituicao(910012L, 910022L,
                        "Troca preventiva", 1L, null, null));

        assertThat(resultado.status()).isEqualTo("INTERROMPIDO");
        assertThat(resultado.revisao()).isEqualTo(2L);
        assertThat(db.sql("""
                SELECT status='INTERROMPIDO' AND motorista_atual_id=910012
                       AND veiculo_atual_id=910022 AND revisao_designacao=2
                FROM frete WHERE id=910063
                """).query(Boolean.class).single()).isTrue();

        var atual = login("colega");
        var csrfAtual = mvc.perform(get("/api/auth/csrf").session(atual)).andExpect(status().isOk()).andReturn();
        var tokenAtual = json.readTree(csrfAtual.getResponse().getContentAsString());
        var consulta = mvc.perform(get(execucao(910063)).session(atual)).andExpect(status().isOk())
                .andExpect(jsonPath("$.interrupcaoId").isNumber())
                .andExpect(jsonPath("$.acoesElegiveis[1]").value("RETOMADA")).andReturn();
        long interrupcao = json.readTree(consulta.getResponse().getContentAsString()).get("interrupcaoId").asLong();
        mvc.perform(post(execucao(910063) + "/retomadas").session(atual)
                        .header(tokenAtual.get("headerName").asString(), tokenAtual.get("token").asString())
                        .contentType("application/json")
                        .content("""
                                {"chaveOperacao":"00000000-0000-0000-0000-000000910067",
                                 "estadoEsperado":"INTERROMPIDO","revisaoDesignacao":2,
                                 "interrupcaoId":%d,"justificativa":"Recursos substituídos",
                                 "data":"2026-11-23","horario":"08:30","confirmou":true}
                                """.formatted(interrupcao)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estadoResultante").value("EM_EXECUCAO"))
                .andExpect(jsonPath("$.autorId").value(910004));
        assertThat(db.sql("""
                SELECT usuario_autor_id FROM historico_execucao_frete WHERE id = :id
                """).param("id", interrupcao).query(Long.class).single()).isEqualTo(910002L);
        assertThat(db.sql("""
                SELECT motorista_atual_id=910012 AND veiculo_atual_id=910022 AND revisao_designacao=2
                FROM frete WHERE id=910063
                """).query(Boolean.class).single()).isTrue();
    }

    private MockHttpSession login(String conta) throws Exception {
        String email = conta + "910@example.test";
        db.sql("UPDATE usuario SET senha = :senha WHERE email = :email")
                .param("senha", passwords.encode("Teste_RF010#"))
                .param("email", email)
                .update();
        var csrf = mvc.perform(get("/api/auth/csrf")).andExpect(status().isOk()).andReturn();
        var token = json.readTree(csrf.getResponse().getContentAsString());
        var session = (MockHttpSession) csrf.getRequest().getSession(false);
        var autenticado = mvc.perform(post("/api/auth/login").session(session)
                        .header(token.get("headerName").asString(), token.get("token").asString())
                        .contentType("application/x-www-form-urlencoded")
                        .param("email", email).param("senha", "Teste_RF010#"))
                .andExpect(status().isNoContent()).andReturn();
        return (MockHttpSession) autenticado.getRequest().getSession(false);
    }
}
