package com.muv.backend.system;

import java.time.Duration;
import org.openqa.selenium.By;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.JavascriptExecutor;
import org.openqa.selenium.support.ui.ExpectedConditions;
import org.openqa.selenium.support.ui.WebDriverWait;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.password.PasswordEncoder;

@org.springframework.test.annotation.DirtiesContext
abstract class NavegacaoExecucaoFixture {
    @Autowired ObjectProvider<WebDriver> drivers;
    @Autowired JdbcClient db;
    @Autowired PasswordEncoder senhas;
    @Value("${selenium.base-url:http://localhost:5173}") String base;

    void preencher(WebDriver driver, String justificativa) {
        driver.findElement(By.name("texto")).sendKeys(justificativa);
    }

    WebDriver entrar(String perfil) {
        String destino = switch (perfil) {
            case "cliente" -> "/cliente/planejar-viagem";
            case "empresa" -> "/prestador";
            case "autonomo" -> "/prestador/autonomo";
            default -> "/motorista";
        };
        String email = perfil + "910@example.test";
        db.sql("UPDATE usuario SET senha = :senha WHERE email = :email")
                .param("senha", senhas.encode("Teste_RF010#")).param("email", email).update();
        WebDriver driver = drivers.getObject();
        try {
            driver.get(base + "/entrar");
            espera(driver).until(ExpectedConditions.visibilityOfElementLocated(By.name("email"))).sendKeys(email);
            driver.findElement(By.name("senha")).sendKeys("Teste_RF010#");
            driver.findElement(By.cssSelector("form button:not([type='button'])")).click();
            espera(driver).until(ExpectedConditions.urlToBe(base + destino));
            return driver;
        } catch (RuntimeException erro) {
            driver.quit();
            throw erro;
        }
    }

    void esperarTexto(WebDriver driver, String texto) {
        espera(driver).until(ExpectedConditions.textToBePresentInElementLocated(By.tagName("main"), texto));
    }

    void esperarEstado(WebDriver driver, long frete, String estado) {
        String cabecalho = "main section[aria-label='Contexto do frete'] header";
        espera(driver).until(ExpectedConditions.textToBe(By.cssSelector(cabecalho + " h2"), "Frete nº " + frete));
        espera(driver).until(ExpectedConditions.textToBe(By.cssSelector(cabecalho + " > span"), estado));
    }

    void abrirRegistros(WebDriver driver) {
        espera(driver).until(ExpectedConditions.elementToBeClickable(
                By.cssSelector("nav[aria-label='Seções do frete'] button:last-child"))).click();
    }

    void abrirExecucao(WebDriver driver) {
        clicar(driver, "Execução");
    }

    void clicar(WebDriver driver, String texto) {
        espera(driver).until(ExpectedConditions.elementToBeClickable(
                By.xpath("//button[@aria-label='" + texto + "' or normalize-space()='" + texto + "']"))).click();
    }

    WebDriverWait espera(WebDriver driver) {
        return new WebDriverWait(driver, Duration.ofSeconds(12));
    }

    JavascriptExecutor js(WebDriver driver) {
        return (JavascriptExecutor) driver;
    }

}
