package com.trama.tpo.demo;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;

import com.trama.tpo.demo.entity.plan.EstadoPago;
import com.trama.tpo.demo.entity.plan.Pago;
import com.trama.tpo.demo.entity.plan.IntentoPago;
import com.trama.tpo.demo.entity.plan.Paquete;
import com.trama.tpo.demo.entity.plan.PeriodoSuscripcion;
import com.trama.tpo.demo.exceptions.ApiException;
import com.trama.tpo.demo.repository.PagoRepository;
import com.trama.tpo.demo.repository.IntentoPagoRepository;
import com.trama.tpo.demo.service.SuscripcionService;
import com.trama.tpo.demo.service.InstitucionService;
import com.trama.tpo.demo.service.ProcesamientoPagoService;

@ExtendWith(MockitoExtension.class)
class ProcesamientoPagoServiceTest {

    private static final String MP_ID = "123456789";

    @Mock private PagoRepository pagoRepository;
    @Mock private IntentoPagoRepository intentoPagoRepository;
    @Mock private SuscripcionService suscripcionService;
    @Mock private InstitucionService institucionService;

    @InjectMocks
    private ProcesamientoPagoService procesamientoPagoService;

    private final ObjectMapper mapper = new ObjectMapper();

    private Pago pago;

    @BeforeEach
    void prepararDatos() {
        pago = Pago.builder()
                .id(UUID.randomUUID())
                .usuarioId(UUID.randomUUID())
                .periodo(PeriodoSuscripcion.MENSUAL)
                .importe(new BigDecimal("4500"))
                .moneda("ARS")
                .estado(EstadoPago.PENDIENTE)
                .build();
    }

    @Test
    void unPagoAprobadoActivaLaSuscripcion() {

        prepararOrden();

        procesamientoPagoService.procesar(
                crearRespuesta("approved"));

        assertEquals(
                EstadoPago.APROBADO,
                pago.getEstado());

        assertNotNull(pago.getAprobadoEn());
        assertNotNull(pago.getAplicadoEn());

        verify(suscripcionService)
                .activarPorPago(pago);

        verify(pagoRepository).save(pago);

        verifyNoInteractions(institucionService);
    }

    @Test
    void unPagoAprobadoActivaLaInstitucion() {

        Paquete paquete = Paquete.builder()
                .id(UUID.randomUUID())
                .nombre("Inicial")
                .precio(new BigDecimal("18000"))
                .build();

        pago.setPeriodo(null);
        pago.setPaquete(paquete);
        pago.setNombreInstitucion("Escuela Ficticia");
        pago.setImporte(paquete.getPrecio());

        prepararOrden();

        procesamientoPagoService.procesar(
                crearRespuesta("approved"));

        assertEquals(
                EstadoPago.APROBADO,
                pago.getEstado());

        assertTrue(pago.estaAplicado());

        verify(institucionService)
                .activarPorPago(pago);

        verifyNoInteractions(suscripcionService);
    }

    @Test
    void registraElIntentoDePagoAprobado() {

        prepararOrden();

        procesamientoPagoService.procesar(
                crearRespuesta("approved"));

        ArgumentCaptor<IntentoPago> captor =
                ArgumentCaptor.forClass(IntentoPago.class);

        verify(intentoPagoRepository)
                .save(captor.capture());

        IntentoPago intento = captor.getValue();

        assertEquals(
                MP_ID,
                intento.getPagoMercadoPagoId());

        assertEquals(
                EstadoPago.APROBADO,
                intento.getEstado());

        assertEquals(pago, intento.getPago());
        assertEquals("ARS", intento.getMoneda());

        assertEquals(
                0,
                pago.getImporte()
                        .compareTo(intento.getImporte()));
    }

    @Test
    void unPagoRechazadoNoActivaLaSuscripcion() {

        prepararOrden();

        procesamientoPagoService.procesar(
                crearRespuesta("rejected"));

        assertEquals(
                EstadoPago.RECHAZADO,
                pago.getEstado());

        assertNull(pago.getAplicadoEn());
        assertNull(pago.getAprobadoEn());

        verify(intentoPagoRepository)
                .save(any(IntentoPago.class));

        verificarSinActivacion();
    }

    @Test
    void unPagoPendienteNoActivaLaSuscripcion() {

        prepararOrden();

        procesamientoPagoService.procesar(
                crearRespuesta("pending"));

        assertEquals(
                EstadoPago.PENDIENTE,
                pago.getEstado());

        assertFalse(pago.estaAplicado());

        verificarSinActivacion();
    }

    @Test
    void unPagoCanceladoNoActivaLaSuscripcion() {

        prepararOrden();

        procesamientoPagoService.procesar(
                crearRespuesta("cancelled"));

        assertEquals(
                EstadoPago.CANCELADO,
                pago.getEstado());

        verificarSinActivacion();
    }

    @Test
    void unPagoYaAplicadoNoActivaDosVeces() {

        LocalDateTime fechaOriginal =
                LocalDateTime.now().minusDays(1);

        pago.setEstado(EstadoPago.APROBADO);
        pago.setAprobadoEn(fechaOriginal);
        pago.setAplicadoEn(fechaOriginal);

        prepararOrden();

        IntentoPago intento = IntentoPago.builder()
                .id(UUID.randomUUID())
                .pago(pago)
                .pagoMercadoPagoId(MP_ID)
                .estado(EstadoPago.APROBADO)
                .importe(pago.getImporte())
                .moneda("ARS")
                .build();

        when(intentoPagoRepository
                .findByPagoMercadoPagoId(MP_ID))
                .thenReturn(Optional.of(intento));

        procesamientoPagoService.procesar(
                crearRespuesta("approved"));

        assertEquals(
                fechaOriginal,
                pago.getAplicadoEn());

        assertEquals(
                fechaOriginal,
                pago.getAprobadoEn());

        verificarSinActivacion();
    }

    @Test
    void unIntentoPendientePuedePasarAAprobado() {

        prepararOrden();

        IntentoPago intento = IntentoPago.builder()
                .id(UUID.randomUUID())
                .pago(pago)
                .pagoMercadoPagoId(MP_ID)
                .estado(EstadoPago.PENDIENTE)
                .importe(pago.getImporte())
                .moneda("ARS")
                .build();

        when(intentoPagoRepository
                .findByPagoMercadoPagoId(MP_ID))
                .thenReturn(Optional.of(intento));

        procesamientoPagoService.procesar(
                crearRespuesta("approved"));

        assertEquals(
                EstadoPago.APROBADO,
                intento.getEstado());

        assertTrue(pago.estaAplicado());

        verify(intentoPagoRepository).save(intento);

        verify(suscripcionService)
                .activarPorPago(pago);
    }

    @Test
    void rechazaUnImporteIncorrecto() {

        prepararOrden();

        ObjectNode respuesta =
                crearRespuesta("approved");

        respuesta.put("transaction_amount", 100);

        assertThrows(
                ApiException.class,
                () -> procesamientoPagoService
                        .procesar(respuesta));

        verificarSinActivacion();

        verifyNoInteractions(intentoPagoRepository);
    }

    @Test
    void rechazaUnaMonedaIncorrecta() {

        prepararOrden();

        ObjectNode respuesta =
                crearRespuesta("approved");

        respuesta.put("currency_id", "USD");

        assertThrows(
                ApiException.class,
                () -> procesamientoPagoService
                        .procesar(respuesta));

        verificarSinActivacion();

        verifyNoInteractions(intentoPagoRepository);
    }

    @Test
    void rechazaUnaReferenciaExternaInvalida() {

        ObjectNode respuesta =
                crearRespuesta("approved");

        respuesta.put(
                "external_reference",
                "referencia-invalida");

        assertThrows(
                ApiException.class,
                () -> procesamientoPagoService
                        .procesar(respuesta));

        verificarSinActivacion();

        verifyNoInteractions(
                pagoRepository,
                intentoPagoRepository);
    }

    @Test
    void rechazaUnaOrdenInexistente() {

        when(pagoRepository
                .buscarParaActualizar(pago.getId()))
                .thenReturn(Optional.empty());

        assertThrows(
                ApiException.class,
                () -> procesamientoPagoService.procesar(
                        crearRespuesta("approved")));

        verificarSinActivacion();

        verifyNoInteractions(intentoPagoRepository);
    }

    @Test
    void rechazaUnEstadoDesconocido() {

        prepararOrden();

        assertThrows(
                ApiException.class,
                () -> procesamientoPagoService.procesar(
                        crearRespuesta("desconocido")));

        verificarSinActivacion();

        verifyNoInteractions(intentoPagoRepository);
    }

    @Test
    void rechazaUnIntentoAsociadoAOtraOrden() {

        prepararOrden();

        Pago otroPago = Pago.builder()
                .id(UUID.randomUUID())
                .build();

        IntentoPago intento = IntentoPago.builder()
                .pago(otroPago)
                .pagoMercadoPagoId(MP_ID)
                .build();

        when(intentoPagoRepository
                .findByPagoMercadoPagoId(MP_ID))
                .thenReturn(Optional.of(intento));

        assertThrows(
                ApiException.class,
                () -> procesamientoPagoService.procesar(
                        crearRespuesta("approved")));

        verificarSinActivacion();

        verify(intentoPagoRepository, never())
                .save(any(IntentoPago.class));
    }

    // Métodos auxiliares

    private void prepararOrden() {

        when(pagoRepository
                .buscarParaActualizar(pago.getId()))
                .thenReturn(Optional.of(pago));
    }

    private ObjectNode crearRespuesta(String estado) {

        ObjectNode respuesta = mapper.createObjectNode();

        respuesta.put("id", MP_ID);

        respuesta.put(
                "external_reference",
                pago.getId().toString());

        respuesta.put(
                "currency_id",
                pago.getMoneda());

        respuesta.put(
                "transaction_amount",
                pago.getImporte());

        respuesta.put("status", estado);
        respuesta.put("live_mode", false);

        return respuesta;
    }

    private void verificarSinActivacion() {

        verifyNoInteractions(
                suscripcionService,
                institucionService);
    }
}