package com.trama.tpo.demo.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.trama.tpo.demo.config.MercadoPagoConfig;
import org.springframework.http.*;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import java.util.Map;

@Component
public class MercadoPagoClient {

    private final MercadoPagoConfig config;
    private final RestTemplate restTemplate;

    public MercadoPagoClient(MercadoPagoConfig config) {
        this.config = config;

        SimpleClientHttpRequestFactory factory =
                new SimpleClientHttpRequestFactory();

        factory.setConnectTimeout(5000);
        factory.setReadTimeout(10000);

        this.restTemplate = new RestTemplate(factory);
    }

    public JsonNode crearPreferencia(
            Map<String, Object> datos
    ) {
        HttpEntity<Map<String, Object>> request =
                new HttpEntity<>(datos, crearHeaders());

        ResponseEntity<JsonNode> response =
                restTemplate.exchange(
                        config.getApiUrl()
                                + "/checkout/preferences",
                        HttpMethod.POST,
                        request,
                        JsonNode.class
                );

        return validarRespuesta(response);
    }

    public JsonNode consultarPago(String pagoId) {

        if (pagoId == null || !pagoId.matches("[0-9]+")) {
            throw new IllegalArgumentException(
                    "Identificador de pago inválido"
            );
        }

        HttpEntity<Void> request =
                new HttpEntity<>(crearHeaders());

        ResponseEntity<JsonNode> response =
                restTemplate.exchange(
                        config.getApiUrl()
                                + "/v1/payments/{id}",
                        HttpMethod.GET,
                        request,
                        JsonNode.class,
                        pagoId
                );

        return validarRespuesta(response);
    }

    private HttpHeaders crearHeaders() {

        if (config.getAccessToken() == null
                || config.getAccessToken().isBlank()) {

            throw new IllegalStateException(
                    "Mercado Pago no está configurado"
            );
        }

        HttpHeaders headers = new HttpHeaders();

        headers.setBearerAuth(config.getAccessToken());
        headers.setContentType(MediaType.APPLICATION_JSON);

        return headers;
    }

    private JsonNode validarRespuesta(
            ResponseEntity<JsonNode> response
    ) {
        if (!response.getStatusCode().is2xxSuccessful()
                || response.getBody() == null) {

            throw new IllegalStateException(
                    "Respuesta inválida de Mercado Pago"
            );
        }

        return response.getBody();
    }
}