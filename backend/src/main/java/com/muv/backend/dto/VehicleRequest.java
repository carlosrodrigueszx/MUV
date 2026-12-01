package com.muv.backend.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Digits;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import java.math.BigDecimal;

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
        @Pattern(regexp = "flex|gasolina|etanol|diesel|hybrid|electric|gnv") String fuelType,
        @Size(max = 255) String luggage,
        @DecimalMin("0.01") @Digits(integer = 11, fraction = 2) BigDecimal minTripValue) {
    public VehicleRequest(String brand, String model, int year, String plate, String color, String type,
            BigDecimal capacity, BigDecimal averageConsumptionKmPerLiter, String photo,
            String description, String fuelType) {
        this(brand, model, year, plate, color, type, capacity, averageConsumptionKmPerLiter,
                photo, description, fuelType, null, null);
    }

    @AssertTrue(message = "Informe consumo mÃ©dio ou valor mÃ­nimo para o combustÃ­vel selecionado.")
    public boolean hasValidPricing() {
        boolean requiresMinimum = "electric".equals(fuelType) || "hybrid".equals(fuelType);
        return requiresMinimum ? minTripValue != null : averageConsumptionKmPerLiter != null
                && averageConsumptionKmPerLiter.signum() > 0;
    }

    @Override public String toString() { return "VehicleRequest[redacted]"; }
}
