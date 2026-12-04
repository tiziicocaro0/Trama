package com.trama.tpo.demo;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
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

import com.trama.tpo.demo.config.MercadoPagoConfig;
import com.trama.tpo.demo.entity.dto.pago.PreferenciaPagoRequest;
import com.trama.tpo.demo.entity.dto.pago.PreferenciaPagoResponse;
import com.trama.tpo.demo.entity.plan.EstadoPago;
import com.trama.tpo.demo.entity.plan.Pago;
import com.trama.tpo.demo.entity.plan.Paquete;
import com.trama.tpo.demo.entity.plan.PeriodoSuscripcion;
import com.trama.tpo.demo.entity.usuario.TipoCuenta;
import com.trama.tpo.demo.entity.usuario.Usuario;
import com.trama.tpo.demo.exceptions.ApiException;
import com.trama.tpo.demo.repository.*;
import com.trama.tpo.demo.service.MercadoPagoClient;
import com.trama.tpo.demo.service.PagoService;
import com.trama.tpo.demo.service.UsuarioActual;

@ExtendWith(MockitoExtension.class)
class PagoServiceTest {

    @Mock private PagoRepository pagoRepository;
    @Mock private PaqueteRepository paqueteRepository;
    @Mock private UsuarioRepository usuarioRepository;
    @Mock private MembresiaRepository membresiaRepository;
    @Mock private InstitucionRepository institucionRepository;
    @Mock private UsuarioActual usuarioActual;
    @Mock private MercadoPagoClient mercadoPagoClient;
    @Mock private MercadoPagoConfig mercadoPagoConfig;

    @InjectMocks
    private PagoService pagoService;

    private final ObjectMapper mapper = new ObjectMapper();

    private UUID usuarioId;

    @BeforeEach
    void prepararDatos() {
        usuarioId = UUID.randomUUID();

        when(usuarioActual.obtenerId())
                .thenReturn(usuarioId);
    }

    @Test
    void utilizaElPrecioMensualDefinidoEnBackend() {

        prepararProfesional();
        prepararConfiguracion();
        prepararPersistencia();
        simularPreferencia();

        PreferenciaPagoResponse respuesta =
                pagoService.crearPreferencia(
                        new PreferenciaPagoRequest(
                                PeriodoSuscripcion.MENSUAL,
                                null,
                                null));

        assertEquals(
                0,
                new BigDecimal("4500")
                        .compareTo(respuesta.importe()));

        assertEquals("ARS", respuesta.moneda());

        Map<String, Object> datos = capturarPreferencia();

        Map<?, ?> item = obtenerItem(datos);

        assertEquals(
                0,
                new BigDecimal("4500").compareTo(
                        (BigDecimal) item.get("unit_price")));

        assertEquals(1, item.get("quantity"));
        assertEquals("ARS", item.get("currency_id"));
    }

    @Test
    void utilizaElPrecioSemestralDefinidoEnBackend() {

        prepararProfesional();
        prepararConfiguracion();
        prepararPersistencia();
        simularPreferencia();

        PreferenciaPagoResponse respuesta =
                pagoService.crearPreferencia(
                        new PreferenciaPagoRequest(
                                PeriodoSuscripcion.SEMESTRAL,
                                null,
                                null));

        assertEquals(
                0,
                new BigDecimal("24000")
                        .compareTo(respuesta.importe()));

        Map<?, ?> item =
                obtenerItem(capturarPreferencia());

        assertEquals(
                0,
                new BigDecimal("24000").compareTo(
                        (BigDecimal) item.get("unit_price")));
    }

    @Test
    void utilizaElPrecioDelPaqueteInstitucional() {

        prepararConfiguracion();
        prepararPersistencia();
        simularPreferencia();

        UUID paqueteId = UUID.randomUUID();

        Paquete paquete = Paquete.builder()
                .id(paqueteId)
                .nombre("Inicial")
                .precio(new BigDecimal("18000"))
                .build();

        when(paqueteRepository.findById(paqueteId))
                .thenReturn(Optional.of(paquete));

        when(institucionRepository
                .findByResponsableId(usuarioId))
                .thenReturn(Optional.empty());

        PreferenciaPagoResponse respuesta =
                pagoService.crearPreferencia(
                        new PreferenciaPagoRequest(
                                null,
                                paqueteId,
                                "Escuela Ficticia"));

        assertEquals(
                0,
                paquete.getPrecio()
                        .compareTo(respuesta.importe()));

        Map<?, ?> item =
                obtenerItem(capturarPreferencia());

        assertEquals(
                0,
                paquete.getPrecio().compareTo(
                        (BigDecimal) item.get("unit_price")));
    }

    @Test
    void enviaLaReferenciaDeLaOrdenAMercadoPago() {

        prepararProfesional();
        prepararConfiguracion();
        prepararPersistencia();
        simularPreferencia();

        PreferenciaPagoResponse respuesta =
                pagoService.crearPreferencia(
                        new PreferenciaPagoRequest(
                                PeriodoSuscripcion.MENSUAL,
                                null,
                                null));

        Map<String, Object> datos = capturarPreferencia();

        assertEquals(
                respuesta.pagoId().toString(),
                datos.get("external_reference"));

        assertEquals(
                "https://example.com/api/pagos/webhook",
                datos.get("notification_url"));

        assertEquals(
                respuesta.pagoId().toString(),
                obtenerItem(datos).get("id"));
    }

    @Test
    void guardaLaPreferenciaSinAprobarElPago() {

        prepararProfesional();
        prepararConfiguracion();
        prepararPersistencia();
        simularPreferencia();

        pagoService.crearPreferencia(
                new PreferenciaPagoRequest(
                        PeriodoSuscripcion.MENSUAL,
                        null,
                        null));

        ArgumentCaptor<Pago> captor =
                ArgumentCaptor.forClass(Pago.class);

        verify(pagoRepository).save(captor.capture());

        Pago pago = captor.getValue();

        assertEquals(
                EstadoPago.PENDIENTE,
                pago.getEstado());

        assertEquals(
                "preferencia-ficticia",
                pago.getPreferenciaId());

        assertEquals(usuarioId, pago.getUsuarioId());

        assertNull(pago.getAprobadoEn());
        assertNull(pago.getAplicadoEn());
        assertFalse(pago.estaAplicado());
    }

    @Test
    void enviaLasTresUrlsDeRetorno() {

        prepararProfesional();
        prepararConfiguracion();
        prepararPersistencia();
        simularPreferencia();

        when(mercadoPagoConfig.getSuccessUrl())
                .thenReturn("https://example.com/aprobado");

        when(mercadoPagoConfig.getFailureUrl())
                .thenReturn("https://example.com/rechazado");

        when(mercadoPagoConfig.getPendingUrl())
                .thenReturn("https://example.com/pendiente");

        pagoService.crearPreferencia(
                new PreferenciaPagoRequest(
                        PeriodoSuscripcion.MENSUAL,
                        null,
                        null));

        Map<String, Object> datos = capturarPreferencia();

        Map<?, ?> urls = (Map<?, ?>) datos.get("back_urls");

        assertEquals(
                "https://example.com/aprobado",
                urls.get("success"));

        assertEquals(
                "https://example.com/rechazado",
                urls.get("failure"));

        assertEquals(
                "https://example.com/pendiente",
                urls.get("pending"));
    }

    @Test
    void rechazaUnaPreferenciaSinConfiguracion() {

        when(mercadoPagoConfig.getAccessToken())
                .thenReturn("");

        assertThrows(
                ApiException.class,
                () -> pagoService.crearPreferencia(
                        new PreferenciaPagoRequest(
                                PeriodoSuscripcion.MENSUAL,
                                null,
                                null)));

        verifyNoInteractions(
                mercadoPagoClient,
                pagoRepository);
    }

    @Test
    void rechazaUnaRespuestaIncompletaDeMercadoPago() {

        prepararProfesional();
        prepararConfiguracion();
        prepararPersistencia();

        when(mercadoPagoClient.crearPreferencia(anyMap()))
                .thenReturn(mapper.createObjectNode());

        assertThrows(
                ApiException.class,
                () -> pagoService.crearPreferencia(
                        new PreferenciaPagoRequest(
                                PeriodoSuscripcion.MENSUAL,
                                null,
                                null)));

        verify(pagoRepository, never())
                .save(any(Pago.class));
    }

    // Métodos auxiliares

    private void prepararProfesional() {

        Usuario usuario = Usuario.builder()
                .id(usuarioId)
                .tipoCuenta(TipoCuenta.PROFESIONAL)
                .build();

        when(usuarioRepository.findById(usuarioId))
                .thenReturn(Optional.of(usuario));
    }

    private void prepararConfiguracion() {

        when(mercadoPagoConfig.getAccessToken())
                .thenReturn("TEST-token-ficticio");

        when(mercadoPagoConfig.getWebhookSecret())
                .thenReturn("secreto-ficticio");

        when(mercadoPagoConfig.getNotificationUrl())
                .thenReturn(
                        "https://example.com/api/pagos/webhook");
    }

    private void prepararPersistencia() {

        when(pagoRepository.saveAndFlush(any(Pago.class)))
                .thenAnswer(invocacion -> {

                    Pago pago = invocacion.getArgument(0);

                    pago.setId(UUID.randomUUID());

                    return pago;
                });
    }

    private void simularPreferencia() {

        ObjectNode respuesta = mapper.createObjectNode();

        respuesta.put("id", "preferencia-ficticia");

        respuesta.put(
                "init_point",
                "https://example.com/checkout");

        respuesta.put(
                "sandbox_init_point",
                "https://example.com/sandbox");

        when(mercadoPagoClient.crearPreferencia(anyMap()))
                .thenReturn(respuesta);
    }

    @SuppressWarnings({"unchecked", "rawtypes"})
    private Map<String, Object> capturarPreferencia() {

        ArgumentCaptor<Map<String, Object>> captor =
                ArgumentCaptor.forClass((Class) Map.class);

        verify(mercadoPagoClient)
                .crearPreferencia(captor.capture());

        return captor.getValue();
    }

    private Map<?, ?> obtenerItem(
            Map<String, Object> datos) {

        List<?> items = (List<?>) datos.get("items");

        assertEquals(1, items.size());

        return (Map<?, ?>) items.get(0);
    }
}