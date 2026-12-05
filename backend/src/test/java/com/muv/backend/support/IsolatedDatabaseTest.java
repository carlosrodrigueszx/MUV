package com.muv.backend.support;

import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;

public abstract class IsolatedDatabaseTest {
    private static final String TEST_DATABASE_URL = "jdbc:postgresql://127.0.0.1:5434/muv_rf001_integrado";

    @DynamicPropertySource
    static void isolatedDatabase(DynamicPropertyRegistry registry) {
        for (String prefix : new String[]{"DATASOURCE", "FLYWAY"}) {
            String url = requiredEnvironment("SPRING_" + prefix + "_URL");
            if (!(TEST_DATABASE_URL.equals(url) || (TEST_DATABASE_URL + "_vazio").equals(url))) {
                throw new IllegalStateException("Testes de autenticação e cadastro exigem o PostgreSQL de testes em loopback");
            }
            String userProperty = "FLYWAY".equals(prefix) ? "USER" : "USERNAME";
            String username = requiredEnvironment("SPRING_" + prefix + "_" + userProperty);
            String password = requiredEnvironment("SPRING_" + prefix + "_PASSWORD");
            String properties = "spring." + prefix.toLowerCase(java.util.Locale.ROOT);
            registry.add(properties + ".url", () -> url);
            registry.add(properties + "." + userProperty.toLowerCase(java.util.Locale.ROOT), () -> username);
            registry.add(properties + ".password", () -> password);
        }
        // Suítes funcionais compartilham loopback. A suíte de abuso usa limites próprios.
        for (String limit : new String[]{"login-origin", "recovery-origin", "recovery-global",
                "reset-origin", "register-origin"}) {
            registry.add("muv.abuse." + limit, () -> "500");
        }
        registry.add("spring.flyway.schemas", () -> "public");
        registry.add("spring.flyway.default-schema", () -> "public");
        registry.add("spring.flyway.clean-disabled", () -> "true");
        registry.add("spring.jpa.hibernate.ddl-auto", () -> "validate");
    }

    private static String requiredEnvironment(String name) {
        String value = System.getenv(name);
        if (value == null || value.isBlank()) {
            throw new IllegalStateException("Configuração de testes ausente: " + name);
        }
        return value;
    }
}
