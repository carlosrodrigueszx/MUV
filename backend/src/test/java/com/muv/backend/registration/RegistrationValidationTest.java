package com.muv.backend.registration;

import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.*;

class RegistrationValidationTest {
    @Test
    void normalizesCpfAndChecksBothDigits() {
        assertEquals("52998224725", RegistrationValidation.cpf("529.982.247-25"));
        assertThrows(RegistrationValidation.Invalid.class, () -> RegistrationValidation.cpf("52998224735"));
        assertThrows(RegistrationValidation.Invalid.class, () -> RegistrationValidation.cpf("52998224726"));
        assertThrows(RegistrationValidation.Invalid.class, () -> RegistrationValidation.cpf("11111111111"));
    }

    @Test
    void normalizesBrazilianPhoneAndRejectsInvalidLengths() {
        assertEquals("11987654321", RegistrationValidation.phone("+55 (11) 98765-4321"));
        assertEquals("1134567890", RegistrationValidation.phone("(11) 3456-7890"));
        assertThrows(RegistrationValidation.Invalid.class, () -> RegistrationValidation.phone("12345"));
        assertThrows(RegistrationValidation.Invalid.class, () -> RegistrationValidation.phone("+1 1234567890"));
    }

    @Test
    void enforcesPasswordRulesAndBcryptByteLimit() {
        String atLimit = "é".repeat(35) + "a1";
        String aboveLimit = "é".repeat(36) + "a1";
        assertDoesNotThrow(() -> RegistrationValidation.password(atLimit, atLimit));
        assertThrows(RegistrationValidation.Invalid.class, () -> RegistrationValidation.password(aboveLimit, aboveLimit));
        assertThrows(RegistrationValidation.Invalid.class, () -> RegistrationValidation.password("abcdef12", "abcdef13"));
        assertThrows(RegistrationValidation.Invalid.class, () -> RegistrationValidation.password("12345678", "12345678"));
        assertThrows(RegistrationValidation.Invalid.class, () -> RegistrationValidation.password("abcdefgh", "abcdefgh"));
        assertThrows(RegistrationValidation.Invalid.class, () -> RegistrationValidation.password("abc1234", "abc1234"));
    }
}
