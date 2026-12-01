package com.muv.backend.auth;

import org.junit.jupiter.api.Test;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.stream.IntStream;

import static com.muv.backend.auth.AbuseProtection.Operation.*;
import static org.junit.jupiter.api.Assertions.*;

class AbuseProtectionTest {
    private final TestClock clock = new TestClock();
    private final AbuseProtection limits = limiter(32);

    private AbuseProtection limiter(int capacity) {
        return new AbuseProtection(clock, Duration.ofMinutes(15), capacity, 3, 2, 2, 1, 4, 2, 1);
    }

    @Test
    void blocksNormalizedLoginUntilWindowExpires() {
        fail(limits, "fake@example.invalid");
        fail(limits, " FAKE@example.invalid ");
        assertThrows(AbuseProtection.Limited.class, () -> limits.reserveLogin("fake@example.invalid"));
        fail(limits, "other@example.invalid");
        clock.now = clock.now.plusSeconds(900);
        fail(limits, "fake@example.invalid");
    }

    @Test
    void successResetsOnlyIdentifierAndAbandonedAttemptsDoNotCountAsFailures() {
        limits.checkOrigin(LOGIN, "127.0.0.1");
        fail(limits, "fake@example.invalid");
        try (var valid = limits.reserveLogin("fake@example.invalid")) {
            valid.complete(true);
        }
        try (var discarded = limits.reserveLogin("fake@example.invalid")) {
            assertNotNull(discarded);
        }
        fail(limits, "fake@example.invalid");
        fail(limits, "fake@example.invalid");
        limits.checkOrigin(LOGIN, "127.0.0.1");
        limits.checkOrigin(LOGIN, "127.0.0.1");
        assertThrows(AbuseProtection.Limited.class, () -> limits.checkOrigin(LOGIN, "127.0.0.1"));
    }

    @Test
    void budgetsAreIndependentAndRecoveryNormalizesIdentifiers() {
        limits.checkOrigin(REGISTER, "127.0.0.1");
        assertThrows(AbuseProtection.Limited.class, () -> limits.checkOrigin(REGISTER, "127.0.0.1"));
        limits.checkOrigin(REGISTER, "127.0.0.2");
        limits.checkOrigin(RESET, "127.0.0.1");
        assertTrue(limits.allowRecovery("fake@example.invalid"));
        assertFalse(limits.allowRecovery(" FAKE@example.invalid "));
        assertTrue(limits.allowRecovery("other@example.invalid"));
    }

    @Test
    void storageSaturationDoesNotEvictLiveCountersAndExpiredEntriesReleaseCapacity() {
        var small = limiter(1);
        small.checkOrigin(REGISTER, "127.0.0.1");
        assertThrows(AbuseProtection.Limited.class, () -> small.checkOrigin(REGISTER, "127.0.0.2"));
        assertThrows(AbuseProtection.Limited.class, () -> small.checkOrigin(REGISTER, "127.0.0.1"));
        clock.now = clock.now.plusSeconds(900);
        small.checkOrigin(REGISTER, "127.0.0.2");
        assertThrows(IllegalArgumentException.class, () -> limiter(0));
    }

    @Test
    void concurrentAuthenticationCannotReserveBeyondBudget() {
        var entered = new AtomicInteger();
        IntStream.range(0, 24).parallel().forEach(index -> {
            try (var attempt = limits.reserveLogin("fake@example.invalid")) {
                entered.incrementAndGet();
                attempt.complete(false);
            } catch (AbuseProtection.Limited expected) {
                assertEquals(900, expected.retryAfter);
            }
        });
        assertEquals(2, entered.get());
    }

    private static void fail(AbuseProtection limits, String email) {
        try (var attempt = limits.reserveLogin(email)) {
            attempt.complete(false);
        }
    }

    private static final class TestClock extends Clock {
        Instant now = Instant.parse("2026-11-30T12:00:00Z");
        @Override public ZoneId getZone() { return ZoneOffset.UTC; }
        @Override public Clock withZone(ZoneId zone) { return Clock.fixed(now, zone); }
        @Override public Instant instant() { return now; }
    }
}
