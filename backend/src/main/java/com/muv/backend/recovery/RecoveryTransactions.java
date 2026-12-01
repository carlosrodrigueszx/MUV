package com.muv.backend.recovery;

import com.muv.backend.repository.UsuarioRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Optional;

@Service
class RecoveryTransactions {
    private final UsuarioRepository usuarios;
    private final RecoveryTokenRepository tokens;
    private final PasswordEncoder passwords;
    private final Duration ttl;
    private final Clock clock = Clock.systemUTC();

    RecoveryTransactions(UsuarioRepository usuarios, RecoveryTokenRepository tokens, PasswordEncoder passwords,
                         @Value("${muv.recovery.token-ttl:30m}") Duration ttl) {
        if (ttl.isNegative() || ttl.isZero()) {
            throw new IllegalArgumentException("Validade de recuperação deve ser positiva");
        }
        this.usuarios = usuarios;
        this.tokens = tokens;
        this.passwords = passwords;
        this.ttl = ttl;
    }

    @Transactional
    public Optional<Delivery> issue(String email) {
        return usuarios.findIdByNormalizedEmail(email).flatMap(usuarios::lockId).flatMap(usuarios::findById).map(usuario -> {
            var now = LocalDateTime.now(clock);
            tokens.retireOutstanding(usuario.getId(), now);
            String token = RecoverySecrets.generate();
            tokens.save(new RecoveryToken(usuario, RecoverySecrets.digest(token), now.plus(ttl)));
            return new Delivery(usuario.getEmail(), token);
        });
    }

    @Transactional
    public void reset(String token, String password) {
        String digest = RecoverySecrets.digest(token);
        var usuario = tokens.findOwnerId(digest).flatMap(usuarios::lockId).flatMap(usuarios::findById).orElseThrow(InvalidToken::new);
        var now = LocalDateTime.now(clock);
        if (tokens.findByDigest(digest).filter(candidate -> candidate.usableAt(now)).isEmpty()) {
            throw new InvalidToken();
        }
        replacePassword(usuario, password, now);
    }

    @Transactional
    public boolean change(String email, String current, String password) {
        var usuario = usuarios.findIdByNormalizedEmail(email).flatMap(usuarios::lockId).flatMap(usuarios::findById)
                .orElseThrow(() -> new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.UNAUTHORIZED));
        if (!com.muv.backend.auth.PasswordPolicy.fitsBcrypt(current) || !passwords.matches(current, usuario.getSenha())) {
            return false;
        }
        replacePassword(usuario, password, LocalDateTime.now(clock));
        return true;
    }

    private void replacePassword(com.muv.backend.model.Usuario usuario, String password, LocalDateTime now) {
        usuario.setSenha(passwords.encode(password));
        usuario.setCredentialVersion(Math.incrementExact(usuario.getCredentialVersion()));
        usuarios.flush();
        tokens.retireOutstanding(usuario.getId(), now);
    }

    record Delivery(String email, String token) {
        @Override
        public String toString() {
            return "RecoveryDelivery";
        }
    }

    static final class InvalidToken extends RuntimeException {}
}
