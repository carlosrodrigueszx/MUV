package com.muv.backend.registration;

import java.time.Clock;
import java.time.LocalDate;

import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.stereotype.Component;

@Component
class RegistrationAgePolicy {
    static final String MINIMUM_AGE = "Você precisa ter pelo menos 18 anos para criar uma conta no MUV.";
    private final Clock clock;

    RegistrationAgePolicy(@Qualifier("registrationClock") Clock clock) {
        this.clock = clock;
    }

    Reference reference() {
        LocalDate today = LocalDate.now(clock);
        return new Reference(today, today.minusYears(18));
    }

    void validate(LocalDate birthDate) {
        if (birthDate == null) throw invalid("Informe sua data de nascimento.");
        if (birthDate.getYear() < 1 || birthDate.getYear() > 9999) throw invalid("Informe uma data de nascimento válida.");

        var reference = reference();
        if (birthDate.isAfter(reference.hoje())) throw invalid("A data de nascimento não pode estar no futuro.");
        // Em ano não bissexto, o limite só inclui um nascimento em 29/02 a partir de 1º de março.
        if (birthDate.isAfter(reference.dataNascimentoLimite())) throw invalid(MINIMUM_AGE);
    }

    private RegistrationValidation.Invalid invalid(String message) {
        return new RegistrationValidation.Invalid("dataNascimento", message);
    }

    record Reference(LocalDate hoje, LocalDate dataNascimentoLimite) {}
}
