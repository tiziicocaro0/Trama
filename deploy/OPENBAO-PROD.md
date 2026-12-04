# OpenBao - procedimiento de produccion

## Antes de iniciar

- Usar exclusivamente la configuracion config.prod.hcl.
- Tener certificados TLS validos y su CA de confianza.
- Usar un volumen de datos exclusivo de produccion.
- Nunca reutilizar las claves ni los tokens del entorno de desarrollo.

## Inicializacion

En una instancia nueva, inicializar OpenBao con:
  bao operator init -key-shares=5 -key-threshold=3

Esta operacion se ejecuta UNA SOLA VEZ por almacenamiento nuevo.
No ejecutarla sobre una instancia existente.

## Custodia de claves

- Entregar las 5 partes a custodios autorizados y separados.
- Guardar copias de recuperacion cifradas y fuera del servidor.
- No guardar las partes en Git, .env, scripts ni logs.
- No compartir las claves ni el root token por chat.

## Desbloqueo

- El servidor comienza sellado.
- Tres custodios deben proporcionar sus partes por un canal seguro.
- Utilizar bao operator unseal de forma interactiva.
- No automatizar el desbloqueo guardando las claves en el servidor.

## Acceso de la aplicacion

- El backend NO debe utilizar el root token.
- Crear una politica de minimo privilegio para sus secretos.
- Utilizar un token de aplicacion administrado y renovable.
- Restringir y auditar los accesos administrativos.

## Pendiente de validacion

- Inicializacion y desbloqueo con TLS.
- Permisos del token de aplicacion.
- Reinicio, persistencia, recuperacion y backups.
- Pruebas en Docker y servidor antes de utilizar datos reales.
