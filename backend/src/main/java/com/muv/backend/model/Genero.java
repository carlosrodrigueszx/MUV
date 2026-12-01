package com.muv.backend.model;

import com.fasterxml.jackson.annotation.JsonCreator;

public enum Genero {
    FEMININO, MASCULINO, NAO_BINARIO, OUTRO, PREFIRO_NAO_INFORMAR;

    @JsonCreator
    public static Genero fromJson(String value) {
        try {
            return Genero.valueOf(value);
        } catch (IllegalArgumentException error) {
            throw new IllegalArgumentException("Gênero inválido");
        }
    }
}
