package com.muv.backend.auth;

import java.nio.charset.StandardCharsets;

public final class PasswordPolicy {
    public static final int MAX_BCRYPT_BYTES = 72;

    private PasswordPolicy() {}

    public static boolean fitsBcrypt(String password) {
        return password.indexOf(0) < 0 && password.getBytes(StandardCharsets.UTF_8).length <= MAX_BCRYPT_BYTES;
    }

    public static boolean isValid(String password) {
        return password.codePointCount(0, password.length()) >= 8
                && password.codePoints().anyMatch(Character::isLetter)
                && password.codePoints().anyMatch(Character::isDigit)
                && fitsBcrypt(password);
    }
}
