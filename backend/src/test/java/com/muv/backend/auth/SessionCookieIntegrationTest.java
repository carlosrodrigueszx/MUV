package com.muv.backend.auth;

import com.muv.backend.model.Usuario;
import com.muv.backend.repository.PassageiroRepository;
import com.muv.backend.repository.UsuarioRepository;
import com.muv.backend.support.ExperimentalDatabaseTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import tools.jackson.databind.json.JsonMapper;

import java.net.HttpCookie;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.when;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = {
        "server.address=127.0.0.1", "server.servlet.session.cookie.secure=false"
})
class SessionCookieIntegrationTest extends ExperimentalDatabaseTest {
    @LocalServerPort private int port;
    @Autowired private JsonMapper json;
    @Autowired private PasswordEncoder encoder;
    @MockitoBean private UsuarioRepository usuarios;
    @MockitoBean private PassageiroRepository passageiros;

    @Test
    void rotatesAndRevokesRealServletCookie() throws Exception {
        String email = "sessao@example.invalid";
        String password = "TesteCookieFicticio9";
        var user = new Usuario();
        user.setId(42L);
        user.setEmail(email);
        user.setSenha(encoder.encode(password));
        when(usuarios.findByNormalizedEmail(email)).thenReturn(Optional.of(user));
        when(usuarios.findCredentialVersion(user.getId())).thenReturn(Optional.of(0L));
        when(passageiros.existsById(user.getId())).thenReturn(true);

        try (var client = HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build()) {
            var bootstrap = send(client, request("/csrf").GET().build());
            assertEquals(200, bootstrap.statusCode());
            String original = sessionCookie(bootstrap);
            assertTrue(original.contains("HttpOnly"));
            assertTrue(original.contains("SameSite=Lax"));
            assertFalse(original.contains("; Secure"));
            var csrf = json.readTree(bootstrap.body());

            var login = send(client, request("/login").header("Cookie", cookiePair(original))
                    .header(csrf.get("cabecalho").asString(), csrf.get("token").asString())
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(json.writeValueAsString(
                            Map.of("email", email, "senha", password)))).build());
            assertEquals(204, login.statusCode());
            String authenticated = cookiePair(sessionCookie(login));
            assertFalse(authenticated.equals(cookiePair(original)), "O container deve renovar a sessão");
            assertEquals(401, send(client, request("/me").header("Cookie", cookiePair(original)).GET().build()).statusCode());
            assertEquals(200, send(client, request("/me").header("Cookie", authenticated).GET().build()).statusCode());

            var fresh = send(client, request("/csrf").header("Cookie", authenticated).GET().build());
            assertEquals(200, fresh.statusCode());
            var freshCsrf = json.readTree(fresh.body());
            var logout = send(client, request("/logout").header("Cookie", authenticated)
                    .header(freshCsrf.get("cabecalho").asString(), freshCsrf.get("token").asString())
                    .POST(HttpRequest.BodyPublishers.noBody()).build());
            assertEquals(204, logout.statusCode());
            assertEquals(0, HttpCookie.parse(sessionCookie(logout)).getFirst().getMaxAge());
            assertEquals(401, send(client, request("/me").header("Cookie", authenticated).GET().build()).statusCode());
        }
    }

    private HttpRequest.Builder request(String path) {
        return HttpRequest.newBuilder(URI.create("http://127.0.0.1:" + port + "/api/auth" + path))
                .timeout(Duration.ofSeconds(10));
    }

    private static HttpResponse<String> send(HttpClient client, HttpRequest request) throws Exception {
        return client.send(request, HttpResponse.BodyHandlers.ofString());
    }

    private static String sessionCookie(HttpResponse<String> response) {
        return response.headers().allValues("Set-Cookie").stream()
                .filter(value -> value.startsWith("JSESSIONID=")).findFirst()
                .orElseThrow(() -> new AssertionError("Cookie de sessão ausente"));
    }

    private static String cookiePair(String header) {
        return header.split(";", 2)[0];
    }
}
