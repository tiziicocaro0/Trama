package com.trama.tpo.demo;

import com.trama.tpo.demo.config.JwtService;
import com.trama.tpo.demo.entity.notificacion.Notificacion;
import com.trama.tpo.demo.entity.usuario.Usuario;
import com.trama.tpo.demo.repository.NotificacionRepository;
import com.trama.tpo.demo.repository.UsuarioRepository;
import com.trama.tpo.demo.service.NotificacionService;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.MediaType;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@DirtiesContext(classMode = DirtiesContext.ClassMode.AFTER_CLASS)
class NotificacionTiempoRealIntegrationTest {

    private static final String RUTA =
            "/api/notificaciones/stream";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private NotificacionRepository notificacionRepository;

    @Autowired
    private NotificacionService notificacionService;

    @Autowired
    private PlatformTransactionManager transactionManager;

    private final List<UUID> usuariosDePrueba =
            new ArrayList<>();

    private record UsuarioPrueba(
            UUID id,
            String token) {}

    private UsuarioPrueba registrarUsuario() {

        Usuario usuario = usuarioRepository.save(
                Usuario.builder()
                        .nombre("Usuario")
                        .apellido("Prueba SSE")
                        .email("notif.sse."
                                + UUID.randomUUID()
                                + "@example.com")
                        .passwordHash("no-se-usa-en-estos-tests")
                        .build());

        usuariosDePrueba.add(usuario.getId());

        return new UsuarioPrueba(
                usuario.getId(),
                jwtService.generateToken(usuario.getId()));
    }

    private MvcResult conectar(
            UsuarioPrueba usuario) throws Exception {

        return mockMvc.perform(
                        get(RUTA)
                                .header(
                                        "Authorization",
                                        "Bearer " + usuario.token())
                                .accept(MediaType.TEXT_EVENT_STREAM))
                .andExpect(status().isOk())
                .andExpect(request().asyncStarted())
                .andExpect(content().contentTypeCompatibleWith(
                        MediaType.TEXT_EVENT_STREAM))
                .andReturn();
    }

    private String contenido(
            MvcResult resultado) throws Exception {

        return resultado.getResponse()
                .getContentAsString();
    }

    private void notificar(
            UsuarioPrueba usuario) {

        notificacionService.notificar(
                List.of(usuario.id()),
                "NOVEDAD",
                "Notificacion de prueba SSE",
                "/proyectos");
    }

    @AfterEach
    void limpiarDatos() {

        for (UUID usuarioId : usuariosDePrueba) {

            List<Notificacion> notificaciones =
                    notificacionRepository
                            .findByUsuarioIdOrderByFechaDesc(
                                    usuarioId,
                                    PageRequest.of(0, 100));

            notificacionRepository.deleteAll(notificaciones);

            usuarioRepository.findById(usuarioId)
                    .ifPresent(usuarioRepository::delete);
        }

        usuariosDePrueba.clear();
    }

    @Test
    void conexionSinTokenDevuelve401() throws Exception {

        mockMvc.perform(
                        get(RUTA)
                                .accept(MediaType.TEXT_EVENT_STREAM))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void conexionConTokenInvalidoDevuelve401()
            throws Exception {

        mockMvc.perform(
                        get(RUTA)
                                .header(
                                        "Authorization",
                                        "Bearer token-invalido")
                                .accept(MediaType.TEXT_EVENT_STREAM))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void conexionAutenticadaRecibeEventoInicial()
            throws Exception {

        UsuarioPrueba ana = registrarUsuario();

        MvcResult conexion = conectar(ana);

        assertTrue(
                contenido(conexion)
                        .contains("event:conectado"));

        assertTrue(
                contenido(conexion)
                        .contains("data:actualizar"));
    }

    @Test
    void nuevaNotificacionGeneraEvento()
            throws Exception {

        UsuarioPrueba ana = registrarUsuario();

        MvcResult conexion = conectar(ana);

        notificar(ana);

        assertTrue(
                contenido(conexion)
                        .contains("event:actualizacion"));

        assertEquals(
                1,
                notificacionRepository
                        .countByUsuarioIdAndLeidaFalse(ana.id()));
    }

    @Test
    void notificacionAjenaNoGeneraEvento()
            throws Exception {

        UsuarioPrueba ana = registrarUsuario();
        UsuarioPrueba juan = registrarUsuario();

        MvcResult conexionAna = conectar(ana);
        MvcResult conexionJuan = conectar(juan);

        notificar(juan);

        assertFalse(
                contenido(conexionAna)
                        .contains("event:actualizacion"));

        assertTrue(
                contenido(conexionJuan)
                        .contains("event:actualizacion"));
    }

    @Test
    void dosConexionesDelMismoUsuarioRecibenEvento()
            throws Exception {

        UsuarioPrueba ana = registrarUsuario();

        MvcResult conexion1 = conectar(ana);
        MvcResult conexion2 = conectar(ana);

        notificar(ana);

        assertTrue(
                contenido(conexion1)
                        .contains("event:actualizacion"));

        assertTrue(
                contenido(conexion2)
                        .contains("event:actualizacion"));
    }

    @Test
    void marcarComoLeidaGeneraEvento()
            throws Exception {

        UsuarioPrueba ana = registrarUsuario();

        notificar(ana);

        Notificacion notificacion =
                notificacionRepository
                        .findByUsuarioIdOrderByFechaDesc(
                                ana.id(),
                                PageRequest.of(0, 10))
                        .get(0);

        MvcResult conexion = conectar(ana);

        mockMvc.perform(
                        put("/api/notificaciones/"
                                + notificacion.getId()
                                + "/leida")
                                .header(
                                        "Authorization",
                                        "Bearer " + ana.token()))
                .andExpect(status().isNoContent());

        assertTrue(
                contenido(conexion)
                        .contains("event:actualizacion"));

        assertEquals(
                0,
                notificacionRepository
                        .countByUsuarioIdAndLeidaFalse(ana.id()));
    }

    @Test
    void marcarTodasComoLeidasGeneraEvento()
            throws Exception {

        UsuarioPrueba ana = registrarUsuario();

        notificar(ana);
        notificar(ana);

        MvcResult conexion = conectar(ana);

        mockMvc.perform(
                        put("/api/notificaciones/leer-todas")
                                .header(
                                        "Authorization",
                                        "Bearer " + ana.token()))
                .andExpect(status().isNoContent());

        assertTrue(
                contenido(conexion)
                        .contains("event:actualizacion"));

        assertEquals(
                0,
                notificacionRepository
                        .countByUsuarioIdAndLeidaFalse(ana.id()));
    }

    @Test
    void transaccionRevertidaNoGeneraEvento()
            throws Exception {

        UsuarioPrueba ana = registrarUsuario();

        MvcResult conexion = conectar(ana);

        TransactionTemplate transaction =
                new TransactionTemplate(transactionManager);

        transaction.executeWithoutResult(estado -> {

            notificar(ana);

            estado.setRollbackOnly();
        });

        assertFalse(
                contenido(conexion)
                        .contains("event:actualizacion"));

        assertEquals(
                0,
                notificacionRepository
                        .countByUsuarioIdAndLeidaFalse(ana.id()));
    }

    @Test
    void sextaConexionDevuelve429()
            throws Exception {

        UsuarioPrueba ana = registrarUsuario();

        for (int i = 0; i < 5; i++) {
            conectar(ana);
        }

        mockMvc.perform(
                        get(RUTA)
                                .header(
                                        "Authorization",
                                        "Bearer " + ana.token())
                                .accept(
                                        MediaType.TEXT_EVENT_STREAM,
                                        MediaType.APPLICATION_JSON))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.codigo")
                        .value("LIMITE_CONEXIONES_SSE"));
    }
}