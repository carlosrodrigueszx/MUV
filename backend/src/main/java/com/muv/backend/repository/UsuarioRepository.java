package com.muv.backend.repository;

import com.muv.backend.model.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface UsuarioRepository extends JpaRepository<Usuario, Long> {
    @Query("select u from Usuario u where lower(trim(u.email)) = :email")
    Optional<Usuario> findByNormalizedEmail(@Param("email") String email);

    @Query(value = "SELECT id FROM usuario WHERE id = :id FOR UPDATE", nativeQuery = true)
    Optional<Long> lockId(@Param("id") Long id);

    @Query("select u.id from Usuario u where lower(trim(u.email)) = :email")
    Optional<Long> findIdByNormalizedEmail(@Param("email") String email);

    @Query("select u.credentialVersion from Usuario u where u.id = :id")
    Optional<Long> findCredentialVersion(@Param("id") Long id);
}
