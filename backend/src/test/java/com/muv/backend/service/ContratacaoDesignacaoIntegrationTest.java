package com.muv.backend.service;

import static org.assertj.core.api.Assertions.assertThat;

import com.muv.backend.dto.DesignacaoFrete.ComandoDesignacao;
import com.muv.backend.dto.RespostaPrestador;
import com.muv.backend.security.PassengerPrivacy;
import java.util.UUID;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.jdbc.Sql;

@SpringBootTest
@ActiveProfiles("test")
@Sql("/db/rf007-solicitacoes.sql")
@Sql(scripts = {"/db/rf009-rf008-clean.sql", "/db/rf008-clean.sql", "/db/rf007-clean.sql"},
        executionPhase = Sql.ExecutionPhase.AFTER_TEST_METHOD)
class ContratacaoDesignacaoIntegrationTest {
    private static final long CLIENTE = 907001;
    private static final long SOLICITACAO = 907031;
    private static final long AUTONOMO = 907002;
    private static final long EMPRESA = 907003;

    @Autowired PropostaService propostas;
    @Autowired ContratacaoService contratacao;
    @Autowired DesignacaoService designacao;
    @Autowired PassengerPrivacy privacy;
    @Autowired JdbcTemplate jdbc;

    @BeforeEach
    void prepararRecursosSemCriarFrete() {
        jdbc.update("INSERT INTO usuario(id,nome,telefone,email,senha) VALUES (908001,'Motorista RF009/RF008','85908000001','motorista908@example.test','fixture')");
        jdbc.update("INSERT INTO motorista(id,nome,telefone,cnh,categoria_cnh,usuario_id) VALUES (908010,'Motorista RF009/RF008','85908000001','90800000010','D',908001)");
        jdbc.update("INSERT INTO vinculo_motorista(prestador_id,motorista_id,status_verificacao,verificado_por_id,data_verificacao) VALUES (907003,908010,'VERIFICADO',907003,CURRENT_TIMESTAMP)");
        jdbc.update("""
                INSERT INTO veiculo(id,modelo,ano,cor,placa,capacidade_passageiros,
                    capacidade_carga_kg,marca,modalidade,ativo,id_prestador,descricao)
                VALUES (908020,'Spin RF008',2025,'Prata','RF8A020',4,0,'Chevrolet','PESSOA',true,907003,'Organização'),
                       (908021,'Spin autônoma RF008',2025,'Branca','RF8A021',4,0,'Chevrolet','PESSOA',true,907002,'Autônomo')
                """);
        jdbc.update("UPDATE prestador_autonomo SET habilitacao_cifrada=? WHERE id=907002",
                privacy.encrypt("90700000002\nD", AUTONOMO));
    }

    @Test
    void propostaAceitaDaOrganizacaoGeraFreteProntoParaDesignacaoReal() {
        long frete = contratar(EMPRESA);

        var antes = designacao.consultar(frete, EMPRESA);
        assertThat(antes.status()).isEqualTo("AGUARDANDO_DESIGNACAO");
        assertThat(antes.revisao()).isZero();

        var resultado = designacao.designar(
                frete, EMPRESA, new ComandoDesignacao(908010L, 908020L, antes.revisao()));

        assertThat(resultado.status()).isEqualTo("PRONTO_INICIO");
        confirmarPersistencia(frete, EMPRESA, 908010L, 908020L);
    }

    @Test
    void propostaAceitaDoAutonomoGeraFreteEDesignaOTitularSomenteComVeiculo() {
        long frete = contratar(AUTONOMO);

        var antes = designacao.consultar(frete, AUTONOMO);
        assertThat(antes.status()).isEqualTo("AGUARDANDO_DESIGNACAO");
        assertThat(antes.prestadorAutonomo()).isTrue();

        var resultado = designacao.designar(
                frete, AUTONOMO, new ComandoDesignacao(null, 908021L, antes.revisao()));
        long motorista = resultado.designacaoAtual().motoristaId();

        assertThat(resultado.status()).isEqualTo("PRONTO_INICIO");
        assertThat(jdbc.queryForObject("SELECT usuario_id FROM motorista WHERE id=?", Long.class, motorista))
                .isEqualTo(AUTONOMO);
        confirmarPersistencia(frete, AUTONOMO, motorista, 908021L);
    }

    private long contratar(long prestador) {
        var oferta = propostas.avaliar(SOLICITACAO, prestador);
        long proposta = propostas.responder(SOLICITACAO, prestador, new RespostaPrestador(
                RespostaPrestador.Tipo.MANTER,
                oferta.valorCliente(), oferta.condicoesCliente(), null, null, UUID.randomUUID()));
        long frete = contratacao.aceitar(SOLICITACAO, proposta, CLIENTE).id();
        assertThat(jdbc.queryForObject("SELECT status FROM frete WHERE id=?", String.class, frete))
                .isEqualTo("AGUARDANDO_DESIGNACAO");
        return frete;
    }

    private void confirmarPersistencia(long frete, long prestador, long motorista, long veiculo) {
        assertThat(jdbc.queryForMap("""
                SELECT status, prestador_responsavel_id, motorista_atual_id, veiculo_atual_id
                FROM frete WHERE id=?
                """, frete))
                .containsEntry("status", "PRONTO_INICIO")
                .containsEntry("prestador_responsavel_id", prestador)
                .containsEntry("motorista_atual_id", motorista)
                .containsEntry("veiculo_atual_id", veiculo);
        assertThat(jdbc.queryForObject("""
                SELECT count(*) FROM historico_execucao_frete
                WHERE frete_id=? AND tipo_evento='DESIGNACAO'
                """, Integer.class, frete)).isEqualTo(1);
    }
}
