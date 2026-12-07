package com.muv.backend.system;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.junit.jupiter.api.Assumptions.assumeTrue;
import static org.openqa.selenium.support.ui.ExpectedConditions.invisibilityOfElementLocated;
import static org.openqa.selenium.support.ui.ExpectedConditions.visibilityOfElementLocated;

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
import org.openqa.selenium.support.ui.Select;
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
    void providerCreatesEditsAndRemovesVehicleThroughInterface() throws IOException {
        String email = System.getenv("MUV_E2E_PROVIDER_EMAIL");
        String password = System.getenv("MUV_E2E_PROVIDER_PASSWORD");
        assumeTrue(email != null && !email.isBlank() && password != null && !password.isBlank(),
                "Configure MUV_E2E_PROVIDER_EMAIL e MUV_E2E_PROVIDER_PASSWORD para executar Selenium.");

        String plate = "ZZZ" + (System.currentTimeMillis() % 10) + "A"
                + String.format("%02d", (System.currentTimeMillis() / 10) % 100);
        String base = baseUrl.replaceAll("/+$", "");
        WebDriver driver = drivers.getObject();
        WebDriverWait wait = new WebDriverWait(driver, Duration.ofSeconds(20));
        By card = By.xpath("//article[contains(., '" + plate + "')]");
        By edit = By.xpath(".//button[normalize-space()='Editar']");
        Long vehicleId = null;
        boolean success = false;
        try {
            driver.get(base + "/entrar");
            wait.until(visibilityOfElementLocated(By.name("email"))).sendKeys(email);
            driver.findElement(By.name("senha")).sendKeys(password);
            driver.findElement(By.cssSelector("form button:not([type='button'])")).click();
            wait.until(org.openqa.selenium.support.ui.ExpectedConditions.urlToBe(
                    base + "/prestador"));
            driver.get(base + "/prestador/veiculos");
            wait.until(visibilityOfElementLocated(By.xpath("//h1[normalize-space()='Gestão de veículos']")));

            driver.findElement(By.xpath("//button[contains(., 'Cadastrar veículo')]")).click();
            var brand = new Select(wait.until(visibilityOfElementLocated(By.id("vehicle-brand"))));
            var model = driver.findElement(By.id("vehicle-model"));
            assertTrue(!model.isEnabled());
            brand.selectByVisibleText("Chevrolet");
            new Select(model).selectByVisibleText("Spin");
            brand.selectByVisibleText("BYD");
            assertEquals("", new Select(model).getFirstSelectedOption().getDomProperty("value"));
            assertTrue(new Select(model).getOptions().stream().noneMatch(option -> "Spin".equals(option.getText())));
            new Select(model).selectByVisibleText("Dolphin");
            driver.findElement(By.id("vehicle-year")).clear();
            driver.findElement(By.id("vehicle-year")).sendKeys("2025");
            driver.findElement(By.id("vehicle-plate")).sendKeys(plate);
            new Select(driver.findElement(By.id("vehicle-color"))).selectByVisibleText("Azul");
            driver.findElement(By.id("vehicle-capacity")).clear();
            driver.findElement(By.id("vehicle-capacity")).sendKeys("15");
            new Select(driver.findElement(By.id("vehicle-fuel"))).selectByVisibleText("Elétrico");
            wait.until(visibilityOfElementLocated(By.xpath("//label[contains(., 'km/kWh')]")));
            driver.findElement(By.id("vehicle-average-consumption")).sendKeys("6.25");
            Path photoFile = createDemoVehicleImage();
            Path secondPhoto = createDemoVehicleImage();
            try {
                driver.findElement(By.id("vehicle-photo")).sendKeys(
                        photoFile.toAbsolutePath() + "\n" + secondPhoto.toAbsolutePath());
                wait.until(visibilityOfElementLocated(By.cssSelector("img[alt='Foto 2 do veículo']")));
            } finally {
                Files.deleteIfExists(photoFile);
                Files.deleteIfExists(secondPhoto);
            }
            var pets = By.cssSelector("input[name='vehicle-features'][value='pets']");
            var smoking = By.cssSelector("input[name='vehicle-features'][value='fumar']");
            driver.findElement(pets).click();
            driver.findElement(smoking).click();
            driver.findElement(By.id("vehicle-description")).sendKeys("Registro sistêmico RF004");
            driver.findElement(By.xpath("//button[normalize-space()='Cadastrar veículo']")).click();

            wait.until(visibilityOfElementLocated(card));
            vehicleId = jdbc.queryForObject("""
                    SELECT id FROM veiculo WHERE placa = ?
                      AND id_prestador = (SELECT id FROM usuario WHERE lower(email) = lower(?))
                    """, Long.class, plate, email);
            assertTrue(vehicleId != null, "A criação via tela precisa persistir no banco de teste.");
            assertEquals(0, new java.math.BigDecimal("6.25").compareTo(jdbc.queryForObject(
                    "SELECT consumo_medio_km_kwh FROM veiculo WHERE id = ?", java.math.BigDecimal.class, vehicleId)),
                    "O consumo elétrico preenchido na tela precisa ser persistido.");
            assertEquals(1, jdbc.queryForObject(
                    "SELECT COUNT(*) FROM veiculo_foto_adicional WHERE id_veiculo = ?", Integer.class, vehicleId));
            assertEquals("image/png", jdbc.queryForObject(
                    "SELECT foto_tipo FROM veiculo WHERE id = ?", String.class, vehicleId),
                    "A foto enviada pela tela precisa ser persistida.");
            assertTrue(jdbc.queryForObject("SELECT foto FROM veiculo WHERE id = ?", byte[].class, vehicleId).length > 0,
                    "O conteúdo da foto enviada pela tela precisa ser persistido.");
            Path evidence = Path.of(evidenceDir);
            Files.createDirectories(evidence);
            Files.write(evidence.resolve("RF004-veiculo-com-foto.png"),
                    ((TakesScreenshot) driver).getScreenshotAs(OutputType.BYTES));

            driver.findElement(card).findElement(edit).click();
            wait.until(visibilityOfElementLocated(By.cssSelector("img[alt='Foto 2 do veículo']")));
            assertTrue(driver.findElement(pets).isSelected());
            assertTrue(driver.findElement(smoking).isSelected());
            driver.findElement(smoking).click();
            driver.findElement(By.cssSelector("button[aria-label='Remover foto 2']")).click();
            assertEquals("BYD", new Select(driver.findElement(By.id("vehicle-brand"))).getFirstSelectedOption().getText());
            assertEquals("Dolphin", new Select(driver.findElement(By.id("vehicle-model"))).getFirstSelectedOption().getText());
            new Select(driver.findElement(By.id("vehicle-color"))).selectByVisibleText("Verde");
            driver.findElement(By.xpath("//button[normalize-space()='Salvar alterações']")).click();
            wait.until(visibilityOfElementLocated(By.xpath("//article[contains(., 'Verde') and contains(., '" + plate + "')]")));

            String persistedColor = jdbc.queryForObject("SELECT cor FROM veiculo WHERE id = ?",
                    String.class, vehicleId);
            assertEquals("Verde", persistedColor,
                    "A edição enviada pela interface precisa persistir no banco de teste.");
            assertEquals(0, jdbc.queryForObject(
                    "SELECT COUNT(*) FROM veiculo_foto_adicional WHERE id_veiculo = ?", Integer.class, vehicleId));
            assertEquals("{pets}", jdbc.queryForObject(
                    "SELECT comodidades::text FROM veiculo WHERE id = ?", String.class, vehicleId));
            jdbc.update("UPDATE veiculo SET marca = 'Marca antiga', modelo = 'Modelo antigo', cor = 'Verde metálico' WHERE id = ?",
                    vehicleId);
            driver.findElement(card).findElement(edit).click();
            var savedBrand = new Select(wait.until(visibilityOfElementLocated(By.id("vehicle-brand"))));
            assertEquals("Marca antiga", savedBrand.getFirstSelectedOption().getDomProperty("value"));
            assertEquals("Modelo antigo", new Select(driver.findElement(By.id("vehicle-model")))
                    .getFirstSelectedOption().getDomProperty("value"));
            assertEquals("Verde metálico", new Select(driver.findElement(By.id("vehicle-color")))
                    .getFirstSelectedOption().getDomProperty("value"));
            driver.findElement(By.xpath("//button[normalize-space()='Descartar']")).click();
            By deleteButton = By.xpath(".//button[normalize-space()='Excluir']");
            By dialog = By.cssSelector("[role='alertdialog']");
            wait.until(visibilityOfElementLocated(card)).findElement(deleteButton).click();
            wait.until(visibilityOfElementLocated(dialog)).findElement(By.xpath(".//button[normalize-space()='Cancelar']")).click();
            wait.until(visibilityOfElementLocated(card)).findElement(deleteButton).click();
            wait.until(visibilityOfElementLocated(dialog)).findElement(By.xpath(".//button[normalize-space()='Excluir veículo']")).click();
            wait.until(invisibilityOfElementLocated(dialog));
            wait.until(invisibilityOfElementLocated(card));
            assertEquals(Boolean.FALSE, jdbc.queryForObject("SELECT ativo FROM veiculo WHERE id = ?", Boolean.class, vehicleId));
            driver.navigate().refresh();
            wait.until(visibilityOfElementLocated(By.xpath("//h1[normalize-space()='Gestão de veículos']")));
            wait.until(invisibilityOfElementLocated(By.xpath("//p[normalize-space()='Carregando veículos...']")));
            assertTrue(driver.findElements(card).isEmpty());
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
                        "Cadastro, edição, exclusão na interface e persistência no banco: aprovado.\nPlaca: " + plate);
            }
        }
    }

    private void saveScreenshot(WebDriver driver) throws IOException {
        Files.createDirectories(Path.of(evidenceDir));
        Files.write(Path.of(evidenceDir, "falha-gestao-veiculos.png"),
                ((TakesScreenshot) driver).getScreenshotAs(OutputType.BYTES));
    }

    private Path createDemoVehicleImage() throws IOException {
        Path imagePath = Files.createTempFile("rf004-demo-vehicle-", ".png");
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
