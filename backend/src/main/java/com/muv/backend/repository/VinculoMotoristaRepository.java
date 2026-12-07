package com.muv.backend.repository;

import com.muv.backend.model.VinculoMotorista;
import com.muv.backend.model.VinculoMotoristaId;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.Optional;

@Repository
public interface VinculoMotoristaRepository extends JpaRepository<VinculoMotorista, VinculoMotoristaId> {
    List<VinculoMotorista> findByIdPrestadorId(Long prestadorId);
    Optional<VinculoMotorista> findByIdPrestadorIdAndIdMotoristaId(Long prestadorId, Long motoristaId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select v from VinculoMotorista v where v.id.prestadorId = :prestadorId and v.id.motoristaId = :motoristaId")
    Optional<VinculoMotorista> buscarParaAlterar(Long prestadorId, Long motoristaId);
}
