package com.muv.backend.repository;

import com.muv.backend.model.Motorista;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface MotoristaRepository extends JpaRepository<Motorista, Long> {
    java.util.Optional<Motorista> findByCnh(String cnh);
    boolean existsByCnh(String cnh);
    boolean existsByCpfIndice(String cpfIndice);
    java.util.Optional<Motorista> findByCpfIndice(String cpfIndice);
    // O autonomo conserva o CPF no perfil da conta, nao em motorista.cpf_indice.
    @org.springframework.data.jpa.repository.Query(value = """
            SELECT m.* FROM motorista m
            LEFT JOIN passageiro p ON p.id = m.usuario_id
            LEFT JOIN prestador_autonomo pa ON pa.id = m.usuario_id
            WHERE p.cpf_indice = :cpfIndice
                OR regexp_replace(p.cpf, '[^0-9]', '', 'g') = :cpf
                OR regexp_replace(pa.cpf, '[^0-9]', '', 'g') = :cpf
            """, nativeQuery = true)
    java.util.Optional<Motorista> findByAccountCpf(
            @org.springframework.data.repository.query.Param("cpf") String cpf,
            @org.springframework.data.repository.query.Param("cpfIndice") String cpfIndice);
    @org.springframework.data.jpa.repository.Query("SELECT m FROM Motorista m, Usuario u WHERE m.usuarioId = u.id AND lower(trim(u.email)) = :email")
    java.util.Optional<Motorista> findByAccountEmail(@org.springframework.data.repository.query.Param("email") String email);
}