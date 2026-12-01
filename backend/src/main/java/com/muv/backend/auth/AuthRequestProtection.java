package com.muv.backend.auth;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.Map;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ReadListener;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletInputStream;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;

import org.springframework.http.HttpMethod;
import org.springframework.security.web.servlet.util.matcher.PathPatternRequestMatcher;
import org.springframework.web.filter.OncePerRequestFilter;

public final class AuthRequestProtection extends OncePerRequestFilter {
    private static final int MAX_BODY_BYTES = 8192;
    private static final PathPatternRequestMatcher.Builder PATHS = PathPatternRequestMatcher.withDefaults();
    private static final Map<PathPatternRequestMatcher, AbuseProtection.Operation> OPERATIONS = Map.of(
            PATHS.matcher(HttpMethod.POST, AuthenticationController.PATH + "/login"), AbuseProtection.Operation.LOGIN,
            PATHS.matcher(HttpMethod.POST, AuthenticationController.PATH + "/forgot-password"), AbuseProtection.Operation.RECOVERY,
            PATHS.matcher(HttpMethod.POST, AuthenticationController.PATH + "/reset-password"), AbuseProtection.Operation.RESET,
            PATHS.matcher(HttpMethod.POST, AuthenticationController.PATH + "/change-password"), AbuseProtection.Operation.RESET,
            PATHS.matcher(HttpMethod.POST, AuthenticationController.PATH + "/account/professional"), AbuseProtection.Operation.RESET,
            PATHS.matcher(HttpMethod.POST, AuthenticationController.PATH + "/account/professional/add"), AbuseProtection.Operation.RESET,
            PATHS.matcher(HttpMethod.POST, AuthenticationController.PATH + "/account"), AbuseProtection.Operation.REGISTER,
            PATHS.matcher(HttpMethod.POST, AuthenticationController.PATH + "/register"), AbuseProtection.Operation.REGISTER);

    private final AbuseProtection limits;

    public AuthRequestProtection(AbuseProtection limits) {
        this.limits = limits;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        var operation = OPERATIONS.entrySet().stream()
                .filter(entry -> entry.getKey().matches(request))
                .map(Map.Entry::getValue).findFirst().orElse(null);
        if (operation == null) {
            chain.doFilter(request, response);
            return;
        }
        try {
            limits.checkOrigin(operation, request.getRemoteAddr());
            if (request.getContentLengthLong() > MAX_BODY_BYTES) {
                tooLarge(response);
                return;
            }
            if (operation == AbuseProtection.Operation.LOGIN && request.getContentType() != null
                    && request.getContentType().startsWith("application/x-www-form-urlencoded")) {
                if (request.getContentLengthLong() < 0 && request.getHeader("Transfer-Encoding") != null) tooLarge(response);
                else chain.doFilter(request, response);
                return;
            }
            byte[] body = request.getInputStream().readNBytes(MAX_BODY_BYTES + 1);
            if (body.length > MAX_BODY_BYTES) {
                tooLarge(response);
                return;
            }
            chain.doFilter(new HttpServletRequestWrapper(request) {
                @Override
                public ServletInputStream getInputStream() {
                    var stream = new ByteArrayInputStream(body);
                    return new ServletInputStream() {
                        @Override public int read() { return stream.read(); }
                        @Override public int read(byte[] bytes, int offset, int length) {
                            return stream.read(bytes, offset, length);
                        }
                        @Override public boolean isFinished() { return stream.available() == 0; }
                        @Override public boolean isReady() { return true; }
                        @Override public void setReadListener(ReadListener listener) {
                            throw new UnsupportedOperationException("A leitura de autenticação é síncrona");
                        }
                    };
                }
            }, response);
        } catch (AbuseProtection.Limited limit) {
            limited(response, limit);
        }
    }

    static void limited(HttpServletResponse response, AbuseProtection.Limited limit) throws IOException {
        response.setHeader("Retry-After", Long.toString(limit.retryAfter));
        json(response, 429, "muitas_tentativas", "Muitas tentativas. Aguarde alguns minutos antes de tentar novamente.");
    }

    private static void tooLarge(HttpServletResponse response) throws IOException {
        json(response, 413, "corpo_excessivo", "Os dados excedem o tamanho permitido.");
    }

    private static void json(HttpServletResponse response, int status, String code, String message) throws IOException {
        response.setStatus(status);
        response.setContentType("application/json");
        response.setCharacterEncoding("UTF-8");
        response.setHeader("Cache-Control", "no-store");
        response.getWriter().write("{\"codigo\":\"" + code + "\",\"mensagem\":\"" + message + "\"}");
    }
}
