package com.trama.tpo.demo.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.trama.tpo.demo.entity.plan.EstadoPago;
import com.trama.tpo.demo.entity.plan.IntentoPago;
import com.trama.tpo.demo.entity.plan.Pago;
import com.trama.tpo.demo.exceptions.ApiException;
import com.trama.tpo.demo.repository.IntentoPagoRepository;
import com.trama.tpo.demo.repository.PagoRepository;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class ProcesamientoPagoService {

    private final PagoRepository pagoRepository;
    private final IntentoPagoRepository intentoPagoRepository;
    private final SuscripcionService suscripcionService;
    private final InstitucionService institucionService;

    @Transactional
    public void procesar(JsonNode respuesta) {

        UUID pagoId;

        try {

            pagoId = UUID.fromString(
                    respuesta.path("external_reference")
                            .asText("")
            );

        } catch (IllegalArgumentException exception) {

            throw pagoInvalido(
                    "Referencia de pago inválida"
            );
        }

        Pago pago = pagoRepository
                .buscarParaActualizar(pagoId)
                .orElseThrow(() -> new ApiException(
                        "PAGO_NO_ENCONTRADO",
                        "No encontramos la orden de pago",
                        HttpStatus.NOT_FOUND
                ));

        String mercadoPagoId =
                respuesta.path("id").asText("");

        String moneda =
                respuesta.path("currency_id").asText("");

        BigDecimal importe;

        try {

            importe = new BigDecimal(
                    respuesta.path("transaction_amount")
                            .asText("")
            );

        } catch (NumberFormatException exception) {

            throw pagoInvalido("Importe inválido");
        }

        if (mercadoPagoId.isBlank()
                || !pago.getMoneda().equals(moneda)
                || pago.getImporte().compareTo(importe) != 0) {

            throw pagoInvalido(
                    "Los datos del pago no coinciden con la orden"
            );
        }

        EstadoPago estado = convertirEstado(
                respuesta.path("status").asText("")
        );

        IntentoPago intento = intentoPagoRepository
                .findByPagoMercadoPagoId(mercadoPagoId)
                .orElseGet(() -> IntentoPago.builder()
                        .pago(pago)
                        .pagoMercadoPagoId(mercadoPagoId)
                        .importe(importe)
                        .moneda(moneda)
                        .build());

        if (!intento.getPago().getId().equals(pagoId)) {

            throw pagoInvalido(
                    "El intento pertenece a otra orden"
            );
        }

        intento.setEstado(estado);

        intentoPagoRepository.save(intento);

        if (estado == EstadoPago.APROBADO) {

            pago.setEstado(EstadoPago.APROBADO);

            if (pago.getAprobadoEn() == null) {
                pago.setAprobadoEn(LocalDateTime.now());
            }

            // Activar o renovar el plan una sola vez por orden de pago.
            if (!pago.estaAplicado()) {

                if (pago.esInstitucional()) {

                    institucionService.activarPorPago(pago);

                } else {

                    suscripcionService.activarPorPago(pago);
                }

                pago.setAplicadoEn(LocalDateTime.now());
            }

        } else if (pago.getAprobadoEn() == null) {

            pago.setEstado(estado);
        }

        pagoRepository.save(pago);
    }

    private EstadoPago convertirEstado(String estado) {

        return switch (estado) {

            case "approved" ->
                    EstadoPago.APROBADO;

            case "rejected" ->
                    EstadoPago.RECHAZADO;

            case "cancelled" ->
                    EstadoPago.CANCELADO;

            case "refunded" ->
                    EstadoPago.REEMBOLSADO;

            case "charged_back" ->
                    EstadoPago.CONTRACARGO;

            case "pending",
                 "in_process",
                 "authorized",
                 "in_mediation" ->
                    EstadoPago.PENDIENTE;

            default -> throw pagoInvalido(
                    "Estado de pago desconocido"
            );
        };
    }

    private ApiException pagoInvalido(String mensaje) {

        return new ApiException(
                "PAGO_INVALIDO",
                mensaje,
                HttpStatus.UNPROCESSABLE_ENTITY
        );
    }
}