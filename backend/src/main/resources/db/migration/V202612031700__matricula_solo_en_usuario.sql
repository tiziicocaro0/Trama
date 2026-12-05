-- P24: la matrícula es de la persona, no de cada niño. Quedaba repetida en membresia.matricula
-- (del modelo original, ningún service la escribe) y en usuario.matricula (la de Mi perfil).
-- La red mostraba primero la de la membresía, así que un cambio en Mi perfil no se veía.
--
-- 1. Se copia a la cuenta solo si la cuenta no tiene una y es profesional (ck_usuario_matricula).
--    Si la persona tiene matrículas distintas en varios niños, queda la de la membresía más nueva.
--    Si la cuenta ya tiene una, gana la de la cuenta: es la que la persona cargó en Mi perfil.
UPDATE usuario u
JOIN (
    SELECT usuario_id, matricula
    FROM (
        SELECT usuario_id,
               TRIM(matricula) AS matricula,
               ROW_NUMBER() OVER (PARTITION BY usuario_id ORDER BY fecha_alta DESC, id) AS orden
        FROM membresia
        WHERE matricula IS NOT NULL AND TRIM(matricula) <> ''
    ) por_persona
    WHERE orden = 1
) m ON m.usuario_id = u.id
SET u.matricula = m.matricula
WHERE u.matricula IS NULL
  AND u.tipo_cuenta = 'PROFESIONAL';

-- 2. Una sola fuente: la columna de la membresía se elimina.
ALTER TABLE membresia DROP COLUMN matricula;
