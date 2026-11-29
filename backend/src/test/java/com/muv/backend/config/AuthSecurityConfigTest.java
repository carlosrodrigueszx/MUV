package com.muv.backend.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

import com.muv.backend.repository.AuthRepository;
import java.util.Optional;
import org.junit.jupiter.api.Test;

class AuthSecurityConfigTest {
    private final AuthRepository accounts = mock(AuthRepository.class);
    private final AuthSecurityConfig config = new AuthSecurityConfig();

    @Test
    void grantsAdminRoleOnlyFromPersistedFlag() {
        var admin = new AuthRepository.Account(1L, "Admin", "admin@example.test", "hash");
        var user = new AuthRepository.Account(2L, "User", "user@example.test", "hash");
        when(accounts.findAccount("admin@example.test")).thenReturn(Optional.of(admin));
        when(accounts.findAccount("user@example.test")).thenReturn(Optional.of(user));
        when(accounts.isAdmin(1L)).thenReturn(true);

        var service = config.users(accounts);

        assertThat(service.loadUserByUsername("admin@example.test").getAuthorities())
                .extracting(Object::toString).containsExactlyInAnyOrder("ROLE_USUARIO", "ROLE_ADMIN");
        assertThat(service.loadUserByUsername("user@example.test").getAuthorities())
                .extracting(Object::toString).containsExactly("ROLE_USUARIO");
    }
}
