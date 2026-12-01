package com.muv.backend.auth;

import com.muv.backend.model.Usuario;
import org.springframework.security.core.authority.AuthorityUtils;
import org.springframework.security.core.userdetails.User;

final class AccountPrincipal extends User {
    private final Long userId;
    private final long credentialVersion;

    AccountPrincipal(Usuario usuario, String email, String[] authorities) {
        super(email, usuario.getSenha(), AuthorityUtils.createAuthorityList(authorities));
        this.userId = usuario.getId();
        this.credentialVersion = usuario.getCredentialVersion();
    }

    Long userId() {
        return userId;
    }

    long credentialVersion() {
        return credentialVersion;
    }
}
