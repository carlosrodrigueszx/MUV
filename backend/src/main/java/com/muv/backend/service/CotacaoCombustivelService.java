package com.muv.backend.service;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import java.io.IOException;
import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.HashMap;
import java.time.format.DateTimeFormatter;
import java.util.Locale;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import tools.jackson.databind.ObjectMapper;

@Service
public class CotacaoCombustivelService {
    private static final Logger LOG = LoggerFactory.getLogger(CotacaoCombustivelService.class);
    private static final DateTimeFormatter DATA_COLETA = DateTimeFormatter.ofPattern("uuuu-MM-dd HH:mm:ss")
            .withResolverStyle(java.time.format.ResolverStyle.STRICT);

    public record Cotacao(BigDecimal preco, String fonte, LocalDate data) {}

    @JsonIgnoreProperties(ignoreUnknown = true)
    private record Coleta(Boolean error, String moeda, String fonte, @JsonProperty("data_coleta") String dataColeta,
            Map<String, Map<String, String>> precos) {}

    private final HttpClient client;
    private final HttpRequest request;
    private final ObjectMapper json;
    private Coleta coleta;
    private LocalDate dataColeta;
    private Instant proximaConsulta = Instant.EPOCH;

    @Autowired
    public CotacaoCombustivelService(ObjectMapper json,
            @Value("${muv.estimativa.combustivel-api-url:https://combustivelapi.com.br/api/precos/}") URI endpoint) {
        this(json, endpoint, HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(2)).build());
    }

    CotacaoCombustivelService(ObjectMapper json, URI endpoint, HttpClient client) {
        this.json = json;
        this.client = client;
        this.request = HttpRequest.newBuilder(endpoint).timeout(Duration.ofSeconds(4))
                .header("Accept", "application/json").GET().build();
    }

    public Map<String, BigDecimal> precosVigentesPorCombustivel(String uf, int validadeDias) {
        var hoje = LocalDate.now(ZoneId.of("America/Fortaleza"));
        var precos = new HashMap<String, BigDecimal>();
        for (var combustivel : java.util.List.of("gasolina", "diesel")) {
            var cotacao = consultar(combustivel, uf);
            if (cotacao != null && !cotacao.data().isAfter(hoje)
                    && !cotacao.data().isBefore(hoje.minusDays(validadeDias))) {
                precos.put(combustivel, cotacao.preco());
            }
        }
        return precos;
    }

    public synchronized Cotacao consultar(String combustivel, String uf) {
        if (!combustivel.equals("diesel") && !combustivel.equals("gasolina")) return null;
        if (uf == null || !uf.matches("(?i)[a-z]{2}") || uf.equalsIgnoreCase("br")) return null;
        if (!Instant.now().isBefore(proximaConsulta)) atualizar();
        if (coleta == null) return null;

        var precos = coleta.precos().get(combustivel);
        var preco = precos == null ? null : precos.get(uf.toLowerCase(Locale.ROOT));
        if (preco == null || !preco.matches("[0-9]+,[0-9]{2}")) return null;

        var valor = new BigDecimal(preco.replace(',', '.'));
        return valor.signum() > 0 ? new Cotacao(valor, coleta.fonte(), dataColeta) : null;
    }

    private void atualizar() {
        proximaConsulta = Instant.now().plus(Duration.ofMinutes(1));
        try {
            var resposta = client.send(request, HttpResponse.BodyHandlers.ofString());
            if (resposta.statusCode() != 200) {
                LOG.warn("A API Combustível respondeu com HTTP {}", resposta.statusCode());
                return;
            }
            var nova = json.readValue(resposta.body(), Coleta.class);
            if (nova == null || !Boolean.FALSE.equals(nova.error()) || !"BRL".equals(nova.moeda())
                    || nova.fonte() == null || nova.fonte().isBlank() || nova.dataColeta() == null
                    || nova.precos() == null || nova.precos().isEmpty()) {
                LOG.warn("A API Combustível retornou uma coleta inválida");
                return;
            }
            var data = LocalDateTime.parse(nova.dataColeta(), DATA_COLETA).toLocalDate();
            coleta = nova;
            dataColeta = data;
            proximaConsulta = Instant.now().plus(Duration.ofHours(2));
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        } catch (IOException | tools.jackson.core.JacksonException | java.time.format.DateTimeParseException e) {
            LOG.warn("Falha na consulta à API Combustível ({})", e.getClass().getSimpleName());
        }
    }
}
