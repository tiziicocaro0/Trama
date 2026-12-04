package com.trama.tpo.demo.entity.plan;

public enum EstadoPago {
    PENDIENTE, //El pago no fue aprobado
    APROBADO, //El pago fue confirmado
    RECHAZADO, //El pago no fue aceptado
    CANCELADO, //La operación fue cancelada
    REEMBOLSADO, //El dinero fue devuelto
    CONTRACARGO //El pago fue revertido mediante un contracargo
}