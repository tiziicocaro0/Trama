package com.trama.tpo.demo.repository;

import com.trama.tpo.demo.entity.plan.IntentoPago;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface IntentoPagoRepository
        extends JpaRepository<IntentoPago, UUID> {

    Optional<IntentoPago> findByPagoMercadoPagoId(
        String pagoMercadoPagoId
    );

    List<IntentoPago> findByPago_IdOrderByCreadoEnDesc(
        UUID pagoId
    );
}