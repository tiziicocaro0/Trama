package com.trama.tpo.demo;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.time.LocalDate;
import java.util.HexFormat;
import java.util.UUID;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;

import com.trama.tpo.demo.entity.plan.EstadoPago;
import com.trama.tpo.demo.entity.plan.Pago;
import com.trama.tpo.demo.entity.plan.PeriodoSuscripcion;
import com.trama.tpo.demo.entity.usuario.TipoCuenta;
import com.trama.tpo.demo.entity.usuario.Usuario;

import com.trama.tpo.demo.repository.PagoRepository;
import com.trama.tpo.demo.repository.IntentoPagoRepository;
import com.trama.tpo.demo.repository.SuscripcionRepository;
import com.trama.tpo.demo.repository.UsuarioRepository;

import com.trama.tpo.demo.service.MercadoPagoClient;

@SpringBootTest(properties = {
        "mercado-pago.access-token=TEST-token-ficticio",
        "mercado-pago.webhook-secret=secreto-ficticio",
        "mercado-pago.notification-url=https://example.com/api/pagos/webhook"
})
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(PagoTestHelper.class)
class PagoWebhookIntegrationTest {

    private static final String RUTA =
            "/api/pagos/webhook";

    private static final String SECRETO =
            "secreto-ficticio";

    private static final String DATA_ID =
            "987654321";

    private static final String REQUEST_ID =
            "webhook-integracion-test";

    @Autowired private MockMvc mockMvc;
    @Autowired private PagoRepository pagoRepository;
    @Autowired private IntentoPagoRepository intentoPagoRepository;
    @Autowired private SuscripcionRepository suscripcionRepository;
    @Autowired private UsuarioRepository usuarioRepository;
    @Autowired private PagoTestHelper pagoTestHelper;

    @MockBean
    private MercadoPagoClient mercadoPagoClient;

    private final ObjectMapper mapper = new ObjectMapper();

    private Usuario profesional;
    private Pago pago;

    @BeforeEach
    void prepararDatos() {

        profesional = usuarioRepository.save(
                Usuario.builder()
                        .nombre("ProfesionalWebhook")
                        .apellido("Prueba")
                        .email(UUID.randomUUID()
                                + "@example.com")
                        .passwordHash("password-ficticio")
                        .tipoCuenta(TipoCuenta.PROFESIONAL)
                        .build());

        pago = pagoRepository.saveAndFlush(
                Pago.builder()
                        .usuarioId(profesional.getId())
                        .periodo(PeriodoSuscripcion.MENSUAL)
                        .importe(new BigDecimal("4500"))
                        .estado(EstadoPago.PENDIENTE)
                        .build());
    }

    @AfterEach
    void limpiarDatos() {

        pagoTestHelper.limpiarPagos(
                profesional.getId());

        suscripcionRepository.deleteById(
                profesional.getId());

        usuarioRepository.delete(profesional);
    }

    @Test
    void webhookValidoActivaLaSuscripcionUnaSolaVez()
            throws Exception {

        when(mercadoPagoClient.consultarPago(DATA_ID))
                .thenReturn(respuestaPago("approved"));

        String firma = generarFirma(SECRETO);

        enviarWebhook(firma)
                .andExpect(status().isOk());

        Pago pagoActualizado = pagoRepository
                .findById(pago.getId())
                .orElseThrow();

        assertEquals(
                EstadoPago.APROBADO,
                pagoActualizado.getEstado());

        assertNotNull(pagoActualizado.getAprobadoEn());
        assertNotNull(pagoActualizado.getAplicadoEn());

        LocalDate vencimiento = suscripcionRepository
                .findById(profesional.getId())
                .orElseThrow()
                .getHasta();

        assertEquals(
                LocalDate.now().plusMonths(1),
                vencimiento);

        // Mercado Pago vuelve a enviar la notificación.
        enviarWebhook(firma)
                .andExpect(status().isOk());

        assertEquals(
                vencimiento,
                suscripcionRepository
                        .findById(profesional.getId())
                        .orElseThrow()
                        .getHasta());

        assertEquals(
                1,
                intentoPagoRepository
                        .findByPago_IdOrderByCreadoEnDesc(
                                pago.getId())
                        .size());

        verify(mercadoPagoClient, times(2))
                .consultarPago(DATA_ID);
    }

    @Test
    void webhookConFirmaInvalidaNoActivaLaSuscripcion()
            throws Exception {

        enviarWebhook(
                generarFirma("secreto-incorrecto"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.codigo")
                        .value("FIRMA_INVALIDA"));

        verifyNoInteractions(mercadoPagoClient);

        verificarQueNoSeActivo();

        assertEquals(
                EstadoPago.PENDIENTE,
                pagoRepository.findById(pago.getId())
                        .orElseThrow()
                        .getEstado());
    }

    @Test
    void webhookDePagoRechazadoNoActivaLaSuscripcion()
            throws Exception {

        when(mercadoPagoClient.consultarPago(DATA_ID))
                .thenReturn(respuestaPago("rejected"));

        enviarWebhook(generarFirma(SECRETO))
                .andExpect(status().isOk());

        verificarQueNoSeActivo();

        assertEquals(
                EstadoPago.RECHAZADO,
                pagoRepository.findById(pago.getId())
                        .orElseThrow()
                        .getEstado());

        assertEquals(
                EstadoPago.RECHAZADO,
                intentoPagoRepository
                        .findByPagoMercadoPagoId(DATA_ID)
                        .orElseThrow()
                        .getEstado());
    }

    // Métodos auxiliares

    private void verificarQueNoSeActivo() {

        assertTrue(
                suscripcionRepository
                        .findById(profesional.getId())
                        .isEmpty());

        assertNull(
                pagoRepository.findById(pago.getId())
                        .orElseThrow()
                        .getAplicadoEn());
    }

    private ResultActions enviarWebhook(String firma)
            throws Exception {

        return mockMvc.perform(
                post(RUTA)
                        .header("x-signature", firma)
                        .header("x-request-id", REQUEST_ID)
                        .param("data.id", DATA_ID)
                        .param("type", "payment"));
    }

    private ObjectNode respuestaPago(String estado) {

        ObjectNode respuesta = mapper.createObjectNode();

        respuesta.put("id", DATA_ID);

        respuesta.put(
                "external_reference",
                pago.getId().toString());

        respuesta.put("status", estado);
        respuesta.put("currency_id", "ARS");
        respuesta.put("transaction_amount", 4500);
        respuesta.put("live_mode", false);

        return respuesta;
    }

    private String generarFirma(String secreto)
            throws Exception {

        String ts = String.valueOf(
                Instant.now().getEpochSecond());

        String manifest =
                "id:" + DATA_ID
                + ";request-id:" + REQUEST_ID
                + ";ts:" + ts + ";";

        Mac mac = Mac.getInstance("HmacSHA256");

        mac.init(new SecretKeySpec(
                secreto.getBytes(StandardCharsets.UTF_8),
                "HmacSHA256"));

        String hash = HexFormat.of().formatHex(
                mac.doFinal(
                        manifest.getBytes(
                                StandardCharsets.UTF_8)));

        return "ts=" + ts + ",v1=" + hash;
    }
}