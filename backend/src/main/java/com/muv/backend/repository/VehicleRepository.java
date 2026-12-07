package com.muv.backend.repository;

import com.muv.backend.dto.VehicleRequest;
import com.muv.backend.dto.VehicleResponse;
import java.math.BigDecimal;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Types;
import java.util.Base64;
import java.util.List;
import java.util.Optional;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.jdbc.support.SqlArrayValue;
import org.springframework.stereotype.Repository;

@Repository
public class VehicleRepository {
    private static final RowMapper<VehicleResponse> VEHICLE_ROW = VehicleRepository::mapVehicle;
    private final JdbcClient db;

    public VehicleRepository(JdbcClient db) {
        this.db = db;
    }

    public List<VehicleResponse> findAllByProvider(long providerId) {
        return db.sql("""
                SELECT id, modalidade, marca, modelo, ano, placa, cor,
                       capacidade_passageiros, capacidade_carga_kg, consumo_medio_km_litro,
                       foto, foto_tipo, descricao, ativo, tipo_combustivel, consumo_medio_km_kwh, comodidades
                FROM veiculo WHERE id_prestador = :providerId AND ativo
                ORDER BY marca, modelo, id
                """).param("providerId", providerId).query(VEHICLE_ROW).list();
    }

    public Optional<VehicleResponse> findByIdAndProvider(long id, long providerId) {
        return db.sql("""
                SELECT id, modalidade, marca, modelo, ano, placa, cor,
                       capacidade_passageiros, capacidade_carga_kg, consumo_medio_km_litro,
                       foto, foto_tipo, descricao, ativo, tipo_combustivel, consumo_medio_km_kwh, comodidades
                FROM veiculo WHERE id = :id AND id_prestador = :providerId AND ativo
                """).param("id", id).param("providerId", providerId)
                .query(VEHICLE_ROW).optional();
    }

    public Optional<String> findModalityByIdAndProvider(long id, long providerId) {
        return db.sql("SELECT modalidade FROM veiculo WHERE id = :id AND id_prestador = :providerId AND ativo")
                .param("id", id).param("providerId", providerId)
                .query(String.class).optional();
    }

    public VehicleResponse insert(long providerId, VehicleRequest vehicle, String plate,
            String modality, int passengerCapacity, BigDecimal cargoCapacity,
            byte[] photo, String photoType) {
        long id = db.sql("""
                INSERT INTO veiculo
                    (modelo, ano, cor, placa, capacidade_passageiros, capacidade_carga_kg,
                     marca, modalidade, ativo, id_prestador, descricao, consumo_medio_km_litro, foto, foto_tipo, tipo_combustivel,
                     consumo_medio_km_kwh, comodidades)
                VALUES (:model, :year, :color, :plate, :passengerCapacity, :cargoCapacity,
                        :brand, :modality, TRUE, :providerId, :description, :averageConsumption, :photo, :photoType, :fuelType,
                        :electricConsumption, COALESCE(:features, ARRAY[]::text[]))
                RETURNING id
                """).param("model", vehicle.model().trim()).param("year", vehicle.year())
                .param("color", vehicle.color().trim()).param("plate", plate)
                .param("passengerCapacity", passengerCapacity).param("cargoCapacity", cargoCapacity)
                .param("brand", vehicle.brand().trim()).param("modality", modality)
                .param("providerId", providerId).param("description", cleanDescription(vehicle.description()))
                .param("averageConsumption", vehicle.averageConsumptionKmPerLiter(), Types.NUMERIC)
                .param("electricConsumption", vehicle.averageConsumptionKmPerKwh(), Types.NUMERIC)
                .param("fuelType", vehicle.fuelType(), Types.VARCHAR)
                .param("features", featureCodes(vehicle), Types.ARRAY)
                .param("photo", photo, Types.BINARY).param("photoType", photoType, Types.VARCHAR)
                .query(Long.class).single();
        return findByIdAndProvider(id, providerId).orElseThrow();
    }

    public boolean update(long id, long providerId, VehicleRequest vehicle, String plate,
            String modality, int passengerCapacity, BigDecimal cargoCapacity,
            byte[] photo, String photoType) {
        int updated = db.sql("""
                UPDATE veiculo SET modelo = :model, ano = :year, cor = :color,
                    placa = :plate,
                    capacidade_passageiros = CASE WHEN :modality = 'AMBOS'
                        THEN capacidade_passageiros ELSE :passengerCapacity END,
                    capacidade_carga_kg = :cargoCapacity, marca = :brand,
                    modalidade = :modality, descricao = :description,
                    consumo_medio_km_litro = :averageConsumption, tipo_combustivel = :fuelType,
                    consumo_medio_km_kwh = :electricConsumption,
                    comodidades = COALESCE(:features, comodidades),
                    foto = CASE WHEN :replacePhoto THEN :photo ELSE foto END,
                    foto_tipo = CASE WHEN :replacePhoto THEN :photoType ELSE foto_tipo END
                WHERE id = :id AND id_prestador = :providerId AND ativo
                """).param("model", vehicle.model().trim()).param("year", vehicle.year())
                .param("color", vehicle.color().trim()).param("plate", plate)
                .param("passengerCapacity", passengerCapacity).param("cargoCapacity", cargoCapacity)
                .param("brand", vehicle.brand().trim()).param("modality", modality)
                .param("description", cleanDescription(vehicle.description()))
                .param("averageConsumption", vehicle.averageConsumptionKmPerLiter(), Types.NUMERIC)
                .param("electricConsumption", vehicle.averageConsumptionKmPerKwh(), Types.NUMERIC)
                .param("fuelType", vehicle.fuelType(), Types.VARCHAR)
                .param("features", featureCodes(vehicle), Types.ARRAY)
                .param("photo", photo, Types.BINARY).param("photoType", photoType, Types.VARCHAR)
                .param("replacePhoto", photo != null || vehicle.photos() != null)
                .param("id", id).param("providerId", providerId).update();
        return updated == 1;
    }

    public boolean deactivate(long id, long providerId) {
        return db.sql("UPDATE veiculo SET ativo = FALSE WHERE id = :id AND id_prestador = :providerId")
                .param("id", id).param("providerId", providerId).update() == 1;
    }

    public List<String> findAdditionalPhotos(long id) {
        return db.sql("""
                SELECT foto, foto_tipo FROM veiculo_foto_adicional
                WHERE id_veiculo = :id ORDER BY posicao
                """).param("id", id).query((rs, row) -> photo(rs)).list();
    }

    public void clearAdditionalPhotos(long id) {
        db.sql("DELETE FROM veiculo_foto_adicional WHERE id_veiculo = :id")
                .param("id", id).update();
    }

    public void insertAdditionalPhoto(long id, int position, byte[] photo, String type) {
        db.sql("""
                INSERT INTO veiculo_foto_adicional (id_veiculo, posicao, foto, foto_tipo)
                VALUES (:id, :position, :photo, :type)
                """).param("id", id).param("position", position)
                .param("photo", photo, Types.BINARY).param("type", type).update();
    }

    private static VehicleResponse mapVehicle(ResultSet rs, int row) throws SQLException {
        String modality = rs.getString("modalidade");
        boolean passengers = "PESSOA".equals(modality);
        BigDecimal capacity = passengers
                ? BigDecimal.valueOf(rs.getInt("capacidade_passageiros"))
                : rs.getBigDecimal("capacidade_carga_kg");
        return new VehicleResponse(rs.getLong("id"), passengers ? "passageiros" : "carga",
                rs.getString("marca"), rs.getString("modelo"), rs.getInt("ano"),
                rs.getString("placa"), rs.getString("cor"), capacity,
                rs.getBigDecimal("consumo_medio_km_litro"), photo(rs), rs.getString("descricao"),
                rs.getBoolean("ativo") ? "ativo" : "inativo", rs.getString("tipo_combustivel"),
                rs.getBigDecimal("consumo_medio_km_kwh"), null,
                List.of((String[]) rs.getArray("comodidades").getArray()));
    }

    private static String photo(ResultSet rs) throws SQLException {
        byte[] bytes = rs.getBytes("foto");
        String type = rs.getString("foto_tipo");
        return bytes == null || type == null ? null
                : "data:" + type + ";base64," + Base64.getEncoder().encodeToString(bytes);
    }

    private static SqlArrayValue featureCodes(VehicleRequest vehicle) {
        return vehicle.features() == null ? null
                : new SqlArrayValue("text", vehicle.features().stream().distinct().toArray());
    }

    private static String cleanDescription(String description) {
        return description == null ? "" : description.trim();
    }
}
