package com.muv.backend.auth;

import com.muv.backend.repository.UsuarioRepository;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.security.web.authentication.logout.SecurityContextLogoutHandler;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

public final class CredentialVersionFilter extends OncePerRequestFilter {
    private final UsuarioRepository usuarios;
    private final SecurityContextRepository contexts;
    private final SecurityContextLogoutHandler logout = new SecurityContextLogoutHandler();

    public CredentialVersionFilter(UsuarioRepository usuarios, SecurityContextRepository contexts) {
        this.usuarios = usuarios;
        this.contexts = contexts;
        logout.setSecurityContextRepository(contexts);
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        var authentication = request.getSession(false) == null ? null
                : contexts.loadDeferredContext(request).get().getAuthentication();
        if (authentication != null && authentication.getPrincipal() instanceof AccountPrincipal principal
                && usuarios.findCredentialVersion(principal.userId()).orElse(-1L) != principal.credentialVersion()) {
            logout.logout(request, response, authentication);
        }
        chain.doFilter(request, response);
    }
}
