package com.trama.tpo.demo.entity.dto.pago;

import java.math.BigDecimal;
import java.util.UUID;

public record PreferenciaPagoResponse(

        UUID pagoId,

        String preferenciaId,

        String initPoint,

        String sandboxInitPoint,

        BigDecimal importe,

        String moneda

) {
}