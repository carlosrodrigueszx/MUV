package com.muv.backend.system;

import static org.assertj.core.api.Assertions.assertThat;

import com.muv.backend.dto.AuthRequests.IndependentRegistration;
import com.muv.backend.dto.AuthRequests.Registration;
import com.muv.backend.security.PassengerPrivacy;
import com.muv.backend.service.AuthService;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.time.LocalDate;
import java.util.regex.Pattern;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.openqa.selenium.By;
import org.openqa.selenium.Dimension;
import org.openqa.selenium.JavascriptExecutor;
import org.openqa.selenium.OutputType;
import org.openqa.selenium.TakesScreenshot;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.WebElement;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.Select;
import org.openqa.selenium.support.ui.WebDriverWait;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.jdbc.Sql;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.DEFINED_PORT,
        properties = {"selenium.browser=${SELENIUM_BROWSER:chrome}", "selenium.headless=true"})
@ActiveProfiles("rf001-local")
@DirtiesContext
@Sql(scripts = {"/db/rf009-clean.sql", "/db/rf009-designacao.sql"})
@Sql(scripts = "/db/rf009-clean.sql", executionPhase = Sql.ExecutionPhase.AFTER_TEST_METHOD)
class DesignacaoSystemTest {
    @Autowired JdbcTemplate jdbc;
    @Autowired PasswordEncoder encoder;
    @Autowired PassengerPrivacy privacy;
    @Autowired AuthService auth;
    @Autowired ObjectProvider<WebDriver> drivers;
    @Value("${selenium.base-url:http://localhost:5173}") String base;

    WebDriver driver;
    WebDriverWait wait;

    @BeforeEach
    void prepararNavegador() {
        jdbc.update("UPDATE usuario SET senha = ? WHERE id = 909002", encoder.encode("Teste-rf009"));
        driver = drivers.getObject();
        wait = new WebDriverWait(driver, Duration.ofSeconds(15));
        driver.manage().window().setSize(new Dimension(1440, 1100));
    }

    @AfterEach
    void fechar() {
        if (driver != null) driver.quit();
    }

    @Test
    void designaTrataConflitoESubstituiComPersistenciaReal() throws Exception {
        entrar("empresa909@example.test", "Teste-rf009");
        driver.get(base + "/prestador/fretes/909060/designacao");
        wait.until(ExpectedConditions.textToBePresentInElementLocated(
                By.cssSelector("main h1"), "Designe a equipe"));
        assertThat(driver.findElement(By.cssSelector("option[value='909021']")).isEnabled()).isFalse();
        salvarImagem("designacao-desktop");

        driver.manage().window().setSize(new Dimension(390, 844));
        assertThat((Boolean) ((JavascriptExecutor) driver).executeScript(
                "return document.documentElement.scrollWidth <= window.innerWidth")).isTrue();
        salvarImagem("designacao-estreita");
        driver.manage().window().setSize(new Dimension(1440, 1100));

        selecionar(0, "909010");
        selecionar(1, "909020");
        jdbc.update("UPDATE frete SET revisao_designacao = 1 WHERE id = 909060");
        clicar("Salvar designação");
        wait.until(ExpectedConditions.textMatches(By.cssSelector("main [role='alert']"),
                Pattern.compile("foi atualizad[oa]")));
        clicar("Salvar designação");
        wait.until(ExpectedConditions.textToBePresentInElementLocated(
                By.cssSelector("main [role='status']"), "Designação salva"));

        assertThat(jdbc.queryForMap("""
                SELECT status, motorista_atual_id, veiculo_atual_id, revisao_designacao
                FROM frete WHERE id = 909060
                """))
                .containsEntry("status", "PRONTO_INICIO")
                .containsEntry("motorista_atual_id", 909010L)
                .containsEntry("veiculo_atual_id", 909020L)
                .containsEntry("revisao_designacao", 2L);

        driver.get(base + "/prestador/fretes/909060/substituicao");
        wait.until(ExpectedConditions.textToBePresentInElementLocated(
                By.cssSelector("main h1"), "Substitua motorista"));
        selecionar(0, "909018");
        assertThat(driver.findElement(By.xpath(
                "//main//button[normalize-space(.)='Confirmar substituição']")).isEnabled()).isFalse();
        driver.findElement(By.tagName("textarea")).sendKeys("Ajuste operacional da equipe");
        jdbc.update("UPDATE frete SET revisao_designacao = 3 WHERE id = 909060");
        clicar("Confirmar substituição");
        wait.until(ExpectedConditions.textMatches(By.cssSelector("main [role='alert']"),
                Pattern.compile("foi atualizad[oa]")));
        clicar("Confirmar substituição");
        wait.until(ExpectedConditions.textToBePresentInElementLocated(
                By.cssSelector("main [role='status']"), "cliente notificado"));
        salvarImagem("substituicao-desktop");

        assertThat(jdbc.queryForMap("""
                SELECT status, motorista_atual_id, veiculo_atual_id, revisao_designacao
                FROM frete WHERE id = 909060
                """))
                .containsEntry("status", "PRONTO_INICIO")
                .containsEntry("motorista_atual_id", 909018L)
                .containsEntry("veiculo_atual_id", 909020L)
                .containsEntry("revisao_designacao", 4L);
        assertThat(jdbc.queryForObject("""
                SELECT count(*) FROM historico_execucao_frete
                WHERE frete_id = 909060
                  AND tipo_evento IN ('DESIGNACAO', 'SUBSTITUICAO_SEM_ALTERACAO')
                """, Integer.class)).isEqualTo(2);
        assertThat(jdbc.queryForList("""
                SELECT titulo FROM notificacao
                WHERE frete_id = 909060 AND usuario_destino_id = 909001
                """, String.class)).containsExactlyInAnyOrder(
                        "Designação confirmada", "Recursos do frete atualizados");
    }

    @Test
    void autonomosNovoELegadoDesignamSomenteVeiculoEAtualizamATela() {
        prepararAutonomoLegado();
        long novo = prepararAutonomoNovo();

        entrar("autonomo909@example.test", "Teste-rf009");
        designarAutonomo(909066L, 909026L, 909008L);

        sair();
        entrar("autonomo-novo-rf009@example.test", "Teste-rf009");
        designarAutonomo(909067L, 909027L, novo);
    }

    private void prepararAutonomoLegado() {
        jdbc.update("UPDATE usuario SET senha = ? WHERE id = 909008", encoder.encode("Teste-rf009"));
        jdbc.update("UPDATE prestador_autonomo SET habilitacao_cifrada = ? WHERE id = 909008",
                privacy.encrypt("90900000008\nD", 909008L));
    }

    private long prepararAutonomoNovo() {
        var conta = new Registration(
                "Autônomo Novo RF009", "529.982.247-25", "85909090127",
                "autonomo-novo-rf009@example.test", "Não informado", LocalDate.of(1990, 1, 1),
                "Teste-rf009", "Teste-rf009", true);
        auth.registerIndependent(new IndependentRegistration(conta, "90900000127", "D", true));
        long prestador = jdbc.queryForObject(
                "SELECT id FROM usuario WHERE email = 'autonomo-novo-rf009@example.test'", Long.class);
        jdbc.update("INSERT INTO autorizacao_modalidade(id,modalidade,status,id_prestador) VALUES (909019,'ENCOMENDA','APROVADO',?)", prestador);
        jdbc.update("""
                INSERT INTO veiculo(id,modelo,ano,cor,placa,capacidade_passageiros,
                                    capacidade_carga_kg,marca,modalidade,ativo,id_prestador,descricao)
                VALUES (909027,'Ducato autônoma',2025,'Branca','RF9A027',0,1000,
                        'Fiat','ENCOMENDA',true,?,'Veículo do novo autônomo')
                """, prestador);
        jdbc.update("""
                INSERT INTO solicitacao_frete(id,modalidade,data_hora_pretendida,status,id_passageiro,
                    endereco_origem_id,endereco_destino_id,valor_cliente,condicoes_cliente)
                VALUES (909047,'ENCOMENDA','2026-11-27 08:00','CONTRATADA',909001,
                        909030,909031,560.00,'Frete do novo autônomo')
                """);
        jdbc.update("""
                INSERT INTO solicitacao_encomenda(id,descricao_volumes,peso_estimado_kg,altura_cm,
                    largura_cm,profundidade_cm,nome_contato_coleta,telefone_contato_coleta,
                    nome_contato_entrega,telefone_contato_entrega)
                VALUES (909047,'Cinco caixas',90,40,30,20,'Coleta RF009','85909090470',
                        'Entrega RF009','85909090471')
                """);
        jdbc.update("INSERT INTO proposta(id,status,valor,condicoes,id_solicitacao,id_prestador) VALUES (909057,'ACEITA',560.00,'Frete do novo autônomo',909047,?)", prestador);
        jdbc.update("""
                INSERT INTO frete(id,valor_atual,condicoes_atuais,status,solicitacao_id,
                    proposta_aceita_id,prestador_responsavel_id,motorista_atual_id,
                    veiculo_atual_id,revisao_designacao)
                VALUES (909067,560.00,'Frete do novo autônomo','AGUARDANDO_DESIGNACAO',
                        909047,909057,?,NULL,NULL,0)
                """, prestador);
        return prestador;
    }

    private void designarAutonomo(long frete, long veiculo, long prestador) {
        driver.get(base + "/prestador/fretes/" + frete + "/designacao");
        wait.until(ExpectedConditions.textToBePresentInElementLocated(
                By.cssSelector("main h1"), "Designe a equipe"));
        assertThat(driver.findElements(By.cssSelector("main select"))).hasSize(1);
        assertThat(driver.findElement(By.xpath(
                "//main//button[normalize-space(.)='Salvar designação']")).isEnabled()).isFalse();
        assertThat(driver.findElement(By.tagName("main")).getText())
                .contains("Você será identificado como motorista desta execução")
                .contains("Falta designar motorista e veículo");

        selecionar(0, Long.toString(veiculo));
        clicar("Salvar designação");
        wait.until(ExpectedConditions.textToBePresentInElementLocated(
                By.cssSelector("main [role='status']"), "Designação salva"));
        wait.until(ExpectedConditions.invisibilityOfElementLocated(By.xpath(
                "//main//*[contains(normalize-space(.),'Falta designar motorista e veículo')]")));

        var estado = jdbc.queryForMap("""
                SELECT f.status, f.veiculo_atual_id, f.motorista_atual_id, m.usuario_id
                FROM frete f JOIN motorista m ON m.id=f.motorista_atual_id
                WHERE f.id=?
                """, frete);
        assertThat(estado).containsEntry("status", "PRONTO_INICIO")
                .containsEntry("veiculo_atual_id", veiculo)
                .containsEntry("usuario_id", prestador);
        assertThat(jdbc.queryForObject("""
                SELECT count(*) FROM vinculo_motorista
                WHERE prestador_id=? AND motorista_id=(SELECT motorista_atual_id FROM frete WHERE id=?)
                  AND status_verificacao='VERIFICADO'
                """, Integer.class, prestador, frete)).isEqualTo(1);
    }

    private void entrar(String email, String senha) {
        driver.get(base + "/entrar");
        wait.until(ExpectedConditions.visibilityOfElementLocated(By.name("email"))).sendKeys(email);
        driver.findElement(By.name("senha")).sendKeys(senha);
        driver.findElement(By.cssSelector("form button:not([type='button'])")).click();
        wait.until(ExpectedConditions.not(ExpectedConditions.urlContains("/entrar")));
    }

    private void sair() {
        driver.manage().deleteAllCookies();
        ((JavascriptExecutor) driver).executeScript("window.localStorage.clear(); window.sessionStorage.clear();");
    }

    private void selecionar(int indice, String valor) {
        var seletores = driver.findElements(By.cssSelector("main select"));
        new Select(seletores.get(indice)).selectByValue(valor);
    }

    private void clicar(String texto) {
        WebElement botao = wait.until(ExpectedConditions.elementToBeClickable(
                By.xpath("//main//button[normalize-space(.)='" + texto + "']")));
        botao.click();
    }

    private void salvarImagem(String nome) throws Exception {
        Path pasta = Path.of("target", "rf009-evidencias");
        Files.createDirectories(pasta);
        Files.write(pasta.resolve(nome + ".png"),
                ((TakesScreenshot) driver).getScreenshotAs(OutputType.BYTES));
    }
}
