package com.trama.tpo.demo.entity.notificacion;

import java.util.UUID;

/**
 * 11.12: indica que las notificaciones de un usuario
 * cambiaron y deben actualizarse en la campana.
 */
public record NotificacionActualizadaEvent(
        UUID usuarioId
) {
}