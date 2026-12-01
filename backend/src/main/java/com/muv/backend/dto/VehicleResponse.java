package com.muv.backend.dto;

import java.math.BigDecimal;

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
        String luggage,
        BigDecimal minTripValue) {
    public VehicleResponse(long id, String type, String brand, String model, int year, String plate,
            String color, BigDecimal capacity, BigDecimal averageConsumptionKmPerLiter, String photo,
            String description, String status, String fuelType) {
        this(id, type, brand, model, year, plate, color, capacity, averageConsumptionKmPerLiter,
                photo, description, status, fuelType, null, null);
    }
}
