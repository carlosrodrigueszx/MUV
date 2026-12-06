package com.muv.backend.system;

import static org.assertj.core.api.Assertions.assertThat;
import static org.openqa.selenium.support.ui.ExpectedConditions.*;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.time.YearMonth;
import java.time.ZoneId;
import java.util.UUID;
import java.util.logging.Level;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import org.openqa.selenium.By;
import org.openqa.selenium.Dimension;
import org.openqa.selenium.Keys;
import org.openqa.selenium.OutputType;
import org.openqa.selenium.TakesScreenshot;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.interactions.Actions;
import org.openqa.selenium.logging.LogType;
import org.openqa.selenium.support.ui.Select;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.jdbc.Sql;

@EnabledIfSystemProperty(named = "muv.agenda.e2e", matches = "true")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.DEFINED_PORT,
        properties = "selenium.headless=true")
@ActiveProfiles("rf010-test")
@Sql(scripts = "/db/rf010-consulta.sql", executionPhase = Sql.ExecutionPhase.BEFORE_TEST_CLASS)
class AgendaMotoristaNavigationTest extends NavegacaoExecucaoFixture {
    private static final String SCHEMA = "agenda_browser_" + UUID.randomUUID().toString().replace("-", "");

    @DynamicPropertySource
    static void esquema(DynamicPropertyRegistry properties) {
        properties.add("spring.flyway.schemas", () -> SCHEMA);
        properties.add("spring.flyway.default-schema", () -> SCHEMA);
        properties.add("spring.datasource.hikari.connection-init-sql", () -> "SET search_path TO " + SCHEMA);
    }

    @Test
    void criaEditaEExcluiSerieEmDesktopECelular() throws Exception {
        db.sql("""
                UPDATE solicitacao_frete
                SET data_hora_pretendida = (CURRENT_TIMESTAMP AT TIME ZONE 'America/Fortaleza')::date
                        + INTERVAL '7 days 9 hours',
                    retorno_previsto = (CURRENT_TIMESTAMP AT TIME ZONE 'America/Fortaleza')::date
                        + INTERVAL '7 days 15 hours'
                WHERE id = 910041
                """).update();
        var driver = entrar("atual");
        try {
            driver.manage().window().setSize(new Dimension(1440, 1040));
            var wait = espera(driver);
            wait.until(elementToBeClickable(By.cssSelector("aside a[href='/motorista/agenda']"))).click();
            wait.until(urlToBe(base + "/motorista/agenda"));
            var details = wait.until(visibilityOfElementLocated(By.linkText("Ver detalhes da reserva →")));
            assertThat(details.getDomAttribute("href")).isEqualTo("/motorista/fretes/910061/execucao");
            var month = YearMonth.now(ZoneId.of("America/Fortaleza"));
            String nextMonth = "/api/auth/agenda-motorista?mes=" + month.plusMonths(1) + "-01";
            wait.until(d -> agendaReads(d, nextMonth) == 1);
            long initialReads = agendaReads(driver, "/api/auth/agenda-motorista");
            wait.until(elementToBeClickable(By.cssSelector("button[aria-label='Próximo mês']"))).click();
            wait.until(elementToBeClickable(By.cssSelector("button[aria-label='Mês anterior']"))).click();
            assertThat(agendaReads(driver, nextMonth)).isEqualTo(1);
            assertThat(agendaReads(driver, "/api/auth/agenda-motorista")).isEqualTo(initialReads);
            wait.until(elementToBeClickable(By.cssSelector("button[aria-current='date']"))).click();
            assertThat(driver.findElements(By.xpath("//button[normalize-space()='Bloquear horário']"))).isEmpty();
            var selector = By.cssSelector("#agenda-editor-heading");
            wait.until(textToBe(selector, "Bloquear horário"));
            driver.findElement(By.cssSelector("main input[type='checkbox']")).click();
            driver.findElement(By.cssSelector("main input[type='text']")).sendKeys("Revisão do veículo");
            new Select(driver.findElement(By.cssSelector("main select"))).selectByVisibleText("Toda semana");
            clicar(driver, "Salvar bloqueio");
            wait.until(visibilityOfElementLocated(By.xpath("//button[normalize-space()='Dia bloqueado']")));
            wait.until(textToBe(selector, "Horário bloqueado"));
            assertThat(driver.findElement(By.tagName("main")).getText()).doesNotContain("Bloqueio salvo");
            assertThat(agendaReads(driver, "/api/auth/agenda-motorista?mes=" + month + "-01")).isZero();
            String path = System.getProperty("muv.agenda.screenshot");
            if (path != null) {
                js(driver).executeScript("window.scrollTo(0, 0)");
                Files.write(Path.of(path), ((TakesScreenshot) driver).getScreenshotAs(OutputType.BYTES));
            }

            driver.navigate().refresh();
            wait.until(textToBe(selector, "Horário bloqueado"));
            var reason = driver.findElement(By.cssSelector("main input[type='text']"));
            assertThat(reason.getDomProperty("value")).isEqualTo("Revisão do veículo");
            reason.clear();
            reason.sendKeys("Compromisso pessoal");
            clicar(driver, "Salvar bloqueio");
            wait.until(elementToBeClickable(By.xpath("//button[normalize-space()='Dia bloqueado']"))).click();
            wait.until(textToBePresentInElementLocated(By.cssSelector("dialog[open]"), "Compromisso pessoal"));
            clicar(driver, "Fechar");

            var availability = By.cssSelector("[role='switch']");
            wait.until(elementToBeClickable(availability)).click();
            wait.until(attributeToBe(availability, "aria-checked", "false"));
            driver.navigate().refresh();
            wait.until(attributeToBe(availability, "aria-checked", "false"));
            wait.until(elementToBeClickable(availability)).click();
            wait.until(attributeToBe(availability, "aria-checked", "true"));

            driver.manage().window().setSize(new Dimension(390, 844));
            wait.until(elementToBeClickable(By.cssSelector("button[aria-label='Próximo mês']"))).click();
            var occurrence = wait.until(elementToBeClickable(By.xpath("//button[normalize-space()='Dia bloqueado']")));
            occurrence.click();
            clicar(driver, "Editar bloqueio");
            wait.until(textToBe(selector, "Horário bloqueado"));
            assertThat(driver.findElement(By.cssSelector("main input[type='text']")).getDomProperty("value"))
                    .isEqualTo("Compromisso pessoal");
            clicar(driver, "Remover série de bloqueios");
            esperarTexto(driver, "Bloqueio removido");
            wait.until(invisibilityOfElementLocated(By.xpath("//button[normalize-space()='Dia bloqueado']")));
            assertThat(js(driver).executeScript("return document.documentElement.scrollWidth <= window.innerWidth"))
                    .isEqualTo(true);
            assertThat(driver.manage().logs().get(LogType.BROWSER).getAll())
                    .noneMatch(entry -> entry.getLevel().equals(Level.SEVERE)
                            && (entry.getMessage().contains("/api/auth/agenda-motorista")
                                || entry.getMessage().contains("Uncaught")));
        } finally {
            driver.quit();
        }
    }

    private long agendaReads(WebDriver driver, String path) {
        return ((Number) js(driver).executeScript("""
                return performance.getEntriesByName(new URL(arguments[0], location.origin).href).length;
                """, path)).longValue();
    }

    @Test
    void selecionaCelulaInteiraEAbreCadaEventoDoMesmoDia() {
        var hoje = LocalDate.now(ZoneId.of("America/Fortaleza"));
        db.sql("""
                UPDATE solicitacao_frete SET data_hora_pretendida = :partida, retorno_previsto = :retorno
                WHERE id = 910044
                """).param("partida", hoje.atTime(9, 0)).param("retorno", hoje.atTime(11, 0)).update();
        db.sql("""
                INSERT INTO agenda_bloqueio (id, usuario_id, data, inicio, fim, motivo, semanal)
                VALUES (:primeiro, 910007, :hoje, '13:00', '14:00', 'Revisão do veículo', false),
                       (:segundo, 910007, :hoje, '19:00', '23:00', 'Compromisso pessoal', false)
                """).param("primeiro", UUID.randomUUID()).param("segundo", UUID.randomUUID())
                .param("hoje", hoje).update();
        db.sql("""
                INSERT INTO solicitacao_frete (id, modalidade, data_hora_pretendida,
                    status, id_passageiro, endereco_origem_id, endereco_destino_id)
                VALUES (910045, 'PESSOA', :partida, 'ABERTA', 910001, 910031, 910032)
                """).param("partida", hoje.atTime(17, 0)).update();
        db.sql("""
                INSERT INTO proposta (status, valor, condicoes, id_solicitacao, id_prestador)
                VALUES ('ENVIADA', 100, 'Negociação em andamento', 910045, 910007)
                """).update();

        var driver = entrar("autonomo");
        try {
            driver.manage().window().setSize(new Dimension(1440, 1040));
            driver.get(base + "/motorista/agenda");
            var wait = espera(driver);
            var outroDia = hoje.getDayOfMonth() == 1 ? hoje.withDayOfMonth(2) : hoje.withDayOfMonth(1);
            var celula = wait.until(visibilityOfElementLocated(By.xpath("//time[@datetime='" + outroDia + "']/../..")));
            var botaoDia = celula.findElement(By.cssSelector("button[aria-pressed]"));
            js(driver).executeScript("arguments[0].scrollIntoView({block:'center'})", botaoDia);
            String fundoOriginal = celula.getCssValue("background-color");
            var mouse = new Actions(driver).moveToElement(botaoDia, 0, botaoDia.getSize().getHeight() / 2 - 5);
            mouse.perform();
            wait.until(d -> !fundoOriginal.equals(celula.getCssValue("background-color")));
            new Actions(driver).click().perform();
            assertThat(botaoDia.getDomAttribute("aria-pressed")).isEqualTo("true");

            var eventos = wait.until(numberOfElementsToBe(By.xpath("//time[@datetime='" + hoje
                    + "']/../../button[@aria-haspopup='dialog']"), 4));
            assertThat(eventos.get(0).getText()).contains("09:00", "Santos");
            assertThat(eventos.get(1).getText()).contains("13:00", "14:00");
            assertThat(eventos.get(2).getText()).contains("17:00", "Santos");
            assertThat(eventos.get(3).getText()).contains("19:00", "23:00");

            var modal = By.cssSelector("dialog[open]");
            eventos.get(0).click();
            assertThat(wait.until(visibilityOfElementLocated(modal)).getText())
                    .contains("Frete confirmado", "Fortaleza → Santos", "Cliente Teste", "09:00", "11:00");
            new Actions(driver).sendKeys(Keys.ESCAPE).perform();
            wait.until(invisibilityOfElementLocated(modal));
            eventos.get(1).click();
            assertThat(wait.until(visibilityOfElementLocated(modal)).getText())
                    .contains("13:00 às 14:00", "Revisão do veículo");
            clicar(driver, "Fechar");
            wait.until(invisibilityOfElementLocated(modal));
            eventos.get(2).click();
            assertThat(wait.until(visibilityOfElementLocated(modal)).findElement(By.linkText("Ver negociação"))
                    .getDomAttribute("href")).isEqualTo("/prestador/autonomo/solicitacoes/910045/avaliacao");
            clicar(driver, "Fechar");
            wait.until(invisibilityOfElementLocated(modal));

            driver.manage().window().setSize(new Dimension(390, 844));
            eventos.get(3).click();
            assertThat(wait.until(visibilityOfElementLocated(modal)).getText())
                    .contains("19:00 às 23:00", "Compromisso pessoal");
            clicar(driver, "Editar bloqueio");
            wait.until(textToBe(By.cssSelector("#agenda-editor-heading"), "Horário bloqueado"));
            assertThat(driver.findElement(By.cssSelector("main input[type='text']")).getDomProperty("value"))
                    .isEqualTo("Compromisso pessoal");
            driver.findElement(By.cssSelector("button[aria-current='date']")).sendKeys(Keys.ENTER);
            driver.findElement(By.cssSelector("main input[type='checkbox']")).click();
            esperarTexto(driver, "O período coincide com um bloqueio existente.");
            assertThat(driver.findElement(By.xpath("//button[normalize-space()='Salvar bloqueio']")).isEnabled())
                    .isFalse();
            assertThat(js(driver).executeScript("return document.documentElement.scrollWidth <= window.innerWidth"))
                    .isEqualTo(true);
        } finally {
            driver.quit();
        }
    }
}
