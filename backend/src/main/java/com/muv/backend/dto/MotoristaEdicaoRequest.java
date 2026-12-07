package com.muv.backend.dto;

import jakarta.validation.constraints.*;
import java.time.LocalDate;

public record MotoristaEdicaoRequest(
        @NotBlank @Size(max = 255) String nome,
        @NotBlank @Size(max = 20) @Pattern(regexp = MotoristaCadastroRequest.TELEFONE_BRASILEIRO) String telefone,
        @NotBlank @Pattern(regexp = "[0-9]{11}") String cnh,
        @NotBlank @Pattern(regexp = "B|AB|D|AD") String categoriaCnh,
        @NotBlank @Pattern(regexp = MotoristaCadastroRequest.FORMATO_CPF) String cpf,
        @NotNull @Past LocalDate nascimento,
        @NotBlank @Size(max = 64) String genero,
        @Size(max = 1400000) String foto) {
    @Override public String toString() { return "MotoristaEdicaoRequest[redacted]"; }
}
