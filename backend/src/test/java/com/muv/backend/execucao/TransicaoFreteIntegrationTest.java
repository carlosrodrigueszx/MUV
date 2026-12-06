package com.muv.backend.execucao;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest(properties = "muv.abuse.login-origin=500")
@AutoConfigureMockMvc
@ActiveProfiles("rf010-test")
@Sql(scripts = "/db/rf010-consulta.sql", executionPhase = Sql.ExecutionPhase.BEFORE_TEST_CLASS)
class TransicaoFreteIntegrationTest {
    private static final String SCHEMA = "rf010_interrupcao_" + UUID.randomUUID().toString().replace("-", "");
    private static final String ROTA = "/api/fretes/910063/execucao";
    private static final String PESSOAS = "/api/fretes/910061/execucao";
    private static final String INICIO = PESSOAS + "/inicio";
    private static final String CANCELAR = "/api/fretes/910061/cancelamento";
    private static final String COMANDO = ROTA + "/interrupcoes";
    private static final String RETOMADA = ROTA + "/retomadas";
    private static final String ENCERRAMENTO = ROTA + "/encerramento-sem-conclusao";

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
    @Autowired PlatformTransactionManager transacoes;

    @BeforeEach
    void restaurarFreteEmExecucao() {
        db.sql("DELETE FROM historico_execucao_frete WHERE solicitacao_alteracao_id IN "
                + "(SELECT id FROM solicitacao_alteracao_acordo WHERE id_frete IN (910061, 910063))").update();
        db.sql("DELETE FROM solicitacao_alteracao_acordo WHERE id_frete IN (910061, 910063)").update();
        db.sql("DELETE FROM rf010_recibo_ocorrencia WHERE frete_id = 910061").update();
        db.sql("DELETE FROM rf010_recibo_encerramento WHERE frete_id = 910061").update();
        db.sql("DELETE FROM rf010_recibo_retomada WHERE frete_id = 910061").update();
        db.sql("DELETE FROM rf010_recibo_interrupcao WHERE frete_id = 910061").update();
        db.sql("DELETE FROM rf010_recibo_inicio WHERE frete_id = 910061").update();
        db.sql("DELETE FROM notificacao WHERE frete_id = 910061").update();
        db.sql("DELETE FROM historico_execucao_frete WHERE frete_id = 910061").update();
        db.sql("""
                UPDATE frete SET status = 'PRONTO_INICIO', revisao_designacao = 1, motorista_atual_id = 910011,
                    veiculo_atual_id = 910021, condicoes_atuais = 'Pessoas', data_hora_conclusao = NULL,
                    responsavel_registro_conclusao_id = NULL WHERE id = 910061
                """).update();
        db.sql("DELETE FROM rf010_recibo_ocorrencia WHERE frete_id = 910063").update();
        db.sql("DELETE FROM rf010_recibo_encerramento WHERE frete_id = 910063").update();
        db.sql("DELETE FROM rf010_recibo_retomada WHERE frete_id = 910063").update();
        db.sql("DELETE FROM rf010_recibo_interrupcao WHERE frete_id = 910063").update();
        db.sql("DELETE FROM historico_execucao_frete WHERE frete_id = 910063 AND id > 910074").update();
        db.sql("DELETE FROM notificacao WHERE frete_id = 910063").update();
        db.sql("DELETE FROM notificacao WHERE frete_id = 910064").update();
        db.sql("ALTER SEQUENCE historico_execucao_frete_id_seq RESTART WITH 910075").update();
        db.sql("""
                UPDATE frete SET status = 'EM_EXECUCAO', motorista_atual_id = 910011, revisao_designacao = 1,
                    condicoes_atuais = 'Encomenda',
                    data_hora_conclusao = NULL, responsavel_registro_conclusao_id = NULL,
                    nome_destinatario = NULL, cpf_destinatario = NULL, identificacao_recebedor = NULL WHERE id = 910063
                """).update();
    }

    @Test
    void rf012ConcluiEncomendaSomenteComMotoristaAtualSemDuplicarEventoOuNotificacao() throws Exception {
        var motorista = entrar("atual");
        var prestador = entrar("empresa");
        mvc.perform(get(ROTA).session(motorista.session())).andExpect(status().isOk())
                .andExpect(jsonPath("$.modalidade").value("ENCOMENDA"))
                .andExpect(jsonPath("$.resumo.valor").doesNotHaveJsonPath());
        String rota = ROTA + "/conclusao";
        String comando = """
                {"revisaoDesignacao":1,"cicloExecucaoId":910073,"data":"2026-11-23","horario":"09:00",
                 "nomeRecebedor":"Pessoa de Teste","cpfRecebedor":"529.982.247-25",
                 "identificacaoRecebedor":"RG de teste","observacoes":"Entrega sem divergências."}
                """;
        enviarComando(rota, prestador, comando, 403);
        enviarComando(rota, motorista, "{\"revisaoDesignacao\":1,\"cicloExecucaoId\":910073}", 400);
        enviarComando(rota, motorista, comando.replace("910073", "910074"), 409);
        var cpfInvalido = enviarComando(rota, motorista, comando.replace("529.982.247-25", "111.111.111-11"), 400);
        assertThat(json.readTree(cpfInvalido.getResponse().getContentAsString()).get("detail").asText())
                .contains("CPF informado é inválido");
        enviarComando(rota, motorista, comando, 204);
        enviarComando(rota, motorista, comando, 204);
        enviarComando(rota, motorista, comando.replace("09:00", "09:01"), 409);
        assertThat(db.sql("SELECT status FROM frete WHERE id = 910063").query(String.class).single())
                .isEqualTo("CONCLUIDO");
        assertThat(db.sql("SELECT cpf_destinatario FROM frete WHERE id = 910063").query(String.class).single())
                .isEqualTo("52998224725");
        assertThat(db.sql("SELECT identificacao_recebedor FROM frete WHERE id = 910063").query(String.class).single())
                .isEqualTo("RG de teste");
        enviarComando(rota, motorista, comando.replace("sem divergências", "com divergências"), 409);
        assertThat(db.sql("SELECT count(*) FROM historico_execucao_frete WHERE frete_id = 910063 AND tipo_evento = 'CONCLUSAO'")
                .query(Long.class).single()).isEqualTo(1);
        assertThat(db.sql("SELECT count(*) FROM notificacao WHERE frete_id = 910063 AND usuario_destino_id = 910001 AND titulo = 'Frete concluído'")
                .query(Long.class).single()).isEqualTo(1);
        mvc.perform(get(ROTA).session(motorista.session())).andExpect(status().isOk())
                .andExpect(jsonPath("$.eventos[0].tipo").value("CONCLUSAO"))
                .andExpect(jsonPath("$.eventos[0].descricao").value("Entrega sem divergências."))
                .andExpect(jsonPath("$.resumo.cliente").isNotEmpty())
                .andExpect(jsonPath("$.acoesElegiveis").isEmpty());
        mvc.perform(get("/api/cliente/fretes/910063").session(entrar("cliente").session()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.frete.conclusao.nomeRecebedor").value("Pessoa de Teste"))
                .andExpect(jsonPath("$.frete.conclusao.cpfRecebedor").doesNotExist())
                .andExpect(jsonPath("$.frete.conclusao.identificacaoRecebedor").doesNotExist());
    }

    @Test
    void rf012ConcluiPessoasComHorarioAutomaticoAposInicio() throws Exception {
        var motorista = entrar("atual");
        var resultado = enviarComando(INICIO, motorista, dadosInicio(), 200);
        long ciclo = json.readTree(resultado.getResponse().getContentAsString()).get("eventoId").asLong();
        String comando = """
                {"revisaoDesignacao":1,"cicloExecucaoId":%d}
                """.formatted(ciclo);
        enviarComando(PESSOAS + "/conclusao", motorista, comando, 204);
        assertThat(db.sql("SELECT data_hora_conclusao FROM frete WHERE id = 910061")
                .query(LocalDateTime.class).single()).isNotNull();
    }

    @Test
    void rf012ConcluiPessoasComHorarioInformadoEObservacoes() throws Exception {
        var motorista = entrar("atual");
        var resultado = enviarComando(INICIO, motorista, dadosInicio(), 200);
        long ciclo = json.readTree(resultado.getResponse().getContentAsString()).get("eventoId").asLong();
        mvc.perform(get(PESSOAS).session(motorista.session())).andExpect(status().isOk())
                .andExpect(jsonPath("$.modalidade").value("PESSOA"))
                .andExpect(jsonPath("$.resumo.valor").doesNotHaveJsonPath());
        String comando = """
                {"revisaoDesignacao":1,"cicloExecucaoId":%d,"data":"2026-11-23","horario":"09:00",
                 "observacoes":"Grupo desembarcou no retorno."}
                """.formatted(ciclo);
        enviarComando(PESSOAS + "/conclusao", motorista, comando.replace("2026", "2099"), 400);
        enviarComando(PESSOAS + "/conclusao", motorista, comando, 204);
        enviarComando(PESSOAS + "/conclusao", motorista, comando, 204);
        assertThat(db.sql("SELECT data_hora_conclusao FROM frete WHERE id = 910061")
                .query(LocalDateTime.class).single()).isEqualTo(LocalDateTime.parse("2026-11-23T09:00"));
    }

    private String dadosInicio() {
        return """
                {"chaveOperacao":"%s","estadoEsperado":"PRONTO_INICIO","revisaoDesignacao":1}
                """.formatted(UUID.randomUUID());
    }

    @Test
    void inicioRevalidaSessaoRevisaoMotoristaERecursosAntesDaEscrita() throws Exception {
        var atual = entrar("atual");
        String comando = dadosInicio();
        mvc.perform(get(PESSOAS).session(atual.session())).andExpect(status().isOk())
                .andExpect(jsonPath("$.acoesElegiveis[0]").value("INICIO"));
        enviarComando(INICIO, csrf(null), comando, 401);
        mvc.perform(post(INICIO).session(atual.session()).contentType("application/json").content(comando))
                .andExpect(status().isForbidden());
        enviarComando(INICIO, entrar("empresa"), comando, 403);
        enviarComando(INICIO, entrar("colega"), comando, 403);
        db.sql("UPDATE frete SET motorista_atual_id = 910012, revisao_designacao = 2 WHERE id = 910061").update();
        enviarComando(INICIO, atual, comando, 403);
        enviarComando(INICIO, entrar("colega"), comando, 409);
        db.sql("UPDATE frete SET motorista_atual_id = 910011, revisao_designacao = 3 WHERE id = 910061").update();
        enviarComando(INICIO, atual, comando, 409);
        db.sql("UPDATE frete SET veiculo_atual_id = 910022 WHERE id = 910061").update();
        enviarComando(INICIO, atual, comando.replace(":1}", ":3}"), 409);
        conferirInicio("PRONTO_INICIO", 0, 0);
    }

    @Test
    void contaResponsavelIniciaComoMotoristaDesignadoEPermaneceAutora() throws Exception {
        var empresa = entrar("empresa");
        String inicio = dadosInicio();

        mvc.perform(get(PESSOAS).session(empresa.session())).andExpect(status().isOk())
                .andExpect(jsonPath("$.prestadorResponsavel").value(true))
                .andExpect(jsonPath("$.acoesElegiveis").isEmpty());
        enviarComando(INICIO, empresa, inicio, 403);
        conferirInicio("PRONTO_INICIO", 0, 0);
        assertThat(db.sql("SELECT count(*) FROM historico_execucao_frete WHERE frete_id = 910061")
                .query(Long.class).single()).isZero();
        assertThat(db.sql("SELECT count(*) FROM rf010_recibo_inicio WHERE frete_id = 910061")
                .query(Long.class).single()).isZero();

        // Reutiliza o motorista verificado e o veículo de pessoas da fixture.
        db.sql("UPDATE motorista SET usuario_id = 910002 WHERE id = 910011").update();
        try {
            mvc.perform(get(PESSOAS).session(empresa.session())).andExpect(status().isOk())
                    .andExpect(jsonPath("$.prestadorResponsavel").value(true))
                    .andExpect(jsonPath("$.acoesElegiveis[0]").value("INICIO"));
            long ciclo = confirmarComoEmpresa(INICIO, empresa, inicio, "INICIO", "EM_EXECUCAO");
            confirmarComoEmpresa(PESSOAS + "/ocorrencias", empresa,
                    dados(UUID.randomUUID(), ciclo).replace("justificativa", "descricao"),
                    "OCORRENCIA", "EM_EXECUCAO");
            long interrupcao = confirmarComoEmpresa(PESSOAS + "/interrupcoes", empresa,
                    dados(UUID.randomUUID(), ciclo), "INTERRUPCAO", "INTERROMPIDO");
            long novoCiclo = confirmarComoEmpresa(PESSOAS + "/retomadas", empresa,
                    dadosRetomada(UUID.randomUUID(), interrupcao, true), "RETOMADA", "EM_EXECUCAO");
            long novaInterrupcao = confirmarComoEmpresa(PESSOAS + "/interrupcoes", empresa,
                    dados(UUID.randomUUID(), novoCiclo), "INTERRUPCAO", "INTERROMPIDO");
            confirmarComoEmpresa(PESSOAS + "/encerramento-sem-conclusao", empresa,
                    dadosEncerramento(UUID.randomUUID(), novaInterrupcao, true, false),
                    "ENCERRAMENTO_SEM_CONCLUSAO", "ENCERRADO_SEM_CONCLUSAO");
            assertThat(db.sql("SELECT count(*) FROM historico_execucao_frete WHERE frete_id = 910061")
                    .query(Long.class).single()).isEqualTo(6);
        } finally {
            db.sql("UPDATE motorista SET usuario_id = 910003 WHERE id = 910011").update();
        }
    }

    private long confirmarComoEmpresa(String rota, Sessao sessao, String comando, String tipo, String estado)
            throws Exception {
        var resposta = enviarComando(rota, sessao, comando, 200).getResponse();
        var resultado = json.readTree(resposta.getContentAsString());
        long eventoId = resultado.get("eventoId").asLong();
        assertThat(resultado.get("autorId").asLong()).isEqualTo(910002L);
        assertThat(resultado.get("estadoResultante").asString()).isEqualTo(estado);
        assertThat(db.sql("SELECT status FROM frete WHERE id = 910061").query(String.class).single())
                .isEqualTo(estado);
        assertThat(db.sql("""
                SELECT usuario_autor_id FROM historico_execucao_frete
                WHERE frete_id = 910061 AND id = :evento AND tipo_evento = :tipo
                """).param("evento", eventoId).param("tipo", tipo).query(Long.class).single())
                .isEqualTo(910002L);
        return eventoId;
    }

    @Test
    void falhaNoReciboDeInicioMantemFretePronto() throws Exception {
        var motorista = entrar("atual");
        String comando = dadosInicio();
        db.sql("ALTER TABLE rf010_recibo_inicio ADD CONSTRAINT recusar_inicio CHECK (false)").update();
        try {
            assertThatThrownBy(() -> enviarComando(INICIO, motorista, comando, 200))
                    .hasRootCauseInstanceOf(org.postgresql.util.PSQLException.class)
                    .hasStackTraceContaining("recusar_inicio");
            conferirInicio("PRONTO_INICIO", 0, 0);
        } finally {
            db.sql("ALTER TABLE rf010_recibo_inicio DROP CONSTRAINT recusar_inicio").update();
        }
        enviarComando(INICIO, motorista, comando, 200);
        conferirInicio("EM_EXECUCAO", 1, 0);
    }

    @ParameterizedTest
    @ValueSource(booleans = {true, false})
    void ocorrenciaRegistraHorarioDoServidorNasDuasModalidades(boolean pessoas) throws Exception {
        var motorista = entrar("atual");
        long ciclo = 910073;
        if (pessoas) {
            var resposta = enviarComando(INICIO, motorista, dadosInicio(), 200);
            ciclo = json.readTree(resposta.getResponse().getContentAsString()).get("eventoId").asLong();
        }
        String rota = (pessoas ? PESSOAS : ROTA) + "/ocorrencias";
        String dados = dados(UUID.randomUUID()).replace("910073", Long.toString(ciclo)).replace("justificativa", "descricao");
        enviarComando(rota, motorista, dados.replace("Via bloqueada", "  "), 400);
        enviarComando(rota, motorista, dados.replace("\"2000-01-02\"", "null"), 400);
        enviarComando(rota, motorista, dados.replace("\"09:15\"", "null"), 400);
        enviarComando(rota, motorista, dados.replace("09:15", "25:15"), 400);
        mvc.perform(get(pessoas ? PESSOAS : ROTA).session(motorista.session())).andExpect(status().isOk());
        assertThat(db.sql("SELECT count(*) FROM rf010_recibo_ocorrencia WHERE ciclo_execucao_id = :id")
                .param("id", ciclo).query(Integer.class).single()).isZero();
        String semHorario = dados.replace(",\"data\":\"2000-01-02\",\"horario\":\"09:15\"", "");
        var resposta = enviarComando(rota, motorista, semHorario, 200);
        var evento = json.readTree(resposta.getResponse().getContentAsString());
        assertThat(evento.get("estadoAnterior").asString()).isEqualTo("EM_EXECUCAO");
        assertThat(evento.get("estadoResultante").asString()).isEqualTo("EM_EXECUCAO");
        assertThat(db.sql("SELECT count(*) FROM rf010_recibo_ocorrencia WHERE ciclo_execucao_id = :id")
                .param("id", ciclo).query(Integer.class).single()).isOne();
    }

    @Test
    void inicioRecuperaEventoEAbreCicloParaOcorrencia() throws Exception {
        var motorista = entrar("atual");
        String comando = dadosInicio();
        var original = enviarComando(INICIO, motorista, comando, 200).getResponse().getContentAsString();
        assertThat(enviarComando(INICIO, motorista, comando, 200).getResponse().getContentAsString()).isEqualTo(original);
        enviarComando(INICIO, motorista, dadosInicio(), 409);
        var resposta = json.readTree(original);
        assertThat(resposta.get("autorId").asLong()).isEqualTo(910003);
        mvc.perform(get(PESSOAS).session(motorista.session())).andExpect(status().isOk())
                .andExpect(jsonPath("$.cicloExecucaoId").value(resposta.get("eventoId").asLong()))
                .andExpect(jsonPath("$.acoesElegiveis[0]").value("OCORRENCIA"));
        conferirInicio("EM_EXECUCAO", 1, 0);
        db.sql("UPDATE frete SET motorista_atual_id = 910012 WHERE id = 910061").update();
        enviarComando(INICIO, motorista, comando, 403);
    }

    @ParameterizedTest
    @ValueSource(booleans = {true, false})
    void inicioECancelamentoDisputamOMesmoFrete(boolean iniciaPrimeiro) throws Exception {
        var motorista = entrar("atual");
        var cliente = entrar("cliente");
        String iniciar = dadosInicio();
        String cancelar = "{\"justificativa\":\"Mudança de planos\"}";
        try (var executor = Executors.newSingleThreadExecutor()) {
            var perdedora = new TransactionTemplate(transacoes).execute(ignorado -> {
                db.sql("SELECT id FROM frete WHERE id = 910061 FOR UPDATE").query(Long.class).single();
                var fila = executor.submit(() -> iniciaPrimeiro
                        ? enviarComando(CANCELAR, cliente, cancelar, 409)
                        : enviarComando(INICIO, motorista, iniciar, 409));
                aguardarDisputaNoPostgres();
                try {
                    if (iniciaPrimeiro) enviarComando(INICIO, motorista, iniciar, 200);
                    else enviarComando(CANCELAR, cliente, cancelar, 204);
                } catch (Exception erro) {
                    throw new AssertionError(erro);
                }
                return fila;
            });
            perdedora.get(10, TimeUnit.SECONDS);
        }
        conferirInicio(iniciaPrimeiro ? "EM_EXECUCAO" : "CANCELADO", iniciaPrimeiro ? 1 : 0, iniciaPrimeiro ? 0 : 1);
    }

    private void conferirInicio(String estado, int inicios, int cancelamentos) {
        assertThat(db.sql("SELECT status FROM frete WHERE id = 910061").query(String.class).single()).isEqualTo(estado);
        assertThat(db.sql("SELECT count(*) FROM historico_execucao_frete WHERE frete_id = 910061")
                .query(Integer.class).single()).isEqualTo(inicios + cancelamentos);
        assertThat(db.sql("""
                SELECT count(*) FROM rf010_recibo_inicio r JOIN historico_execucao_frete h ON h.id = r.evento_id
                WHERE r.frete_id = 910061 AND h.tipo_evento = 'INICIO' AND h.usuario_autor_id = 910003
                """).query(Integer.class).single()).isEqualTo(inicios);
        assertThat(db.sql("""
                SELECT count(*) FROM historico_execucao_frete
                WHERE frete_id = 910061 AND tipo_evento = 'CANCELAMENTO' AND usuario_autor_id = 910001
                """).query(Integer.class).single()).isEqualTo(cancelamentos);
        assertThat(db.sql("SELECT count(*) FROM notificacao WHERE frete_id = 910061")
                .query(Integer.class).single()).isEqualTo(inicios * 2 + cancelamentos);
    }

    @Test
    void localEHorarioCivilFicamNoAcompanhamentoAutorizado() throws Exception {
        var motorista = entrar("atual");
        var rota = ROTA + "/ocorrencias";
        var comando = dados(UUID.randomUUID()).replace("justificativa", "descricao")
                .replace("}", ", \"localOcorrencia\":\"Km 44\"}");
        var original = enviarComando(rota, motorista, comando, 200).getResponse().getContentAsString();
        // Simula um recibo gravado antes da atualização para validar sua leitura e seu replay.
        db.sql("UPDATE rf010_recibo_ocorrencia SET data_hora_informada = timestamp '2000-01-02 09:15' WHERE frete_id = 910063").update();
        enviarComando(rota, motorista, comando.replace("09:15", "09:16"), 409);
        assertThat(enviarComando(rota, motorista, comando, 200).getResponse().getContentAsString()).isEqualTo(original);
        assertThat(db.sql("""
                SELECT count(*) FROM notificacao WHERE frete_id = 910063 AND titulo = 'Ocorrência registrada'
                """).query(Long.class).single()).isEqualTo(2);
        enviarComando(rota, motorista, comando.replace("Km 44", "Km 45"), 409);
        mvc.perform(get(ROTA).session(motorista.session())).andExpect(status().isOk())
                .andExpect(jsonPath("$.eventos[0].localOcorrencia").value("Km 44"))
                .andExpect(jsonPath("$.eventos[0].horarioInformado").value("2000-01-02T09:15:00"))
                .andExpect(jsonPath("$.eventos[0].horarioRegistro").isNotEmpty());
        var historico = mvc.perform(get("/api/historico-fretes").param("perfil", "CLIENTE")
                        .session(entrar("cliente").session())).andExpect(status().isOk()).andReturn();
        assertThat(historico.getResponse().getContentAsString()).doesNotContain("Km 44");
        mvc.perform(get("/api/notificacoes").session(entrar("cliente").session()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.itens.length()").value(1))
                .andExpect(jsonPath("$.itens[0].titulo").value("Ocorrência registrada"));
        mvc.perform(get("/api/notificacoes").session(entrar("empresa").session()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.itens.length()").value(1));
        mvc.perform(get("/api/notificacoes").session(motorista.session()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.itens.length()").value(0));
        long avisoDoPrestador = db.sql("""
                SELECT id FROM notificacao
                WHERE frete_id = 910063 AND usuario_destino_id = 910002 AND titulo = 'Ocorrência registrada'
                """).query(Long.class).single();
        var csrf = csrf(motorista.session());
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .patch("/api/notificacoes/{id}/leitura", avisoDoPrestador).session(motorista.session())
                        .header(csrf.cabecalho(), csrf.token()))
                .andExpect(status().isNoContent());
        assertThat(db.sql("SELECT lida FROM notificacao WHERE id = :id").param("id", avisoDoPrestador)
                .query(Boolean.class).single()).isFalse();
    }

    @Test
    void notificacaoDoAutonomoFicaPrivadaEOMotoristaVinculadoNaoPodeMarcaLa() throws Exception {
        long id = db.sql("""
                INSERT INTO notificacao (titulo, mensagem, usuario_destino_id, frete_id, solicitacao_id)
                VALUES ('Frete iniciado', 'A execução do frete foi iniciada.', 910007, 910064, 910044)
                RETURNING id
                """).query(Long.class).single();
        mvc.perform(get("/api/notificacoes").session(entrar("autonomo").session()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.itens.length()").value(1))
                .andExpect(jsonPath("$.itens[0].freteId").value(910064))
                .andExpect(jsonPath("$.itens[0].acaoUrl").value("/prestador/historico?frete=910064"));

        var motorista = entrar("atual");
        var csrf = csrf(motorista.session());
        mvc.perform(get("/api/notificacoes").session(motorista.session()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.itens.length()").value(0));
        mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                        .patch("/api/notificacoes/{id}/leitura", id).session(motorista.session())
                        .header(csrf.cabecalho(), csrf.token()))
                .andExpect(status().isNoContent());
        assertThat(db.sql("SELECT lida FROM notificacao WHERE id = :id").param("id", id)
                .query(Boolean.class).single()).isFalse();
    }

    @Test
    void ocorrenciasComMesmoConteudoDistinguemReenvioDeNovaConfirmacao() throws Exception {
        var sessao = entrar("atual");
        String rota = ROTA + "/ocorrencias";
        String primeira = dados(UUID.randomUUID()).replace("justificativa", "descricao");
        var resposta = enviarComando(rota, sessao, primeira, 200).getResponse().getContentAsString();
        assertThat(enviarComando(rota, sessao, primeira, 200).getResponse().getContentAsString()).isEqualTo(resposta);
        enviarComando(rota, sessao, primeira.replace("Via bloqueada", "Outro registro"), 409);
        String nova = dados(UUID.randomUUID()).replace("justificativa", "descricao");
        var segunda = enviarComando(rota, sessao, nova, 200).getResponse().getContentAsString();
        assertThat(json.readTree(segunda).get("eventoId")).isNotEqualTo(json.readTree(resposta).get("eventoId"));
        assertThat(db.sql("""
                SELECT count(*) FROM rf010_recibo_ocorrencia r
                JOIN historico_execucao_frete h ON h.id = r.evento_id
                WHERE r.frete_id = 910063 AND h.tipo_evento = 'OCORRENCIA' AND h.descricao = 'Via bloqueada'
                """).query(Integer.class).single()).isEqualTo(2);
        mvc.perform(get(ROTA).session(sessao.session())).andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("EM_EXECUCAO"))
                .andExpect(jsonPath("$.eventos[0].descricao").value("Via bloqueada"));
    }

    @Test
    void motoristaConfirmaERecuperaARespostaDepoisDoCommit() throws Exception {
        Sessao sessao = entrar("atual");
        String comando = dados(UUID.randomUUID());
        var primeira = enviar(sessao, comando, 200);
        var horarioOriginal = db.sql("SELECT data_hora FROM historico_execucao_frete WHERE id = 910075")
                .query(LocalDateTime.class).single();
        var repetida = enviar(sessao, comando, 200);
        assertThat(db.sql("SELECT data_hora FROM historico_execucao_frete WHERE id = 910075")
                .query(LocalDateTime.class).single()).isEqualTo(horarioOriginal);
        assertThat(repetida.getResponse().getContentAsString())
                .isEqualTo(primeira.getResponse().getContentAsString());
        var resultado = json.readTree(repetida.getResponse().getContentAsString());
        assertThat(resultado.get("eventoId").asLong()).isEqualTo(910075L);
        assertThat(resultado.get("autorId").asLong()).isEqualTo(910003L);
        assertThat(resultado.get("estadoAnterior").asString()).isEqualTo("EM_EXECUCAO");
        assertThat(resultado.get("estadoResultante").asString()).isEqualTo("INTERROMPIDO");
        conferirBanco("INTERROMPIDO", 1);
        assertThat(db.sql("""
                SELECT data_hora_informada IS NULL FROM rf010_recibo_interrupcao WHERE evento_id = 910075
                """).query(Boolean.class).single()).isTrue();
        assertThat(db.sql("""
                SELECT data_hora BETWEEN timezone('UTC', clock_timestamp()) - interval '1 minute'
                                     AND timezone('UTC', clock_timestamp())
                FROM historico_execucao_frete WHERE id = 910075
                """).query(Boolean.class).single()).isTrue();
        mvc.perform(get(ROTA).session(sessao.session())).andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("INTERROMPIDO"))
                .andExpect(jsonPath("$.interrupcaoId").value(910075))
                .andExpect(jsonPath("$.eventos[0].justificativa").value("Via bloqueada"))
                .andExpect(jsonPath("$.eventos[0].autor").value("Motorista Atual"));
    }

    @Test
    void prestadorPodeConfirmarEChaveUsadaOuNovaTentativaGeramConflito() throws Exception {
        Sessao prestador = entrar("empresa");
        String comando = dados(UUID.randomUUID());
        var resposta = enviar(prestador, comando, 200);
        assertThat(json.readTree(resposta.getResponse().getContentAsString()).get("autorId").asLong())
                .isEqualTo(910002);
        enviar(prestador, comando.replace("Via bloqueada", "Outra justificativa"), 409);
        enviar(entrar("atual"), comando, 409);
        enviar(prestador, dados(UUID.randomUUID()), 409);
        conferirBanco("INTERROMPIDO", 1);
        assertThat(db.sql("""
                SELECT motorista_atual_id = 910011 AND veiculo_atual_id = 910022 AND revisao_designacao = 1
                FROM frete WHERE id = 910063
                """).query(Boolean.class).single()).isTrue();
    }

    @Test
    void duasConfirmacoesConcorrentesComChavesDistintasTemUmVencedor() throws Exception {
        concorrer(false);
    }

    @Test
    void confirmacaoConcorrenteComMesmaChaveRecuperaMesmoResultado() throws Exception {
        concorrer(true);
    }

    private void concorrer(boolean mesmaChave) throws Exception {
        Sessao atual = entrar("atual");
        Sessao outraSessao = entrar(mesmaChave ? "atual" : "empresa");
        String primeiro = dados(UUID.randomUUID());
        String segundo = mesmaChave ? primeiro : dados(UUID.randomUUID());
        var prontos = new CountDownLatch(2);
        var largada = new CountDownLatch(1);
        try (var pool = Executors.newFixedThreadPool(2)) {
            var a = pool.submit(() -> enviarConcorrente(atual, primeiro, prontos, largada));
            var b = pool.submit(() -> enviarConcorrente(outraSessao, segundo, prontos, largada));
            assertThat(prontos.await(5, TimeUnit.SECONDS)).isTrue();
            largada.countDown();
            var respostaA = a.get(10, TimeUnit.SECONDS).getResponse();
            var respostaB = b.get(10, TimeUnit.SECONDS).getResponse();
            if (mesmaChave) {
                assertThat(respostaA.getStatus()).isEqualTo(200);
                assertThat(respostaB.getStatus()).isEqualTo(200);
                assertThat(respostaB.getContentAsString()).isEqualTo(respostaA.getContentAsString());
            } else {
                assertThat(new Integer[]{respostaA.getStatus(), respostaB.getStatus()})
                        .containsExactlyInAnyOrder(200, 409);
            }
        }
        conferirBanco("INTERROMPIDO", 1);
    }

    @Test
    void rejeitaColegaERevalidaAutorizacaoAposSubstituicaoAteNoReenvio() throws Exception {
        Sessao original = entrar("atual");
        String comando = dados(UUID.randomUUID());
        enviar(entrar("colega"), comando.replace("}", ", \"autorId\": 910003}"), 403);
        conferirBanco("EM_EXECUCAO", 0);
        enviar(original, comando, 200);
        db.sql("UPDATE frete SET motorista_atual_id = 910012, revisao_designacao = 2 WHERE id = 910063").update();
        enviar(original, comando, 403);
        enviar(original, dados(UUID.randomUUID()), 403);
        conferirBanco("INTERROMPIDO", 1);
    }

    @Test
    void formularioDeCicloAnteriorFalhaMasReenvioOriginalContinuaValidoAposRetomada() throws Exception {
        Sessao atual = entrar("atual");
        String original = dados(UUID.randomUUID());
        var resposta = enviar(atual, original, 200);
        retomar(atual, dadosRetomada(UUID.randomUUID(), 910075, true), 200);
        enviar(atual, dados(UUID.randomUUID()), 409);
        assertThat(enviar(atual, original, 200).getResponse().getContentAsString())
                .isEqualTo(resposta.getResponse().getContentAsString());
        conferirBanco("EM_EXECUCAO", 1);
    }

    @Test
    void falhaDoReciboReverteEstadoEEventoEPermiteReenvio() throws Exception {
        Sessao atual = entrar("atual");
        String comando = dados(UUID.randomUUID());
        db.sql("ALTER TABLE rf010_recibo_interrupcao ADD CONSTRAINT recusar_teste CHECK (false)").update();
        try {
            assertThatThrownBy(() -> enviar(atual, comando, 200))
                    .hasRootCauseInstanceOf(org.postgresql.util.PSQLException.class)
                    .hasCauseInstanceOf(DataIntegrityViolationException.class)
                    .hasStackTraceContaining("recusar_teste");
            conferirBanco("EM_EXECUCAO", 0);
        } finally {
            db.sql("ALTER TABLE rf010_recibo_interrupcao DROP CONSTRAINT recusar_teste").update();
        }
        enviar(atual, comando, 200);
        conferirBanco("INTERROMPIDO", 1);
    }

    @Test
    void exigeSessaoCsrfEJustificativa() throws Exception {
        String comando = dados(UUID.randomUUID());
        Sessao anonima = csrf(null);
        enviar(anonima, comando, 401);
        Sessao sessao = entrar("atual");
        mvc.perform(post(COMANDO).session(sessao.session()).contentType("application/json").content(comando))
                .andExpect(status().isForbidden());
        enviar(new Sessao(sessao.session(), sessao.cabecalho(), "csrf-invalido"), comando, 403);
        enviar(sessao, comando.replace("Via bloqueada", "\u00a0\u2003"), 400);
        enviar(sessao, comando.replace("09:15", "25:48"), 400);
        conferirBanco("EM_EXECUCAO", 0);
    }

    @Test
    void retomadaPeloPrestadorGravaVinculoEReenvioRetornaMesmoEvento() throws Exception {
        var motorista = entrar("atual");
        var prestador = entrar("empresa");
        enviar(motorista, dados(UUID.randomUUID()), 200);
        String comando = dadosRetomada(UUID.randomUUID(), 910075, true);
        var primeira = retomar(prestador, comando, 200);
        var reenvio = retomar(prestador, comando, 200);
        assertThat(reenvio.getResponse().getContentAsString()).isEqualTo(primeira.getResponse().getContentAsString());
        var resultado = json.readTree(reenvio.getResponse().getContentAsString());
        assertThat(resultado.get("eventoId").asLong()).isEqualTo(910076);
        assertThat(resultado.get("autorId").asLong()).isEqualTo(910002);
        assertThat(resultado.get("estadoResultante").asString()).isEqualTo("EM_EXECUCAO");
        assertThat(db.sql("""
                SELECT r.interrupcao_id = i.id AND i.tipo_evento = 'INTERRUPCAO'
                    AND i.justificativa = 'Via bloqueada' AND i.usuario_autor_id = 910003
                    AND e.usuario_autor_id = 910002 AND e.tipo_evento = 'RETOMADA'
                    AND e.justificativa = 'Via liberada'
                    AND e.data_hora >= i.data_hora
                    AND r.data_hora_informada IS NULL
                FROM rf010_recibo_retomada r
                JOIN historico_execucao_frete i ON i.id = r.interrupcao_id AND i.frete_id = r.frete_id
                JOIN historico_execucao_frete e ON e.id = r.evento_id AND e.frete_id = r.frete_id
                WHERE r.frete_id = 910063
                """).query(Boolean.class).single()).isTrue();
        retomar(prestador, comando.replace("Via liberada", "Outro motivo"), 409);
        retomar(motorista, comando, 409);
        retomar(prestador, dadosRetomada(UUID.randomUUID(), 910075, true), 409);
        mvc.perform(get(ROTA).session(motorista.session())).andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("EM_EXECUCAO"))
                .andExpect(jsonPath("$.cicloExecucaoId").value(910076))
                .andExpect(jsonPath("$.eventos[1].horarioRegistro").isString());
        conferirBanco("EM_EXECUCAO", 1);
        conferirRetomadas(1);
    }

    @Test
    void validaConfirmacaoReferenciaRecursosEAutorizacaoNoMomentoDaRetomada() throws Exception {
        Sessao atual = entrar("atual");
        Sessao colega = entrar("colega");
        UUID chaveInterrupcao = UUID.randomUUID();
        enviar(atual, dados(chaveInterrupcao), 200);
        String valido = dadosRetomada(UUID.randomUUID(), 910075, true);
        retomar(entrar("externo"), valido, 403);
        retomar(colega, valido, 403);
        retomar(atual, dadosRetomada(chaveInterrupcao, 910075, true), 409);
        retomar(atual, dadosRetomada(UUID.randomUUID(), 910072, true), 409);
        retomar(atual, valido.replace("true", "false"), 400);
        retomar(atual, valido.replace("Via liberada", " "), 400);
        retomar(atual, valido.replace("09:45", "29:45"), 400);
        retomar(atual, valido.replace("2000-01-02", "2000-02-31"), 400);
        mvc.perform(post(RETOMADA).session(atual.session()).contentType("application/json").content(valido))
                .andExpect(status().isForbidden());
        db.sql("UPDATE veiculo SET ativo = false WHERE id = 910022").update();
        retomar(atual, valido, 409);
        conferirBanco("INTERROMPIDO", 1);
        conferirRetomadas(0);
        db.sql("UPDATE veiculo SET ativo = true WHERE id = 910022").update();
        db.sql("UPDATE frete SET motorista_atual_id = 910012, revisao_designacao = 2 WHERE id = 910063").update();
        retomar(atual, valido, 403);
        retomar(colega, valido, 409);
        retomar(colega, valido.replace("\"revisaoDesignacao\":1", "\"revisaoDesignacao\":2"), 200);
        conferirBanco("EM_EXECUCAO", 1);
        conferirRetomadas(1);
    }

    @Test
    void falhaNoReciboDeRetomadaMantemAInterrupcaoEPermiteReenvio() throws Exception {
        Sessao motorista = entrar("atual");
        enviar(motorista, dados(UUID.randomUUID()), 200);
        String comando = dadosRetomada(UUID.randomUUID(), 910075, true);
        db.sql("ALTER TABLE rf010_recibo_retomada ADD CONSTRAINT recusar_retomada_teste CHECK (false)").update();
        try {
            assertThatThrownBy(() -> retomar(motorista, comando, 200))
                    .hasCauseInstanceOf(DataIntegrityViolationException.class)
                    .hasStackTraceContaining("recusar_retomada_teste");
            conferirBanco("INTERROMPIDO", 1);
            conferirRetomadas(0);
        } finally {
            db.sql("ALTER TABLE rf010_recibo_retomada DROP CONSTRAINT recusar_retomada_teste").update();
        }
        retomar(motorista, comando, 200);
        conferirBanco("EM_EXECUCAO", 1);
        conferirRetomadas(1);
    }

    @ParameterizedTest
    @ValueSource(strings = {"empresa", "atual"})
    void encerraSemCancelarNemConcluirEReenvioConservaEvento(String perfil) throws Exception {
        Sessao motorista = entrar("atual");
        enviar(motorista, dados(UUID.randomUUID()), 200);
        Sessao autor = perfil.equals("atual") ? motorista : entrar(perfil);
        String dados = dadosEncerramento(UUID.randomUUID(), 910075, true, true);
        var original = enviarComando(ENCERRAMENTO, autor, dados, 200).getResponse().getContentAsString();
        var repeticao = enviarComando(ENCERRAMENTO, autor, dados, 200).getResponse().getContentAsString();
        assertThat(repeticao).isEqualTo(original);
        long autorId = perfil.equals("atual") ? 910003 : 910002;
        assertThat(json.readTree(repeticao).get("autorId").asLong()).isEqualTo(autorId);
        assertThat(json.readTree(repeticao).get("eventoId").asLong()).isEqualTo(910076);
        assertThat(json.readTree(repeticao).get("estadoResultante").asString())
                .isEqualTo("ENCERRADO_SEM_CONCLUSAO");
        enviarComando(ENCERRAMENTO, autor, dados.replace("No veículo", "No depósito"), 409);
        conferirBanco("ENCERRADO_SEM_CONCLUSAO", 1);
        conferirEncerramentos(1);
        assertThat(db.sql("""
                SELECT r.interrupcao_id = 910075 AND r.evento_id = 910076
                    AND i.tipo_evento = 'INTERRUPCAO' AND i.justificativa = 'Via bloqueada'
                    AND e.usuario_autor_id = :autor AND e.tipo_evento = 'ENCERRAMENTO_SEM_CONCLUSAO'
                    AND e.justificativa = 'Impossível prosseguir' AND e.descricao IS NULL
                    AND r.situacao_encomenda = 'No veículo'
                    AND r.data_hora_informada IS NULL
                    AND e.data_hora >= i.data_hora
                FROM rf010_recibo_encerramento r
                JOIN historico_execucao_frete i ON i.id = r.interrupcao_id AND i.frete_id = r.frete_id
                JOIN historico_execucao_frete e ON e.id = r.evento_id AND e.frete_id = r.frete_id
                WHERE r.frete_id = 910063
                """).param("autor", autorId).query(Boolean.class).single()).isTrue();
        assertThat(db.sql("""
                SELECT data_hora_conclusao IS NULL AND responsavel_registro_conclusao_id IS NULL
                      AND nome_destinatario IS NULL AND cpf_destinatario IS NULL
                      AND valor_atual = 100 AND condicoes_atuais = 'Encomenda'
                FROM frete WHERE id = 910063
                """).query(Boolean.class).single()).isTrue();
        assertThat(db.sql("""
                SELECT count(*) FROM historico_execucao_frete WHERE frete_id = 910063
                    AND tipo_evento IN ('CONCLUSAO', 'CANCELAMENTO')
                """).query(Long.class).single()).isZero();
        var consulta = mvc.perform(get(ROTA).session(autor.session())).andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("ENCERRADO_SEM_CONCLUSAO"))
                .andExpect(jsonPath("$.eventos[0].tipo").value("ENCERRAMENTO_SEM_CONCLUSAO"))
                .andExpect(jsonPath("$.acoesElegiveis").isEmpty()).andReturn();
        assertThat(consulta.getResponse().getContentAsString()).contains("No veículo");
        var historico = mvc.perform(get("/api/historico-fretes").session(entrar("cliente").session())
                        .param("perfil", "CLIENTE"))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsString();
        assertThat(historico).contains("Encerrado sem conclusão", "Impossível prosseguir")
                .doesNotContain("No veículo", "Por Motorista Atual. No veículo");
    }

    @Test
    void exigeInterrupcaoConfirmacaoEAutorizacaoParaEncerrar() throws Exception {
        Sessao motorista = entrar("atual");
        String dados = dadosEncerramento(UUID.randomUUID(), 910075, true, false);
        enviarComando(ENCERRAMENTO, motorista, dados, 409);
        enviar(motorista, dados(UUID.randomUUID()), 200);
        enviarComando(ENCERRAMENTO, entrar("colega"), dados, 403);
        enviarComando(ENCERRAMENTO, csrf(null), dados, 401);
        mvc.perform(post(ENCERRAMENTO).session(motorista.session()).contentType("application/json").content(dados))
                .andExpect(status().isForbidden());
        enviarComando(ENCERRAMENTO, motorista, dados.replace("true", "false"), 400);
        enviarComando(ENCERRAMENTO, motorista, dados.replace("09:55", "28:00"), 400);
        enviarComando(ENCERRAMENTO, motorista, dados.replace("Impossível prosseguir", " "), 400);
        enviarComando(ENCERRAMENTO, motorista, dados.replace("910075", "910072"), 409);
        conferirBanco("INTERROMPIDO", 1);
        conferirEncerramentos(0);
    }

    @ParameterizedTest
    @ValueSource(booleans = {true, false})
    void retomadaEEncerramentoConcorrentesGravamSomenteOVencedor(boolean encerraPrimeiro) throws Exception {
        Sessao motorista = entrar("atual");
        Sessao prestador = entrar("empresa");
        enviar(motorista, dados(UUID.randomUUID()), 200);
        String retomar = dadosRetomada(UUID.randomUUID(), 910075, true);
        String encerrar = dadosEncerramento(UUID.randomUUID(), 910075, true, false);
        try (var executor = Executors.newSingleThreadExecutor()) {
            var perdedora = new TransactionTemplate(transacoes).execute(ignorado -> {
                db.sql("SELECT id FROM frete WHERE id = 910063 FOR UPDATE").query(Long.class).single();
                var fila = executor.submit(() -> enviarComando(encerraPrimeiro ? RETOMADA : ENCERRAMENTO,
                        prestador, encerraPrimeiro ? retomar : encerrar, 409));
                aguardarDisputaNoPostgres();
                try {
                    enviarComando(encerraPrimeiro ? ENCERRAMENTO : RETOMADA,
                            motorista, encerraPrimeiro ? encerrar : retomar, 200);
                } catch (Exception erro) {
                    throw new AssertionError(erro);
                }
                return fila;
            });
            assertThat(perdedora.get(10, TimeUnit.SECONDS).getResponse().getStatus()).isEqualTo(409);
        }
        conferirBanco(encerraPrimeiro ? "ENCERRADO_SEM_CONCLUSAO" : "EM_EXECUCAO", 1);
        conferirEncerramentos(encerraPrimeiro ? 1 : 0);
        conferirRetomadas(encerraPrimeiro ? 0 : 1);
    }

    @Test
    void sessaoCsrfEAutorDoContrato() throws Exception {
        var anonima = csrf(null);
        for (String rota : java.util.List.of(INICIO, ROTA + "/ocorrencias", COMANDO, RETOMADA, ENCERRAMENTO)) {
            enviarComando(rota, anonima, "{}", 401);
            mvc.perform(post(rota).contentType("application/json").content("{}")).andExpect(status().isForbidden());
            enviarComando(rota, new Sessao(anonima.session(), anonima.cabecalho(), "invalido"), "{}", 403);
        }
        var motorista = entrar("atual");
        var dados = dados(UUID.randomUUID()).replace("}", ", \"autorId\":910002, \"papel\":\"PRESTADOR\"}");
        var resposta = enviar(motorista, dados, 200);
        var evento = json.readTree(resposta.getResponse().getContentAsString());
        assertThat(evento.get("autorId").asLong()).isEqualTo(910003);
        assertThat(db.sql("SELECT usuario_autor_id FROM historico_execucao_frete WHERE id = :id")
                .param("id", evento.get("eventoId").asLong()).query(Long.class).single()).isEqualTo(910003);
    }

    private record ComandoTeste(String rota, String corpo) {}

    private java.util.List<ComandoTeste> comandosDoCiclo() {
        return java.util.List.of(
                new ComandoTeste(ROTA + "/inicio", dadosInicio()),
                new ComandoTeste(ROTA + "/ocorrencias", dados(UUID.randomUUID()).replace("justificativa", "descricao")),
                new ComandoTeste(COMANDO, dados(UUID.randomUUID())),
                new ComandoTeste(RETOMADA, dadosRetomada(UUID.randomUUID(), 910075, true)),
                new ComandoTeste(ENCERRAMENTO, dadosEncerramento(UUID.randomUUID(), 910075, true, false)));
    }

    private void conferirSemEscrita(String estado, long eventos, long notificacoes) {
        assertThat(db.sql("SELECT status FROM frete WHERE id = 910063").query(String.class).single()).isEqualTo(estado);
        assertThat(db.sql("SELECT count(*) FROM historico_execucao_frete WHERE frete_id = 910063")
                .query(Long.class).single()).isEqualTo(eventos);
        assertThat(db.sql("SELECT count(*) FROM notificacao WHERE frete_id = 910063")
                .query(Long.class).single()).isEqualTo(notificacoes);
    }

    @Test
    void contasSemDesignacaoOuContratoNaoConfirmamMesmoComCsrfValido() throws Exception {
        for (String perfil : java.util.List.of("cliente", "colega", "outra", "externo", "autonomo")) {
            var sessao = entrar(perfil);
            for (var comando : comandosDoCiclo()) {
                enviarComando(comando.rota(), sessao, comando.corpo(), 403);
            }
        }
        conferirSemEscrita("EM_EXECUCAO", 2, 0);
    }

    @Test
    void encerramentoEmExecucaoOrientaInterromperSemGravar() throws Exception {
        var motorista = entrar("atual");
        String antes = snapshotFreteInterrompido();
        var resposta = enviarComando(ENCERRAMENTO, motorista,
                dadosEncerramento(UUID.randomUUID(), 910073, true, false), 409);
        assertThat(json.readTree(resposta.getResponse().getContentAsString()).get("detail").asString())
                .isEqualTo("Para encerrar o frete sem conclusão, registre primeiro uma interrupção da execução.");
        assertThat(snapshotFreteInterrompido()).isEqualTo(antes);
        conferirSemEscrita("EM_EXECUCAO", 2, 0);
        assertThat(db.sql("SELECT count(*) FROM rf010_recibo_encerramento WHERE frete_id = 910063")
                .query(Long.class).single()).isZero();
    }

    @Test
    void cadaRecusaPreservaEstadoEventosEAvisos() throws Exception {
        var motorista = entrar("atual");
        for (String estado : java.util.List.of("CANCELADO", "CONCLUIDO", "ENCERRADO_SEM_CONCLUSAO", "AGUARDANDO_DESIGNACAO")) {
            db.sql("""
                    UPDATE frete SET status = :estado, data_hora_conclusao = CURRENT_TIMESTAMP,
                    responsavel_registro_conclusao_id = 910002 WHERE id = 910063
                    """).param("estado", estado).update();
            for (var cmd : comandosDoCiclo()) {
                enviarComando(cmd.rota(), motorista, cmd.corpo(), 409);
                conferirSemEscrita(estado, 2, 0);
            }
        }
        db.sql("UPDATE frete SET status = 'EM_EXECUCAO', data_hora_conclusao = NULL, responsavel_registro_conclusao_id = NULL WHERE id = 910063").update();
        for (var cmd : comandosDoCiclo()) {
            if (!cmd.rota().equals(RETOMADA) && !cmd.rota().equals(ENCERRAMENTO)) continue;
            enviarComando(cmd.rota(), motorista, cmd.corpo(), 409);
            conferirSemEscrita("EM_EXECUCAO", 2, 0);
        }
        enviar(motorista, dados(UUID.randomUUID()), 200);
        for (var cmd : comandosDoCiclo()) {
            if (!cmd.rota().equals(RETOMADA) && !cmd.rota().equals(ENCERRAMENTO)) continue;
            for (String invalido : java.util.List.of(cmd.corpo().replace("true", "null"),
                    cmd.corpo().replace("Via liberada", " ").replace("Impossível prosseguir", " "))) {
                enviarComando(cmd.rota(), motorista, invalido, 400);
                conferirSemEscrita("INTERROMPIDO", 3, 2);
            }
        }
    }

    @ParameterizedTest
    @ValueSource(booleans = {true, false})
    void falhaNoReciboReverteOcorrenciaOuEncerramento(boolean encerrar) throws Exception {
        var motorista = entrar("atual");
        if (encerrar) enviar(motorista, dados(UUID.randomUUID()), 200);
        String tabela = encerrar ? "rf010_recibo_encerramento" : "rf010_recibo_ocorrencia";
        String rota = encerrar ? ENCERRAMENTO : ROTA + "/ocorrencias";
        String comando = encerrar ? dadosEncerramento(UUID.randomUUID(), 910075, true, false)
                : dados(UUID.randomUUID()).replace("justificativa", "descricao");
        db.sql("ALTER TABLE " + tabela + " ADD CONSTRAINT recusar_gravacao CHECK (false)").update();
        try {
            assertThatThrownBy(() -> enviarComando(rota, motorista, comando, 200))
                    .hasRootCauseInstanceOf(org.postgresql.util.PSQLException.class).hasStackTraceContaining("recusar_gravacao");
            conferirSemEscrita(encerrar ? "INTERROMPIDO" : "EM_EXECUCAO", encerrar ? 3 : 2,
                    encerrar ? 2 : 0);
        } finally {
            db.sql("ALTER TABLE " + tabela + " DROP CONSTRAINT recusar_gravacao").update();
        }
        var sucesso = enviarComando(rota, motorista, comando, 200).getResponse().getContentAsString();
        assertThat(enviarComando(rota, motorista, comando, 200).getResponse().getContentAsString()).isEqualTo(sucesso);
    }

    @Test
    void formulariosDeDuasInterrupcoesComMesmaDesignacao() throws Exception {
        var motorista = entrar("atual");
        var antigos = comandosDoCiclo();
        enviar(motorista, dados(UUID.randomUUID()), 200);
        retomar(motorista, dadosRetomada(UUID.randomUUID(), 910075, true), 200);
        for (var cmd : antigos) {
            if (cmd.rota().equals(COMANDO) || cmd.rota().endsWith("/ocorrencias")) {
                enviarComando(cmd.rota(), motorista, cmd.corpo(), 409);
                conferirSemEscrita("EM_EXECUCAO", 4, 4);
            }
        }
        enviar(motorista, dados(UUID.randomUUID()).replace("910073", "910076"), 200);
        for (var cmd : antigos) {
            if (cmd.rota().equals(RETOMADA) || cmd.rota().equals(ENCERRAMENTO)) {
                enviarComando(cmd.rota(), motorista, cmd.corpo(), 409);
                conferirSemEscrita("INTERROMPIDO", 5, 6);
            }
        }
    }

    @ParameterizedTest
    @ValueSource(booleans = {true, false})
    void ocorrenciasIndependentesPreservamInterrupcaoEReciboAposDesfecho(boolean encerrar) throws Exception {
        var motorista = entrar("atual");
        var empresa = entrar("empresa");
        String ocorrencias = ROTA + "/ocorrencias";
        enviar(motorista, dados(UUID.randomUUID()), 200);
        String freteAntes = snapshotFreteInterrompido();
        String primeira = ocorrenciaInterrompida(910075);
        var resposta = enviarComando(ocorrencias, motorista, primeira, 200).getResponse().getContentAsString();
        assertThat(json.readTree(resposta).get("autorId").asLong()).isEqualTo(910003);
        assertThat(json.readTree(resposta).get("estadoResultante").asString()).isEqualTo("INTERROMPIDO");
        var segunda = enviarComando(ocorrencias, empresa, ocorrenciaInterrompida(910075), 200);
        assertThat(json.readTree(segunda.getResponse().getContentAsString()).get("autorId").asLong()).isEqualTo(910002);
        conferirSemEscrita("INTERROMPIDO", 5, 6);
        assertThat(db.sql("""
                SELECT interrupcao_id FROM rf010_recibo_ocorrencia WHERE frete_id = 910063 ORDER BY evento_id
                """).query(Long.class).list()).containsExactly(910075L, 910075L);
        assertThat(snapshotFreteInterrompido()).isEqualTo(freteAntes);
        assertThatThrownBy(() -> db.sql("""
                UPDATE rf010_recibo_ocorrencia SET interrupcao_id = 910072 WHERE evento_id = 910076
                """).update()).isInstanceOf(DataIntegrityViolationException.class)
                .hasStackTraceContaining("Referência incompatível");
        assertThatThrownBy(() -> db.sql("""
                UPDATE rf010_recibo_ocorrencia SET interrupcao_id = 910073 WHERE evento_id = 910076
                """).update()).isInstanceOf(DataIntegrityViolationException.class)
                .hasStackTraceContaining("Referência incompatível");
        assertThatThrownBy(() -> db.sql("""
                UPDATE rf010_recibo_ocorrencia SET ciclo_execucao_id = 910073 WHERE evento_id = 910076
                """).update()).isInstanceOf(DataIntegrityViolationException.class)
                .hasStackTraceContaining("rf010_recibo_ocorrencia_contexto_check");
        enviarComando(encerrar ? ENCERRAMENTO : RETOMADA, empresa, encerrar
                ? dadosEncerramento(UUID.randomUUID(), 910075, true, false)
                : dadosRetomada(UUID.randomUUID(), 910075, true), 200);
        assertThat(enviarComando(ocorrencias, motorista, primeira, 200).getResponse().getContentAsString())
                .isEqualTo(resposta);
        enviarComando(ocorrencias, motorista, primeira.replace("Relato", "Outro relato"), 409);
        enviarComando(ocorrencias, motorista, ocorrenciaInterrompida(910075), 409);
        conferirSemEscrita(encerrar ? "ENCERRADO_SEM_CONCLUSAO" : "EM_EXECUCAO", 6, 8);
    }

    @Test
    void recusaOcorrenciaEmContextoDeInterrupcaoInvalido() throws Exception {
        var motorista = entrar("atual");
        var empresa = entrar("empresa");
        String ocorrencias = ROTA + "/ocorrencias";
        // O estado indica interrupção, mas o legado não tem evento de abertura verificável.
        db.sql("UPDATE frete SET status = 'INTERROMPIDO' WHERE id = 910063").update();
        mvc.perform(get(ROTA).session(motorista.session())).andExpect(status().isOk())
                .andExpect(jsonPath("$.interrupcaoId").doesNotExist())
                .andExpect(jsonPath("$.eventos[0].id").value(910074))
                .andExpect(jsonPath("$.acoesElegiveis").isEmpty());
        enviarComando(ocorrencias, motorista, ocorrenciaInterrompida(910072), 409);
        conferirSemEscrita("INTERROMPIDO", 2, 0);
        db.sql("UPDATE frete SET status = 'EM_EXECUCAO' WHERE id = 910063").update();
        enviar(motorista, dados(UUID.randomUUID()), 200);
        enviarComando(ocorrencias, motorista, ocorrenciaInterrompida(910072), 409);
        enviarComando(ocorrencias, motorista, ocorrenciaInterrompida(910075)
                .replace("\"interrupcaoId\":", "\"cicloExecucaoId\":910073,\"interrupcaoId\":"), 400);
        retomar(empresa, dadosRetomada(UUID.randomUUID(), 910075, true), 200);
        enviar(motorista, dados(UUID.randomUUID(), 910076), 200);
        enviarComando(ocorrencias, motorista, ocorrenciaInterrompida(910075), 409);
        db.sql("UPDATE frete SET motorista_atual_id = 910012, revisao_designacao = 2 WHERE id = 910063").update();
        enviarComando(ocorrencias, motorista, ocorrenciaInterrompida(910077), 403);
        enviarComando(ocorrencias, empresa, ocorrenciaInterrompida(910077), 409);
        conferirSemEscrita("INTERROMPIDO", 5, 6);
    }

    @Test
    void falhaNoReciboDuranteInterrupcaoReverteEventoEAviso() throws Exception {
        var motorista = entrar("atual");
        enviar(motorista, dados(UUID.randomUUID()), 200);
        String ocorrencia = ocorrenciaInterrompida(910075);
        db.sql("ALTER TABLE rf010_recibo_ocorrencia ADD CONSTRAINT falha_recibo CHECK (false)").update();
        try {
            assertThatThrownBy(() -> enviarComando(ROTA + "/ocorrencias", motorista, ocorrencia, 200))
                    .hasRootCauseInstanceOf(org.postgresql.util.PSQLException.class)
                    .hasStackTraceContaining("falha_recibo");
            conferirSemEscrita("INTERROMPIDO", 3, 2);
        } finally {
            db.sql("ALTER TABLE rf010_recibo_ocorrencia DROP CONSTRAINT falha_recibo").update();
        }
        enviarComando(ROTA + "/ocorrencias", motorista, ocorrencia, 200);
        conferirSemEscrita("INTERROMPIDO", 4, 4);
    }

    @ParameterizedTest
    @CsvSource({"true,true", "true,false", "false,true", "false,false"})
    void ocorrenciaDisputaMesmaInterrupcaoComDesfecho(boolean encerrar, boolean ocorrePrimeiro) throws Exception {
        var motorista = entrar("atual");
        var empresa = entrar("empresa");
        enviar(motorista, dados(UUID.randomUUID()), 200);
        var ocorrencia = new ComandoTeste(ROTA + "/ocorrencias", ocorrenciaInterrompida(910075));
        var desfecho = new ComandoTeste(encerrar ? ENCERRAMENTO : RETOMADA, encerrar
                ? dadosEncerramento(UUID.randomUUID(), 910075, true, false)
                : dadosRetomada(UUID.randomUUID(), 910075, true));
        var primeiro = ocorrePrimeiro ? ocorrencia : desfecho;
        var segundo = ocorrePrimeiro ? desfecho : ocorrencia;
        try (var executor = Executors.newSingleThreadExecutor()) {
            var fila = new TransactionTemplate(transacoes).execute(ignorado -> {
                db.sql("SELECT id FROM frete WHERE id = 910063 FOR UPDATE").query(Long.class).single();
                var concorrente = executor.submit(() -> enviarComando(segundo.rota(), empresa,
                        segundo.corpo(), ocorrePrimeiro ? 200 : 409));
                aguardarDisputaNoPostgres();
                try {
                    enviarComando(primeiro.rota(), motorista, primeiro.corpo(), 200);
                } catch (Exception erro) {
                    throw new AssertionError(erro);
                }
                return concorrente;
            });
            fila.get(10, TimeUnit.SECONDS);
        }
        conferirSemEscrita(encerrar ? "ENCERRADO_SEM_CONCLUSAO" : "EM_EXECUCAO",
                ocorrePrimeiro ? 5 : 4, ocorrePrimeiro ? 6 : 4);
        assertThat(db.sql("SELECT count(*) FROM rf010_recibo_ocorrencia WHERE frete_id = 910063")
                .query(Long.class).single()).isEqualTo(ocorrePrimeiro ? 1L : 0L);
    }

    private String snapshotFreteInterrompido() {
        return db.sql("SELECT to_jsonb(f)::text FROM frete f WHERE id = 910063").query(String.class).single();
    }

    private static String ocorrenciaInterrompida(long interrupcao) {
        return """
                {"chaveOperacao":"%s","estadoEsperado":"INTERROMPIDO","revisaoDesignacao":1,
                 "interrupcaoId":%d,"descricao":"Relato","data":"2000-01-02","horario":"09:40",
                 "localOcorrencia":"Ponto de parada"}
                """.formatted(UUID.randomUUID(), interrupcao);
    }

    @Test
    void acordoDeOutroFreteNaoBloqueiaInicioNemRetomada() throws Exception {
        var motorista = entrar("atual");
        var empresa = entrar("empresa");
        var inicio = prepararExecucaoComAcordo(true, motorista);
        var retomada = prepararExecucaoComAcordo(false, motorista);
        abrirAcordo(inicio, empresa);
        conferirElegibilidadeAcordo(inicio, motorista, true, false);
        conferirElegibilidadeAcordo(retomada, motorista, false, true);
        enviarComando(retomada.rota(), motorista, retomada.comando(), 200);
        enviar(motorista, dados(UUID.randomUUID(), 910076), 200);
        abrirAcordo(retomada, empresa);
        enviarComando(respostaAcordo(inicio, db.sql("""
                SELECT id FROM solicitacao_alteracao_acordo WHERE id_frete = 910061
                """).query(Long.class).single()), entrar("cliente"), "{\"aceitar\":false}", 200);
        conferirElegibilidadeAcordo(retomada, motorista, true, false);
        conferirElegibilidadeAcordo(inicio, motorista, false, true);
        enviarComando(inicio.rota(), motorista, inicio.comando(), 200);
    }

    @ParameterizedTest
    @ValueSource(booleans = {true, false})
    void recusaAcordoVigenteSemEscritasMesmoComRecursoPropostoInelegivel(boolean inicio) throws Exception {
        var motorista = entrar("atual");
        var empresa = entrar("empresa");
        var cliente = entrar("cliente");
        var execucao = prepararExecucaoComAcordo(inicio, motorista);
        conferirElegibilidadeAcordo(execucao, motorista, false, true);
        long acordo = abrirAcordo(execucao, empresa);
        conferirElegibilidadeAcordo(execucao, motorista, true, false);
        conferirElegibilidadeAcordo(execucao, empresa, true, false);
        String antes = snapshotAcordoExecucao(execucao);
        var recusada = enviarComando(execucao.rota(), motorista, execucao.comando(), 409);
        assertThat(json.readTree(recusada.getResponse().getContentAsString()).get("detail").asString())
                .contains("Há uma alteração de acordo pendente.");
        assertThat(snapshotAcordoExecucao(execucao)).isEqualTo(antes);

        db.sql("UPDATE solicitacao_alteracao_acordo SET novo_veiculo_id = :veiculo WHERE id = :id")
                .param("veiculo", inicio ? 910022 : 910021).param("id", acordo).update();
        enviarComando(respostaAcordo(execucao, acordo), cliente, "{\"aceitar\":true}", 422);
        conferirElegibilidadeAcordo(execucao, motorista, true, false);
        antes = snapshotAcordoExecucao(execucao);
        enviarComando(execucao.rota(), motorista, execucao.comando(), 409);
        assertThat(snapshotAcordoExecucao(execucao)).isEqualTo(antes);
        if (!inicio) {
            enviarComando(ROTA + "/ocorrencias", empresa, ocorrenciaInterrompida(910075), 200);
            enviarComando(ENCERRAMENTO, motorista, dadosEncerramento(UUID.randomUUID(), 910075, true, false), 200);
            conferirElegibilidadeAcordo(execucao, motorista, false, false);
        }
    }

    @ParameterizedTest
    @CsvSource({"true,true", "true,false", "false,true", "false,false"})
    void aberturaDeAcordoDisputaBloqueioComInicioOuRetomada(boolean inicio, boolean acordoPrimeiro)
            throws Exception {
        var motorista = entrar("atual");
        var empresa = entrar("empresa");
        var execucao = prepararExecucaoComAcordo(inicio, motorista);
        if (acordoPrimeiro) {
            disputarAcordo(execucao, false, () -> abrirAcordo(execucao, empresa),
                    () -> enviarComando(execucao.rota(), motorista, execucao.comando(), 409));
            conferirElegibilidadeAcordo(execucao, motorista, true, false);
        } else {
            disputarAcordo(execucao, false, () -> enviarComando(execucao.rota(), motorista, execucao.comando(), 200),
                    () -> enviarComando(rotaAbertura(execucao), empresa, dadosAbertura(), 409));
            conferirElegibilidadeAcordo(execucao, motorista, false, false);
        }
        assertThat(db.sql("SELECT count(*) FROM solicitacao_alteracao_acordo WHERE id_frete = :id")
                .param("id", execucao.frete()).query(Integer.class).single()).isEqualTo(acordoPrimeiro ? 1 : 0);
        assertThat(db.sql("SELECT count(*) FROM " + execucao.tabelaRecibo() + " WHERE frete_id = :id")
                .param("id", execucao.frete()).query(Integer.class).single()).isEqualTo(acordoPrimeiro ? 0 : 1);
    }

    @ParameterizedTest
    @CsvSource({"true,true,true", "true,true,false", "true,false,true", "true,false,false",
                "false,true,true", "false,true,false", "false,false,true", "false,false,false"})
    void resolucaoConcorrenteReavaliaPendenciaERevisao(
            boolean inicio, boolean aceita, boolean resolucaoPrimeiro) throws Exception {
        var motorista = entrar("atual");
        var empresa = entrar("empresa");
        var cliente = entrar("cliente");
        var execucao = prepararExecucaoComAcordo(inicio, motorista);
        long acordo = abrirAcordo(execucao, empresa);
        String resposta = "{\"aceitar\":" + aceita + "}";
        testarResolucaoConcorrente(execucao, motorista, cliente, acordo, resposta, aceita, resolucaoPrimeiro);
        conferirElegibilidadeAcordo(execucao, motorista, false, aceita || !resolucaoPrimeiro);
        if (aceita || !resolucaoPrimeiro) {
            String atualizado = aceita
                    ? execucao.comando().replace("\"revisaoDesignacao\":1", "\"revisaoDesignacao\":2")
                    : execucao.comando();
            enviarComando(execucao.rota(), motorista, atualizado, 200);
        }
    }

    private void testarResolucaoConcorrente(ExecucaoAcordo execucao, Sessao motorista, Sessao cliente,
            long acordo, String resposta, boolean aceita, boolean resolucaoPrimeiro) throws Exception {
        java.util.concurrent.Callable<?> resolver = () ->
                enviarComando(respostaAcordo(execucao, acordo), cliente, resposta, 200);
        java.util.concurrent.Callable<?> executar = () -> enviarComando(execucao.rota(), motorista,
                execucao.comando(), resolucaoPrimeiro && !aceita ? 200 : 409);
        disputarAcordo(execucao, !resolucaoPrimeiro,
                resolucaoPrimeiro ? resolver : executar, resolucaoPrimeiro ? executar : resolver);
    }

    @ParameterizedTest
    @ValueSource(booleans = {true, false})
    void acordoObsoletoNaoBloqueiaEReenvioRecuperaReciboMesmoComNovaPendencia(boolean inicio) throws Exception {
        var motorista = entrar("atual");
        var empresa = entrar("empresa");
        var execucao = prepararExecucaoComAcordo(inicio, motorista);
        abrirAcordo(execucao, empresa);
        db.sql("UPDATE frete SET revisao_designacao = 2 WHERE id = :id")
                .param("id", execucao.frete()).update();
        conferirElegibilidadeAcordo(execucao, motorista, false, true);
        enviarComando(execucao.rota(), motorista, execucao.comando(), 409);
        String atualizado = execucao.comando().replace("\"revisaoDesignacao\":1", "\"revisaoDesignacao\":2");
        String recibo = enviarComando(execucao.rota(), motorista, atualizado, 200).getResponse().getContentAsString();
        enviarComando(execucao.get() + "/interrupcoes", motorista, dados(UUID.randomUUID(),
                json.readTree(recibo).get("eventoId").asLong())
                .replace("\"revisaoDesignacao\":1", "\"revisaoDesignacao\":2"), 200);
        // O acordo obsoleto ocupa a chave única do RF009. Resolve-o antes de abrir outro.
        long anterior = db.sql("SELECT id FROM solicitacao_alteracao_acordo WHERE id_frete = :id")
                .param("id", execucao.frete()).query(Long.class).single();
        enviarComando(respostaAcordo(execucao, anterior), entrar("cliente"), "{\"aceitar\":false}", 200);
        enviarComando(rotaAbertura(execucao), empresa, dadosAbertura().replace("\"revisao\":1", "\"revisao\":2"), 200);
        String antes = snapshotAcordoExecucao(execucao);
        assertThat(enviarComando(execucao.rota(), motorista, atualizado, 200).getResponse().getContentAsString())
                .isEqualTo(recibo);
        assertThat(snapshotAcordoExecucao(execucao)).isEqualTo(antes);
    }

    private record ExecucaoAcordo(long frete, String get, String rota, String comando, String acao, String tabelaRecibo) {}

    private ExecucaoAcordo prepararExecucaoComAcordo(boolean inicio, Sessao motorista) throws Exception {
        if (inicio) return new ExecucaoAcordo(910061, PESSOAS, INICIO, dadosInicio(), "INICIO", "rf010_recibo_inicio");
        enviar(motorista, dados(UUID.randomUUID()), 200);
        return new ExecucaoAcordo(910063, ROTA, RETOMADA, dadosRetomada(UUID.randomUUID(), 910075, true),
                "RETOMADA", "rf010_recibo_retomada");
    }

    private void conferirElegibilidadeAcordo(ExecucaoAcordo execucao, Sessao sessao, boolean pendente, boolean elegivel)
            throws Exception {
        var resposta = mvc.perform(get(execucao.get()).session(sessao.session()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.acordoPendenteAplicavel").value(pendente)).andReturn();
        var acoes = json.readTree(resposta.getResponse().getContentAsString()).get("acoesElegiveis");
        assertThat(acoes.toString().contains("\"" + execucao.acao() + "\"")).isEqualTo(elegivel);
    }

    private long abrirAcordo(ExecucaoAcordo execucao, Sessao empresa) throws Exception {
        var resposta = enviarComando(rotaAbertura(execucao), empresa, dadosAbertura(), 200);
        return json.readTree(resposta.getResponse().getContentAsString()).get("solicitacaoAcordoId").asLong();
    }

    private String rotaAbertura(ExecucaoAcordo execucao) {
        return "/api/prestador/fretes/" + execucao.frete() + "/substituicoes";
    }

    private String dadosAbertura() {
        return """
                {"justificativa":"Proposta de teste", "novasCondicoes":"Condição proposta", "revisao":1}
                """;
    }

    private String respostaAcordo(ExecucaoAcordo execucao, long acordo) {
        return "/api/cliente/fretes/" + execucao.frete() + "/acordos/" + acordo + "/resposta";
    }

    private String snapshotAcordoExecucao(ExecucaoAcordo execucao) {
        return db.sql("""
                SELECT json_build_array(to_jsonb(f),
                    (SELECT count(*) FROM historico_execucao_frete WHERE frete_id = f.id),
                    (SELECT count(*) FROM notificacao WHERE frete_id = f.id),
                    (SELECT count(*) FROM %s WHERE frete_id = f.id))::text
                FROM frete f WHERE f.id = :id
                """.formatted(execucao.tabelaRecibo())).param("id", execucao.frete()).query(String.class).single();
    }

    private void disputarAcordo(ExecucaoAcordo execucao, boolean primeiraRecusada,
            java.util.concurrent.Callable<?> primeira,
            java.util.concurrent.Callable<?> segunda) throws Exception {
        try (var executor = Executors.newSingleThreadExecutor()) {
            var concorrente = new TransactionTemplate(transacoes).execute(transacao -> {
                db.sql("SELECT id FROM frete WHERE id = :id FOR UPDATE")
                        .param("id", execucao.frete()).query(Long.class).single();
                var fila = executor.submit(segunda);
                aguardarDisputaNoPostgres();
                try {
                    primeira.call();
                    if (primeiraRecusada) transacao.setRollbackOnly();
                } catch (Exception erro) {
                    throw new AssertionError(erro);
                }
                return fila;
            });
            concorrente.get(10, TimeUnit.SECONDS);
        }
    }

    private void aguardarDisputaNoPostgres() {
        long limite = System.nanoTime() + Duration.ofSeconds(5).toNanos();
        while (System.nanoTime() < limite) {
            if (db.sql("""
                    SELECT EXISTS (SELECT 1 FROM pg_stat_activity WHERE pg_backend_pid() = ANY(pg_blocking_pids(pid)))
                    """).query(Boolean.class).single()) return;
            try {
                Thread.sleep(20);
            } catch (InterruptedException erro) {
                Thread.currentThread().interrupt();
                throw new AssertionError(erro);
            }
        }
        throw new AssertionError("A segunda tentativa não aguardou o bloqueio do frete.");
    }

    private void conferirEncerramentos(long quantidade) {
        assertThat(db.sql("""
                SELECT count(*) FROM historico_execucao_frete
                WHERE frete_id = 910063 AND tipo_evento = 'ENCERRAMENTO_SEM_CONCLUSAO'
                """).query(Long.class).single()).isEqualTo(quantidade);
        assertThat(db.sql("SELECT count(*) FROM rf010_recibo_encerramento WHERE frete_id = 910063")
                .query(Long.class).single()).isEqualTo(quantidade);
    }

    private static String dadosEncerramento(UUID chave, long interrupcaoId, boolean confirmou, boolean comSituacao) {
        return """
                {"chaveOperacao":"%s","estadoEsperado":"INTERROMPIDO","revisaoDesignacao":1,
                 "interrupcaoId":%d,"justificativa":"Impossível prosseguir","data":"2000-01-02",
                 "horario":"09:55","confirmou":%s%s}
                """.formatted(chave, interrupcaoId, confirmou, comSituacao ? ", \"situacaoEncomenda\": \"No veículo\"" : "");
    }

    private MvcResult enviarComando(String rota, Sessao sessao, String dados, int status) throws Exception {
        return mvc.perform(post(rota).session(sessao.session()).header(sessao.cabecalho(), sessao.token())
                .contentType("application/json").content(dados))
                .andExpect(status().is(status)).andReturn();
    }

    private void conferirRetomadas(long quantidade) {
        assertThat(db.sql("""
                SELECT count(*) FROM historico_execucao_frete WHERE frete_id = 910063 AND tipo_evento = 'RETOMADA'
                """).query(Long.class).single()).isEqualTo(quantidade);
        assertThat(db.sql("SELECT count(*) FROM rf010_recibo_retomada WHERE frete_id = 910063")
                .query(Long.class).single()).isEqualTo(quantidade);
    }

    private static String dadosRetomada(UUID chave, long interrupcaoId, boolean confirmou) {
        return """
                {"chaveOperacao":"%s","estadoEsperado":"INTERROMPIDO","revisaoDesignacao":1,
                 "interrupcaoId":%d,"justificativa":"Via liberada","data":"2000-01-02","horario":"09:45","confirmou":%s}
                """.formatted(chave, interrupcaoId, confirmou);
    }

    private MvcResult retomar(Sessao sessao, String dados, int status) throws Exception {
        return enviarComando(RETOMADA, sessao, dados, status);
    }

    private void conferirBanco(String estado, long quantidade) {
        assertThat(db.sql("SELECT status FROM frete WHERE id = 910063").query(String.class).single())
                .isEqualTo(estado);
        assertThat(db.sql("""
                SELECT count(*) FROM historico_execucao_frete WHERE frete_id = 910063 AND tipo_evento = 'INTERRUPCAO'
                """).query(Long.class).single()).isEqualTo(quantidade);
        assertThat(db.sql("SELECT count(*) FROM rf010_recibo_interrupcao WHERE frete_id = 910063")
                .query(Long.class).single()).isEqualTo(quantidade);
        long eventosNotificaveis = db.sql("""
                SELECT count(*) FROM historico_execucao_frete
                WHERE frete_id = 910063 AND id > 910074
                  AND tipo_evento IN ('INICIO', 'OCORRENCIA', 'INTERRUPCAO', 'RETOMADA', 'ENCERRAMENTO_SEM_CONCLUSAO')
                """).query(Long.class).single();
        assertThat(db.sql("SELECT count(*) FROM notificacao WHERE frete_id = 910063")
                .query(Long.class).single()).isEqualTo(eventosNotificaveis * 2);
    }

    private static String dados(UUID chave) {
        return dados(chave, 910073);
    }

    private static String dados(UUID chave, long cicloExecucaoId) {
        return """
                {"chaveOperacao":"%s","estadoEsperado":"EM_EXECUCAO","revisaoDesignacao":1,
                 "cicloExecucaoId":%d,"justificativa":"Via bloqueada","data":"2000-01-02","horario":"09:15"}
                """.formatted(chave, cicloExecucaoId);
    }

    private MvcResult enviar(Sessao sessao, String dados, int status) throws Exception {
        return enviar(sessao, dados).andExpect(status().is(status)).andReturn();
    }

    private MvcResult enviarConcorrente(Sessao sessao, String dados, CountDownLatch prontos,
                                         CountDownLatch largada) throws Exception {
        prontos.countDown();
        if (!largada.await(5, TimeUnit.SECONDS)) throw new IllegalStateException("Teste não iniciou");
        return enviar(sessao, dados).andReturn();
    }

    private org.springframework.test.web.servlet.ResultActions enviar(Sessao sessao, String dados) throws Exception {
        return mvc.perform(post(COMANDO).session(sessao.session()).header(sessao.cabecalho(), sessao.token())
                .contentType("application/json").content(dados));
    }

    private record Sessao(MockHttpSession session, String cabecalho, String token) {}

    private Sessao entrar(String conta) throws Exception {
        String email = conta + "910@example.test";
        db.sql("UPDATE usuario SET senha = :senha WHERE email = :email")
                .param("senha", senhas.encode("Teste_RF010#")).param("email", email).update();
        var csrf = csrf(null);
        var login = mvc.perform(post("/api/auth/login").session(csrf.session())
                        .header(csrf.cabecalho(), csrf.token())
                        .contentType("application/x-www-form-urlencoded")
                        .param("email", email).param("senha", "Teste_RF010#"))
                .andExpect(status().isNoContent()).andReturn();
        return csrf((MockHttpSession) login.getRequest().getSession(false));
    }

    private Sessao csrf(MockHttpSession session) throws Exception {
        var req = get("/api/auth/csrf");
        if (session != null) req.session(session);
        var resposta = mvc.perform(req).andExpect(status().isOk()).andReturn();
        var token = json.readTree(resposta.getResponse().getContentAsString());
        return new Sessao((MockHttpSession) resposta.getRequest().getSession(false),
                token.get("headerName").asString(), token.get("token").asString());
    }
}
