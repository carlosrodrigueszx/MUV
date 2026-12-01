package com.muv.backend.registration;

import com.muv.backend.model.PerfilInicial;

public record RegistrationResponse(Long id, String nome, String email, PerfilInicial perfilInicial) {
}
