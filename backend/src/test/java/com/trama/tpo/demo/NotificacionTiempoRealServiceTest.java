package com.trama.tpo.demo;

import com.trama.tpo.demo.config.JwtService;
import com.trama.tpo.demo.entity.notificacion.NotificacionActualizadaEvent;
import com.trama.tpo.demo.exceptions.ApiException;
import com.trama.tpo.demo.service.NotificacionTiempoRealService;
import com.trama.tpo.demo.service.UsuarioActual;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;

import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.Date;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class NotificacionTiempoRealServiceTest {

    private static final String TOKEN = "token-ficticio";

    private static final String AUTHORIZATION =
            "Bearer " + TOKEN;

    @Mock
    private UsuarioActual usuarioActual;

    @Mock
    private JwtService jwtService;

    private NotificacionTiempoRealService service;

    private UUID usuarioId;

    @BeforeEach
    void preparar() {

        usuarioId = UUID.randomUUID();

        service = new NotificacionTiempoRealService(
                usuarioActual,
                jwtService);

        lenient().when(usuarioActual.obtenerId())
                .thenReturn(usuarioId);
    }

    private void configurarToken(long milisegundos) {

        when(jwtService.isTokenValid(TOKEN, usuarioId))
                .thenReturn(true);

        when(jwtService.<Date>extractClaim(
                eq(TOKEN), any()))
                .thenReturn(new Date(
                        System.currentTimeMillis()
                                + milisegundos));
    }

    @Test
    void permiteConexionConTokenValido() {

        configurarToken(3_600_000L);

        SseEmitter emitter =
                service.conectar(AUTHORIZATION);

        assertNotNull(emitter);
        assertEquals(60_000L, emitter.getTimeout());
    }

    @Test
    void limitaDuracionSegunVencimientoDelToken() {

        configurarToken(30_000L);

        SseEmitter emitter =
                service.conectar(AUTHORIZATION);

        assertNotNull(emitter);
        assertTrue(emitter.getTimeout() > 0);
        assertTrue(emitter.getTimeout() <= 30_000L);
    }

    @Test
    void rechazaConexionSinAuthorization() {

        assertThrows(
                ApiException.class,
                () -> service.conectar(null));

        verifyNoInteractions(jwtService);
    }

    @Test
    void rechazaAuthorizationSinBearer() {

        assertThrows(
                ApiException.class,
                () -> service.conectar(TOKEN));

        verifyNoInteractions(jwtService);
    }

    @Test
    void rechazaTokenInvalido() {

        when(jwtService.isTokenValid(TOKEN, usuarioId))
                .thenReturn(false);

        assertThrows(
                ApiException.class,
                () -> service.conectar(AUTHORIZATION));
    }

    @Test
    void rechazaTokenVencido() {

        configurarToken(-1_000L);

        assertThrows(
                ApiException.class,
                () -> service.conectar(AUTHORIZATION));
    }

    @Test
    void permiteCincoConexionesDelMismoUsuario() {

        configurarToken(3_600_000L);

        for (int i = 0; i < 5; i++) {

            assertNotNull(
                    service.conectar(AUTHORIZATION));
        }
    }

    @Test
    void rechazaSextaConexionDelMismoUsuario() {

        configurarToken(3_600_000L);

        for (int i = 0; i < 5; i++) {
            service.conectar(AUTHORIZATION);
        }

        assertThrows(
                ApiException.class,
                () -> service.conectar(AUTHORIZATION));
    }

    @Test
    void limiteDeConexionesEsIndependientePorUsuario() {

        configurarToken(3_600_000L);

        for (int i = 0; i < 5; i++) {
            service.conectar(AUTHORIZATION);
        }

        UUID otroUsuario = UUID.randomUUID();

        when(usuarioActual.obtenerId())
                .thenReturn(otroUsuario);

        when(jwtService.isTokenValid(TOKEN, otroUsuario))
                .thenReturn(true);

        assertNotNull(
                service.conectar(AUTHORIZATION));
    }

    @Test
    void actualizarSinConexionesNoGeneraError() {

        assertDoesNotThrow(
                () -> service.actualizar(
                        new NotificacionActualizadaEvent(
                                usuarioId)));
    }

    @Test
    void actualizarConVariasConexionesNoGeneraError() {

        configurarToken(3_600_000L);

        service.conectar(AUTHORIZATION);
        service.conectar(AUTHORIZATION);

        assertDoesNotThrow(
                () -> service.actualizar(
                        new NotificacionActualizadaEvent(
                                usuarioId)));
    }

    @Test
    void actualizarUsuarioSinConexionNoGeneraError() {

        configurarToken(3_600_000L);

        service.conectar(AUTHORIZATION);

        UUID otroUsuario = UUID.randomUUID();

        assertDoesNotThrow(
                () -> service.actualizar(
                        new NotificacionActualizadaEvent(
                                otroUsuario)));
    }
}