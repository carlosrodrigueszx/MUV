package com.muv.backend.system;

import com.muv.backend.config.SeleniumConfig;
import java.time.Duration;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.JavascriptExecutor;
import org.openqa.selenium.chromium.ChromiumDriver;
import java.util.Map;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.WebDriverWait;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.ConfigDataApplicationContextInitializer;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;
import static org.junit.jupiter.api.Assertions.*;

@SpringJUnitConfig(classes = SeleniumConfig.class,
        initializers = ConfigDataApplicationContextInitializer.class)
@ActiveProfiles("test")
class DriverIdentifierSystemTest {
    @Autowired ObjectProvider<WebDriver> drivers;
    @Value("${selenium.base-url:http://localhost:5173}") String baseUrl;
    WebDriver driver;
    WebDriverWait wait;
    final By field = By.id("driver-identifier");
    final By submit = By.xpath("//button[normalize-space()='Buscar motorista']");

    @BeforeEach void open() {
        driver = drivers.getObject();
        wait = new WebDriverWait(driver, Duration.ofSeconds(15));
        // Respostas controladas: este teste de interface nao consulta contas reais.
        ((ChromiumDriver) driver).executeCdpCommand("Page.addScriptToEvaluateOnNewDocument", Map.of("source", """
                const originalFetch = window.fetch.bind(window);
                window.rf003Identifiers = [];
                window.fetch = async (input, options) => {
                  const url = new URL(typeof input === 'string' ? input : input.url, location.origin);
                  if (!url.pathname.startsWith('/api/')) return originalFetch(input, options);
                  const reply = (body, status = 200) => new Response(JSON.stringify(body), {
                    status, headers: {'Content-Type': 'application/json'}
                  });
                  if (url.pathname === '/api/prestadores/motoristas/perfil')
                    return reply({id: 1, nomeFantasia: 'Empresa Teste'});
                  if (url.pathname === '/api/prestadores/1/motoristas') return reply([]);
                  if (url.pathname === '/api/prestadores/1/motoristas/busca') {
                    window.rf003Identifiers.push(url.searchParams.get('identifier'));
                    return reply({detail: 'Motorista nao encontrado.'}, 404);
                  }
                  return reply({}, 401);
                };
                """));
        driver.get(baseUrl + "/prestador/motoristas");
        wait.until(ExpectedConditions.visibilityOfElementLocated(field));
    }
    @AfterEach void close() { if (driver != null) driver.quit(); }

    @Test void formatsOnlyOnSearchAndPreservesNumericEmails() {
        var input = driver.findElement(field);
        input.sendKeys("12345678909");
        assertEquals("12345678909", input.getAttribute("value"));
        driver.findElement(submit).click();
        wait.until(d -> "123.456.789-09".equals(d.findElement(field).getAttribute("value")));
        wait.until(d -> "123.456.789-09".equals(lastLookup()));
        for (String email : new String[]{"123456789012@example.com", "123.456@example.com"}) {
            input.clear(); input.sendKeys(email);
            assertEquals(email, input.getAttribute("value"));
            wait.until(ExpectedConditions.elementToBeClickable(submit)).click();
            assertEquals(email, input.getAttribute("value"));
            assertEquals("false", input.getAttribute("aria-invalid"));
            wait.until(d -> email.equals(lastLookup()));
            wait.until(ExpectedConditions.elementToBeClickable(submit));
        }
    }

    @Test void rejectsUnknownFormatAndClearsValidationWhenEditing() {
        var input = driver.findElement(field);
        for (String invalid : new String[]{"123456789012", "motorista@", "texto sem formato"}) {
            input.clear(); input.sendKeys(invalid);
            wait.until(ExpectedConditions.elementToBeClickable(submit)).click();
            wait.until(ExpectedConditions.visibilityOfElementLocated(By.id("driver-identifier-error")));
            assertEquals("true", input.getAttribute("aria-invalid"));
            assertEquals(invalid, input.getAttribute("value"));
            assertEquals(0L, ((Number) ((JavascriptExecutor) driver).executeScript("return window.rf003Identifiers.length")).longValue());
            input.sendKeys("x");
            assertEquals("false", input.getAttribute("aria-invalid"));
            assertTrue(driver.findElements(By.id("driver-identifier-error")).isEmpty());
        }
    }

    private Object lastLookup() {
        return ((JavascriptExecutor) driver).executeScript("return window.rf003Identifiers.at(-1)");
    }
}
