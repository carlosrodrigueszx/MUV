package com.muv.backend.recovery;

import com.muv.backend.model.Usuario;
import jakarta.persistence.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "token_recuperacao")
public class RecoveryToken {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "token", nullable = false, unique = true, length = 256)
    private String digest;

    @Column(name = "expira_em", nullable = false)
    private LocalDateTime expiresAt;

    @Column(name = "usado_em")
    private LocalDateTime usedAt;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_usuario", nullable = false)
    private Usuario usuario;

    protected RecoveryToken() {}

    RecoveryToken(Usuario usuario, String digest, LocalDateTime expiresAt) {
        this.usuario = usuario;
        this.digest = digest;
        this.expiresAt = expiresAt;
    }

    boolean usableAt(LocalDateTime now) {
        return usedAt == null && expiresAt.isAfter(now);
    }
}
