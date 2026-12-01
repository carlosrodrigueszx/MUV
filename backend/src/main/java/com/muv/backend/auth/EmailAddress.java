package com.muv.backend.auth;

import java.util.Locale;

public final class EmailAddress {
    private EmailAddress() {
    }

    public static String normalize(String value) {
        return value == null ? null : value.strip().toLowerCase(Locale.ROOT);
    }
}
