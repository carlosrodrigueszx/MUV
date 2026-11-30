package com.muv.backend.controller;

import com.muv.backend.service.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.server.ResponseStatusException;
import static org.hamcrest.Matchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class DriverRegistrationErrorControllerTest {
    DriverLinkingService service = mock(DriverLinkingService.class);
    MockMvc mvc;
    static final String FORM = """
        {"nome":"Motorista Teste","telefone":"85999990000","cnh":"12345678900","categoriaCnh":"D","cpf":"12345678909","nascimento":"1990-01-01","genero":"masculino","email":"motorista@example.test","senha":"SenhaTeste!123","confirmarSenha":"SenhaTeste!123"}
        """;

    @BeforeEach void setup() {
        var controller = new DriverLinkingController(mock(PrestadorConsultaService.class));
        ReflectionTestUtils.setField(controller, "driverLinkingService", service);
        ReflectionTestUtils.setField(controller, "driverAccounts", mock(DriverAccountService.class));
        mvc = MockMvcBuilders.standaloneSetup(controller).build();
    }

    @Test void identificaCamposInvalidosSemExporValoresInformadosOuValidadores() throws Exception {
        for (String[] item : new String[][]{
                {"Motorista Teste", "", "nome completo"}, {"85999990000", "123", "telefone brasileiro"},
                {"12345678900", "123", "CNH com 11"}, {"\"D\"", "\"A\"", "B, AB, D ou AD"},
                {"12345678909", "123", "CPF com 11"}, {"1990-01-01", "2990-01-01", "anterior a hoje"},
                {"motorista@example.test", "invalido", "e-mail"},
                {"\"senha\":\"SenhaTeste!123\"", "\"senha\":\"xyz\"", "8 a 72"}}) {
            cadastrar(FORM.replace(item[0], item[1])).andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.detail", containsString(item[2])))
                    .andExpect(content().string(not(containsString("SenhaTeste!123"))))
                    .andExpect(content().string(not(containsString("jakarta.validation"))));
        }
        verify(service, never()).cadastrarEVincularMotorista(any(), any());
    }

    @Test void preservaMensagemDeRegraDeNegocio() throws Exception {
        doThrow(new ResponseStatusException(HttpStatus.BAD_REQUEST, "Informe um CPF válido.")).when(service).cadastrarEVincularMotorista(any(), any());
        cadastrar(FORM).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Informe um CPF válido."));
    }

    @Test void orientaComoResolverCadastroDuplicado() throws Exception {
        doThrow(
                new ResponseStatusException(HttpStatus.CONFLICT, "O e-mail informado já está cadastrado. Utilize Buscar motorista para localizar o cadastro existente.")).when(service).cadastrarEVincularMotorista(any(), any());
        cadastrar(FORM).andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail", containsString("Buscar motorista")));
    }

    @Test void naoExpoeDetalhesDePersistenciaOuFalhasInternas() throws Exception {
        doThrow(
                new DataIntegrityViolationException("SQL motorista usuario_email_normalizado_uq senha=SEGREDO",
                        new java.sql.SQLException("detalhe interno", "23505"))).when(service).cadastrarEVincularMotorista(any(), any());
        cadastrar(FORM).andExpect(status().isConflict())
                .andExpect(jsonPath("$.detail", containsString("Buscar motorista")))
                .andExpect(content().string(not(containsString("SEGREDO"))))
                .andExpect(content().string(not(containsString("usuario_email_normalizado_uq"))));
        doThrow(new DataIntegrityViolationException("FALHA_INTERNA_SEGREDO")).when(service).cadastrarEVincularMotorista(any(), any());
        cadastrar(FORM).andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.detail", containsString("Tente novamente")))
                .andExpect(content().string(not(containsString("FALHA_INTERNA_SEGREDO"))));
        doThrow(new IllegalStateException("CHAVE_INTERNA_SEGREDO")).when(service).cadastrarEVincularMotorista(any(), any());
        cadastrar(FORM).andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.detail", containsString("Tente novamente")))
                .andExpect(content().string(not(containsString("CHAVE_INTERNA_SEGREDO"))));
    }

    @Test void formatoDeDataInvalidoNaoExpoeErroDoConversor() throws Exception {
        cadastrar(FORM.replace("1990-01-01", "data-secreta-invalida"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail", containsString("data de nascimento")))
                .andExpect(content().string(not(containsString("data-secreta-invalida"))));
    }

    private org.springframework.test.web.servlet.ResultActions cadastrar(String body) throws Exception {
        return mvc.perform(post("/api/prestadores/1/motoristas").principal(() -> "gestor@example.test")
                .contentType("application/json").content(body));
    }
}
