package com.trama.tpo.demo;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.mockito.ArgumentMatchers.*;

import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.InOrder;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.client.RestClientException;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;

import com.trama.tpo.demo.exceptions.ApiException;
import com.trama.tpo.demo.service.MercadoPagoClient;
import com.trama.tpo.demo.service.MercadoPagoFirmaService;
import com.trama.tpo.demo.service.MercadoPagoWebhookService;
import com.trama.tpo.demo.service.ProcesamientoPagoService;

@ExtendWith(MockitoExtension.class)
class MercadoPagoWebhookServiceTest {

    private static final String FIRMA = "firma-ficticia";
    private static final String REQUEST_ID = "request-test";
    private static final String DATA_ID = "123456789";
    private static final String TIPO = "payment";

    @Mock
    private MercadoPagoFirmaService firmaService;

    @Mock
    private MercadoPagoClient mercadoPagoClient;

    @Mock
    private ProcesamientoPagoService procesamientoPagoService;

    @InjectMocks
    private MercadoPagoWebhookService webhookService;

    private final ObjectMapper mapper = new ObjectMapper();

    @Test
    void procesaUnaNotificacionDePagoValida() {

        ObjectNode respuesta = crearRespuesta("approved");

        when(mercadoPagoClient.consultarPago(DATA_ID))
                .thenReturn(respuesta);

        webhookService.procesar(
                FIRMA,
                REQUEST_ID,
                DATA_ID,
                TIPO);

        InOrder orden = inOrder(
                firmaService,
                mercadoPagoClient,
                procesamientoPagoService);

        orden.verify(firmaService)
                .validar(FIRMA, REQUEST_ID, DATA_ID);

        orden.verify(mercadoPagoClient)
                .consultarPago(DATA_ID);

        orden.verify(procesamientoPagoService)
                .procesar(respuesta);
    }

    @Test
    void unaFirmaInvalidaImpideConsultarElPago() {

        doThrow(new ApiException(
                "FIRMA_INVALIDA",
                "Firma inválida",
                HttpStatus.UNAUTHORIZED))
                .when(firmaService)
                .validar(FIRMA, REQUEST_ID, DATA_ID);

        assertThrows(
                ApiException.class,
                () -> webhookService.procesar(
                        FIRMA,
                        REQUEST_ID,
                        DATA_ID,
                        TIPO));

        verifyNoInteractions(
                mercadoPagoClient,
                procesamientoPagoService);
    }

    @Test
    void ignoraNotificacionesQueNoSonDePago() {

        webhookService.procesar(
                FIRMA,
                REQUEST_ID,
                DATA_ID,
                "merchant_order");

        verify(firmaService)
                .validar(FIRMA, REQUEST_ID, DATA_ID);

        verifyNoInteractions(
                mercadoPagoClient,
                procesamientoPagoService);
    }

    @Test
    void consultaElEstadoRealDelPagoRechazado() {

        ObjectNode respuesta = crearRespuesta("rejected");

        when(mercadoPagoClient.consultarPago(DATA_ID))
                .thenReturn(respuesta);

        webhookService.procesar(
                FIRMA,
                REQUEST_ID,
                DATA_ID,
                TIPO);

        verify(procesamientoPagoService)
                .procesar(respuesta);
    }

    @Test
    void consultaElEstadoRealDelPagoPendiente() {

        ObjectNode respuesta = crearRespuesta("pending");

        when(mercadoPagoClient.consultarPago(DATA_ID))
                .thenReturn(respuesta);

        webhookService.procesar(
                FIRMA,
                REQUEST_ID,
                DATA_ID,
                TIPO);

        verify(procesamientoPagoService)
                .procesar(respuesta);
    }

    @Test
    void rechazaUnaRespuestaConOtroIdDePago() {

        ObjectNode respuesta = crearRespuesta("approved");

        respuesta.put("id", "999999999");

        when(mercadoPagoClient.consultarPago(DATA_ID))
                .thenReturn(respuesta);

        assertThrows(
                ApiException.class,
                () -> webhookService.procesar(
                        FIRMA,
                        REQUEST_ID,
                        DATA_ID,
                        TIPO));

        verifyNoInteractions(procesamientoPagoService);
    }

    @Test
    void rechazaUnaRespuestaSinIdDePago() {

        ObjectNode respuesta = crearRespuesta("approved");

        respuesta.remove("id");

        when(mercadoPagoClient.consultarPago(DATA_ID))
                .thenReturn(respuesta);

        assertThrows(
                ApiException.class,
                () -> webhookService.procesar(
                        FIRMA,
                        REQUEST_ID,
                        DATA_ID,
                        TIPO));

        verifyNoInteractions(procesamientoPagoService);
    }

    @Test
    void noProcesaElPagoSiFallaLaConsultaExterna() {

        when(mercadoPagoClient.consultarPago(DATA_ID))
                .thenThrow(new RestClientException(
                        "Error ficticio de conexión"));

        assertThrows(
                ApiException.class,
                () -> webhookService.procesar(
                        FIRMA,
                        REQUEST_ID,
                        DATA_ID,
                        TIPO));

        verifyNoInteractions(procesamientoPagoService);
    }

    @Test
    void noProcesaElPagoSiElClienteNoEstaConfigurado() {

        when(mercadoPagoClient.consultarPago(DATA_ID))
                .thenThrow(new IllegalStateException(
                        "Cliente no configurado"));

        assertThrows(
                ApiException.class,
                () -> webhookService.procesar(
                        FIRMA,
                        REQUEST_ID,
                        DATA_ID,
                        TIPO));

        verifyNoInteractions(procesamientoPagoService);
    }

    @Test
    void propagaLosErroresDelProcesamiento() {

        ObjectNode respuesta = crearRespuesta("approved");

        when(mercadoPagoClient.consultarPago(DATA_ID))
                .thenReturn(respuesta);

        doThrow(new ApiException(
                "PAGO_INVALIDO",
                "Importe incorrecto",
                HttpStatus.UNPROCESSABLE_ENTITY))
                .when(procesamientoPagoService)
                .procesar(respuesta);

        assertThrows(
                ApiException.class,
                () -> webhookService.procesar(
                        FIRMA,
                        REQUEST_ID,
                        DATA_ID,
                        TIPO));
    }

    @Test
    void rechazaUnIdentificadorDePagoNoNumerico() {

        assertThrows(
                ApiException.class,
                () -> webhookService.procesar(
                        FIRMA,
                        REQUEST_ID,
                        "identificador-invalido",
                        TIPO));

        verify(firmaService)
                .validar(
                        FIRMA,
                        REQUEST_ID,
                        "identificador-invalido");

        verifyNoInteractions(
                mercadoPagoClient,
                procesamientoPagoService);
    }

    // Método auxiliar

    private ObjectNode crearRespuesta(String estado) {

        ObjectNode respuesta = mapper.createObjectNode();

        respuesta.put("id", DATA_ID);

        respuesta.put(
                "external_reference",
                UUID.randomUUID().toString());

        respuesta.put("status", estado);
        respuesta.put("currency_id", "ARS");
        respuesta.put("transaction_amount", 4500);
        respuesta.put("live_mode", false);

        return respuesta;
    }
}