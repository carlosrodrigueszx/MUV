package com.muv.backend.system;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Base64;
import java.util.Map;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.chromium.ChromiumDriver;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.jdbc.Sql;

@EnabledIfSystemProperty(named = "muv.rf010.e2e", matches = "true")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.DEFINED_PORT, properties = "selenium.headless=true")
@ActiveProfiles("rf010-test")
@Sql(scripts = "/db/rf010-consulta.sql", executionPhase = Sql.ExecutionPhase.BEFORE_TEST_CLASS)
@Sql(statements = "ALTER SEQUENCE historico_execucao_frete_id_seq RESTART WITH 910075",
        executionPhase = Sql.ExecutionPhase.BEFORE_TEST_CLASS)
class AcordoExecucaoNavigationTest extends NavegacaoExecucaoFixture {
    private static final String SCHEMA = "rf010_acordo_browser_" + UUID.randomUUID().toString().replace("-", "");

    @DynamicPropertySource
    static void esquemaIsolado(DynamicPropertyRegistry properties) {
        properties.add("spring.flyway.schemas", () -> SCHEMA);
        properties.add("spring.flyway.default-schema", () -> SCHEMA);
        properties.add("spring.datasource.hikari.connection-init-sql", () -> "SET search_path TO " + SCHEMA);
    }

    @Test
    void acordoAbertoDepoisDoFormularioBloqueiaAteResolucao() throws IOException {
        WebDriver motorista = entrar("atual");
        WebDriver empresa = entrar("empresa");
        WebDriver cliente = entrar("cliente");
        try {
            conferirPercurso(motorista, empresa, cliente, 910061, 1, true);
            conferirPercurso(motorista, empresa, cliente, 910062, 2, false);
        } finally {
            motorista.quit();
            empresa.quit();
            cliente.quit();
        }
    }

    private void conferirPercurso(WebDriver motorista, WebDriver empresa, WebDriver cliente,
                                 long frete, int revisao, boolean inicio) throws IOException {
        String acao = inicio ? "Iniciar execução" : "Retomar execução";
        String prefixo = inicio ? "inicio" : "retomada";
        motorista.get(base + "/motorista/fretes/" + frete + "/execucao");
        esperarTexto(motorista, acao);
        capturar(motorista, prefixo + "-sem-pendencia");
        clicar(motorista, acao);

        var abertura = enviar(empresa, "/api/prestador/fretes/" + frete + "/substituicoes",
                Map.of("revisao", revisao, "novasCondicoes", "Condição de teste",
                        "justificativa", "Alteração simultânea"));
        long acordo = ((Number) abertura.get("solicitacaoAcordoId")).longValue();
        confirmar(motorista, inicio);
        esperarTexto(motorista, "Há uma alteração de acordo pendente.");
        assertThat(motorista.findElements(By.cssSelector("main [role='alert']"))).isNotEmpty();
        capturar(motorista, prefixo + "-formulario-recusado");
        clicar(motorista, "Atualizar acompanhamento");
        esperarTexto(motorista, "Há uma alteração de acordo pendente.");
        assertThat(motorista.findElements(By.xpath("//button[normalize-space()='" + acao + "']"))).isEmpty();
        if (!inicio) {
            esperarTexto(motorista, "Registrar ocorrência");
            esperarTexto(motorista, "Encerrar sem conclusão");
        }
        capturar(motorista, prefixo + "-com-pendencia");

        enviar(cliente, "/api/cliente/fretes/" + frete + "/acordos/" + acordo + "/resposta",
                Map.of("aceitar", false));
        motorista.navigate().refresh();
        clicar(motorista, acao);
        confirmar(motorista, inicio);
        esperarTexto(motorista, "FR-" + frete + " · Em execução");
        motorista.navigate().refresh();
        esperarTexto(motorista, "FR-" + frete + " · Em execução");
    }

    private void confirmar(WebDriver motorista, boolean inicio) {
        if (!inicio) {
            preencher(motorista, "Via liberada");
            motorista.findElement(By.name("confirmou")).click();
        }
        clicar(motorista, inicio ? "Confirmar início" : "Confirmar retomada");
    }

    @SuppressWarnings("unchecked")
    private Map<String, Object> enviar(WebDriver navegador, String rota, Map<String, ?> dados) {
        Object resposta = js(navegador).executeAsyncScript("""
                const [rota, dados, done] = arguments;
                fetch('/api/auth/csrf').then(r => r.json()).then(csrf => fetch(rota, {
                    method: 'POST', headers: {'Content-Type': 'application/json', [csrf.headerName]: csrf.token},
                    body: JSON.stringify(dados)
                })).then(async r => done({status: r.status, body: await r.json()}))
                   .catch(e => done({erro: String(e)}));
                """, rota, dados);
        var resultado = (Map<String, Object>) resposta;
        assertThat(resultado.get("status")).as("%s", rota).isEqualTo(200L);
        return (Map<String, Object>) resultado.get("body");
    }

    private void capturar(WebDriver motorista, String tela) throws IOException {
        var navegador = (ChromiumDriver) motorista;
        Path destino = Files.createDirectories(Path.of("target", "rf010-incremento-c", "capturas"));
        for (int largura : new int[]{320, 390, 768, 1024, 1360}) {
            navegador.executeCdpCommand("Emulation.setDeviceMetricsOverride",
                    Map.of("width", largura, "height", 850, "deviceScaleFactor", 1, "mobile", false));
            assertThat(js(motorista).executeScript("return document.documentElement.scrollWidth <= innerWidth"))
                    .as("%s a %d px", tela, largura).isEqualTo(true);
            // Inclui os cartões e o histórico abaixo da janela visível.
            Number altura = (Number) js(motorista).executeScript("return document.documentElement.scrollHeight");
            var imagem = navegador.executeCdpCommand("Page.captureScreenshot", Map.of("captureBeyondViewport", true,
                    "clip", Map.of("x", 0, "y", 0, "width", largura, "height", altura.intValue(), "scale", 1)));
            Files.write(destino.resolve(tela + "-" + largura + ".png"),
                    Base64.getDecoder().decode((String) imagem.get("data")));
        }
    }
}
