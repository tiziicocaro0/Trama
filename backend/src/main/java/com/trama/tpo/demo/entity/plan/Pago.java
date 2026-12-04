package com.trama.tpo.demo.entity.plan;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "pago")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Pago {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    @JdbcTypeCode(SqlTypes.BINARY)
    @Column(name = "id", columnDefinition = "BINARY(16)")
    private UUID id;

    @JdbcTypeCode(SqlTypes.BINARY)
    @Column(name = "usuario_id", columnDefinition = "BINARY(16)")
    private UUID usuarioId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "paquete_id")
    private Paquete paquete;

    @Enumerated(EnumType.STRING)
    @Column(name = "periodo", length = 10)
    private PeriodoSuscripcion periodo;

    @Column(name = "nombre_institucion", length = 120)
    private String nombreInstitucion;

    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal importe;

    @Builder.Default
    @Column(nullable = false, length = 3)
    private String moneda = "ARS";

    @Builder.Default
    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private EstadoPago estado = EstadoPago.PENDIENTE;

    @Column(name = "preferencia_id", length = 150)
    private String preferenciaId;

    @Builder.Default
    @Column(name = "creado_en", nullable = false)
    private LocalDateTime creadoEn = LocalDateTime.now();

    @Column(name = "aprobado_en")
    private LocalDateTime aprobadoEn;

    @Column(name = "aplicado_en")
    private LocalDateTime aplicadoEn;

    public boolean esInstitucional() {
        return paquete != null;
    }

    public boolean estaAprobado() {
        return estado == EstadoPago.APROBADO;
    }

    public boolean estaAplicado() {
        return aplicadoEn != null;
    }
}