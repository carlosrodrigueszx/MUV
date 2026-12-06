package com.muv.backend.system;

import com.muv.backend.testsupport.AdminConsultationFixture;
import java.time.Duration;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfSystemProperty;
import org.openqa.selenium.By;
import org.openqa.selenium.Dimension;
import org.openqa.selenium.JavascriptExecutor;
import org.openqa.selenium.Keys;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.support.ui.Select;
import org.openqa.selenium.support.ui.WebDriverWait;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

import static org.assertj.core.api.Assertions.assertThat;
import static org.openqa.selenium.support.ui.ExpectedConditions.*;

@EnabledIfSystemProperty(named = "muv.admin.e2e", matches = "true")
@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.DEFINED_PORT,
        properties = "selenium.headless=true")
@ActiveProfiles("rf011-test")
class AdminConsultationNavigationTest {
    private static final String SCHEMA = "admin_browser_" + UUID.randomUUID().toString().replace("-", "");
    private final String fixturePassword = UUID.randomUUID().toString();

    @DynamicPropertySource
    static void isolatedSchema(DynamicPropertyRegistry properties) {
        properties.add("spring.flyway.schemas", () -> SCHEMA);
        properties.add("spring.flyway.default-schema", () -> SCHEMA);
        properties.add("spring.datasource.hikari.connection-init-sql", () -> "SET search_path TO " + SCHEMA);
    }

    @Autowired ObjectProvider<WebDriver> drivers;
    @Autowired JdbcClient db;
    @Autowired PasswordEncoder passwords;
    @Value("${selenium.base-url}") String base;

    @Test
    void opensRealModulesFiltersWithoutLosingKeyboardAccessAndDeniesOtherProfiles() {
        AdminConsultationFixture.insert(db, passwords.encode(fixturePassword));
        db.sql("""
                INSERT INTO usuario (id, nome, telefone, email, senha)
                SELECT 32500+n, 'Perfil muito longo ' || repeat('Z', 65) || n,
                       '85900325' || lpad(n::text, 3, '0'), 'perfil-' || n || '@example.test', 'fixture'
                FROM generate_series(1, 21) n
                """).update();
        var driver = drivers.getObject();
        try {
            var wait = new WebDriverWait(driver, Duration.ofSeconds(15));
            driver.get(base + "/admin/fretes/32234");
            wait.until(urlToBe(base + "/admin/login"));
            login(driver, wait, "cliente");
            wait.until(visibilityOfElementLocated(By.cssSelector("[role='alert']")));
            assertThat(driver.getCurrentUrl()).isEqualTo(base + "/admin/login");

            driver.manage().deleteAllCookies();
            driver.navigate().refresh();
            login(driver, wait, "admin");
            wait.until(urlToBe(base + "/admin"));
            wait.until(textToBePresentInElementLocated(By.tagName("main"), "Distribuição dos fretes"));
            var script = (JavascriptExecutor) driver;

            for (int width : new int[]{320, 375, 768, 1440}) {
                driver.manage().window().setSize(new Dimension(width, 900));
                assertThat(script.executeScript(
                        "return document.documentElement.scrollWidth <= document.documentElement.clientWidth"))
                        .as("overflow at %s px", width).isEqualTo(true);
            }

            wait.until(elementToBeClickable(By.cssSelector("main a[href='/admin/usuarios']"))).click();
            wait.until(textToBePresentInElementLocated(By.tagName("main"), "usuários encontrados"));
            driver.findElement(By.name("termo")).sendKeys("Perfil muito longo");
            driver.findElement(By.cssSelector("form button[type=submit]")).click();
            wait.until(textToBePresentInElementLocated(By.tagName("main"), "21 usuários encontrados"));
            wait.until(elementToBeClickable(By.xpath("//button[.='Próxima']"))).click();
            wait.until(urlContains("pagina=1"));
            wait.until(elementToBeClickable(By.cssSelector("main [aria-label^='Consultar usuário']"))).click();
            wait.until(elementToBeClickable(By.linkText("Voltar aos usuários"))).click();
            wait.until(urlContains("pagina=1"));
            wait.until(textToBePresentInElementLocated(By.tagName("main"), "Página 2 de 2"));
            assertThat(driver.findElement(By.name("termo")).getDomProperty("value")).isEqualTo("Perfil muito longo");
            driver.findElement(By.cssSelector("form button[type=reset]")).click();
            wait.until(urlToBe(base + "/admin/usuarios"));
            wait.until(textToBePresentInElementLocated(By.tagName("main"), "Autônomo Fictício"));
            var search = driver.findElement(By.name("termo"));
            search.sendKeys("Empresa");
            search.sendKeys(Keys.ENTER);
            wait.until(textToBePresentInElementLocated(By.cssSelector("main [role='status']"), "1 resultado"));
            wait.until(elementToBeClickable(By.cssSelector("[aria-label^='Consultar usuário']"))).sendKeys(Keys.ENTER);
            wait.until(textToBePresentInElementLocated(By.tagName("main"), "Autorizações por modalidade"));
            assertThat(driver.findElement(By.tagName("main")).getText()).contains("**.***.***/****-03");

            driver.get(base + "/admin/fretes");
            var state = wait.until(visibilityOfElementLocated(By.name("situacao")));
            new Select(state).selectByValue("INTERROMPIDO");
            driver.findElement(By.cssSelector("form button[type=submit]")).click();
            wait.until(textToBePresentInElementLocated(By.cssSelector("main [role='status']"), "1 resultado"));
            wait.until(elementToBeClickable(By.cssSelector("[aria-label='Consultar frete nº 32234']"))).click();
            wait.until(textToBePresentInElementLocated(By.tagName("main"), "Motorista Fictício"));
            assertThat(driver.findElement(By.tagName("main")).getText()).doesNotContain("Descrição privada");

            driver.get(base + "/admin");
            wait.until(elementToBeClickable(By.cssSelector("main a[href$='situacao=CONCLUIDO']"))).click();
            wait.until(elementToBeClickable(By.cssSelector("[aria-label='Consultar frete nº 32235']")));
            assertThat(driver.findElements(By.cssSelector("[aria-label='Consultar frete nº 32236']"))).isEmpty();
            assertThat(driver.findElements(By.cssSelector("form input[type=date]"))).isEmpty();
            assertThat(new Select(driver.findElement(By.name("situacao"))).getFirstSelectedOption()
                    .getDomProperty("value")).isEqualTo("CONCLUIDO");
            wait.until(elementToBeClickable(By.cssSelector("[aria-label='Consultar frete nº 32235']"))).click();
            wait.until(textToBePresentInElementLocated(By.tagName("main"), "Conclusão informada"));
            wait.until(elementToBeClickable(By.cssSelector("main a[href$='situacao=CONCLUIDO']"))).click();
            wait.until(urlToBe(base + "/admin/historico?situacao=CONCLUIDO"));
            driver.findElement(By.cssSelector("form button[type=reset]")).click();
            wait.until(urlToBe(base + "/admin/historico"));
            wait.until(elementToBeClickable(By.cssSelector("[aria-label='Consultar frete nº 32236']")));
            wait.until(elementToBeClickable(By.cssSelector("aside a[href='/admin/prestadores']")))
                    .sendKeys(Keys.ENTER);
            wait.until(urlToBe(base + "/admin/prestadores"));
            wait.until(textToBePresentInElementLocated(By.tagName("main"), "Autorizações"));
            wait.until(elementToBeClickable(By.cssSelector("header summary"))).sendKeys(Keys.ENTER);
            wait.until(elementToBeClickable(By.xpath("//button[normalize-space(.)='Sair']"))).sendKeys(Keys.ENTER);
            wait.until(urlToBe(base + "/admin/login"));
            driver.get(base + "/admin");
            wait.until(urlToBe(base + "/admin/login"));
        } finally {
            driver.quit();
        }
    }

    private void login(WebDriver driver, WebDriverWait wait, String account) {
        wait.until(visibilityOfElementLocated(By.name("email"))).sendKeys(account + ".consulta@example.test");
        driver.findElement(By.name("senha")).sendKeys(fixturePassword);
        driver.findElement(By.cssSelector("form button[type=submit]")).click();
    }
}
