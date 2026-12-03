package com.trama.tpo.demo.repository;

import java.util.Optional;

import jakarta.persistence.LockModeType;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.trama.tpo.demo.entity.plan.Institucion;

@Repository
public interface InstitucionRepository extends JpaRepository<Institucion, UUID> {

    Optional<Institucion> findByResponsableId(UUID responsableId);

    boolean existsByResponsableId(UUID responsableId);

    // P20: bloquean la fila de la institución mientras se revisan sus cupos, para que dos altas
    // a la vez se cuenten una detrás de otra. Tienen que ser la primera lectura de la transacción:
    // MySQL (REPEATABLE READ) cuenta con la foto de la base tomada en la primera lectura común.
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select i from Institucion i where i.responsableId = :responsableId")
    Optional<Institucion> findByResponsableIdParaActualizar(@Param("responsableId") UUID responsableId);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select i from Institucion i where i.id = :id")
    Optional<Institucion> findByIdParaActualizar(@Param("id") UUID id);
}
