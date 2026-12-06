CREATE TABLE pago (
    id BINARY(16) NOT NULL,
    usuario_id BINARY(16) NULL,
    paquete_id BINARY(16) NULL,
    periodo VARCHAR(10) NULL,
    nombre_institucion VARCHAR(120) NULL,
    importe DECIMAL(10,2) NOT NULL,
    moneda VARCHAR(3) NOT NULL DEFAULT 'ARS',
    estado VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE',
    preferencia_id VARCHAR(150) NULL,
    creado_en DATETIME(6) NOT NULL,
    aprobado_en DATETIME(6) NULL,
    aplicado_en DATETIME(6) NULL,

    CONSTRAINT pk_pago PRIMARY KEY (id),

    CONSTRAINT fk_pago_usuario
        FOREIGN KEY (usuario_id)
        REFERENCES usuario (id)
        ON DELETE SET NULL,

    CONSTRAINT fk_pago_paquete
        FOREIGN KEY (paquete_id)
        REFERENCES paquete (id),

    CONSTRAINT uq_pago_preferencia
        UNIQUE (preferencia_id),

    CONSTRAINT ck_pago_importe
        CHECK (importe > 0),

    CONSTRAINT ck_pago_estado
        CHECK (estado IN (
            'PENDIENTE',
            'APROBADO',
            'RECHAZADO',
            'CANCELADO',
            'REEMBOLSADO',
            'CONTRACARGO'
        )),

    CONSTRAINT ck_pago_periodo
        CHECK (periodo IN ('MENSUAL', 'SEMESTRAL')),

    CONSTRAINT ck_pago_destino CHECK (
        (
            periodo IS NOT NULL
            AND paquete_id IS NULL
            AND nombre_institucion IS NULL
        )
        OR
        (
            periodo IS NULL
            AND paquete_id IS NOT NULL
            AND nombre_institucion IS NOT NULL
        )
    ),

    INDEX ix_pago_usuario (usuario_id),
    INDEX ix_pago_estado (estado)

) ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_0900_ai_ci;


CREATE TABLE intento_pago (
    id BINARY(16) NOT NULL,
    pago_id BINARY(16) NOT NULL,
    pago_mercado_pago_id VARCHAR(100) NOT NULL,
    estado VARCHAR(20) NOT NULL,
    importe DECIMAL(10,2) NOT NULL,
    moneda VARCHAR(3) NOT NULL,
    creado_en DATETIME(6) NOT NULL,
    actualizado_en DATETIME(6) NOT NULL,

    CONSTRAINT pk_intento_pago PRIMARY KEY (id),

    CONSTRAINT fk_intento_pago
        FOREIGN KEY (pago_id)
        REFERENCES pago (id),

    CONSTRAINT uq_intento_pago_mercado_pago
        UNIQUE (pago_mercado_pago_id),

    CONSTRAINT ck_intento_pago_importe
        CHECK (importe > 0),

    CONSTRAINT ck_intento_pago_estado
        CHECK (estado IN (
            'PENDIENTE',
            'APROBADO',
            'RECHAZADO',
            'CANCELADO',
            'REEMBOLSADO',
            'CONTRACARGO'
        )),

    INDEX ix_intento_pago_pago (pago_id)

) ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_0900_ai_ci;