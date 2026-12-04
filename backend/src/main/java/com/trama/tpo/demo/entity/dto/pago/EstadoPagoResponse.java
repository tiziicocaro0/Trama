package com.trama.tpo.demo.entity.dto.pago;

import com.trama.tpo.demo.entity.plan.EstadoPago;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

public record EstadoPagoResponse(

        UUID pagoId,

        EstadoPago estado,

        BigDecimal importe,

        String moneda,

        boolean aplicado,

        LocalDateTime creadoEn,

        LocalDateTime aprobadoEn

) {
}