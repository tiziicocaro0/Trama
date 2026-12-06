# OpenBao - procedimiento de produccion

## 1. Antes de iniciar

- Usar exclusivamente la configuracion config.prod.hcl.

- Tener certificados TLS validos y su CA de confianza.

- Usar un volumen de datos exclusivo de produccion.

- No reutilizar claves ni tokens de desarrollo.

## 2. Inicializacion

En una instancia nueva, ejecutar:

```bash

bao operator init -key-shares=5 -key-threshold=3

```

Esta operacion se ejecuta una sola vez por almacenamiento nuevo.

No ejecutarla sobre una instancia existente.

## 3. Custodia de claves

- Entregar las cinco partes a custodios autorizados y separados.

- Guardar copias de recuperacion cifradas fuera del servidor.

- No guardar las partes en Git, archivos .env, scripts ni logs.

- No compartir las claves ni el root token por chat.

- Reemplazar cualquier credencial que haya sido expuesta.

## 4. Desbloqueo

El servidor comienza sellado.

Tres custodios deben proporcionar sus partes mediante un procedimiento seguro.

Ejecutar de forma interactiva:

```bash

bao operator unseal

```

Repetir con tres claves diferentes.

Verificar:

```bash

bao status

```

El resultado esperado es Initialized: true y Sealed: false.

No automatizar el desbloqueo almacenando las claves en el servidor.

## 5. Acceso de la aplicacion

El backend no debe utilizar el root token.

Habilitar el motor KV v2 en una instalacion nueva:

```bash

bao secrets enable -path=secret kv-v2

```

La politica trama-backend debe limitarse a:

```hcl

path "secret/data/trama" {

&#x20; capabilities = \["read"]

}

```

La clave TRAMA\_CRYPTO\_KEY debe contener 32 bytes codificados en Base64.

No reemplazar una clave de cifrado existente sin un procedimiento de migracion de los datos cifrados.

El token del backend se configura mediante PROD\_OPENBAO\_TOKEN.

## 6. Acceso del servicio de backups

La clave TRAMA\_BACKUP\_KEY se almacena en secret/backups.

La politica trama-backup debe limitarse a:

```hcl

path "secret/data/backups" {

&#x20; capabilities = \["read"]

}

```

El token del servicio se configura mediante PROD\_BACKUP\_TOKEN.

El token de backups no debe tener acceso a secret/data/trama ni permisos administrativos.

Los tokens deben administrarse de forma segura, renovarse antes de su vencimiento y revocarse cuando corresponda.

La renovacion manual del token periodico fue validada localmente. La renovacion automatica debe verificarse antes del despliegue publico.

## 7. Persistencia y recuperacion

OpenBao utiliza almacenamiento integrado Raft con un volumen persistente.

Generar un snapshot mediante una identidad administrativa autorizada:

```bash

bao operator raft snapshot save /tmp/trama-openbao.snap

```

Copiar el snapshot fuera del contenedor y almacenarlo en una ubicacion protegida.

Verificar la integridad de la copia mediante SHA-256.

Mantener los snapshots fuera de Git y conservar copias protegidas fuera del servidor.

La recuperacion debe probarse en una instancia aislada antes de utilizarse sobre produccion.

No eliminar volumenes ni reinicializar OpenBao para resolver un estado sellado.

## 8. Validaciones locales realizadas

- Inicializacion mediante cinco claves con umbral de tres.

- Desbloqueo mediante tres claves diferentes.

- Conexion HTTPS con TLS habilitado.

- Politica de lectura limitada para el backend.

- Politica independiente para backups.

- Denegacion de accesos no autorizados en las rutas verificadas.

- Renovacion manual del token periodico.

- Persistencia de secretos tras reiniciar OpenBao.

- Generacion y copia de snapshot Raft.

- Coincidencia SHA-256 del snapshot original y su copia.

## 9. Pendientes antes del despliegue publico

- Establecer custodia definitiva de las claves.

- Confirmar la rotacion de credenciales expuestas durante las pruebas.

- Completar la separacion de secretos, incluyendo versiones anteriores.

- Verificar renovacion automatica de tokens.

- Probar recuperacion del snapshot en aislamiento.

- Automatizar y proteger los respaldos de OpenBao.

- Verificar permisos y certificados en el servidor definitivo.
