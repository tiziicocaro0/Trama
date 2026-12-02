ALTER TABLE institucion
    ADD COLUMN desde DATE NULL,
    ADD COLUMN hasta DATE NULL;

ALTER TABLE institucion
    ADD CONSTRAINT ck_institucion_vigencia
    CHECK (
        (desde IS NULL AND hasta IS NULL)
        OR
        (
            desde IS NOT NULL
            AND hasta IS NOT NULL
            AND hasta >= desde
        )
    );