package com.muv.backend.auth;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.muv.backend.model.Usuario;
import com.muv.backend.repository.UsuarioRepository;
import com.muv.backend.repository.PassageiroRepository;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class AuthSecurityConfigTest {
    private final UsuarioRepository accounts = mock(UsuarioRepository.class);
    private final AccountUserDetailsService service = new AccountUserDetailsService(accounts, mock(PassageiroRepository.class));

    @Test
    void grantsAdminRoleOnlyFromPersistedFlag() {
        var admin = new Usuario();
        admin.setId(1L);
        admin.setSenha("hash");
        admin.setAdmin(true);
        var user = new Usuario();
        user.setId(2L);
        user.setSenha("hash");
        when(accounts.findByNormalizedEmail("admin@example.test")).thenReturn(Optional.of(admin));
        when(accounts.findByNormalizedEmail("user@example.test")).thenReturn(Optional.of(user));

        assertThat(service.loadUserByUsername("admin@example.test").getAuthorities())
                .extracting(Object::toString).containsExactlyInAnyOrder("ROLE_USUARIO", "ROLE_ADMIN");
        assertThat(service.loadUserByUsername("user@example.test").getAuthorities())
                .extracting(Object::toString).containsExactly("ROLE_USUARIO");
    }
}
