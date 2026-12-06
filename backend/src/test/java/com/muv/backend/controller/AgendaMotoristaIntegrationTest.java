package com.muv.backend.controller;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.muv.backend.repository.SolicitacoesDisponiveisRepository;
import com.muv.backend.dto.DesignacaoFrete.ComandoSubstituicao;
import com.muv.backend.dto.RespostaPrestador;
import com.muv.backend.service.ContratacaoService;
import com.muv.backend.service.DesignacaoService;
import com.muv.backend.service.AgendaMotoristaService;
import com.muv.backend.service.AgendaMotoristaService.DadosBloqueio;
import com.muv.backend.service.EnvioSolicitacaoService;
import com.muv.backend.service.EstimativaFreteService;
import com.muv.backend.service.PropostaService;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;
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
import org.springframework.web.server.ResponseStatusException;
import tools.jackson.databind.ObjectMapper;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("rf010-test")
@Sql(scripts = "/db/rf010-consulta.sql", executionPhase = Sql.ExecutionPhase.BEFORE_TEST_CLASS)
class AgendaMotoristaIntegrationTest {
    private static final String SCHEMA = "agenda_" + UUID.randomUUID().toString().replace("-", "");
    private static final String ROTA = "/api/auth/agenda-motorista";
    private static final String MES = ROTA + "?mes=2026-11-01";
    private static final String SENHA = "Teste_Agenda#";

    @DynamicPropertySource
    static void esquema(DynamicPropertyRegistry properties) {
        properties.add("spring.flyway.schemas", () -> SCHEMA);
        properties.add("spring.flyway.default-schema", () -> SCHEMA);
        properties.add("spring.datasource.hikari.connection-init-sql", () -> "SET search_path TO " + SCHEMA);
    }

    @Autowired MockMvc mvc;
    @Autowired JdbcClient db;
    @Autowired PasswordEncoder senhas;
    @Autowired ObjectMapper json;
    @Autowired SolicitacoesDisponiveisRepository solicitacoes;
    @Autowired EnvioSolicitacaoService envios;
    @Autowired ContratacaoService contratacao;
    @Autowired DesignacaoService designacao;
    @Autowired PropostaService propostas;
    @Autowired AgendaMotoristaService agenda;

    @Test
    void duasGravacoesConcorrentesProduzemUmUnicoBloqueio() throws Exception {
        var data = LocalDate.of(2027, 2, 3);
        var barreira = new CyclicBarrier(2);
        try (var executor = Executors.newFixedThreadPool(2)) {
            var primeiro = executor.submit(() -> tentarBloqueio(barreira, data, 13, 17));
            var segundo = executor.submit(() -> tentarBloqueio(barreira, data, 15, 19));
            assertThat(List.of(primeiro.get(10, TimeUnit.SECONDS), segundo.get(10, TimeUnit.SECONDS)))
                    .containsExactlyInAnyOrder(204, 409);
        } finally {
            db.sql("DELETE FROM agenda_bloqueio WHERE usuario_id = 910003 AND data = :data")
                    .param("data", data).update();
        }
    }

    private int tentarBloqueio(CyclicBarrier barreira, LocalDate data, int inicio, int fim) throws Exception {
        barreira.await(5, TimeUnit.SECONDS);
        try {
            agenda.salvar("atual910@example.test", UUID.randomUUID(),
                    new DadosBloqueio(data, LocalTime.of(inicio, 0), LocalTime.of(fim, 0), "", false), true);
            return 204;
        } catch (ResponseStatusException falha) {
            return falha.getStatusCode().value();
        }
    }

    @Test
    void recusaSobreposicaoTotalParcialERecorrenteEPermiteHorariosConsecutivos() throws Exception {
        var motorista = entrar("atual");
        String serie = ROTA + "/bloqueios/" + UUID.randomUUID();
        String seguinte = ROTA + "/bloqueios/" + UUID.randomUUID();
        var tarde = dados("2027-01-12", "13:00", "17:00", true);
        mvc.perform(motorista.com(post(serie)).contentType("application/json").content(tarde))
                .andExpect(status().isNoContent());
        try {
            for (String conflito : List.of(dados("2027-01-12", "14:00", "16:00", false),
                    dados("2027-01-12", "13:00", "19:00", false),
                    dados("2027-01-12", "12:00", "14:00", false),
                    dados("2027-01-19", null, null, false),
                    dados("2027-01-05", "13:00", "19:00", true))) {
                mvc.perform(motorista.com(post(ROTA + "/bloqueios/" + UUID.randomUUID()))
                        .contentType("application/json").content(conflito)).andExpect(status().isConflict())
                        .andExpect(jsonPath("$.detail").value("O período coincide com um bloqueio existente."));
            }
            mvc.perform(motorista.com(post(seguinte)).contentType("application/json")
                    .content(dados("2027-01-12", "17:00", "19:00", false))).andExpect(status().isNoContent());
            mvc.perform(motorista.com(put(seguinte)).contentType("application/json")
                    .content(dados("2027-01-12", "16:00", "19:00", false))).andExpect(status().isConflict());
            mvc.perform(motorista.com(put(serie)).contentType("application/json").content(tarde))
                    .andExpect(status().isNoContent());
        } finally {
            mvc.perform(motorista.com(delete(serie)));
            mvc.perform(motorista.com(delete(seguinte)));
        }
    }

    @Test
    void diaInteiroImpedeNovoBloqueioNegociacaoAceiteEAtribuicao() throws Exception {
        var autonomo = entrar("autonomo");
        var colega = entrar("colega");
        String agendaAuto = ROTA + "/bloqueios/" + UUID.randomUUID();
        String agendaColega = ROTA + "/bloqueios/" + UUID.randomUUID();
        mvc.perform(autonomo.com(post(agendaAuto)).contentType("application/json")
                .content(dados("2027-01-12", null, null, true))).andExpect(status().isNoContent());
        mvc.perform(colega.com(post(agendaColega)).contentType("application/json")
                .content(dados("2026-11-23", null, null, false))).andExpect(status().isNoContent());
        try {
            mvc.perform(autonomo.com(post(ROTA + "/bloqueios/" + UUID.randomUUID()))
                    .contentType("application/json").content(dados("2027-01-19", "13:00", "14:00", false)))
                    .andExpect(status().isConflict());
            db.sql("""
                    INSERT INTO solicitacao_frete (id, modalidade, data_hora_pretendida, retorno_previsto,
                        status, id_passageiro, endereco_origem_id, endereco_destino_id, valor_cliente, condicoes_cliente,
                        percurso_km)
                    VALUES (910048, 'PESSOA', '2027-01-18 08:00', '2027-01-19 09:00',
                            'ABERTA', 910001, 910031, 910032, 100, 'Condições', 50)
                    """).update();
            db.sql("""
                    INSERT INTO autorizacao_modalidade (id, id_prestador, modalidade, status)
                    VALUES (910099, 910007, 'PESSOA', 'APROVADO')
                    """).update();
            var resposta = new RespostaPrestador(RespostaPrestador.Tipo.MANTER, new BigDecimal("100"),
                    "Condições", null, null, UUID.randomUUID());
            assertThatThrownBy(() -> propostas.responder(910048, 910007, resposta))
                    .isInstanceOf(ResponseStatusException.class).hasMessageContaining("bloqueou o dia inteiro");
            long proposta = db.sql("""
                    INSERT INTO proposta (status, valor, condicoes, id_solicitacao, id_prestador)
                    VALUES ('ENVIADA', 100, 'Condições', 910048, 910007) RETURNING id
                    """).query(Long.class).single();
            assertThatThrownBy(() -> contratacao.aceitar(910048, proposta, 910001))
                    .isInstanceOf(ResponseStatusException.class).hasMessageContaining("bloqueou o dia inteiro");
            assertThatThrownBy(() -> designacao.substituir(910061, 910002,
                    new ComandoSubstituicao(910012L, null, "Outro motorista", 1, null, null)))
                    .isInstanceOf(ResponseStatusException.class).hasMessageContaining("bloqueou o dia inteiro");
        } finally {
            db.sql("DELETE FROM proposta WHERE id_solicitacao = 910048").update();
            db.sql("DELETE FROM solicitacao_frete WHERE id = 910048").update();
            db.sql("DELETE FROM autorizacao_modalidade WHERE id = 910099").update();
            mvc.perform(autonomo.com(delete(agendaAuto)));
            mvc.perform(colega.com(delete(agendaColega)));
        }
    }

    private String dados(String data, String inicio, String fim, boolean semanal) {
        return json.writeValueAsString(new DadosBloqueio(LocalDate.parse(data), inicio == null ? null : LocalTime.parse(inicio),
                fim == null ? null : LocalTime.parse(fim), "", semanal));
    }

    @Test
    void separaFretesPorContaEPersisteBloqueioComCsrf() throws Exception {
        mvc.perform(get(MES)).andExpect(status().isUnauthorized());
        var cliente = entrar("cliente");
        mvc.perform(get(MES).session(cliente.session())).andExpect(status().isForbidden());
        var motorista = entrar("atual");
        var colega = entrar("colega");
        var rota = ROTA + "/bloqueios/" + UUID.randomUUID();
        var dados = """
                {"data":"2026-11-21","inicio":"13:00","fim":"18:00","motivo":"Revisão","semanal":true}
                """;
        mvc.perform(post(rota).session(motorista.session()).contentType("application/json").content(dados))
                .andExpect(status().isForbidden());
        mvc.perform(motorista.com(post(rota)).contentType("application/json")
                .content(dados.replace("18:00", "11:00"))).andExpect(status().isBadRequest());
        for (int tentativa = 0; tentativa < 2; tentativa++) {
            mvc.perform(motorista.com(post(rota)).contentType("application/json").content(dados))
                    .andExpect(status().isNoContent());
        }
        mvc.perform(get(MES).session(motorista.session()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.bloqueios.length()").value(1))
                .andExpect(jsonPath("$.bloqueios[0].motivo").value("Revisão"))
                .andExpect(jsonPath("$.viagens.length()").value(3))
                .andExpect(jsonPath("$.viagens[0].id").value(910061));
        mvc.perform(get(MES).session(colega.session()))
                .andExpect(jsonPath("$.bloqueios").isEmpty())
                .andExpect(jsonPath("$.viagens").isEmpty());
        mvc.perform(colega.com(delete(rota))).andExpect(status().isNotFound());
        mvc.perform(colega.com(put(rota)).contentType("application/json").content(dados)).andExpect(status().isNotFound());
        mvc.perform(motorista.com(put(rota)).contentType("application/json")
                .content("""
                        {"data":"2026-11-21","inicio":null,"fim":null,"semanal":true}
                        """)).andExpect(status().isNoContent());
        assertThat(disponivel(910003, "2026-12-05T00:00", null)).isFalse();
        assertThat(disponivel(910003, "2026-12-06T00:00", null)).isTrue();
        mvc.perform(motorista.com(delete(rota))).andExpect(status().isNoContent());
        mvc.perform(get(MES).session(motorista.session())).andExpect(jsonPath("$.bloqueios").isEmpty());
    }

    @Test
    void bloqueiaSobreposicaoNaListagemENoEnvioDirecionado() throws Exception {
        var autonomo = entrar("autonomo");
        var rota = ROTA + "/bloqueios/" + UUID.randomUUID();
        mvc.perform(autonomo.com(post(rota)).contentType("application/json").content("""
                {"data":"2026-11-21","inicio":"13:00","fim":"18:00","semanal":true}
                """)).andExpect(status().isNoContent());
        assertThat(disponivel(910007, "2026-11-21T11:00", "2026-11-21T13:00")).isTrue();
        assertThat(disponivel(910007, "2026-11-20T11:00", "2026-11-21T13:01")).isFalse();
        assertThat(disponivel(910007, "2026-11-28T13:00", null)).isFalse();
        assertThat(disponivel(910007, "2026-11-28T18:00", null)).isTrue();
        assertThat(disponivel(910007, "2026-11-14T15:00", null)).isTrue();
        assertThat(disponivel(910002, "2026-11-28T15:00", null)).isTrue();
        db.sql("""
                INSERT INTO solicitacao_frete (id, modalidade, data_hora_pretendida, retorno_previsto,
                    status, id_passageiro, endereco_origem_id, endereco_destino_id)
                VALUES (910045, 'PESSOA', '2026-11-28 12:00', '2026-11-28 14:00',
                        'ABERTA', 910001, 910031, 910032),
                       (910046, 'PESSOA', '2026-11-28 12:00', '2026-11-28 13:00',
                        'ABERTA', 910001, 910031, 910032),
                       (910047, 'PESSOA', '2026-11-28 14:00', NULL,
                        'ABERTA', 910001, 910031, 910032)
                """).update();
        db.sql("""
                INSERT INTO proposta (status, valor, condicoes, id_solicitacao, id_prestador)
                VALUES ('ENVIADA', 100, 'Negociação em andamento', 910047, 910007)
                """).update();
        assertThat(solicitacoes.listar(910007, "TODAS", null, null))
                .extracting(SolicitacoesDisponiveisRepository.Item::id).containsExactly(910046L, 910047L);
        mvc.perform(get(MES).session(autonomo.session()))
                .andExpect(jsonPath("$.negociacoes[0].id").value(910047))
                .andExpect(jsonPath("$.viagens[0].id").value(910064));

        var statusRota = ROTA + "/disponibilidade";
        mvc.perform(autonomo.com(put(statusRota)).contentType("application/json").content("{\"online\":false}"))
                .andExpect(status().isNoContent());
        mvc.perform(get(MES).session(autonomo.session())).andExpect(jsonPath("$.online").value(false));

        var endereco = new EnvioSolicitacaoService.Endereco("60000000", "Rua", "1", "Centro", "Fortaleza", "CE");
        var partida = LocalDateTime.now(ZoneId.of("America/Fortaleza")).plusDays(1);
        var envio = new EnvioSolicitacaoService.Envio(UUID.randomUUID(), 910007, 910023, 2, partida,
                null, endereco, endereco, List.of(), null, null);
        var contato = new EnvioSolicitacaoService.Contato("Contato", "85900000000", null);
        var encomenda = new EnvioSolicitacaoService.EnvioEncomenda(UUID.randomUUID(), 910007, partida,
                endereco, endereco, "Caixa", BigDecimal.ONE, BigDecimal.ONE,
                BigDecimal.ONE, BigDecimal.ONE, contato, contato);
        var estimativa = new EstimativaFreteService.Estimativa(null, null, null, null, null, null,
                null, null, null, null, null, null);
        assertThatThrownBy(() -> envios.enviar("cliente910@example.test", envio, estimativa))
                .isInstanceOf(ResponseStatusException.class).hasMessageContaining("409 CONFLICT");
        assertThatThrownBy(() -> envios.enviarEncomenda("cliente910@example.test", encomenda))
                .isInstanceOf(ResponseStatusException.class).hasMessageContaining("409 CONFLICT");
    }

    private boolean disponivel(long conta, String partida, String retorno) {
        return db.sql("SELECT agenda_recebe_solicitacao(:conta, CAST(:partida AS timestamp), CAST(:retorno AS timestamp))")
                .param("conta", conta).param("partida", partida).param("retorno", retorno)
                .query(Boolean.class).single();
    }

    private record Sessao(MockHttpSession session, String header, String token) {
        MockHttpServletRequestBuilder com(MockHttpServletRequestBuilder request) {
            return request.session(session).header(header, token);
        }
    }

    private Sessao entrar(String conta) throws Exception {
        String email = conta + "910@example.test";
        db.sql("UPDATE usuario SET senha = :senha WHERE email = :email")
                .param("senha", senhas.encode(SENHA)).param("email", email).update();
        var login = mvc.perform(csrf(null).com(post("/api/auth/login"))
                        .contentType("application/x-www-form-urlencoded").param("email", email).param("senha", SENHA))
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
