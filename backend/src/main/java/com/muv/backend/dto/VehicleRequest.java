package com.muv.backend.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;
import java.util.List;

public record VehicleRequest(
        @NotBlank @Size(max = 64) String brand,
        @NotBlank @Size(max = 32) String model,
        @Min(1900) @Max(2100) int year,
        @NotBlank @Size(max = 8) @Pattern(regexp = "(?i)[A-Z]{3}-?[0-9][A-Z0-9][0-9]{2}") String plate,
        @NotBlank @Size(max = 32) String color,
        @NotBlank @Pattern(regexp = "passageiros|carga") String type,
        @NotNull @DecimalMin("1.0") @Digits(integer = 8, fraction = 2) BigDecimal capacity,
        @DecimalMin("0.01") @Digits(integer = 8, fraction = 2) BigDecimal averageConsumptionKmPerLiter,
        @Size(max = 1400000) String photo,
        @Size(max = 255) String description,
        @Pattern(regexp = "gasolina|diesel|eletrico") String fuelType,
        @DecimalMin("0.01") @Digits(integer = 8, fraction = 2) BigDecimal averageConsumptionKmPerKwh,
        @Size(max = 8) List<@NotBlank @Size(max = 1400000) String> photos,
        @Size(max = 7) List<@NotBlank @Pattern(regexp = "ar|pets|cadeirinha|fumar|bagageiro|wifi|usb") String> features) {

    public VehicleRequest(String brand, String model, int year, String plate, String color,
            String type, BigDecimal capacity, BigDecimal averageConsumptionKmPerLiter,
            String photo, String description, String fuelType) {
        this(brand, model, year, plate, color, type, capacity, averageConsumptionKmPerLiter,
                photo, description, fuelType, null, null, null);
    }

    @AssertTrue(message = "Informe o consumo na unidade correspondente ao combustível.")
    public boolean isConsumptionValid() {
        return "eletrico".equals(fuelType)
                ? averageConsumptionKmPerKwh != null && averageConsumptionKmPerLiter == null
                : averageConsumptionKmPerLiter != null && averageConsumptionKmPerKwh == null;
    }

    @Override public String toString() { return "VehicleRequest[redacted]"; }
}
