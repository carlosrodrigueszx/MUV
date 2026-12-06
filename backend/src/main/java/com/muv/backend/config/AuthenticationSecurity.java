package com.muv.backend.config;

import com.muv.backend.auth.AuthenticationController;
import com.muv.backend.auth.AbuseProtection;
import com.muv.backend.auth.AuthRequestProtection;
import com.muv.backend.auth.CredentialVersionFilter;
import com.muv.backend.repository.UsuarioRepository;
import com.muv.backend.registration.RegistrationController;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.boot.web.servlet.FilterRegistrationBean;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.scheduling.annotation.EnableAsync;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.ProviderManager;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.session.ChangeSessionIdAuthenticationStrategy;
import org.springframework.security.web.authentication.session.CompositeSessionAuthenticationStrategy;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfAuthenticationStrategy;
import org.springframework.security.web.csrf.CsrfFilter;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter.ReferrerPolicy;
import org.springframework.security.web.csrf.HttpSessionCsrfTokenRepository;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;

import java.util.List;

@Configuration
@EnableAsync
public class AuthenticationSecurity {
    @Bean
    PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }

    @Bean
    AuthenticationManager authenticationManager(UserDetailsService users, PasswordEncoder passwords) {
        var provider = new DaoAuthenticationProvider(users);
        provider.setPasswordEncoder(passwords);
        return new ProviderManager(provider);
    }

    @Bean
    SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    HttpSessionCsrfTokenRepository csrfTokenRepository() {
        return new HttpSessionCsrfTokenRepository();
    }

    @Bean
    SessionAuthenticationStrategy sessionAuthenticationStrategy(HttpSessionCsrfTokenRepository csrfTokens) {
        return new CompositeSessionAuthenticationStrategy(List.of(
                new ChangeSessionIdAuthenticationStrategy(), new CsrfAuthenticationStrategy(csrfTokens)));
    }

    @Bean
    FilterRegistrationBean<CredentialVersionFilter> credentialVersions(UsuarioRepository usuarios,
            SecurityContextRepository contexts, @Value("${spring.security.filter.order:-100}") int securityOrder) {
        var registration = new FilterRegistrationBean<>(new CredentialVersionFilter(usuarios, contexts));
        registration.setOrder(securityOrder - 1);
        registration.addUrlPatterns("/api/*");
        return registration;
    }

    @Bean
    SecurityFilterChain authenticationSecurityFilterChain(HttpSecurity http, SecurityContextRepository contexts,
                                                          HttpSessionCsrfTokenRepository csrfTokens,
                                                          AbuseProtection limits) throws Exception {
        String auth = AuthenticationController.PATH;
        var paths = PathPatternRequestMatcher.withDefaults();
        return http.securityMatcher(auth + "/**")
                .securityContext(context -> context.securityContextRepository(contexts).requireExplicitSave(true))
                .headers(headers -> headers.referrerPolicy(policy -> policy.policy(ReferrerPolicy.NO_REFERRER)))
                .addFilterAfter(new AuthRequestProtection(limits), CsrfFilter.class)
                .csrf(csrf -> csrf.csrfTokenRepository(csrfTokens))
                .requestCache(cache -> cache.disable())
                .exceptionHandling(errors -> errors.authenticationEntryPoint(
                        (request, response, failure) -> response.setStatus(HttpServletResponse.SC_UNAUTHORIZED)))
                .logout(logout -> logout.logoutRequestMatcher(paths.matcher(HttpMethod.POST, auth + "/logout"))
                        .deleteCookies("JSESSIONID")
                        .logoutSuccessHandler((request, response, authentication) -> response.setStatus(
                                authentication == null ? HttpServletResponse.SC_UNAUTHORIZED : HttpServletResponse.SC_NO_CONTENT)))
                .authorizeHttpRequests(requests -> requests
                        .requestMatchers(paths.matcher(HttpMethod.POST, RegistrationController.PATH),
                                paths.matcher(HttpMethod.GET, RegistrationController.REFERENCE_PATH),
                                paths.matcher(HttpMethod.POST, auth + "/cadastro/empresa"),
                                paths.matcher(HttpMethod.POST, auth + "/cadastro/autonomo"),
                                paths.matcher(HttpMethod.POST, auth + "/login"),
                                paths.matcher(HttpMethod.POST, auth + "/forgot-password"),
                                paths.matcher(HttpMethod.POST, auth + "/reset-password"),
                                paths.matcher(HttpMethod.GET, auth + "/csrf")).permitAll()
                        .requestMatchers(paths.matcher(HttpMethod.GET, auth + "/me"),
                                paths.matcher(HttpMethod.GET, auth + "/account"),
                                paths.matcher(HttpMethod.POST, auth + "/account"),
                                paths.matcher(HttpMethod.POST, auth + "/account/professional"),
                                paths.matcher(HttpMethod.POST, auth + "/account/professional/add"),
                                paths.matcher(HttpMethod.POST, auth + "/change-password"),
                                paths.matcher(HttpMethod.GET, RegistrationController.PATH + "/professional"),
                                paths.matcher(HttpMethod.GET, auth + "/sessao"),
                                paths.matcher(HttpMethod.GET, auth + "/visao-geral"),
                                paths.matcher(HttpMethod.GET, auth + "/agenda-motorista"),
                                paths.matcher(HttpMethod.POST, auth + "/agenda-motorista/bloqueios/*"),
                                paths.matcher(HttpMethod.PUT, auth + "/agenda-motorista/bloqueios/*"),
                                paths.matcher(HttpMethod.DELETE, auth + "/agenda-motorista/bloqueios/*"),
                                paths.matcher(HttpMethod.PUT, auth + "/agenda-motorista/disponibilidade"),
                                paths.matcher(HttpMethod.POST, auth + "/perfil/autonomo")).authenticated()
                        .anyRequest().denyAll())
                .build();
    }
}
