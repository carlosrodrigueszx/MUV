package com.muv.backend.system;

import com.muv.backend.config.SeleniumConfig;
import java.time.Duration;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.openqa.selenium.By;
import org.openqa.selenium.Dimension;
import org.openqa.selenium.JavascriptExecutor;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.Select;
import org.openqa.selenium.support.ui.WebDriverWait;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.ConfigDataApplicationContextInitializer;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.junit.jupiter.SpringJUnitConfig;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

@SpringJUnitConfig(classes = SeleniumConfig.class,
        initializers = ConfigDataApplicationContextInitializer.class)
@ActiveProfiles("test")
public class DriverRegistrationFailureTest {
    private static final String OPERATION_FAILED = "Entre na sua conta de gestor para continuar.";

    @Autowired
    private ObjectProvider<WebDriver> drivers;

    @Value("${selenium.base-url:http://localhost:5173}")
    private String baseUrl;

    private WebDriver driver;
    private WebDriverWait wait;

    @BeforeEach
    void setUp() {
        // O bean prototype fornece uma sessão nova, sem login anterior.
        driver = drivers.getObject();
        driver.manage().window().setSize(new Dimension(1365, 1020));
        driver.manage().timeouts().pageLoadTimeout(Duration.ofSeconds(30));
        wait = new WebDriverWait(driver, Duration.ofSeconds(15));
    }

    @AfterEach
    void tearDown() {
        if (driver != null) {
            driver.quit();
        }
    }

    @Test
    void showsOperationFailureWhenRegisteringDriverWithoutSession() {
        driver.get(baseUrl.replaceAll("/+$", "") + "/prestador/motoristas");
        wait.until(ExpectedConditions.elementToBeClickable(
                By.xpath("//button[normalize-space()='Novo motorista']"))).click();
        wait.until(ExpectedConditions.visibilityOfElementLocated(By.cssSelector("[role='dialog']")));

        fill("name", "Motorista de Teste RF003");
        ((JavascriptExecutor) driver).executeScript("""
                const campo = arguments[0];
                Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(campo, '2000-01-01');
                campo.dispatchEvent(new Event('input', {bubbles: true}));
                """, driver.findElement(field("birth")));
        new Select(driver.findElement(field("gender"))).selectByValue("masculino");
        fill("cpf", "12345678909");
        fill("cnh", "12345678901");
        new Select(driver.findElement(field("category"))).selectByValue("D");
        fill("phone", "85900000000");
        fill("email", "rf003-sem-login@example.test");
        fill("password", "SenhaTeste!123");
        fill("password-confirmation", "SenhaTeste!123");

        wait.until(ExpectedConditions.elementToBeClickable(
                By.cssSelector("[role='dialog'] button[type='submit']"))).click();

        By error = By.cssSelector("[role='dialog'] [role='alert']");
        wait.until(ExpectedConditions.textToBePresentInElementLocated(error, OPERATION_FAILED));
        assertEquals(OPERATION_FAILED, driver.findElement(error).getText());
        assertTrue(driver.findElement(By.cssSelector("[role='dialog']")).isDisplayed(),
                "O formulário deve permanecer aberto quando a operação de cadastro falha.");
    }

    @Test
    void validatesPhoneCategoriesAndIndependentPasswordVisibility() throws java.io.IOException {
        driver.get(baseUrl.replaceAll("/+$", "") + "/prestador/motoristas");
        wait.until(ExpectedConditions.elementToBeClickable(
                By.xpath("//button[normalize-space()='Novo motorista']"))).click();
        wait.until(ExpectedConditions.visibilityOfElementLocated(field("phone")));
        assertEquals(java.util.List.of("B", "AB", "D", "AD"),
                new Select(driver.findElement(field("category"))).getOptions().stream()
                        .map(option -> option.getAttribute("value")).toList());
        for (String phone : java.util.List.of("123", "00999999999", "85899999999")) {
            fill("phone", phone);
            assertEquals(false, ((JavascriptExecutor) driver).executeScript(
                    "return arguments[0].checkValidity()", driver.findElement(field("phone"))));
        }
        for (String phone : java.util.List.of("85999990000", "8534567890")) {
            fill("phone", phone);
            assertEquals(phone.length() == 11 ? "(85) 99999-0000" : "(85) 3456-7890",
                    driver.findElement(field("phone")).getAttribute("value"));
            assertEquals(true, ((JavascriptExecutor) driver).executeScript(
                    "return arguments[0].checkValidity()", driver.findElement(field("phone"))));
        }
        var country = driver.findElement(field("phone-country"));
        assertEquals("+55", country.getText());
        assertEquals("span", country.getTagName());
        fill("password", "SenhaTeste!123");
        fill("password-confirmation", "SenhaTeste!123");
        var evidence = java.nio.file.Path.of("target", "rf003-evidencias", "novo-motorista.png");
        java.nio.file.Files.createDirectories(evidence.getParent());
        java.nio.file.Files.write(evidence, ((org.openqa.selenium.TakesScreenshot) driver)
                .getScreenshotAs(org.openqa.selenium.OutputType.BYTES));
        for (String name : java.util.List.of("password", "password-confirmation")) {
            var input = driver.findElement(field(name));
            var toggle = driver.findElement(By.cssSelector("[role='dialog'] button[aria-controls='" + input.getAttribute("id") + "']"));
            assertEquals("password", input.getAttribute("type"));
            toggle.click();
            assertEquals("text", input.getAttribute("type"));
            assertEquals("true", toggle.getAttribute("aria-pressed"));
            assertEquals("SenhaTeste!123", input.getAttribute("value"));
            String other = name.equals("password") ? "password-confirmation" : "password";
            assertEquals("password", driver.findElement(field(other)).getAttribute("type"));
            toggle.click();
            assertEquals("password", input.getAttribute("type"));
        }
    }

    private By field(String name) {
        // useId() altera o prefixo entre renderizações; o sufixo identifica o campo.
        return By.cssSelector("[role='dialog'] [id$='-" + name + "']");
    }

    private void fill(String name, String value) {
        var input = wait.until(ExpectedConditions.visibilityOfElementLocated(field(name)));
        input.clear();
        input.sendKeys(value);
    }
}
