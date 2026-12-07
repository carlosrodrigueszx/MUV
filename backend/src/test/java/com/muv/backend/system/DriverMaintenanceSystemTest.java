package com.muv.backend.system;

import com.muv.backend.dto.MotoristaCadastroRequest;
import com.muv.backend.repository.AuthRepository;
import com.muv.backend.service.DriverLinkingService;
import java.time.Duration;
import java.time.LocalDate;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.openqa.selenium.By;
import org.openqa.selenium.Dimension;
import org.openqa.selenium.Keys;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.WebDriverWait;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.DEFINED_PORT)
@ActiveProfiles("test")
@DirtiesContext
@TestPropertySource(properties = {
    "muv.auth.passenger-key=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA==",
    "muv.driver.personal-key=AQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQ=="
})
class DriverMaintenanceSystemTest {
    private static final String GESTOR_EMAIL = "rf003-gestor-sistema@example.test";
    private static final String MOTORISTA_EMAIL = "rf003-motorista-sistema@example.test";
    private static final String SENHA = "Teste-rf003!123";

    @Autowired AuthRepository accounts;
    @Autowired DriverLinkingService linking;
    @Autowired PasswordEncoder passwords;
    @Autowired JdbcTemplate jdbc;
    @Autowired ObjectProvider<WebDriver> browsers;
    @Value("${selenium.base-url}") String baseUrl;

    private WebDriver browser;
    private Long empresaId;
    private Long motoristaId;
    private Long contaMotoristaId;

    @Test
    void editaMantemDadosAposAtualizarPaginaERemoveSomenteOVinculo() {
        empresaId = accounts.insertAccount("Gestor RF003", "85999990000", GESTOR_EMAIL, passwords.encode(SENHA));
        accounts.recordTermsAcceptance(empresaId);
        accounts.insertProvider(empresaId);
        accounts.insertCompany(empresaId, "33333333000133", "Empresa RF003", "Empresa RF003");
        var motorista = linking.cadastrarEVincularMotorista(empresaId, new MotoristaCadastroRequest(
                "Motorista Original", "5585999990000", "98300300005", "B", "52998224725",
                LocalDate.of(1990, 1, 1), "masculino", MOTORISTA_EMAIL, SENHA, SENHA, null)).getMotorista();
        motoristaId = motorista.getId();
        contaMotoristaId = motorista.getUsuarioId();

        browser = browsers.getObject();
        browser.manage().window().setSize(new Dimension(1365, 1020));
        var wait = new WebDriverWait(browser, Duration.ofSeconds(20));
        browser.get(baseUrl + "/entrar");
        wait.until(ExpectedConditions.visibilityOfElementLocated(By.name("email"))).sendKeys(GESTOR_EMAIL);
        browser.findElement(By.name("senha")).sendKeys(SENHA);
        browser.findElement(By.cssSelector("form button:not([type='button'])")).click();
        wait.until(ExpectedConditions.not(ExpectedConditions.urlContains("/entrar")));

        browser.get(baseUrl + "/prestador/motoristas");
        wait.until(ExpectedConditions.elementToBeClickable(acao("Editar Motorista Original"))).click();
        var nome = wait.until(ExpectedConditions.visibilityOfElementLocated(campo("name")));
        assertEquals("Motorista Original", nome.getDomProperty("value"));
        assertEquals("529.982.247-25", browser.findElement(campo("cpf")).getDomProperty("value"));
        assertEquals(MOTORISTA_EMAIL, browser.findElement(campo("email")).getDomProperty("value"));
        assertEquals("true", browser.findElement(campo("email")).getDomProperty("readOnly"));
        assertFalse(browser.findElement(campo("password")).isEnabled());
        nome.sendKeys(Keys.chord(Keys.CONTROL, "a"), "Motorista Atualizado");
        wait.until(ExpectedConditions.elementToBeClickable(By.cssSelector("[role='dialog'] button[type='submit']"))).click();
        wait.until(ExpectedConditions.invisibilityOfElementLocated(By.cssSelector("[role='dialog']")));

        browser.navigate().refresh();
        var remover = acao("Remover Motorista Atualizado");
        wait.until(ExpectedConditions.elementToBeClickable(remover)).click();
        wait.until(ExpectedConditions.elementToBeClickable(By.xpath("//dialog//button[normalize-space()='Cancelar']"))).click();
        wait.until(ExpectedConditions.invisibilityOfElementLocated(By.cssSelector("dialog[open]")));
        wait.until(ExpectedConditions.elementToBeClickable(remover)).click();
        wait.until(ExpectedConditions.elementToBeClickable(By.xpath("//dialog//button[normalize-space()='Remover motorista']"))).click();
        wait.until(ExpectedConditions.textToBePresentInElementLocated(By.tagName("main"), "Nenhum motorista encontrado."));
        assertTrue(linking.listarMotoristasPorPrestador(empresaId).isEmpty());
        assertEquals("Motorista Atualizado", accounts.findAccount(MOTORISTA_EMAIL).orElseThrow().nome());
    }

    @AfterEach
    void limpar() {
        if (browser != null) browser.quit();
        if (motoristaId != null) {
            jdbc.update("DELETE FROM vinculo_motorista WHERE prestador_id = ? AND motorista_id = ?", empresaId, motoristaId);
            jdbc.update("DELETE FROM motorista WHERE id = ?", motoristaId);
            jdbc.update("DELETE FROM usuario WHERE id = ?", contaMotoristaId);
        }
        if (empresaId != null) {
            jdbc.update("DELETE FROM prestador_empresa WHERE id = ?", empresaId);
            jdbc.update("DELETE FROM prestador WHERE id = ?", empresaId);
            jdbc.update("DELETE FROM usuario WHERE id = ?", empresaId);
        }
    }

    private By acao(String label) { return By.cssSelector("button[aria-label='" + label + "']"); }

    private By campo(String nome) { return By.cssSelector("[role='dialog'] [id$='-" + nome + "']"); }
}
