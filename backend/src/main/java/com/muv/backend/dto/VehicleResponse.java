package com.muv.backend.dto;

import java.math.BigDecimal;
import java.util.List;

public record VehicleResponse(
        long id,
        String type,
        String brand,
        String model,
        int year,
        String plate,
        String color,
        BigDecimal capacity,
        BigDecimal averageConsumptionKmPerLiter,
        String photo,
        String description,
        String status,
        String fuelType,
        BigDecimal averageConsumptionKmPerKwh,
        List<String> photos,
        List<String> features) {

    public VehicleResponse(long id, String type, String brand, String model, int year, String plate,
            String color, BigDecimal capacity, BigDecimal averageConsumptionKmPerLiter,
            String photo, String description, String status, String fuelType) {
        this(id, type, brand, model, year, plate, color, capacity, averageConsumptionKmPerLiter,
                photo, description, status, fuelType, null, null, List.of());
    }

    public VehicleResponse withPhotos(List<String> photos) {
        return new VehicleResponse(id, type, brand, model, year, plate, color, capacity,
                averageConsumptionKmPerLiter, photo, description, status, fuelType,
                averageConsumptionKmPerKwh, photos, features);
    }
}
