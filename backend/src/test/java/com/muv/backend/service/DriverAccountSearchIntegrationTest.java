package com.muv.backend.service;

import com.muv.backend.dto.MotoristaCadastroRequest;
import com.muv.backend.dto.MotoristaEdicaoRequest;
import com.muv.backend.model.Motorista;
import com.muv.backend.repository.AuthRepository;
import com.muv.backend.repository.MotoristaRepository;
import com.muv.backend.repository.UsuarioRepository;
import jakarta.persistence.EntityManager;
import com.muv.backend.security.PassengerPrivacy;
import java.time.LocalDate;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.TestPropertySource;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
@TestPropertySource(properties = {
    "muv.auth.passenger-key=AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA==",
    "muv.driver.personal-key=AQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQEBAQ=="
})
class DriverAccountSearchIntegrationTest {
    @Autowired DriverAccountService service;
    @Autowired AuthRepository accounts;
    @Autowired MotoristaRepository drivers;
    @Autowired PassengerPrivacy privacy;
    @Autowired DriverLinkingService linking;
    @Autowired UsuarioRepository users;
    @Autowired EntityManager entityManager;

    @Test void persisteCadastroEditadoEPreservaContaEApenasOsOutrosVinculos() {
        long empresa = criarEmpresa("rf003-edicao@example.test", "11111111000111");
        long outraEmpresa = criarEmpresa("rf003-outra-empresa@example.test", "22222222000122");
        String emailMotorista = "rf003-edicao-motorista@example.test";
        var vinculo = linking.cadastrarEVincularMotorista(empresa, new MotoristaCadastroRequest(
                "Nome Original", "85999990000", "98300300003", "B", "12345678909",
                LocalDate.of(1990, 1, 1), "masculino", emailMotorista, "SenhaTeste!123", "SenhaTeste!123", null));
        long motoristaId = vinculo.getMotorista().getId();
        long usuarioId = vinculo.getMotorista().getUsuarioId();
        String senhaOriginal = users.findById(usuarioId).orElseThrow().getSenha();
        linking.vincularMotorista(outraEmpresa, motoristaId);
        entityManager.flush();
        entityManager.clear();

        var edicao = new MotoristaEdicaoRequest("Nome Atualizado", "+55 (85) 98888-0000", "98300300004", "D",
                "529.982.247-25", LocalDate.of(1991, 2, 3), "outro", null);
        assertTrue(service.resposta(linking.editarMotorista(empresa, motoristaId, edicao)).editavel());
        entityManager.flush();
        entityManager.clear();

        var cadastrado = service.resposta(service.buscar(emailMotorista));
        assertEquals(motoristaId, cadastrado.id());
        assertEquals("Nome Atualizado", cadastrado.nome());
        assertEquals("5585988880000", cadastrado.telefone());
        assertEquals("98300300004", cadastrado.cnh());
        assertEquals("D", cadastrado.categoriaCnh());
        assertEquals("52998224725", cadastrado.cpf());
        assertEquals("1991-02-03", cadastrado.nascimento());
        assertEquals("outro", cadastrado.genero());
        assertEquals(motoristaId, service.buscar("52998224725").getId());
        var usuario = users.findById(usuarioId).orElseThrow();
        assertEquals(cadastrado.nome(), usuario.getNome());
        assertEquals(cadastrado.telefone(), usuario.getTelefone());
        assertEquals(emailMotorista, usuario.getEmail());
        assertEquals(senhaOriginal, usuario.getSenha());

        linking.removerVinculo(empresa, motoristaId);
        entityManager.clear();
        assertTrue(linking.listarMotoristasPorPrestador(empresa).isEmpty());
        var outrosVinculos = linking.listarMotoristasPorPrestador(outraEmpresa);
        assertEquals(1, outrosVinculos.size());
        assertFalse(service.resposta(outrosVinculos.getFirst()).editavel());
        assertEquals(motoristaId, service.buscar(emailMotorista).getId());
    }

    private long criarEmpresa(String email, String cnpj) {
        long id = accounts.insertAccount("Gestor Teste", "85999990000", email, "hash-teste");
        accounts.insertProvider(id);
        accounts.insertCompany(id, cnpj, "Empresa Teste", "Empresa Teste");
        return id;
    }

    @Test void localizaMotoristaPorCpfEEmailSemConfundirContasComMesmoNome() {
        var first = service.cadastrar(new MotoristaCadastroRequest("Motorista Busca Teste", "85999990000", "98300300001", "B",
                "12345678909", LocalDate.of(1990, 1, 1), "masculino", "rf003-busca-empresa@example.test",
                "SenhaTeste!123", "SenhaTeste!123", null));
        long accountId = accounts.insertAccount("Motorista Busca Teste", "85999990000", "rf003-busca-autonomo@example.test", "hash-teste");
        accounts.insertPassenger(accountId, privacy.cpfIndex("52998224725"),
                privacy.encrypt("52998224725\n1990-01-01\nmasculino", accountId));
        Motorista autonomous = new Motorista();
        autonomous.setNome("Motorista Busca Teste"); autonomous.setTelefone("85999990000");
        autonomous.setCnh("98300300002"); autonomous.setCategoriaCnh("D"); autonomous.setUsuarioId(accountId);
        autonomous = drivers.saveAndFlush(autonomous);
        for (String identifier : new String[]{"12345678909", "123.456.789-09", " RF003-BUSCA-EMPRESA@example.test "})
            assertEquals(first.getId(), service.buscar(identifier).getId());
        for (String identifier : new String[]{"52998224725", "529.982.247-25", " RF003-BUSCA-AUTONOMO@example.test "})
            assertEquals(autonomous.getId(), service.buscar(identifier).getId());
        assertEquals(404, assertThrows(ResponseStatusException.class,
                () -> service.buscar("rf003-busca@example.test")).getStatusCode().value());
    }

    @Test void contaSemRegistroDeMotoristaNaoPodeSerLocalizadaParaVinculo() {
        long id = accounts.insertAccount("Passageiro Busca Teste", "85999990000", "rf003-busca-passageiro@example.test", "hash-teste");
        accounts.insertPassenger(id, privacy.cpfIndex("52998224725"),
                privacy.encrypt("52998224725\n1990-01-01\nmasculino", id));
        for (String identifier : new String[]{"52998224725", "rf003-busca-passageiro@example.test"})
            assertEquals(404, assertThrows(ResponseStatusException.class,
                    () -> service.buscar(identifier)).getStatusCode().value());
    }
}
