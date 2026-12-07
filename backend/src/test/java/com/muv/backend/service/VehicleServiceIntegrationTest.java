package com.muv.backend.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import com.muv.backend.dto.VehicleRequest;
import com.muv.backend.dto.VehicleResponse;
import java.math.BigDecimal;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Base64;
import java.util.List;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
class VehicleServiceIntegrationTest {
    @Autowired private JdbcTemplate jdbc;
    @Autowired private VehicleService service;
    private String email;

    @BeforeEach
    void createProvider() {
        email = "rf004-" + java.util.UUID.randomUUID() + "@example.test";
        Long id = jdbc.queryForObject("""
                INSERT INTO usuario (nome, telefone, email, senha, is_admin)
                VALUES ('Prestador RF004', '85999990000', ?, 'hash-de-teste', false)
                RETURNING id
                """, Long.class, email);
        jdbc.update("INSERT INTO prestador (id) VALUES (?)", id);
    }

    @Test
    void persistsAndRecoversPassengerVehicleAndUpdatesIt() {
        VehicleRequest request = request("passageiros", "ABC1D23", "16", "Van executiva");

        VehicleResponse saved = service.create(email, request);
        assertThat(saved.id()).isPositive();
        assertThat(saved.type()).isEqualTo("passageiros");
        assertThat(saved.capacity()).isEqualByComparingTo("16");
        assertThat(saved.averageConsumptionKmPerLiter()).isEqualByComparingTo("8.5");
        assertThat(jdbc.queryForObject("SELECT capacidade_passageiros FROM veiculo WHERE id = ?",
                Integer.class, saved.id())).isEqualTo(16);

        VehicleResponse recovered = service.get(email, saved.id());
        assertThat(recovered.plate()).isEqualTo("ABC1D23");
        assertThat(recovered.averageConsumptionKmPerLiter()).isEqualByComparingTo("8.5");
        assertThat(service.list(email)).extracting(VehicleResponse::id).contains(saved.id());

        service.update(email, saved.id(), request("passageiros", "ABC1D23", "18", "Van atualizada"));
        assertThat(jdbc.queryForObject("SELECT descricao FROM veiculo WHERE id = ?", String.class, saved.id()))
                .isEqualTo("Van atualizada");
        assertThat(service.get(email, saved.id()).capacity()).isEqualByComparingTo("18");
        assertThat(service.get(email, saved.id()).averageConsumptionKmPerLiter()).isEqualByComparingTo("8.5");
    }

    @Test
    void persistsCargoCapacityAndRejectsDuplicatePlate() {
        VehicleResponse saved = service.create(email,
                request("carga", "DEF4G56", "3500.50", "Caminhão"));

        assertThat(saved.type()).isEqualTo("carga");
        assertThat(jdbc.queryForObject("SELECT capacidade_carga_kg FROM veiculo WHERE id = ?",
                BigDecimal.class, saved.id())).isEqualByComparingTo("3500.50");
        assertThatThrownBy(() -> service.create(email,
                request("carga", "DEF4G56", "4000", "Outro veículo")))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("placa");
    }

    @Test
    void removesOnlyOwnedVehicleFromManagementAndPreservesItsRecord() {
        VehicleResponse saved = service.create(email,
                request("passageiros", "QRS1T23", "4", "Veículo de teste"));
        VehicleResponse remaining = service.create(email,
                request("passageiros", "QRS2T23", "4", "Outro veículo da frota"));
        String otherEmail = "rf004-outro-" + java.util.UUID.randomUUID() + "@example.test";
        Long otherId = jdbc.queryForObject("""
                INSERT INTO usuario (nome, telefone, email, senha, is_admin)
                VALUES ('Outro Prestador RF004', '85999990001', ?, 'hash-de-teste', false)
                RETURNING id
                """, Long.class, otherEmail);
        jdbc.update("INSERT INTO prestador (id) VALUES (?)", otherId);

        assertThatThrownBy(() -> service.deactivate(otherEmail, saved.id()))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("Veículo não encontrado");
        assertThat(jdbc.queryForObject("SELECT ativo FROM veiculo WHERE id = ?", Boolean.class, saved.id()))
                .isTrue();

        service.deactivate(email, saved.id());

        assertThat(jdbc.queryForObject("SELECT ativo FROM veiculo WHERE id = ?", Boolean.class, saved.id()))
                .isFalse();
        assertThat(service.list(email)).extracting(VehicleResponse::id).containsExactly(remaining.id());
        assertThatThrownBy(() -> service.get(email, saved.id()))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("Veículo não encontrado");
        assertThatThrownBy(() -> service.update(email, saved.id(),
                request("passageiros", "QRS1T23", "4", "Tentativa de edição")))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("Veículo não encontrado");
        assertThat(jdbc.queryForObject("SELECT descricao FROM veiculo WHERE id = ?", String.class, saved.id()))
                .isEqualTo("Veículo de teste");
    }

    @Test
    void persistsAndKeepsVehiclePhotoWhenUpdatingOtherDetails() throws IOException {
        String photo = samplePhoto();
        VehicleResponse saved = service.create(email,
                request("passageiros", "JKL0M12", "16", "Van", photo));

        assertThat(saved.photo()).isEqualTo(photo);
        assertThat(saved.fuelType()).isEqualTo("diesel");
        assertThat(jdbc.queryForObject("SELECT foto_tipo FROM veiculo WHERE id = ?", String.class, saved.id()))
                .isEqualTo("image/png");
        assertThat(jdbc.queryForObject("SELECT foto FROM veiculo WHERE id = ?", byte[].class, saved.id()))
                .isNotEmpty();

        VehicleResponse updated = service.update(email, saved.id(),
                request("passageiros", "JKL0M12", "16", "Van atualizada"));
        assertThat(updated.photo()).isEqualTo(photo);
    }

    @Test
    void persistsElectricConsumptionAndReplacesTheOrderedGallery() throws IOException {
        String cover = samplePhoto();
        String interior = samplePhoto(0xffffff);
        var request = new VehicleRequest("BYD", "Dolphin", 2024, "SUV4A67", "Branco",
                "passageiros", BigDecimal.valueOf(4), null, null, "", "eletrico",
                new BigDecimal("6.25"), List.of(cover, interior), List.of("ar", "pets", "ar", "bagageiro", "wifi", "usb"));
        var created = service.create(email, request);
        var recovered = service.get(email, created.id());
        assertThat(recovered.fuelType()).isEqualTo("eletrico");
        assertThat(recovered.averageConsumptionKmPerLiter()).isNull();
        assertThat(recovered.averageConsumptionKmPerKwh()).isEqualByComparingTo("6.25");
        assertThat(recovered.photo()).isEqualTo(cover);
        assertThat(recovered.photos()).containsExactly(cover, interior);
        assertThat(recovered.features()).containsExactly("ar", "pets", "bagageiro", "wifi", "usb");

        var updated = service.update(email, created.id(),
                new VehicleRequest("BYD", "Dolphin", 2024, "SUV4A67", "Branco",
                        "passageiros", BigDecimal.valueOf(4), null, null, "", "eletrico",
                        new BigDecimal("6.25"), List.of(interior), null));
        assertThat(updated.photo()).isEqualTo(interior);
        assertThat(updated.features()).containsExactly("ar", "pets", "bagageiro", "wifi", "usb");
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM veiculo_foto_adicional WHERE id_veiculo = ?",
                Integer.class, created.id())).isZero();

        var withoutPhotos = service.update(email, created.id(),
                new VehicleRequest("BYD", "Dolphin", 2024, "SUV4A67", "Branco",
                        "passageiros", BigDecimal.valueOf(4), null, null, "", "eletrico",
                        new BigDecimal("6.25"), List.of(), List.of()));
        assertThat(withoutPhotos.photo()).isNull();
        assertThat(withoutPhotos.features()).isEmpty();
    }

    @Test
    void allowsCompanyAndAutonomousProvidersToRegisterVehiclePhotos() throws IOException {
        String photo = samplePhoto();
        Long companyId = jdbc.queryForObject("SELECT id FROM usuario WHERE email = ?", Long.class, email);
        jdbc.update("""
                INSERT INTO prestador_empresa (id, cnpj, razao_social, nome_fantasia)
                VALUES (?, '12345678000199', 'Empresa RF004', 'Empresa RF004')
                """, companyId);
        VehicleResponse companyVehicle = service.create(email,
                request("passageiros", "MNO1P23", "16", "Veículo da empresa", photo));

        String autonomousEmail = "rf004-autonomo-" + java.util.UUID.randomUUID() + "@example.test";
        Long autonomousId = jdbc.queryForObject("""
                INSERT INTO usuario (nome, telefone, email, senha, is_admin)
                VALUES ('Autônomo RF004', '85999990002', ?, 'hash-de-teste', false)
                RETURNING id
                """, Long.class, autonomousEmail);
        jdbc.update("INSERT INTO prestador (id) VALUES (?)", autonomousId);
        jdbc.update("""
                INSERT INTO prestador_autonomo (id, habilitacao_cifrada)
                VALUES (?, 'habilitação-de-teste')
                """, autonomousId);
        VehicleResponse autonomousVehicle = service.create(autonomousEmail,
                request("passageiros", "QRS4T56", "4", "Veículo autônomo", photo));

        assertThat(companyVehicle.photo()).isEqualTo(photo);
        assertThat(autonomousVehicle.photo()).isEqualTo(photo);
    }

    @Test
    void rejectsInvalidVehiclePhoto() {
        VehicleRequest request = request("passageiros", "JKL0M12", "16", "Van", "data:image/png;base64,bad");

        assertThatThrownBy(() -> service.create(email, request))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("foto");
    }

    @Test
    void editingLegacyBothModalityPreservesPassengerCapacityAndModality() {
        Long providerId = jdbc.queryForObject("SELECT id FROM usuario WHERE email = ?", Long.class, email);
        Long vehicleId = jdbc.queryForObject("""
                INSERT INTO veiculo
                    (modelo, ano, cor, placa, capacidade_passageiros, capacidade_carga_kg,
                     marca, modalidade, ativo, id_prestador, descricao)
                VALUES ('Modelo', 2024, 'Branco', 'JKL0M12', 20, 1200.50,
                        'Marca', 'AMBOS', TRUE, ?, 'Original')
                RETURNING id
                """, Long.class, providerId);

        service.update(email, vehicleId, request("carga", "JKL0M12", "3500.50", "Atualizado"));

        assertThat(jdbc.queryForObject("SELECT modalidade FROM veiculo WHERE id = ?", String.class, vehicleId))
                .isEqualTo("AMBOS");
        assertThat(jdbc.queryForObject("SELECT capacidade_passageiros FROM veiculo WHERE id = ?",
                Integer.class, vehicleId)).isEqualTo(20);
        assertThat(jdbc.queryForObject("SELECT capacidade_carga_kg FROM veiculo WHERE id = ?",
                BigDecimal.class, vehicleId)).isEqualByComparingTo("3500.50");
    }

    @Test
    void vehicleIsInvisibleToAnotherProvider() {
        VehicleResponse saved = service.create(email,
                request("passageiros", "GHI7J89", "12", "Veículo privado"));
        String otherEmail = "rf004-outro-" + java.util.UUID.randomUUID() + "@example.test";
        Long otherId = jdbc.queryForObject("""
                INSERT INTO usuario (nome, telefone, email, senha, is_admin)
                VALUES ('Outro prestador', '85999990001', ?, 'hash-de-teste', false)
                RETURNING id
                """, Long.class, otherEmail);
        jdbc.update("INSERT INTO prestador (id) VALUES (?)", otherId);

        assertThat(service.list(otherEmail)).isEmpty();
        assertThatThrownBy(() -> service.get(otherEmail, saved.id()))
                .isInstanceOf(ResponseStatusException.class)
                .hasMessageContaining("Veículo não encontrado");
    }

    private static VehicleRequest request(String type, String plate, String capacity, String description) {
        return request(type, plate, capacity, description, null);
    }

    private static VehicleRequest request(String type, String plate, String capacity, String description, String photo) {
        return new VehicleRequest("Marca", "Modelo", 2024, plate, "Branco", type,
                new BigDecimal(capacity), new BigDecimal("8.5"), photo, description, "diesel");
    }

    private static String samplePhoto() throws IOException {
        return samplePhoto(0);
    }

    private static String samplePhoto(int rgb) throws IOException {
        BufferedImage image = new BufferedImage(1, 1, BufferedImage.TYPE_INT_RGB);
        image.setRGB(0, 0, rgb);
        ByteArrayOutputStream output = new ByteArrayOutputStream();
        ImageIO.write(image, "png", output);
        return "data:image/png;base64," + Base64.getEncoder().encodeToString(output.toByteArray());
    }
}
