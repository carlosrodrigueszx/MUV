package com.muv.backend.auth;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class LoginRequestTest {
    @Test
    void normalizesEmailAndLeavesPasswordUnchanged() {
        String password = " Exemplo Fictício 9 ";
        var request = new LoginRequest("  PESSOA@EXAMPLE.INVALID ", password);
        assertEquals("pessoa@example.invalid", request.email());
        assertTrue(password.equals(request.senha()));
        assertFalse(request.toString().contains(password));
    }

    @Test
    void rejectsPasswordsBeyondBcryptByteLimitOrContainingNull() {
        assertTrue(new LoginRequest("pessoa@example.invalid", "é".repeat(36)).fitsPasswordEncoder());
        assertFalse(new LoginRequest("pessoa@example.invalid", "é".repeat(37)).fitsPasswordEncoder());
        assertFalse(new LoginRequest("pessoa@example.invalid", "Exemplo\0Ficticio").fitsPasswordEncoder());
    }
}
