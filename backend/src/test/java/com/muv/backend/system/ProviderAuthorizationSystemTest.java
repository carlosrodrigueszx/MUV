package com.muv.backend.system;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Map;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.openqa.selenium.By;
import org.openqa.selenium.Dimension;
import org.openqa.selenium.JavascriptExecutor;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.chrome.ChromeDriver;
import org.openqa.selenium.chrome.ChromeOptions;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.Select;
import org.openqa.selenium.support.ui.WebDriverWait;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("rf001-local")
class ProviderAuthorizationSystemTest {
    private static final String BASE = "http://localhost:5173";
    private static final String PASSWORD = "SenhaRF002!24";
    @Autowired JdbcClient db;
    @Autowired PasswordEncoder passwords;
    private WebDriver driver;
    private WebDriverWait wait;

    @BeforeEach
    void setUp() {
        String hash = passwords.encode(PASSWORD);
        db.sql("""
                INSERT INTO usuario(id,nome,telefone,email,senha,is_admin) VALUES
                (902501,'Admin Selenium RF002','85902500501','admin-selenium-rf002@example.test',:hash,true),
                (902502,'Cliente Selenium RF002','85902500502','cliente-selenium-rf002@example.test',:hash,false)
                """).param("hash", hash).update();
        db.sql("INSERT INTO passageiro(id,cpf) VALUES (902502,'123.456.789-09')").update();
        ChromeOptions options = new ChromeOptions();
        options.addArguments("--headless=new", "--no-sandbox", "--disable-dev-shm-usage", "--window-size=1440,1000");
        var chrome = new ChromeDriver(options);
        driver = chrome;
        chrome.executeCdpCommand("Page.addScriptToEvaluateOnNewDocument", Map.of("source", """
                const fetchOriginal = window.fetch.bind(window);
                window.fetch = (url, options) => url ===
                    'https://servicodados.ibge.gov.br/api/v1/localidades/municipios?view=nivelado'
                    ? Promise.resolve(Response.json([
                        {"municipio-nome": "Fortaleza", "UF-sigla": "CE"},
                        {"municipio-nome": "Caucaia", "UF-sigla": "CE"}
                    ]))
                    : fetchOriginal(url, options);
                """));
        wait = new WebDriverWait(driver, Duration.ofSeconds(15));
    }

    @AfterEach
    void tearDown() {
        if (driver != null) driver.quit();
        db.sql("DELETE FROM historico_autorizacao_modalidade WHERE id_prestador=902502").update();
        db.sql("DELETE FROM autorizacao_modalidade WHERE id_prestador=902502").update();
        db.sql("DELETE FROM regiao_atuacao WHERE id_prestador=902502").update();
        db.sql("DELETE FROM vinculo_motorista WHERE prestador_id=902502").update();
        db.sql("DELETE FROM motorista WHERE usuario_id=902502").update();
        db.sql("DELETE FROM prestador_autonomo WHERE id=902502").update();
        db.sql("DELETE FROM prestador WHERE id=902502").update();
        db.sql("DELETE FROM passageiro WHERE id=902502").update();
        db.sql("DELETE FROM usuario WHERE id IN (902501,902502)").update();
    }

    @Test
    void clientRequestsAndAdminDecidesModalitiesThroughRealBrowser() {
        login("cliente-selenium-rf002@example.test");
        driver.get(BASE + "/conta");
        wait.until(ExpectedConditions.textToBePresentInElementLocated(By.tagName("h1"), "Minha conta"));
        clickButton("Adicionar perfil profissional");
        clickButton("Cadastrar prestador autônomo");
        wait.until(ExpectedConditions.visibilityOfElementLocated(By.name("cnh"))).sendKeys("12345678901");
        new Select(driver.findElement(By.name("categoria"))).selectByVisibleText("D");
        driver.findElement(By.name("validade")).sendKeys(LocalDate.now().plusYears(1)
                .format(DateTimeFormatter.ofPattern("dd/MM/uuuu")));
        driver.findElement(By.xpath("//label[normalize-space()='Sim']/input[@name='ear']")).click();
        driver.findElement(By.name("senhaAtual")).sendKeys(PASSWORD);
        clickButton("Salvar alterações");
        clickButton("Solicitar autorização");
        addRegion("Fortaleza");
        addRegion("Caucaia");
        assertThat(driver.findElement(By.name("regioes")).getDomProperty("value"))
                .isEqualTo("Fortaleza/CE; Caucaia/CE");
        driver.findElement(By.name("pessoas")).click();
        driver.findElement(By.name("encomendas")).click();
        clickButton("Enviar solicitação");
        wait.until(ExpectedConditions.textToBePresentInElementLocated(By.tagName("body"), "Solicitação enviada para análise."));
        assertThat(driver.findElement(By.tagName("body")).getText()).contains("Pessoas · Em análise", "Encomendas · Em análise");

        switchAccount("admin-selenium-rf002@example.test");
        driver.get(BASE + "/admin/prestadores");
        wait.until(ExpectedConditions.textToBePresentInElementLocated(By.tagName("h1"), "Autorizações de prestadores"));
        decide("Pessoas", "Aprovar pessoas", "Dados pessoais conferidos.");
        wait.until(ExpectedConditions.textToBePresentInElementLocated(By.tagName("body"), "Autorização concedida."));
        decide("Encomendas", "Rejeitar", "Documentação de carga incompleta.");
        wait.until(ExpectedConditions.textToBePresentInElementLocated(By.tagName("body"), "Solicitação rejeitada."));

        switchAccount("cliente-selenium-rf002@example.test");
        driver.get(BASE + "/conta");
        wait.until(ExpectedConditions.textToBePresentInElementLocated(By.tagName("body"), "Pessoas · Autorizado"));
        assertThat(driver.findElement(By.tagName("body")).getText())
                .contains("Encomendas · Rejeitado", "Dados pessoais conferidos.", "Documentação de carga incompleta.");

        driver.manage().window().setSize(new Dimension(390, 844));
        driver.navigate().refresh();
        wait.until(ExpectedConditions.textToBePresentInElementLocated(By.tagName("h1"), "Minha conta"));
        Number overflow = (Number) ((JavascriptExecutor) driver).executeScript(
                "return Math.max(0, document.documentElement.scrollWidth - window.innerWidth)");
        assertThat(overflow.intValue()).isZero();
    }

    private void addRegion(String city) {
        wait.until(ExpectedConditions.visibilityOfElementLocated(By.cssSelector("[role='combobox']")))
                .sendKeys(city);
        wait.until(ExpectedConditions.elementToBeClickable(
                By.xpath("//*[@role='option' and normalize-space(.)='" + city + "/CE']"))).click();
    }

    private void clickButton(String label) {
        wait.until(ExpectedConditions.elementToBeClickable(
                By.xpath("//button[normalize-space(.)='" + label + "']"))).click();
    }

    private void decide(String modality, String action, String reason) {
        WebElement row = wait.until(ExpectedConditions.elementToBeClickable(By.xpath(
                "//button[contains(.,'Cliente Selenium RF002') and contains(.,'" + modality + "')]")));
        row.click();
        WebElement textarea = wait.until(ExpectedConditions.visibilityOfElementLocated(By.tagName("textarea")));
        textarea.sendKeys(reason);
        driver.findElement(By.xpath("//button[contains(normalize-space(.),'" + action + "')]")).click();
    }

    private void switchAccount(String email) {
        driver.manage().deleteAllCookies();
        login(email);
    }

    private void login(String email) {
        driver.get(BASE + "/entrar");
        wait.until(ExpectedConditions.visibilityOfElementLocated(By.name("email"))).sendKeys(email);
        driver.findElement(By.name("senha")).sendKeys(PASSWORD);
        driver.findElement(By.cssSelector("form button[type='submit'], form button:not([type])")).click();
        wait.until(ExpectedConditions.not(ExpectedConditions.urlContains("/entrar")));
    }
}
