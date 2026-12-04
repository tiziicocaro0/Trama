package com.trama.tpo.demo.controllers;

import com.trama.tpo.demo.entity.dto.NotificacionResponse;
import com.trama.tpo.demo.entity.dto.PreferenciaNotificacionDto;
import com.trama.tpo.demo.entity.notificacion.Notificacion;
import com.trama.tpo.demo.service.NotificacionService;
import com.trama.tpo.demo.service.NotificacionTiempoRealService;
import com.trama.tpo.demo.service.PreferenciaNotificacionService;

import jakarta.servlet.http.HttpServletRequest;

import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/notificaciones")
public class NotificacionController {

    // 11.12: identifica una conexion SSE previamente autenticada.
    public static final String SSE_AUTENTICADO =
            NotificacionController.class.getName()
                    + ".SSE_AUTENTICADO";

    private final NotificacionService notificacionService;
    private final PreferenciaNotificacionService preferenciaService;
    private final NotificacionTiempoRealService tiempoRealService;

    public NotificacionController(
            NotificacionService notificacionService,
            PreferenciaNotificacionService preferenciaService,
            NotificacionTiempoRealService tiempoRealService) {

        this.notificacionService = notificacionService;
        this.preferenciaService = preferenciaService;
        this.tiempoRealService = tiempoRealService;
    }

    // 11.12: conexion SSE para actualizar la campana en tiempo real.
    @GetMapping(
            value = "/stream",
            produces = MediaType.TEXT_EVENT_STREAM_VALUE
    )
    public ResponseEntity<SseEmitter> conectarTiempoReal(
            @RequestHeader(
                    value = "Authorization",
                    required = false
            ) String authorization,
            HttpServletRequest request) {

        SseEmitter emitter =
                tiempoRealService.conectar(authorization);

        // Identificar la solicitud despues de validar el JWT
        // y establecer correctamente la conexion SSE.
        request.setAttribute(
                SSE_AUTENTICADO,
                Boolean.TRUE
        );

        return ResponseEntity.ok()
                .header("Cache-Control", "no-cache, no-store")
                .header("X-Accel-Buffering", "no")
                .contentType(MediaType.TEXT_EVENT_STREAM)
                .body(emitter);
    }

    // 6.1 GET: que tipos de aviso llegan tambien por mail.
    @GetMapping("/preferencias")
    public List<PreferenciaNotificacionDto> listarPreferencias() {

        return preferenciaService.listar();
    }

    // 6.1 PUT: cambia uno o varios interruptores y devuelve todos.
    @PutMapping("/preferencias")
    public List<PreferenciaNotificacionDto> guardarPreferencias(
            @RequestBody List<PreferenciaNotificacionDto> preferencias) {

        return preferenciaService.guardar(preferencias);
    }

    // GET: ultimas 10 notificaciones del usuario autenticado.
    @GetMapping
    public List<NotificacionResponse> listar() {

        return notificacionService.listar()
                .stream()
                .map(this::convertir)
                .toList();
    }

    // GET: cantidad de notificaciones sin leer.
    @GetMapping("/no-leidas/count")
    public long contarNoLeidas() {

        return notificacionService.contarNoLeidas();
    }

    // PUT: marcar una notificacion como leida.
    @PutMapping("/{id}/leida")
    public ResponseEntity<Void> marcarComoLeida(
            @PathVariable UUID id) {

        notificacionService.marcarComoLeida(id);

        return ResponseEntity.noContent().build();
    }

    // PUT: marcar todas las notificaciones como leidas.
    @PutMapping("/leer-todas")
    public ResponseEntity<Void> marcarTodasComoLeidas() {

        notificacionService.marcarTodasComoLeidas();

        return ResponseEntity.noContent().build();
    }

    // Convertir la entidad a DTO.
    private NotificacionResponse convertir(
            Notificacion notificacion) {

        return new NotificacionResponse(
                notificacion.getId(),
                notificacion.getProyecto() == null
                        ? null
                        : notificacion.getProyecto().getId(),
                notificacion.getTipo(),
                notificacion.getTexto(),
                notificacion.getLink(),
                notificacion.getLeida(),
                notificacion.getFecha()
        );
    }
}