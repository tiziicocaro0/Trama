-- P20: bloqueo optimista del aporte. Sube en cada cambio; los aportes que ya existen arrancan en 0.
ALTER TABLE aporte ADD COLUMN version BIGINT NOT NULL DEFAULT 0;
