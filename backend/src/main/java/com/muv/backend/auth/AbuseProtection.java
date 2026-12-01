package com.muv.backend.auth;

import java.nio.charset.StandardCharsets;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.HashMap;
import java.util.Map;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

@Component
public class AbuseProtection {
    public enum Operation { LOGIN, RECOVERY, RESET, REGISTER }

    private static final class Bucket {
        final Instant expires;
        int count;
        int pending;

        Bucket(Instant expires) {
            this.expires = expires;
        }
    }

    private final Clock clock;
    private final Duration window;
    private final int capacity;
    private final Map<Operation, Integer> origins;
    private final int loginFailures;
    private final int recoveryRequests;
    private final int recoveryGlobal;
    private final Map<String, Bucket> buckets = new HashMap<>();
    private final Mac digest;
    private Instant nextCleanup = Instant.MIN;

    public AbuseProtection(Clock clock,
            @Value("${muv.abuse.window:15m}") Duration window,
            @Value("${muv.abuse.capacity:4096}") int capacity,
            @Value("${muv.abuse.login-origin:30}") int loginOrigin,
            @Value("${muv.abuse.login-failures:5}") int loginFailures,
            @Value("${muv.abuse.recovery-origin:15}") int recoveryOrigin,
            @Value("${muv.abuse.recovery-identifier:3}") int recoveryRequests,
            @Value("${muv.abuse.recovery-global:60}") int recoveryGlobal,
            @Value("${muv.abuse.reset-origin:20}") int resetOrigin,
            @Value("${muv.abuse.register-origin:10}") int registerOrigin) {
        if (window.isZero() || window.isNegative() || capacity < 1
                || Math.min(Math.min(loginFailures, recoveryRequests), recoveryGlobal) < 1
                || Math.min(Math.min(loginOrigin, recoveryOrigin), Math.min(resetOrigin, registerOrigin)) < 1) {
            throw new IllegalArgumentException("Configuração inválida dos limites de autenticação");
        }
        this.clock = clock;
        this.window = window;
        this.capacity = capacity;
        this.origins = Map.of(Operation.LOGIN, loginOrigin, Operation.RECOVERY, recoveryOrigin,
                Operation.RESET, resetOrigin, Operation.REGISTER, registerOrigin);
        this.loginFailures = loginFailures;
        this.recoveryRequests = recoveryRequests;
        this.recoveryGlobal = recoveryGlobal;
        byte[] key = new byte[32];
        new SecureRandom().nextBytes(key);
        try {
            digest = Mac.getInstance("HmacSHA256");
            digest.init(new SecretKeySpec(key, "HmacSHA256"));
        } catch (java.security.GeneralSecurityException failure) {
            throw new IllegalStateException("Não foi possível inicializar a proteção contra abuso", failure);
        }
    }

    public synchronized void checkOrigin(Operation operation, String address) {
        if (!consume("origin:" + operation, address, origins.get(operation))) {
            throw new Limited(retryAfter());
        }
        if (operation == Operation.RECOVERY && !consume("global:recovery", "", recoveryGlobal)) {
            throw new Limited(retryAfter());
        }
    }

    public synchronized boolean allowRecovery(String email) {
        return consume("recovery", EmailAddress.normalize(email), recoveryRequests);
    }

    public synchronized LoginAttempt reserveLogin(String email) {
        Bucket bucket = bucket("login", EmailAddress.normalize(email));
        if (bucket == null || bucket.count + bucket.pending >= loginFailures) {
            throw new Limited(retryAfter());
        }
        bucket.pending++;
        return new LoginAttempt(bucket);
    }

    public final class LoginAttempt implements AutoCloseable {
        private final Bucket bucket;
        private boolean settled;

        private LoginAttempt(Bucket bucket) {
            this.bucket = bucket;
        }

        public void complete(boolean success) {
            synchronized (AbuseProtection.this) {
                if (settled) {
                    return;
                }
                settled = true;
                bucket.pending--;
                bucket.count = success ? 0 : bucket.count + 1;
            }
        }

        @Override
        public void close() {
            synchronized (AbuseProtection.this) {
                if (!settled) {
                    settled = true;
                    bucket.pending--;
                }
            }
        }
    }

    private boolean consume(String namespace, String value, int limit) {
        Bucket bucket = bucket(namespace, value);
        if (bucket == null || bucket.count >= limit) {
            return false;
        }
        bucket.count++;
        return true;
    }

    private Bucket bucket(String namespace, String value) {
        String key = java.util.HexFormat.of().formatHex(digest.doFinal(
                (namespace + "\0" + value).getBytes(StandardCharsets.UTF_8)));
        Instant now = clock.instant();
        Bucket existing = buckets.get(key);
        if (existing != null && now.isBefore(existing.expires)) {
            return existing;
        }
        if (!now.isBefore(nextCleanup)) {
            buckets.values().removeIf(bucket -> !now.isBefore(bucket.expires));
            nextCleanup = now.plusSeconds(1);
        }
        if (existing == null && buckets.size() >= capacity) {
            return null;
        }
        Bucket fresh = new Bucket(now.plus(window));
        buckets.put(key, fresh);
        return fresh;
    }

    private long retryAfter() {
        return window.toSeconds() + (window.getNano() == 0 ? 0 : 1);
    }

    public static final class Limited extends RuntimeException {
        final long retryAfter;

        Limited(long retryAfter) {
            this.retryAfter = retryAfter;
        }
    }
}
