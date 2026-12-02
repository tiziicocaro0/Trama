package com.trama.tpo.demo.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.trama.tpo.demo.exceptions.ApiException;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClientException;

@Service
@RequiredArgsConstructor
public class MercadoPagoWebhookService {

    private final MercadoPagoFirmaService firmaService;
    private final MercadoPagoClient mercadoPagoClient;
    private final ProcesamientoPagoService procesamientoPagoService;

    public void procesar(
            String firma,
            String requestId,
            String dataId,
            String tipo
    ) {

        firmaService.validar(
                firma,
                requestId,
                dataId
        );

        if (!"payment".equals(tipo)) {
                return;
        }

        if (dataId == null || !dataId.matches("[0-9]+")) {
                throw new ApiException(
                        "PAGO_INVALIDO",
                        "El identificador del pago no es válido",
                        HttpStatus.BAD_REQUEST
                );
        }

        JsonNode respuesta;

        try {

            respuesta = mercadoPagoClient
                    .consultarPago(dataId);

        } catch (RestClientException |
                 IllegalStateException exception) {

            throw new ApiException(
                    "ERROR_CONSULTA_PAGO",
                    "No se pudo verificar el pago",
                    HttpStatus.BAD_GATEWAY
            );
        }

        if (!dataId.equals(
                respuesta.path("id").asText("")
        )) {

            throw new ApiException(
                    "PAGO_INVALIDO",
                    "La información del pago no coincide",
                    HttpStatus.BAD_GATEWAY
            );
        }

        procesamientoPagoService.procesar(respuesta);
    }
}