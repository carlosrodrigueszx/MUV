package com.muv.backend.config;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.web.SecurityFilterChain;

@Configuration
public class ProviderAuthorizationSecurityConfig {
    @Bean
    @Order(1)
    SecurityFilterChain providerAuthorizationRoutes(HttpSecurity http) throws Exception {
        return http.securityMatcher("/api/conta/**", "/api/admin/autorizacoes/**")
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/api/admin/autorizacoes/**").hasRole("ADMIN")
                        .requestMatchers("/api/conta/**").authenticated()
                        .anyRequest().denyAll())
                .requestCache(cache -> cache.disable())
                .exceptionHandling(errors -> errors
                        .authenticationEntryPoint((request, response, exception) -> response.setStatus(401))
                        .accessDeniedHandler((request, response, exception) -> response.setStatus(403)))
                .build();
    }
}
