package com.trama.tpo.demo;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyMap;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.math.BigDecimal;
import java.util.UUID;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.web.client.RestClientException;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.jayway.jsonpath.JsonPath;

import com.trama.tpo.demo.config.JwtService;
import com.trama.tpo.demo.entity.plan.EstadoPago;
import com.trama.tpo.demo.entity.plan.Pago;
import com.trama.tpo.demo.entity.plan.Paquete;
import com.trama.tpo.demo.entity.plan.PeriodoSuscripcion;
import com.trama.tpo.demo.entity.usuario.TipoCuenta;
import com.trama.tpo.demo.entity.usuario.Usuario;
import com.trama.tpo.demo.repository.PagoRepository;
import com.trama.tpo.demo.repository.PaqueteRepository;
import com.trama.tpo.demo.repository.UsuarioRepository;
import com.trama.tpo.demo.repository.SuscripcionRepository;
import com.trama.tpo.demo.repository.InstitucionRepository;
import com.trama.tpo.demo.service.MercadoPagoClient;

@SpringBootTest(properties = {
        "mercado-pago.access-token=TEST-token-ficticio",
        "mercado-pago.webhook-secret=secreto-ficticio",
        "mercado-pago.notification-url=https://example.com/api/pagos/webhook"
})
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(PagoTestHelper.class)
class PagoControllerTest {

    private static final String RUTA = "/api/pagos";

    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @Autowired private UsuarioRepository usuarioRepository;
    @Autowired private PagoRepository pagoRepository;
    @Autowired private PaqueteRepository paqueteRepository;
    @Autowired private SuscripcionRepository suscripcionRepository;
    @Autowired private InstitucionRepository institucionRepository;
    @Autowired private PagoTestHelper pagoTestHelper;

    @MockBean
    private MercadoPagoClient mercadoPagoClient;

    private final ObjectMapper mapper = new ObjectMapper();

    private Usuario profesional;
    private Usuario familiar;

    @BeforeEach
    void prepararDatos() {

        profesional = crearUsuario(
                "ProfesionalPago",
                TipoCuenta.PROFESIONAL);

        familiar = crearUsuario(
                "FamiliarPago",
                TipoCuenta.FAMILIA);
    }

    @AfterEach
    void limpiarDatos() {

        for (Usuario usuario :
                new Usuario[]{profesional, familiar}) {

            pagoTestHelper.limpiarPagos(usuario.getId());

            suscripcionRepository.deleteById(
                    usuario.getId());

            institucionRepository
                    .findByResponsableId(usuario.getId())
                    .ifPresent(institucionRepository::delete);

            usuarioRepository.delete(usuario);
        }
    }

    @Test
    void creaPreferenciaMensual() throws Exception {

        simularPreferencia();

        String respuesta = crearPreferencia(
                profesional,
                "{\"periodo\":\"MENSUAL\"}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.importe").value(4500))
                .andExpect(jsonPath("$.moneda").value("ARS"))
                .andExpect(jsonPath("$.preferenciaId")
                        .value("preferencia-test"))
                .andExpect(jsonPath("$.initPoint")
                        .value("https://example.com/checkout"))
                .andReturn()
                .getResponse()
                .getContentAsString();

        String id = JsonPath.read(respuesta, "$.pagoId");

        Pago pago = pagoRepository
                .findById(UUID.fromString(id))
                .orElseThrow();

        assertEquals(EstadoPago.PENDIENTE, pago.getEstado());

        assertEquals(
                profesional.getId(),
                pago.getUsuarioId());

        assertEquals(
                0,
                pago.getImporte().compareTo(
                        new BigDecimal("4500")));

        assertTrue(suscripcionRepository
                .findById(profesional.getId())
                .isEmpty());
    }

    @Test
    void creaPreferenciaSemestral() throws Exception {

        simularPreferencia();

        crearPreferencia(
                profesional,
                "{\"periodo\":\"SEMESTRAL\"}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.importe").value(24000))
                .andExpect(jsonPath("$.moneda").value("ARS"));
    }

    @Test
    void creaPreferenciaInstitucional() throws Exception {

        simularPreferencia();

        Paquete paquete = obtenerPaquete("Inicial");

        crearPreferencia(
                familiar,
                "{\"paqueteId\":\"" + paquete.getId()
                        + "\",\"nombreInstitucion\":"
                        + "\"Escuela Ficticia\"}")
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.importe").value(18000))
                .andExpect(jsonPath("$.moneda").value("ARS"));

        assertTrue(institucionRepository
                .findByResponsableId(familiar.getId())
                .isEmpty());
    }

    @Test
    void unaFamiliaNoPuedeContratarPlanProfesional()
            throws Exception {

        crearPreferencia(
                familiar,
                "{\"periodo\":\"MENSUAL\"}")
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.codigo")
                        .value("PLAN_NO_PERMITIDO"));

        verifyNoInteractions(mercadoPagoClient);
    }

    @Test
    void paqueteInexistenteDevuelve404()
            throws Exception {

        crearPreferencia(
                familiar,
                "{\"paqueteId\":\"" + UUID.randomUUID()
                        + "\",\"nombreInstitucion\":"
                        + "\"Escuela Ficticia\"}")
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.codigo")
                        .value("PAQUETE_NO_ENCONTRADO"));

        verifyNoInteractions(mercadoPagoClient);
    }

    @Test
    void noPermitePagarUnPaqueteDistintoAlContratado()
            throws Exception {

        pagoTestHelper.aprobarInstitucion(
                familiar.getId(),
                obtenerPaquete("Inicial"),
                "Escuela Ficticia");

        crearPreferencia(
                familiar,
                "{\"paqueteId\":\""
                        + obtenerPaquete("Red").getId()
                        + "\",\"nombreInstitucion\":"
                        + "\"Escuela Ficticia\"}")
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo")
                        .value("PAQUETE_INSTITUCIONAL_INVALIDO"));

        verifyNoInteractions(mercadoPagoClient);
    }

    @Test
    void destinoVacioDevuelve400() throws Exception {

        crearPreferencia(profesional, "{}")
                .andExpect(status().isBadRequest());

        verifyNoInteractions(mercadoPagoClient);
    }

    @Test
    void noPermiteDosDestinosEnUnaPreferencia()
            throws Exception {

        crearPreferencia(
                profesional,
                "{\"periodo\":\"MENSUAL\","
                        + "\"paqueteId\":\""
                        + obtenerPaquete("Inicial").getId()
                        + "\",\"nombreInstitucion\":"
                        + "\"Escuela Ficticia\"}")
                .andExpect(status().isBadRequest());

        verifyNoInteractions(mercadoPagoClient);
    }

    @Test
    void periodoInexistenteDevuelve400()
            throws Exception {

        crearPreferencia(
                profesional,
                "{\"periodo\":\"ANUAL\"}")
                .andExpect(status().isBadRequest());

        verifyNoInteractions(mercadoPagoClient);
    }

    @Test
    void elUsuarioPuedeConsultarSuPagoPendiente()
            throws Exception {

        Pago pago = crearPagoPendiente();

        mockMvc.perform(get(RUTA + "/" + pago.getId())
                        .header("Authorization", token(profesional)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.pagoId")
                        .value(pago.getId().toString()))
                .andExpect(jsonPath("$.estado").value("PENDIENTE"))
                .andExpect(jsonPath("$.aplicado").value(false))
                .andExpect(jsonPath("$.importe").value(4500));
    }

    @Test
    void elUsuarioPuedeConsultarSuPagoAprobado()
            throws Exception {

        ObjectNode respuesta =
                pagoTestHelper.aprobarSuscripcion(
                        profesional.getId(),
                        PeriodoSuscripcion.MENSUAL);

        String pagoId = respuesta
                .path("external_reference").asText();

        mockMvc.perform(get(RUTA + "/" + pagoId)
                        .header("Authorization", token(profesional)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("APROBADO"))
                .andExpect(jsonPath("$.aplicado").value(true));
    }

    @Test
    void nadiePuedeConsultarElPagoDeOtroUsuario()
            throws Exception {

        Pago pago = crearPagoPendiente();

        mockMvc.perform(get(RUTA + "/" + pago.getId())
                        .header("Authorization", token(familiar)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.codigo")
                        .value("PAGO_NO_ENCONTRADO"));
    }

    @Test
    void pagoInexistenteDevuelve404() throws Exception {

        mockMvc.perform(get(RUTA + "/" + UUID.randomUUID())
                        .header("Authorization", token(profesional)))
                .andExpect(status().isNotFound());
    }

    @Test
    void sinSesionNoPuedeCrearPreferencia()
            throws Exception {

        mockMvc.perform(post(RUTA + "/preferencia")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"periodo\":\"MENSUAL\"}"))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(mercadoPagoClient);
    }

    @Test
    void sinSesionNoPuedeConsultarPagos()
            throws Exception {

        mockMvc.perform(get(RUTA + "/" + UUID.randomUUID()))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void webhookSinFirmaDevuelve401()
            throws Exception {

        mockMvc.perform(post(RUTA + "/webhook")
                        .param("data.id", "123456")
                        .param("type", "payment"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.codigo")
                        .value("FIRMA_INVALIDA"));

        verifyNoInteractions(mercadoPagoClient);
    }

    @Test
    void errorDeMercadoPagoDevuelve502()
            throws Exception {

        when(mercadoPagoClient.crearPreferencia(anyMap()))
                .thenThrow(new RestClientException(
                        "Error ficticio"));

        crearPreferencia(
                profesional,
                "{\"periodo\":\"MENSUAL\"}")
                .andExpect(status().isBadGateway())
                .andExpect(jsonPath("$.codigo")
                        .value("ERROR_MERCADO_PAGO"));

        assertTrue(pagoRepository
                .findByUsuarioIdOrderByCreadoEnDesc(
                        profesional.getId())
                .isEmpty());
    }

    // Métodos auxiliares

    private void simularPreferencia() {

        ObjectNode respuesta = mapper.createObjectNode();

        respuesta.put("id", "preferencia-test");
        respuesta.put("init_point",
                "https://example.com/checkout");
        respuesta.put("sandbox_init_point",
                "https://example.com/sandbox");

        when(mercadoPagoClient.crearPreferencia(anyMap()))
                .thenReturn(respuesta);
    }

    private Pago crearPagoPendiente() {

        return pagoRepository.saveAndFlush(
                Pago.builder()
                        .usuarioId(profesional.getId())
                        .periodo(PeriodoSuscripcion.MENSUAL)
                        .importe(new BigDecimal("4500"))
                        .estado(EstadoPago.PENDIENTE)
                        .build());
    }

    private ResultActions crearPreferencia(
            Usuario usuario,
            String contenido) throws Exception {

        return mockMvc.perform(post(RUTA + "/preferencia")
                .header("Authorization", token(usuario))
                .contentType(MediaType.APPLICATION_JSON)
                .content(contenido));
    }

    private Paquete obtenerPaquete(String nombre) {

        return paqueteRepository
                .findAllByOrderByPrecioAsc()
                .stream()
                .filter(p -> p.getNombre().equals(nombre))
                .findFirst()
                .orElseThrow();
    }

    private Usuario crearUsuario(
            String nombre,
            TipoCuenta tipoCuenta) {

        return usuarioRepository.save(
                Usuario.builder()
                        .nombre(nombre)
                        .apellido("Prueba")
                        .email(UUID.randomUUID()
                                + "@example.com")
                        .passwordHash("no-se-usa-en-estos-tests")
                        .tipoCuenta(tipoCuenta)
                        .build());
    }

    private String token(Usuario usuario) {

        return "Bearer "
                + jwtService.generateToken(usuario.getId());
    }
}