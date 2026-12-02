package com.trama.tpo.demo.repository;

import com.trama.tpo.demo.entity.plan.Pago;
import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PagoRepository extends JpaRepository<Pago, UUID> {

    Optional<Pago> findByPreferenciaId(String preferenciaId);

    Optional<Pago> findByIdAndUsuarioId(
        UUID id,
        UUID usuarioId
    );

    List<Pago> findByUsuarioIdOrderByCreadoEnDesc(
        UUID usuarioId
    );

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT p FROM Pago p WHERE p.id = :id")
    Optional<Pago> buscarParaActualizar(
        @Param("id") UUID id
    );
}