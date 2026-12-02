package com.trama.tpo.demo.entity.dto.pago;

import com.trama.tpo.demo.entity.plan.PeriodoSuscripcion;
import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record PreferenciaPagoRequest(

        PeriodoSuscripcion periodo,

        UUID paqueteId,

        @Size(max = 120)
        String nombreInstitucion

) {

    @AssertTrue(message = "Debe indicar una suscripción o un paquete institucional válido")
    public boolean isDestinoValido() {

        boolean profesional =
                periodo != null
                && paqueteId == null
                && nombreInstitucion == null;

        boolean institucional =
                periodo == null
                && paqueteId != null
                && nombreInstitucion != null
                && !nombreInstitucion.isBlank();

        return profesional || institucional;
    }
}