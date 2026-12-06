package com.trama.tpo.demo;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.HexFormat;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.trama.tpo.demo.config.MercadoPagoConfig;
import com.trama.tpo.demo.exceptions.ApiException;
import com.trama.tpo.demo.service.MercadoPagoFirmaService;

@ExtendWith(MockitoExtension.class)
class MercadoPagoFirmaServiceTest {

    private static final String SECRETO =
            "secreto-ficticio-de-prueba";

    private static final String DATA_ID = "123456789";

    private static final String REQUEST_ID =
            "request-ficticio-123";

    @Mock
    private MercadoPagoConfig mercadoPagoConfig;

    @InjectMocks
    private MercadoPagoFirmaService firmaService;

    private String timestamp;

    @BeforeEach
    void prepararDatos() {

        timestamp = String.valueOf(
                Instant.now().getEpochSecond());
    }

    @Test
    void aceptaUnaFirmaValida() throws Exception {

        configurarSecreto();

        String firma = generarFirma(
                DATA_ID,
                REQUEST_ID,
                timestamp,
                SECRETO);

        assertDoesNotThrow(() ->
                firmaService.validar(
                        firma,
                        REQUEST_ID,
                        DATA_ID));
    }

    @Test
    void rechazaUnaFirmaGeneradaConOtroSecreto()
            throws Exception {

        configurarSecreto();

        String firma = generarFirma(
                DATA_ID,
                REQUEST_ID,
                timestamp,
                "otro-secreto-ficticio");

        assertThrows(
                ApiException.class,
                () -> firmaService.validar(
                        firma,
                        REQUEST_ID,
                        DATA_ID));
    }

    @Test
    void rechazaUnIdDePagoModificado()
            throws Exception {

        configurarSecreto();

        String firma = generarFirma(
                DATA_ID,
                REQUEST_ID,
                timestamp,
                SECRETO);

        assertThrows(
                ApiException.class,
                () -> firmaService.validar(
                        firma,
                        REQUEST_ID,
                        "999999999"));
    }

    @Test
    void rechazaUnRequestIdModificado()
            throws Exception {

        configurarSecreto();

        String firma = generarFirma(
                DATA_ID,
                REQUEST_ID,
                timestamp,
                SECRETO);

        assertThrows(
                ApiException.class,
                () -> firmaService.validar(
                        firma,
                        "request-modificado",
                        DATA_ID));
    }

    @Test
    void rechazaUnTimestampModificado()
            throws Exception {

        configurarSecreto();

        String firma = generarFirma(
                DATA_ID,
                REQUEST_ID,
                timestamp,
                SECRETO);

        String timestampModificado = String.valueOf(
                Long.parseLong(timestamp) + 60);

        String firmaModificada = firma.replace(
                "ts=" + timestamp,
                "ts=" + timestampModificado);

        assertThrows(
                ApiException.class,
                () -> firmaService.validar(
                        firmaModificada,
                        REQUEST_ID,
                        DATA_ID));
    }

    @Test
    void rechazaUnaFirmaAusente() {

        configurarSecreto();

        assertThrows(
                ApiException.class,
                () -> firmaService.validar(
                        null,
                        REQUEST_ID,
                        DATA_ID));
    }

    @Test
    void rechazaUnaFirmaVacia() {

        configurarSecreto();

        assertThrows(
                ApiException.class,
                () -> firmaService.validar(
                        "",
                        REQUEST_ID,
                        DATA_ID));
    }

    @Test
    void rechazaUnRequestIdAusente()
            throws Exception {

        configurarSecreto();

        String firma = generarFirma(
                DATA_ID,
                REQUEST_ID,
                timestamp,
                SECRETO);

        assertThrows(
                ApiException.class,
                () -> firmaService.validar(
                        firma,
                        null,
                        DATA_ID));
    }

    @Test
    void rechazaUnDataIdAusente()
            throws Exception {

        configurarSecreto();

        String firma = generarFirma(
                DATA_ID,
                REQUEST_ID,
                timestamp,
                SECRETO);

        assertThrows(
                ApiException.class,
                () -> firmaService.validar(
                        firma,
                        REQUEST_ID,
                        null));
    }

    @Test
    void rechazaUnaFirmaSinTimestamp() {

        configurarSecreto();

        assertThrows(
                ApiException.class,
                () -> firmaService.validar(
                        "v1=" + "a".repeat(64),
                        REQUEST_ID,
                        DATA_ID));
    }

    @Test
    void rechazaUnaFirmaSinHash() {

        configurarSecreto();

        assertThrows(
                ApiException.class,
                () -> firmaService.validar(
                        "ts=" + timestamp,
                        REQUEST_ID,
                        DATA_ID));
    }

    @Test
    void rechazaUnHashNoHexadecimal() {

        configurarSecreto();

        String firma = "ts=" + timestamp
                + ",v1=" + "z".repeat(64);

        assertThrows(
                ApiException.class,
                () -> firmaService.validar(
                        firma,
                        REQUEST_ID,
                        DATA_ID));
    }

    @Test
    void rechazaUnTimestampNoNumerico() {

        configurarSecreto();

        String firma = "ts=invalido,v1="
                + "a".repeat(64);

        assertThrows(
                ApiException.class,
                () -> firmaService.validar(
                        firma,
                        REQUEST_ID,
                        DATA_ID));
    }

    @Test
    void rechazaLaValidacionSinSecretoConfigurado() {

        when(mercadoPagoConfig.getWebhookSecret())
                .thenReturn("");

        assertThrows(
                ApiException.class,
                () -> firmaService.validar(
                        "firma-ficticia",
                        REQUEST_ID,
                        DATA_ID));
    }

    @Test
    void rechazaUnaFirmaConTimestampDuplicado()
            throws Exception {

        configurarSecreto();

        String firma = generarFirma(
                DATA_ID,
                REQUEST_ID,
                timestamp,
                SECRETO);

        String firmaDuplicada =
                "ts=" + timestamp + "," + firma;

        assertThrows(
                ApiException.class,
                () -> firmaService.validar(
                        firmaDuplicada,
                        REQUEST_ID,
                        DATA_ID));
    }

    @Test
    void rechazaUnaFirmaConHashDuplicado()
            throws Exception {

        configurarSecreto();

        String firma = generarFirma(
                DATA_ID,
                REQUEST_ID,
                timestamp,
                SECRETO);

        String firmaDuplicada =
                "v1=" + "a".repeat(64) + "," + firma;

        assertThrows(
                ApiException.class,
                () -> firmaService.validar(
                        firmaDuplicada,
                        REQUEST_ID,
                        DATA_ID));
    }

    // Métodos auxiliares

    private void configurarSecreto() {

        when(mercadoPagoConfig.getWebhookSecret())
                .thenReturn(SECRETO);
    }

    private String generarFirma(
            String dataId,
            String requestId,
            String ts,
            String secreto) throws Exception {

        String manifest =
                "id:" + dataId
                + ";request-id:" + requestId
                + ";ts:" + ts + ";";

        Mac mac = Mac.getInstance("HmacSHA256");

        SecretKeySpec clave = new SecretKeySpec(
                secreto.getBytes(StandardCharsets.UTF_8),
                "HmacSHA256");

        mac.init(clave);

        byte[] resultado = mac.doFinal(
                manifest.getBytes(StandardCharsets.UTF_8));

        String hash = HexFormat.of()
                .formatHex(resultado);

        return "ts=" + ts + ",v1=" + hash;
    }
}