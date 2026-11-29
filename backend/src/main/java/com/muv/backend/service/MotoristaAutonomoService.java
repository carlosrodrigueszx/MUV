package com.muv.backend.service;

import com.muv.backend.repository.MotoristaAutonomoRepository;
import com.muv.backend.repository.MotoristaAutonomoRepository.Cadastro;
import com.muv.backend.security.PassengerPrivacy;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

@Service
public class MotoristaAutonomoService {
    private final MotoristaAutonomoRepository repository;
    private final PassengerPrivacy privacy;

    public MotoristaAutonomoService(MotoristaAutonomoRepository repository, PassengerPrivacy privacy) {
        this.repository = repository;
        this.privacy = privacy;
    }

    @Transactional
    public long criarParaNovoCadastro(long prestadorId, String cnh, String categoria) {
        Cadastro cadastro = repository.bloquearCadastro(prestadorId);
        return garantir(cadastro, cnh, categoria);
    }

    @Transactional
    public long resolver(long prestadorId) {
        Cadastro cadastro = repository.bloquearCadastro(prestadorId);
        return repository.motoristaDaConta(prestadorId).map(id -> vincular(prestadorId, id))
                .orElseGet(() -> {
                    if (cadastro.habilitacaoCifrada() == null || cadastro.habilitacaoCifrada().isBlank()) {
                        throw new ResponseStatusException(
                                HttpStatus.UNPROCESSABLE_ENTITY,
                                "O cadastro do autônomo não possui habilitação válida.");
                    }
                    String[] habilitacao = privacy.decrypt(cadastro.habilitacaoCifrada(), prestadorId)
                            .split("\\n", 2);
                    if (habilitacao.length != 2 || habilitacao[0].isBlank() || habilitacao[1].isBlank()) {
                        throw new ResponseStatusException(
                                HttpStatus.UNPROCESSABLE_ENTITY,
                                "O cadastro do autônomo não possui habilitação válida.");
                    }
                    return garantir(cadastro, habilitacao[0], habilitacao[1]);
                });
    }

    private long garantir(Cadastro cadastro, String cnh, String categoria) {
        return repository.motoristaDaConta(cadastro.id()).map(id -> vincular(cadastro.id(), id))
                .orElseGet(() -> {
                    try {
                        long motoristaId = repository.inserirMotorista(
                                cadastro, cnh.trim(), categoria.trim().toUpperCase());
                        return vincular(cadastro.id(), motoristaId);
                    } catch (DataIntegrityViolationException exception) {
                        throw new ResponseStatusException(
                                HttpStatus.CONFLICT,
                                "A habilitação já está associada a outro motorista.",
                                exception);
                    }
                });
    }

    private long vincular(long prestadorId, long motoristaId) {
        repository.garantirVinculoProprio(prestadorId, motoristaId);
        return motoristaId;
    }
}
