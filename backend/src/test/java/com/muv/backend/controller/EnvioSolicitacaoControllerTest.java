package com.muv.backend.controller;

import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.muv.backend.service.EnvioSolicitacaoService;
import com.muv.backend.service.CotacaoCombustivelService;
import com.muv.backend.service.EstimativaFreteService;
import com.muv.backend.service.PercursoService;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

class EnvioSolicitacaoControllerTest {
    @Test
    void consultaTrajetoEEstimativaComAMesmaDistanciaSemAlterarContratoOriginal() throws Exception {
        var solicitacoes = mock(EnvioSolicitacaoService.class);
        var percursos = mock(PercursoService.class);
        var estimativas = mock(EstimativaFreteService.class);
        var cotacoes = mock(CotacaoCombustivelService.class);
        var mvc = MockMvcBuilders.standaloneSetup(
                new EnvioSolicitacaoController(solicitacoes, estimativas, percursos, cotacoes, 7, BigDecimal.ONE)).build();
        var distancia = new BigDecimal("196");
        var estimativa = new EstimativaFreteService.Estimativa(distancia, null, null, null, null,
                null, null, null, new BigDecimal("680"), null, null, null);
        when(percursos.consultarEnderecos(anyList()))
                .thenReturn(new PercursoService.Percurso(List.of(), List.of(), List.of(13200L), distancia));
        when(estimativas.calcular("PESSOA", distancia, "CE")).thenReturn(estimativa);
        when(estimativas.calcularParaEnderecos(eq("PESSOA"), anyList(), eq("CE")))
                .thenReturn(estimativa);

        when(cotacoes.precosVigentesPorCombustivel("CE", 7))
                .thenReturn(Map.of("diesel", new BigDecimal("7.23")));

        var endereco = """
                {"cep":"60000000","logradouro":"Rua Teste","numero":"10","bairro":"Centro","cidade":"Fortaleza","estado":"CE"}
                """;
        var corpo = """
                {"origem":%s,"destino":%s,"paradas":[]}
                """.formatted(endereco, endereco);
        var rota = "/api/cliente/solicitacoes";
        mvc.perform(post(rota).param("estimativa", "").param("percurso", "")
                        .principal(() -> "cliente").contentType("application/json").content(corpo))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.percurso.distanciaKm").value(196))
                .andExpect(jsonPath("$.percurso.segundosPorTrecho[0]").value(13200))
                .andExpect(jsonPath("$.estimativa.valorEstimado").value(680))
                .andExpect(jsonPath("$.precosCombustivelPorLitro.diesel").value(7.23))
                .andExpect(jsonPath("$.precoEnergiaPorKwh").value(1));
        verify(solicitacoes).consultarEnvioPessoa("cliente", null);

        mvc.perform(post(rota).param("estimativa", "")
                        .principal(() -> "cliente").contentType("application/json").content(corpo))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.valorEstimado").value(680));
    }
}
