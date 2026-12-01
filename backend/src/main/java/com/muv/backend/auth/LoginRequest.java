package com.muv.backend.auth;

import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record LoginRequest(
        @NotBlank @Email @Size(max = 255) String email,
        @JsonProperty(access = JsonProperty.Access.WRITE_ONLY) @NotBlank @Size(max = 72) String senha
) {
    public LoginRequest {
        email = EmailAddress.normalize(email);
    }

    boolean fitsPasswordEncoder() {
        return PasswordPolicy.fitsBcrypt(senha);
    }

    @Override
    public String toString() {
        return "LoginRequest";
    }
}
