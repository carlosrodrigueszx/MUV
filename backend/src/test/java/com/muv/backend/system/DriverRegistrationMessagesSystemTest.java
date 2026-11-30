package com.muv.backend.system;

import com.muv.backend.config.SeleniumConfig;
import java.time.Duration;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.openqa.selenium.*;
import org.openqa.selenium.chromium.ChromiumDriver;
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
class DriverRegistrationMessagesSystemTest {
    @Autowired ObjectProvider<WebDriver> drivers;
    @Value("${selenium.base-url:http://localhost:5173}") String baseUrl;
    WebDriver driver;
    WebDriverWait wait;

    @BeforeEach void open() {
        driver = drivers.getObject();
        driver.manage().window().setSize(new Dimension(1365, 1020));
        wait = new WebDriverWait(driver, Duration.ofSeconds(15));
        ((ChromiumDriver) driver).executeCdpCommand("Page.addScriptToEvaluateOnNewDocument", Map.of("source", """
                const originalFetch = window.fetch.bind(window);
                window.rf003Error = {status: 400, detail: 'Informe um CPF valido.'};
                window.fetch = async (input, options) => {
                  const url = new URL(typeof input === 'string' ? input : input.url, location.origin);
                  if (!url.pathname.startsWith('/api/')) return originalFetch(input, options);
                  const reply = (body, status = 200) => new Response(JSON.stringify(body), {
                    status, headers: {'Content-Type': 'application/json'}
                  });
                  if (url.pathname === '/api/prestadores/motoristas/perfil') return reply({id: 1, nomeFantasia: 'Empresa Teste'});
                  if (url.pathname === '/api/auth/csrf') return reply({headerName: 'X-CSRF-TOKEN', token: 'token-teste'});
                  if (url.pathname === '/api/prestadores/1/motoristas') {
                    if (options?.method !== 'POST') return reply([]);
                    if (window.rf003Error.status === 0) throw new TypeError('Failed to fetch SEGREDO_TECNICO');
                    return reply({detail: window.rf003Error.detail}, window.rf003Error.status);
                  }
                  return reply({}, 401);
                };
                """));
        driver.get(baseUrl + "/prestador/motoristas");
        wait.until(ExpectedConditions.elementToBeClickable(By.xpath("//button[normalize-space()='Novo motorista']"))).click();
        wait.until(ExpectedConditions.visibilityOfElementLocated(field("name"))).sendKeys("Motorista de Teste");
        ((JavascriptExecutor) driver).executeScript("""
                Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(arguments[0], '1990-01-01');
                arguments[0].dispatchEvent(new Event('input', {bubbles: true}));
                """, driver.findElement(field("birth")));
        driver.findElement(field("cpf")).sendKeys("12345678909");
        driver.findElement(field("cnh")).sendKeys("12345678900");
        driver.findElement(field("phone")).sendKeys("85999990000");
        driver.findElement(field("email")).sendKeys("motorista@example.test");
        driver.findElement(field("password")).sendKeys("SenhaTeste!123");
        driver.findElement(field("password-confirmation")).sendKeys("SenhaTeste!123");
    }
    @AfterEach void close() { if (driver != null) driver.quit(); }

    @Test void showsActionableErrorsAndKeepsFormData() {
        for (Object[] item : new Object[][]{
                {400, "Informe uma data de nascimento valida e anterior a hoje.", "anterior a hoje"},
                {409, "CPF ja cadastrado. Utilize Buscar motorista para vincular o cadastro existente.", "Buscar motorista"},
                {403, null, "Entre novamente"},
                {500, "SQL tabela_motorista senha=SEGREDO_TECNICO", "Tente novamente"},
                {0, null, "Verifique sua conex"}}) {
            ((JavascriptExecutor) driver).executeScript("window.rf003Error = {status: arguments[0], detail: arguments[1]}", item[0], item[1]);
            By submit = By.cssSelector("[role='dialog'] button[type='submit']");
            wait.until(ExpectedConditions.elementToBeClickable(submit)).click();
            By alert = By.cssSelector("[role='dialog'] [role='alert']");
            wait.until(ExpectedConditions.textToBePresentInElementLocated(alert, (String) item[2]));
            String message = driver.findElement(alert).getText();
            assertFalse(message.contains("SEGREDO_TECNICO"));
            assertFalse(message.contains("SQL"));
            assertEquals("Motorista de Teste", driver.findElement(field("name")).getAttribute("value"));
            assertEquals("motorista@example.test", driver.findElement(field("email")).getAttribute("value"));
            assertTrue(driver.findElement(By.cssSelector("[role='dialog']")).isDisplayed());
        }
    }

    private By field(String name) { return By.cssSelector("[role='dialog'] [id$='-" + name + "']"); }
}
