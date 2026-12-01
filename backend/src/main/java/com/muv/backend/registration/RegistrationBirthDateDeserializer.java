package com.muv.backend.registration;

import java.time.LocalDate;
import java.time.format.DateTimeParseException;

import tools.jackson.core.JsonParser;
import tools.jackson.core.JsonToken;
import tools.jackson.databind.DeserializationContext;
import tools.jackson.databind.ValueDeserializer;

public class RegistrationBirthDateDeserializer extends ValueDeserializer<LocalDate> {
    @Override
    public LocalDate deserialize(JsonParser parser, DeserializationContext context) {
        if (parser.hasToken(JsonToken.VALUE_STRING)) {
            String value = parser.getString();
            if (value.matches("[0-9]{4}-[0-9]{2}-[0-9]{2}")) {
                try {
                    return LocalDate.parse(value);
                } catch (DateTimeParseException ignored) {
                    // A resposta usa uma mensagem fixa, sem o valor pessoal recebido.
                }
            }
        }
        return context.reportInputMismatch(LocalDate.class, "Data de nascimento inválida");
    }
}
