package com.muv.backend.recovery;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Optional;

interface RecoveryTokenRepository extends JpaRepository<RecoveryToken, Long> {
    @Query("select t.usuario.id from RecoveryToken t where t.digest = :digest")
    Optional<Long> findOwnerId(@Param("digest") String digest);

    Optional<RecoveryToken> findByDigest(String digest);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("update RecoveryToken t set t.usedAt = :now where t.usuario.id = :owner and t.usedAt is null")
    int retireOutstanding(@Param("owner") Long owner, @Param("now") LocalDateTime now);
}
