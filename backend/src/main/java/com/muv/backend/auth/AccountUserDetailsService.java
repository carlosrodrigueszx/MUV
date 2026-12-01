package com.muv.backend.auth;

import com.muv.backend.repository.PassageiroRepository;
import com.muv.backend.repository.UsuarioRepository;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
class AccountUserDetailsService implements UserDetailsService {
    static final String CLIENT_ROLE = "ROLE_CLIENTE";

    private final UsuarioRepository usuarios;
    private final PassageiroRepository passageiros;

    AccountUserDetailsService(UsuarioRepository usuarios, PassageiroRepository passageiros) {
        this.usuarios = usuarios;
        this.passageiros = passageiros;
    }

    @Override
    @Transactional(readOnly = true)
    public UserDetails loadUserByUsername(String email) {
        var usuario = usuarios.findByNormalizedEmail(email)
                .orElseThrow(() -> new UsernameNotFoundException("Credenciais inválidas"));
        var authorities = new java.util.ArrayList<String>();
        authorities.add("ROLE_USUARIO");
        if (passageiros.existsById(usuario.getId())) authorities.add(CLIENT_ROLE);
        if (usuario.isAdmin()) authorities.add("ROLE_ADMIN");
        return new AccountPrincipal(usuario, email, authorities.toArray(String[]::new));
    }
}
