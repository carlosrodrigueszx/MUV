package com.muv.backend.registration;

import com.fasterxml.jackson.annotation.JsonAnySetter;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.muv.backend.auth.EmailAddress;
import com.muv.backend.model.PerfilInicial;
import com.muv.backend.model.Genero;
import tools.jackson.databind.annotation.JsonDeserialize;

import java.time.LocalDate;
import jakarta.validation.Valid;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record RegistrationRequest(
        @NotBlank @Size(max = 255) String nome,
        @NotBlank @Pattern(regexp = "[0-9]{11}|[0-9]{3}\\.[0-9]{3}\\.[0-9]{3}-[0-9]{2}") String cpf,
        @NotBlank @Size(max = 20) @Pattern(regexp = "[+0-9() -]+") String telefone,
        @NotNull Genero genero,
        @NotNull @JsonDeserialize(using = RegistrationBirthDateDeserializer.class) LocalDate dataNascimento,
        @NotBlank @Email @Size(max = 255) String email,
        @JsonProperty(access = JsonProperty.Access.WRITE_ONLY) @NotBlank @Size(max = 72) String senha,
        @JsonProperty(access = JsonProperty.Access.WRITE_ONLY) @NotBlank @Size(max = 72) String confirmacaoSenha,
        @NotNull PerfilInicial perfilInicial,
        @NotNull @AssertTrue Boolean aceiteTermos,
        @Size(max = 64) String versaoTermos,
        @Valid ProfessionalRegistration dadosProfissionais
) {
    public RegistrationRequest {
        nome = nome == null ? null : nome.strip();
        cpf = cpf == null ? null : cpf.strip();
        telefone = telefone == null ? null : telefone.strip();
        email = EmailAddress.normalize(email);
    }

    public RegistrationRequest(String nome, String cpf, String telefone, Genero genero, LocalDate dataNascimento,
                               String email, String senha, String confirmacaoSenha, PerfilInicial perfilInicial,
                               Boolean aceiteTermos) {
        this(nome, cpf, telefone, genero, dataNascimento, email, senha, confirmacaoSenha, perfilInicial, aceiteTermos, null, null);
    }

    @JsonAnySetter
    public void rejectUnknownField(String name, Object value) {
        throw new IllegalArgumentException("Campo não aceito no cadastro");
    }

    @Override
    public String toString() {
        return "RegistrationRequest";
    }
}
