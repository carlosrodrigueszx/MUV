package com.muv.backend.registration;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;

import com.muv.backend.model.Genero;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.EnumSource;
import org.junit.jupiter.params.provider.ValueSource;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.json.JsonMapper;

import static org.junit.jupiter.api.Assertions.*;

class RegistrationAgePolicyTest {
    private static final ZoneId FORTALEZA = ZoneId.of("America/Fortaleza");
    private final JsonMapper json = JsonMapper.builder().build();

    @ParameterizedTest
    @CsvSource({
            "2008-11-29, true", "2008-11-30, true", "2008-12-01, false",
            "2010-01-01, false", "2026-12-01, false", "0000-01-01, false"
    })
    void checksCompleteDates(String birth, boolean accepted) {
        var policy = new RegistrationAgePolicy(Clock.fixed(Instant.parse("2026-11-30T18:00:00Z"), FORTALEZA));
        if (accepted) assertDoesNotThrow(() -> policy.validate(LocalDate.parse(birth)));
        else assertThrows(RegistrationValidation.Invalid.class, () -> policy.validate(LocalDate.parse(birth)));
    }

    @Test
    void requiresDate() {
        var policy = new RegistrationAgePolicy(Clock.fixed(Instant.parse("2026-11-30T18:00:00Z"), FORTALEZA));
        assertThrows(RegistrationValidation.Invalid.class, () -> policy.validate(null));
    }

    @Test
    void turnsEighteenAtMidnightInFortaleza() {
        var birth = LocalDate.of(2008, 12, 1);
        var before = new RegistrationAgePolicy(Clock.fixed(Instant.parse("2026-12-01T02:59:59Z"), FORTALEZA));
        var after = new RegistrationAgePolicy(Clock.fixed(Instant.parse("2026-12-01T03:00:00Z"), FORTALEZA));
        assertEquals(LocalDate.of(2026, 11, 30), before.reference().hoje());
        assertThrows(RegistrationValidation.Invalid.class, () -> before.validate(birth));
        assertDoesNotThrow(() -> after.validate(birth));
    }

    @Test
    void leapDayBirthdayUsesMarchFirstInNonLeapYear() {
        var birth = LocalDate.of(2008, 2, 29);
        var february = new RegistrationAgePolicy(Clock.fixed(Instant.parse("2026-02-28T18:00:00Z"), FORTALEZA));
        var march = new RegistrationAgePolicy(Clock.fixed(Instant.parse("2026-03-01T03:00:00Z"), FORTALEZA));
        assertThrows(RegistrationValidation.Invalid.class, () -> february.validate(birth));
        assertDoesNotThrow(() -> march.validate(birth));
    }

    @ParameterizedTest
    @ValueSource(strings = {"2008-02-30", "2007-02-29", "2000-13-01", "30/11/2008", "2008-1-01", "+10000-01-01"})
    void rejectsInvalidCalendarOrFormat(String value) {
        assertThrows(JacksonException.class, () ->
                json.readValue("{\"dataNascimento\":\"" + value + "\"}", RegistrationRequest.class));
    }

    @ParameterizedTest
    @EnumSource(Genero.class)
    void acceptsEachExplicitGender(Genero gender) {
        var data = json.readValue("{\"genero\":\"" + gender.name() + "\",\"dataNascimento\":\"2008-02-29\"}",
                RegistrationRequest.class);
        assertEquals(gender, data.genero());
        assertEquals(LocalDate.of(2008, 2, 29), data.dataNascimento());
    }

    @Test
    void missingGenderIsDistinctFromExplicitOptOut() {
        assertNull(json.readValue("{}", RegistrationRequest.class).genero());
        assertEquals(Genero.PREFIRO_NAO_INFORMAR,
                json.readValue("{\"genero\":\"PREFIRO_NAO_INFORMAR\"}", RegistrationRequest.class).genero());
        assertThrows(JacksonException.class, () -> json.readValue("{\"genero\":\"INVALIDO\"}", RegistrationRequest.class));
    }
}
