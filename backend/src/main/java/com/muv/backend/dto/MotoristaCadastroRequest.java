package com.muv.backend.dto;

import jakarta.validation.constraints.*;
import java.time.LocalDate;

public record MotoristaCadastroRequest(
        @NotBlank @Size(max = 255) String nome,
        @NotBlank @Size(max = 20) @Pattern(regexp = MotoristaCadastroRequest.TELEFONE_BRASILEIRO, message = "Informe um telefone brasileiro com DDD.") String telefone,
        @NotBlank @Pattern(regexp = "[0-9]{11}") String cnh,
        @NotBlank @Pattern(regexp = "B|AB|D|AD") String categoriaCnh,
        @NotBlank @Pattern(regexp = MotoristaCadastroRequest.FORMATO_CPF) String cpf,
        @NotNull @Past LocalDate nascimento,
        @NotBlank @Size(max = 64) String genero,
        @NotBlank @Email @Size(max = 255) String email,
        @NotBlank @Size(min = 8, max = 72) String senha,
        @NotBlank @Size(max = 72) String confirmarSenha,
        @Size(max = 1400000) String foto) {
    private static final String DDD = "(?:1[1-9]|2[12478]|3[1-578]|4[1-9]|5[1345]|6[1-9]|7[134579]|8[1-9]|9[1-9])";
    public static final String FORMATO_CPF = "[0-9]{11}|[0-9]{3}\\.[0-9]{3}\\.[0-9]{3}-[0-9]{2}";
    public static final String TELEFONE_BRASILEIRO = "(?:\\+?55 ?)?(?:\\(" + DDD + "\\) ?|" + DDD
            + " ?)(?:[2-5][0-9]{3}-?[0-9]{4}|9[0-9]{4}-?[0-9]{4})";

    @Override public String toString() { return "MotoristaCadastroRequest[redacted]"; }
}
