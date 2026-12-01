package com.muv.backend.model;

import com.fasterxml.jackson.annotation.JsonCreator;

public enum PerfilInicial {
    CLIENTE, AUTONOMO, EMPRESA, MOTORISTA_VINCULADO;

    @JsonCreator
    public static PerfilInicial fromJson(String value) {
        return PerfilInicial.valueOf(value);
    }
}
