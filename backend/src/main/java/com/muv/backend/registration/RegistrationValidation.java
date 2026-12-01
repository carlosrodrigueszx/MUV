package com.muv.backend.registration;

import com.muv.backend.auth.PasswordPolicy;

final class RegistrationValidation {
    private RegistrationValidation() {
    }

    static String cpf(String value) {
        String digits = value.replaceAll("[^0-9]", "");
        if (digits.length() != 11 || digits.chars().distinct().count() == 1
                || checkDigit(digits, 9) != digits.charAt(9) - '0'
                || checkDigit(digits, 10) != digits.charAt(10) - '0') {
            throw new Invalid("cpf", "CPF inválido");
        }
        return digits;
    }

    private static int checkDigit(String digits, int length) {
        int sum = 0;
        for (int index = 0; index < length; index++) {
            sum += (digits.charAt(index) - '0') * (length + 1 - index);
        }
        int remainder = sum % 11;
        return remainder < 2 ? 0 : 11 - remainder;
    }

    static String phone(String value) {
        String normalized = value.replaceAll("[() -]", "");
        String national = normalized.startsWith("+55") ? normalized.substring(3) : normalized;
        if (!national.matches("[1-9][0-9]{9,10}")) {
            throw new Invalid("telefone", "Informe um telefone brasileiro com DDD");
        }
        return national;
    }

    static void password(String value, String confirmation) {
        if (!PasswordPolicy.isValid(value)) {
            throw new Invalid("senha", "Use ao menos 8 caracteres, com letra e número, e até 72 bytes em UTF-8");
        }
        if (!value.equals(confirmation)) {
            throw new Invalid("confirmacaoSenha", "A confirmação deve corresponder à senha");
        }
    }

    static final class Invalid extends RuntimeException {
        private final String field;

        Invalid(String field, String message) {
            super(message);
            this.field = field;
        }

        String field() {
            return field;
        }
    }
}
