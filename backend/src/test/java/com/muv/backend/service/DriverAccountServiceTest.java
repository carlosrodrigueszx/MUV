package com.muv.backend.service;

import com.muv.backend.dto.MotoristaCadastroRequest;
import com.muv.backend.model.Motorista;
import com.muv.backend.repository.*;
import com.muv.backend.security.DriverPersonalData;
import java.time.LocalDate;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.*;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class DriverAccountServiceTest {
    @Mock AuthRepository accounts;
    @Mock MotoristaRepository drivers;
    @Mock UsuarioRepository users;
    @Mock PasswordEncoder passwords;
    @Mock DriverPersonalData privacy;
    @Mock com.muv.backend.security.PassengerPrivacy passengerPrivacy;
    @InjectMocks DriverAccountService service;
    MotoristaCadastroRequest valid(String confirmation, String cpf, String photo) {
        return new MotoristaCadastroRequest("Motorista Teste", "(85) 90000-0000", "12345678900", "D", cpf,
                LocalDate.of(1990, 1, 1), "masculino", "MOTORISTA@example.test", "SenhaTeste!123", confirmation, photo);
    }
    @Test void criaContaComHashELigaMotoristaSemCriarPassageiro() {
        when(privacy.cpfIndex("12345678909")).thenReturn("index");
        when(passwords.encode("SenhaTeste!123")).thenReturn("hash");
        when(accounts.insertAccount("Motorista Teste", "85900000000", "motorista@example.test", "hash")).thenReturn(42L);
        when(privacy.encrypt("12345678909\n1990-01-01\nmasculino", 42L)).thenReturn("encrypted");
        when(drivers.save(any())).thenAnswer(i -> i.getArgument(0));
        var driver = service.cadastrar(valid("SenhaTeste!123", "123.456.789-09", null));
        assertEquals(42L, driver.getUsuarioId());
        assertEquals("encrypted", driver.getDadosCifrados());
        assertEquals("index", driver.getCpfIndice());
        verify(accounts, never()).insertPassenger(anyLong(), any(), any());
    }
    @Test void rejeitaSenhasDiferentesAntesDePersistir() {
        assertThrows(ResponseStatusException.class, () -> service.cadastrar(valid("OutraSenha!", "12345678909", null)));
        verifyNoInteractions(accounts, drivers, passwords);
    }
    @Test void rejeitaCpfInvalidoAntesDePersistir() {
        assertThrows(ResponseStatusException.class, () -> service.cadastrar(valid("SenhaTeste!123", "11111111111", null)));
        verifyNoInteractions(accounts, drivers, passwords);
    }
    @Test void rejeitaEmailExistenteSemTrocarSenhaDaConta() {
        when(privacy.cpfIndex("12345678909")).thenReturn("index");
        when(accounts.findAccount("motorista@example.test")).thenReturn(Optional.of(new AuthRepository.Account(1, "Existente", "motorista@example.test", "hash")));
        var error = assertThrows(ResponseStatusException.class,
                () -> service.cadastrar(valid("SenhaTeste!123", "12345678909", null)));
        assertEquals(409, error.getStatusCode().value());
        assertTrue(error.getReason().contains("e-mail informado"));
        assertTrue(error.getReason().contains("Buscar motorista"));
        verify(accounts, never()).insertAccount(any(), any(), any(), any());
        verifyNoInteractions(passwords);
    }
    @Test void rejeitaArquivoQueNaoSejaImagemAntesDeCriarConta() {
        when(privacy.cpfIndex("12345678909")).thenReturn("index");
        assertThrows(ResponseStatusException.class, () -> service.cadastrar(valid("SenhaTeste!123", "12345678909", "data:image/png;base64,ZXJybw==")));
        verify(accounts, never()).insertAccount(any(), any(), any(), any());
        verify(drivers, never()).save(any());
    }

    @Test void buscaEmailNormalizadoRetornaSomenteMotoristaDaConta() {
        Motorista driver = new Motorista(); driver.setId(42L);
        when(drivers.findByAccountEmail("motorista@example.test")).thenReturn(Optional.of(driver));
        assertSame(driver, service.buscar(" MOTORISTA@example.test "));
        verifyNoInteractions(privacy, passengerPrivacy, accounts);
        verify(drivers, never()).findByCpfIndice(any());
    }

    @Test void buscaCpfComOuSemMascaraRetornaMesmoMotorista() {
        Motorista driver = new Motorista(); driver.setId(42L);
        when(privacy.cpfIndex("12345678909")).thenReturn("driver-index");
        when(drivers.findByCpfIndice("driver-index")).thenReturn(Optional.of(driver));
        assertSame(driver, service.buscar("123.456.789-09"));
        assertSame(driver, service.buscar(" 12345678909 "));
        verifyNoInteractions(passengerPrivacy);
    }

    @Test void buscaCpfDoAutonomoUsaIndiceDoPerfilDaConta() {
        Motorista driver = new Motorista(); driver.setId(42L);
        when(privacy.cpfIndex("12345678909")).thenReturn("driver-index");
        when(passengerPrivacy.cpfIndex("12345678909")).thenReturn("passenger-index");
        when(drivers.findByAccountCpf("12345678909", "passenger-index")).thenReturn(Optional.of(driver));
        assertSame(driver, service.buscar("123.456.789-09"));
        verify(drivers).findByCpfIndice("driver-index");
    }

    @Test void rejeitaCpfInvalidoOuComLetrasSemBuscarOutraConta() {
        for (String value : new String[]{"abc12345678909", "11111111111", "12345678900", "", "123"}) {
            assertEquals(400, assertThrows(ResponseStatusException.class, () -> service.buscar(value))
                    .getStatusCode().value());
        }
        verifyNoInteractions(drivers, privacy, passengerPrivacy);
    }

    @Test void contaAusenteRetorna404() {
        assertEquals(404, assertThrows(ResponseStatusException.class,
                () -> service.buscar("ausente@example.test")).getStatusCode().value());
        when(privacy.cpfIndex("12345678909")).thenReturn("driver-index");
        when(passengerPrivacy.cpfIndex("12345678909")).thenReturn("passenger-index");
        assertEquals(404, assertThrows(ResponseStatusException.class,
                () -> service.buscar("12345678909")).getStatusCode().value());
    }

    @Test void rejeitaTelefoneInvalidoAntesDePersistir() {
        for (String phone : new String[]{"123", "00999999999", "8599999999", "85899999999", "+185999990000", "abc85999990000"}) {
            var data = valid("SenhaTeste!123", "12345678909", null);
            var invalid = new MotoristaCadastroRequest(data.nome(), phone, data.cnh(), data.categoriaCnh(),
                    data.cpf(), data.nascimento(), data.genero(), data.email(), data.senha(), data.confirmarSenha(), null);
            assertEquals(400, assertThrows(ResponseStatusException.class,
                    () -> service.cadastrar(invalid)).getStatusCode().value());
        }
        verifyNoInteractions(accounts, drivers, passwords);
    }

    @Test void identificaCpfJaCadastradoSemCriarOutraConta() {
        when(privacy.cpfIndex("12345678909")).thenReturn("index");
        when(drivers.existsByCpfIndice("index")).thenReturn(true);
        var error = assertThrows(ResponseStatusException.class,
                () -> service.cadastrar(valid("SenhaTeste!123", "12345678909", null)));
        assertEquals(409, error.getStatusCode().value());
        assertTrue(error.getReason().contains("CPF informado"));
        assertTrue(error.getReason().contains("Buscar motorista"));
        verify(accounts, never()).insertAccount(any(), any(), any(), any());
        verifyNoInteractions(passwords);
    }

    @Test void senhaLongaOrientaReduzirSemExporDetalheDoAlgoritmo() {
        var data = valid("SenhaTeste!123", "12345678909", null);
        String password = "\u00e9".repeat(37);
        var request = new MotoristaCadastroRequest(data.nome(), data.telefone(), data.cnh(), data.categoriaCnh(),
                data.cpf(), data.nascimento(), data.genero(), data.email(), password, password, null);
        var error = assertThrows(ResponseStatusException.class, () -> service.cadastrar(request));
        assertEquals(400, error.getStatusCode().value());
        assertTrue(error.getReason().contains("Utilize uma senha menor"));
        assertFalse(error.getReason().contains("bytes"));
        verifyNoInteractions(accounts, drivers, passwords);
    }
}
