package com.muv.backend.auth;

import com.muv.backend.repository.UsuarioRepository;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.session.SessionAuthenticationStrategy;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.List;

@RestController
@RequestMapping(AuthenticationController.PATH)
public class AuthenticationController {
    public static final String PATH = "/api/auth";

    private final AuthenticationManager authenticationManager;
    private final SecurityContextRepository contexts;
    private final SessionAuthenticationStrategy sessions;
    private final UsuarioRepository usuarios;
    private final AbuseProtection limits;

    public AuthenticationController(AuthenticationManager authenticationManager, SecurityContextRepository contexts,
                                    SessionAuthenticationStrategy sessions, UsuarioRepository usuarios, AbuseProtection limits) {
        this.authenticationManager = authenticationManager;
        this.contexts = contexts;
        this.sessions = sessions;
        this.usuarios = usuarios;
        this.limits = limits;
    }

    @PostMapping(path = "/login", consumes = "application/json")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void login(@Valid @RequestBody LoginRequest body, HttpServletRequest request, HttpServletResponse response) {
        Authentication authenticated;
        try (var attempt = limits.reserveLogin(body.email())) {
            try {
                if (body.email().length() > 255 || !body.fitsPasswordEncoder()) {
                    throw new BadCredentialsException("Credenciais inválidas");
                }
                authenticated = authenticationManager.authenticate(
                        UsernamePasswordAuthenticationToken.unauthenticated(body.email(), body.senha()));
                attempt.complete(true);
            } catch (BadCredentialsException failure) {
                attempt.complete(false);
                throw failure;
            }
        }
        sessions.onAuthentication(authenticated, request, response);
        var context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authenticated);
        SecurityContextHolder.setContext(context);
        contexts.saveContext(context, request, response);
    }

    @PostMapping(path = "/login", consumes = "application/x-www-form-urlencoded")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void loginForm(@RequestParam String email, @RequestParam String senha,
                   HttpServletRequest request, HttpServletResponse response) {
        if (request.getQueryString() != null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST);
        }
        login(new LoginRequest(email, senha), request, response);
    }

    @GetMapping("/me")
    CurrentUser me(Authentication authentication) {
        var usuario = usuarios.findByNormalizedEmail(authentication.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED));
        List<String> permissions = authentication.getAuthorities().stream()
                .map(GrantedAuthority::getAuthority)
                .filter(AccountUserDetailsService.CLIENT_ROLE::equals).toList();
        return new CurrentUser(usuario.getId(), authentication.getName(), permissions);
    }

    @GetMapping("/csrf")
    ResponseEntity<CsrfResponse> csrf(CsrfToken token) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore())
                .body(new CsrfResponse(token.getHeaderName(), token.getHeaderName(), token.getToken()));
    }

    @ExceptionHandler(AbuseProtection.Limited.class)
    void rateLimited(AbuseProtection.Limited limit, HttpServletResponse response) throws java.io.IOException {
        AuthRequestProtection.limited(response, limit);
    }

    @ExceptionHandler(BadCredentialsException.class)
    @ResponseStatus(HttpStatus.UNAUTHORIZED)
    ErrorResponse invalidCredentials() {
        return new ErrorResponse("credenciais_invalidas", "E-mail ou senha inválidos");
    }

    @ExceptionHandler({MethodArgumentNotValidException.class, HttpMessageNotReadableException.class})
    @ResponseStatus(HttpStatus.BAD_REQUEST)
    ErrorResponse invalidLogin() {
        return new ErrorResponse("login_invalido", "Informe e-mail e senha válidos");
    }

    record CurrentUser(Long id, String email, List<String> permissoes) {}
    record CsrfResponse(String cabecalho, String headerName, String token) {
        @Override
        public String toString() {
            return "CsrfResponse";
        }
    }
    record ErrorResponse(String codigo, String mensagem) {}
}
