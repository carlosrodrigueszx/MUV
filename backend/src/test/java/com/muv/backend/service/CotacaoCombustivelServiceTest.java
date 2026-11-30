package com.muv.backend.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import tools.jackson.databind.ObjectMapper;

class CotacaoCombustivelServiceTest {
    private final HttpClient http = mock(HttpClient.class);
    private final CotacaoCombustivelService service = new CotacaoCombustivelService(
            new ObjectMapper(), URI.create("https://example.test/api/precos/"), http);

    @Test
    void leContratoDaApiEReaproveitaColetaEntreUfsECombustiveis() throws Exception {
        @SuppressWarnings("unchecked")
        HttpResponse<String> response = mock(HttpResponse.class);
        when(response.statusCode()).thenReturn(200);
        when(response.body()).thenReturn("""
                {"error":false,"moeda":"BRL","fonte":"https://precos.petrobras.com.br/",
                 "data_coleta":"2026-11-26 16:25:49","tempo_execucao_segundos":2.12,
                 "precos":{"diesel":{"ce":"7,23","br":"7,26","sp":"inválido"},
                           "gasolina":{"sp":"6,36"}}}
                """);
        when(http.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class))).thenReturn(response);

        var ceara = service.consultar("diesel", "CE");
        assertThat(ceara.preco()).isEqualByComparingTo("7.23");
        assertThat(ceara.data()).isEqualTo(LocalDate.of(2026, 11, 26));
        assertThat(ceara.fonte()).isEqualTo("https://precos.petrobras.com.br/");
        assertThat(service.consultar("gasolina", "SP").preco()).isEqualByComparingTo("6.36");
        assertThat(service.consultar("diesel", "SP")).isNull();
        assertThat(service.consultar("diesel", "BA")).isNull();
        verify(http, times(1)).send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class));
    }

    @Test
    void evitaRepetirAConsultaImediatamenteAposFalha() throws Exception {
        when(http.send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class)))
                .thenThrow(new IOException("Falha controlada"));

        assertThat(service.consultar("diesel", "CE")).isNull();
        assertThat(service.consultar("diesel", "SP")).isNull();
        verify(http, times(1)).send(any(HttpRequest.class), any(HttpResponse.BodyHandler.class));
    }
}
