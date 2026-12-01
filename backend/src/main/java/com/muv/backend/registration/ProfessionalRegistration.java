package com.muv.backend.registration;

import com.fasterxml.jackson.annotation.JsonAnySetter;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.util.Set;
import tools.jackson.databind.annotation.JsonDeserialize;

record ProfessionalRegistration(
        @Valid License habilitacao,
        @Valid Company empresa,
        @Size(max = 2) Set<@NotNull Modality> modalidades
) {
    enum Modality { PESSOAS, ENCOMENDAS }

    record License(
            @NotBlank @Pattern(regexp = "[0-9]{11}") String cnh,
            @NotBlank @Pattern(regexp = "A|B|C|D|E|AB|AC|AD|AE") String categoria,
            @NotNull @JsonDeserialize(using = RegistrationBirthDateDeserializer.class) LocalDate validade,
            @NotNull Boolean ear
    ) {
        @JsonAnySetter
        void reject(String key, Object value) { throw new IllegalArgumentException("Campo não aceito"); }
    }

    record Company(
            @NotBlank @Pattern(regexp = "[0-9]{14}|[0-9]{2}\\.[0-9]{3}\\.[0-9]{3}/[0-9]{4}-[0-9]{2}") String cnpj,
            @NotBlank @Size(max = 255) String razaoSocial,
            @Size(max = 255) String nomeFantasia,
            @NotBlank @Size(max = 20) @Pattern(regexp = "[+0-9() -]+") String telefone,
            @NotBlank @Email @Size(max = 255) String email,
            @NotBlank @Pattern(regexp = "[0-9]{5}-?[0-9]{3}") String cep,
            @NotBlank @Size(max = 255) String logradouro,
            @NotBlank @Size(max = 32) String numero,
            @Size(max = 120) String complemento,
            @NotBlank @Size(max = 120) String bairro,
            @NotBlank @Size(max = 120) String municipio,
            @NotBlank @Pattern(regexp = "AC|AL|AP|AM|BA|CE|DF|ES|GO|MA|MT|MS|MG|PA|PB|PR|PE|PI|RJ|RN|RS|RO|RR|SC|SP|SE|TO") String uf,
            @NotNull @AssertTrue Boolean declarouResponsabilidade
    ) {
        @JsonAnySetter
        void reject(String key, Object value) { throw new IllegalArgumentException("Campo não aceito"); }
    }

    @JsonAnySetter
    void reject(String key, Object value) { throw new IllegalArgumentException("Campo não aceito"); }
}
