package com.muv.backend.system;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assumptions.assumeTrue;
import static org.openqa.selenium.support.ui.ExpectedConditions.visibilityOfElementLocated;

import com.muv.backend.config.SeleniumConfig;
import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.image.BufferedImage;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import org.junit.jupiter.api.Test;
import org.openqa.selenium.By;
import org.openqa.selenium.OutputType;
import org.openqa.selenium.TakesScreenshot;
import org.openqa.selenium.WebDriver;
import org.openqa.selenium.support.ui.WebDriverWait;
import javax.imageio.ImageIO;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;

@SpringBootTest
@ActiveProfiles("test")
class VehicleManagementSystemTest {
    @Autowired private ObjectProvider<WebDriver> drivers;
    @Autowired private JdbcTemplate jdbc;
    @Value("${selenium.base-url:http://localhost:5173}") private String baseUrl;
    @Value("${rf004.evidence-dir:../docs/testes/evidencias/RF004}") private String evidenceDir;

    @Test
    void providerCreatesEditsAndPersistsVehicleThroughInterface() throws IOException {
        String email = System.getenv("MUV_E2E_PROVIDER_EMAIL");
        String password = System.getenv("MUV_E2E_PROVIDER_PASSWORD");
        assumeTrue(email != null && !email.isBlank() && password != null && !password.isBlank(),
                "Configure MUV_E2E_PROVIDER_EMAIL e MUV_E2E_PROVIDER_PASSWORD para executar Selenium.");

        String plate = "ZZZ" + (System.currentTimeMillis() % 10) + "A"
                + String.format("%02d", (System.currentTimeMillis() / 10) % 100);
        String base = baseUrl.replaceAll("/+$", "");
        WebDriver driver = drivers.getObject();
        WebDriverWait wait = new WebDriverWait(driver, Duration.ofSeconds(20));
        Long vehicleId = null;
        boolean success = false;
        try {
            driver.get(base + "/entrar");
            wait.until(visibilityOfElementLocated(By.name("email"))).sendKeys(email);
            driver.findElement(By.name("senha")).sendKeys(password);
            driver.findElement(By.cssSelector("form button:not([type='button'])")).click();
            wait.until(org.openqa.selenium.support.ui.ExpectedConditions.urlToBe(
                    base + "/cliente/planejar-viagem"));
            driver.get(base + "/prestador/veiculos");
            wait.until(visibilityOfElementLocated(By.xpath("//h1[normalize-space()='Gestão de veículos']")));

            driver.findElement(By.xpath("//button[contains(., 'Cadastrar veículo')]")).click();
            wait.until(visibilityOfElementLocated(By.id("vehicle-brand"))).sendKeys("RF004 E2E");
            driver.findElement(By.id("vehicle-model")).sendKeys("Teste Selenium");
            driver.findElement(By.id("vehicle-year")).clear();
            driver.findElement(By.id("vehicle-year")).sendKeys("2025");
            driver.findElement(By.id("vehicle-plate")).sendKeys(plate);
            driver.findElement(By.id("vehicle-color")).sendKeys("Azul");
            driver.findElement(By.id("vehicle-capacity")).clear();
            driver.findElement(By.id("vehicle-capacity")).sendKeys("15");
            driver.findElement(By.id("vehicle-average-consumption")).sendKeys("8.5");
            Path photoFile = createDemoVehicleImage();
            driver.findElement(By.id("vehicle-photo")).sendKeys(photoFile.toAbsolutePath().toString());
            wait.until(visibilityOfElementLocated(By.cssSelector("img[alt^='Foto do veículo']")));
            driver.findElement(By.id("vehicle-description")).sendKeys("Registro sistêmico RF004");
            driver.findElement(By.xpath("//button[normalize-space()='Cadastrar veículo']")).click();

            wait.until(visibilityOfElementLocated(By.xpath("//*[contains(normalize-space(), '" + plate + "')]")));
            vehicleId = jdbc.queryForObject("""
                    SELECT id FROM veiculo WHERE placa = ?
                      AND id_prestador = (SELECT id FROM usuario WHERE lower(email) = lower(?))
                    """, Long.class, plate, email);
            assertTrue(vehicleId != null, "A criação via tela precisa persistir no banco de teste.");
            assertEquals(0, new java.math.BigDecimal("8.5").compareTo(jdbc.queryForObject(
                    "SELECT consumo_medio_km_litro FROM veiculo WHERE id = ?", java.math.BigDecimal.class, vehicleId)),
                    "O consumo médio preenchido na tela precisa ser persistido.");
            assertEquals("image/png", jdbc.queryForObject(
                    "SELECT foto_tipo FROM veiculo WHERE id = ?", String.class, vehicleId),
                    "A foto enviada pela tela precisa ser persistida.");
            assertTrue(jdbc.queryForObject("SELECT foto FROM veiculo WHERE id = ?", byte[].class, vehicleId).length > 0,
                    "O conteúdo da foto enviada pela tela precisa ser persistido.");
            Path evidence = Path.of(evidenceDir);
            Files.createDirectories(evidence);
            Files.write(evidence.resolve("RF004-veiculo-com-foto.png"),
                    ((TakesScreenshot) driver).getScreenshotAs(OutputType.BYTES));

            driver.findElement(By.xpath("//article[contains(., '" + plate + "')]//button[contains(., 'Editar veículo')]")).click();
            wait.until(visibilityOfElementLocated(By.id("vehicle-color")));
            var color = driver.findElement(By.id("vehicle-color"));
            color.clear();
            color.sendKeys("Verde");
            driver.findElement(By.xpath("//button[normalize-space()='Salvar alterações']")).click();
            wait.until(visibilityOfElementLocated(By.xpath("//article[contains(., 'Verde') and contains(., '" + plate + "')]")));

            String persistedColor = jdbc.queryForObject("SELECT cor FROM veiculo WHERE id = ?",
                    String.class, vehicleId);
            assertEquals("Verde", persistedColor,
                    "A edição enviada pela interface precisa persistir no banco de teste.");
            success = true;
        } catch (RuntimeException | AssertionError failure) {
            saveScreenshot(driver);
            throw failure;
        } finally {
            if (vehicleId != null) {
                jdbc.update("DELETE FROM veiculo WHERE id = ?", vehicleId);
            }
            driver.quit();
            if (success) {
                Files.createDirectories(Path.of(evidenceDir));
                Files.writeString(Path.of(evidenceDir, "RF004-selenium.txt"),
                        "Cadastro, edição, leitura na interface e persistência no banco: aprovado.\nPlaca: " + plate);
            }
        }
    }

    private void saveScreenshot(WebDriver driver) throws IOException {
        Files.createDirectories(Path.of(evidenceDir));
        Files.write(Path.of(evidenceDir, "falha-gestao-veiculos.png"),
                ((TakesScreenshot) driver).getScreenshotAs(OutputType.BYTES));
    }

    private Path createDemoVehicleImage() throws IOException {
        Path imagePath = Path.of("target", "rf004-demo-vehicle.png");
        Files.createDirectories(imagePath.getParent());
        BufferedImage image = new BufferedImage(640, 360, BufferedImage.TYPE_INT_RGB);
        Graphics2D graphics = image.createGraphics();
        graphics.setColor(new Color(225, 239, 234));
        graphics.fillRect(0, 0, image.getWidth(), image.getHeight());
        graphics.setColor(new Color(65, 119, 102));
        graphics.fillRect(0, 245, image.getWidth(), 115);
        graphics.setColor(new Color(250, 252, 251));
        graphics.fillRoundRect(120, 125, 390, 145, 34, 34);
        graphics.setColor(new Color(41, 77, 68));
        graphics.fillRoundRect(172, 145, 135, 60, 12, 12);
        graphics.fillRoundRect(322, 145, 135, 60, 12, 12);
        graphics.fillOval(178, 235, 62, 62);
        graphics.fillOval(390, 235, 62, 62);
        graphics.setColor(new Color(227, 174, 77));
        graphics.fillRoundRect(467, 215, 30, 16, 6, 6);
        graphics.dispose();
        ImageIO.write(image, "png", imagePath.toFile());
        return imagePath;
    }
}
