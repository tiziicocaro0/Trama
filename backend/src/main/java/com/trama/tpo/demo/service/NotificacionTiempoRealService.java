
package com.trama.tpo.demo.service;

import com.trama.tpo.demo.config.JwtService;
import com.trama.tpo.demo.entity.notificacion.NotificacionActualizadaEvent;
import com.trama.tpo.demo.exceptions.ApiException;

import io.jsonwebtoken.Claims;
import io.jsonwebtoken.JwtException;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * 11.12: conexiones SSE para actualizar la campana
 * de notificaciones en tiempo real.
 */
@Service
public class NotificacionTiempoRealService {

    private static final Logger log =
            LoggerFactory.getLogger(
                    NotificacionTiempoRealService.class
            );

    private static final long TIMEOUT_MS = 60_000L;
    private static final int MAX_CONEXIONES_POR_USUARIO = 5;

    private final UsuarioActual usuarioActual;
    private final JwtService jwtService;

    private final ConcurrentHashMap<UUID, Set<SseEmitter>>
            conexiones = new ConcurrentHashMap<>();

    public NotificacionTiempoRealService(
            UsuarioActual usuarioActual,
            JwtService jwtService) {

        this.usuarioActual = usuarioActual;
        this.jwtService = jwtService;
    }

    public SseEmitter conectar(String authorization) {

        UUID usuarioId = usuarioActual.obtenerId();

        long duracion = calcularDuracion(
                authorization, usuarioId);

        SseEmitter emitter = new SseEmitter(duracion);

        emitter.onCompletion(
                () -> eliminarConexion(usuarioId, emitter));

        emitter.onTimeout(() -> {
            eliminarConexion(usuarioId, emitter);
            emitter.complete();
        });

        emitter.onError(
                error -> eliminarConexion(usuarioId, emitter));

        conexiones.compute(usuarioId, (id, actuales) -> {

            Set<SseEmitter> resultado = actuales == null
                    ? ConcurrentHashMap.newKeySet()
                    : actuales;

            if (resultado.size() >= MAX_CONEXIONES_POR_USUARIO) {

                throw new ApiException(
                        "LIMITE_CONEXIONES_SSE",
                        "Alcanzaste el limite de conexiones simultaneas",
                        HttpStatus.TOO_MANY_REQUESTS);
            }

            resultado.add(emitter);

            return resultado;
        });

        enviar(usuarioId, emitter, "conectado");

        return emitter;
    }

    private long calcularDuracion(
            String authorization,
            UUID usuarioId) {

        if (authorization == null
                || !authorization.startsWith("Bearer ")) {

            throw tokenInvalido();
        }

        String token = authorization.substring(7);

        try {

            if (!jwtService.isTokenValid(token, usuarioId)) {
                throw tokenInvalido();
            }

            long vencimiento = jwtService.extractClaim(
                    token,
                    Claims::getExpiration
            ).getTime();

            long restante =
                    vencimiento - System.currentTimeMillis();

            if (restante <= 0) {
                throw tokenInvalido();
            }

            return Math.min(TIMEOUT_MS, restante);

        } catch (JwtException | IllegalArgumentException error) {

            throw tokenInvalido();
        }
    }

    @TransactionalEventListener(
            phase = TransactionPhase.AFTER_COMMIT
    )
    public void actualizar(
            NotificacionActualizadaEvent evento) {

        UUID usuarioId = evento.usuarioId();

        Set<SseEmitter> emitters = conexiones.get(usuarioId);

        if (emitters == null) {
            return;
        }

        for (SseEmitter emitter : emitters) {
            enviar(usuarioId, emitter, "actualizacion");
        }
    }

    private void enviar(
            UUID usuarioId,
            SseEmitter emitter,
            String evento) {

        try {

            emitter.send(
                    SseEmitter.event()
                            .name(evento)
                            .data("actualizar")
            );

        } catch (IOException error) {

            eliminarConexion(usuarioId, emitter);

            // El contenedor Servlet gestiona el error de E/S
            // y la finalizacion de la solicitud asincrona.
            // No se debe invocar completeWithError nuevamente.
            log.debug(
                    "Conexion SSE interrumpida durante el envio"
            );

        } catch (IllegalStateException error) {

            eliminarConexion(usuarioId, emitter);

            log.warn(
                    "No se pudo enviar un evento SSE: {}",
                    error.getClass().getSimpleName()
            );

            emitter.completeWithError(error);
        }
    }

    private void eliminarConexion(
            UUID usuarioId,
            SseEmitter emitter) {

        conexiones.computeIfPresent(
                usuarioId,
                (id, actuales) -> {

                    actuales.remove(emitter);

                    return actuales.isEmpty()
                            ? null
                            : actuales;
                }
        );
    }

    private ApiException tokenInvalido() {

        return new ApiException(
                "NO_AUTENTICADO",
                "Debes iniciar sesion",
                HttpStatus.UNAUTHORIZED);
    }
}