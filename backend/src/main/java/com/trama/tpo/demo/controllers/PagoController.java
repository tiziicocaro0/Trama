package com.trama.tpo.demo.controllers;

import com.trama.tpo.demo.entity.dto.pago.EstadoPagoResponse;
import com.trama.tpo.demo.entity.dto.pago.PreferenciaPagoRequest;
import com.trama.tpo.demo.entity.dto.pago.PreferenciaPagoResponse;
import com.trama.tpo.demo.service.PagoService;
import com.trama.tpo.demo.service.MercadoPagoWebhookService;

import jakarta.validation.Valid;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/pagos")
@RequiredArgsConstructor
public class PagoController {

    private final PagoService pagoService;
    private final MercadoPagoWebhookService webhookService;

    @PostMapping("/preferencia")
    public ResponseEntity<PreferenciaPagoResponse> crearPreferencia(
            @Valid @RequestBody PreferenciaPagoRequest request
    ) {

        return ResponseEntity
                .status(HttpStatus.CREATED)
                .body(pagoService.crearPreferencia(request));
    }

    @GetMapping("/{pagoId}")
    public ResponseEntity<EstadoPagoResponse> obtenerEstado(
            @PathVariable UUID pagoId
    ) {

        return ResponseEntity.ok(
                pagoService.obtenerEstado(pagoId)
        );
    }

    @PostMapping("/webhook")
    public ResponseEntity<Void> recibirWebhook(

            @RequestHeader(
                    value = "x-signature",
                    required = false
            ) String firma,

            @RequestHeader(
                    value = "x-request-id",
                    required = false
            ) String requestId,

            @RequestParam(
                    value = "data.id",
                    required = false
            ) String dataId,

            @RequestParam(
                    value = "type",
                    required = false
            ) String tipo,

            @RequestBody(required = false)
            com.fasterxml.jackson.databind.JsonNode cuerpo
    ) {

        if (tipo == null && cuerpo != null) {
            tipo = cuerpo.path("type").asText("");
        }

        webhookService.procesar(
                firma,
                requestId,
                dataId,
                tipo
        );

        return ResponseEntity.ok().build();
    }
}