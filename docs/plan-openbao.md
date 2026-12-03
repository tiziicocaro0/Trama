# OpenBao: claves de cifrado en un KMS

> **Estado:** implementado en la rama `feature/0.3-openbao`. Cumple el criterio de la 0.3 *"Las claves de cifrado deben almacenarse y administrarse mediante un KMS"*.

## Por qué existe

TRAMA cifra los datos sensibles de los niños con dos claves:

| Clave | Para qué |
|---|---|
| `TRAMA_CRYPTO_KEY` | Los campos sensibles de la base y los archivos adjuntos (0.20 y 0.3) |
| `TRAMA_BACKUP_KEY` | Los backups de la base y los archivos (0.3) |

Antes vivían solo en el `.env`. Un KMS (*Key Management System*) las guarda cifradas, decide quién puede leerlas, registra cada acceso y permite rotarlas. Elegimos **OpenBao**: es la versión open source de Vault (Linux Foundation) y corre como un contenedor más del compose. AWS KMS, Google Cloud KMS y Azure Key Vault quedaron descartados porque no hay infraestructura en la nube; HashiCorp Vault, porque su licencia ya no es open source.

## Cómo está armado

Cada pieza en su contenedor, cada una con su volumen:

```
docker compose
├── trama-openbao   ── volumen trama-openbao-data  (las claves, cifradas por OpenBao)
│        ▲
│        │ token de solo lectura (OPENBAO_TOKEN)
├── trama-backend   (perfil prod: pide las claves a OpenBao al arrancar)
├── backup          (pide TRAMA_BACKUP_KEY a OpenBao en cada backup)
└── trama-mysql     ── volumen trama-mysql-data
```

| Archivo | Qué hace |
|---|---|
| `openbao/config.hcl` | Servidor real (no "modo dev"): almacenamiento `raft` en `/openbao/file` (el volumen), puerto 8200, sin interfaz web |
| `openbao/inicializar.sh` | Se corre **una sola vez** por entorno: crea la caja fuerte, carga las claves y crea el token del backend |
| `openbao/abrir.sh` | Se corre **cada vez que se reinicia** el contenedor: lo abre y renueva el token del backend |
| `openbao/nuevo-token.sh` | Solo si el token del backend venció: crea uno nuevo y lo reemplaza en el `.env` |
| `openbao/actualizar-secretos.sh` | Carga o actualiza `JWT_SECRET` y `SPRING_MAIL_PASSWORD` (P21). Nunca toca las claves de cifrado |
| `backup/clave.sh` | Lo usan `backup.sh` y `restaurar.sh` para pedir `TRAMA_BACKUP_KEY` a OpenBao |
| `docker-compose.yml` | Servicio `openbao` (imagen `openbao/openbao:2.7.2`, perfiles `app` y `backup`). El backend y el backup esperan a que esté abierto |
| `backend/pom.xml` | Dependencia `spring-cloud-starter-vault-config` (Spring Cloud 2022.0.5, compatible con Spring Boot 3.1) |
| `application.properties` | `spring.cloud.vault.enabled=false`: **apagado por defecto** |
| `application-prod.yml` | Encendido en `prod`: `spring.config.import: vault://secret/trama` |

## Qué hay dentro de OpenBao

| Qué | Dónde | Para qué |
|---|---|---|
| `TRAMA_CRYPTO_KEY` y `TRAMA_BACKUP_KEY` | `secret/trama` (almacén `kv-v2`) | Las mismas claves del `.env`, así lo ya cifrado sigue legible |
| `JWT_SECRET` y `SPRING_MAIL_PASSWORD` (P21) | `secret/trama` | La firma de las sesiones y la contraseña del correo. La del correo solo si está en el `.env` |
| Política `trama-lectura` | — | Permite **solo leer** `secret/trama`. Nada más: ni escribir, ni ver otras rutas, ni administrar |
| Token del backend | `OPENBAO_TOKEN` en el `.env` | Tiene la política `trama-lectura`. Dura 32 días y se renueva sin límite de veces |

## Cómo funciona

### El backend

- **En Docker (perfil `prod`):** al arrancar, antes que todo lo demás, Spring lee `secret/trama` de OpenBao y suma sus valores a la configuración. `CryptoService` sigue usando `@Value("${TRAMA_CRYPTO_KEY}")` y `JwtService` `@Value("${JWT_SECRET}")`, sin ningún cambio en el código Java; la contraseña del correo llega por `spring.mail.password: ${SPRING_MAIL_PASSWORD:}` en `application-prod.yml`. El contenedor **no** recibe ninguno de esos secretos en su entorno: si los recibiera, Spring los usaría antes que los de OpenBao y el KMS quedaría de adorno.
- **Si OpenBao está sellado o no responde**, el backend no arranca (`fail-fast`) y lo dice en el log: `Vault is sealed`. Docker lo reintenta solo, y arranca apenas se abre OpenBao.
- **Desde el IDE, con `./mvnw`, en los tests y en el CI** (perfiles `dev` y `test`), OpenBao está apagado y las claves salen del `.env`. Nadie necesita OpenBao para desarrollar.

### El backup

`clave.sh` pide `TRAMA_BACKUP_KEY` a la API de OpenBao con `curl` (la imagen de MySQL no trae el programa `bao`). Si OpenBao está sellado, el backup se frena antes de crear ningún archivo. Los backups hechos antes de OpenBao se siguen restaurando: la clave es la misma.

### El sellado

OpenBao guarda todo cifrado en su volumen y **arranca sellado**: tiene las claves, pero no las entrega hasta que alguien lo abre con la **clave de apertura**. Así funciona un KMS real. En el día a día:

| Momento | Qué hacer |
|---|---|
| Primera vez en un entorno | `docker compose --profile app up -d openbao` y después `sh openbao/inicializar.sh` |
| Después de reiniciar la Mac, Docker o el contenedor | `sh openbao/abrir.sh`. El backend arranca solo cuando OpenBao queda abierto |
| `abrir.sh` avisa que el token venció | `sh openbao/nuevo-token.sh` y después `docker compose --profile app up -d --force-recreate backend` |
| OpenBao de antes de P21, o cambió `JWT_SECRET` o `SPRING_MAIL_PASSWORD` en el `.env` | `sh openbao/actualizar-secretos.sh` y después `docker compose --profile app up -d --force-recreate backend` |

El healthcheck del compose marca OpenBao como saludable **solo cuando está abierto**. Tarda hasta unos 30 segundos en notar un sellado: por eso `clave.sh` también lo verifica.

### El token del backend

Es un token **periódico** de 32 días: cada renovación vuelve el contador a 32 días, sin límite de renovaciones (no tiene tope de vida total). Spring **no** lo renueva solo: lo renueva `abrir.sh` cada vez que abre OpenBao. Solo vence si pasan más de 32 días sin abrirlo, y para eso está `nuevo-token.sh`.

## Qué queda en el `.env`

| Variable | Qué es | Quién la usa |
|---|---|---|
| `TRAMA_CRYPTO_KEY` / `TRAMA_BACKUP_KEY` | Las claves de cifrado | El IDE, los tests, el CI, `inicializar.sh` |
| `JWT_SECRET` / `SPRING_MAIL_PASSWORD` | Firma de las sesiones y contraseña del correo | El IDE, la demo, `inicializar.sh`, `actualizar-secretos.sh` |
| `OPENBAO_UNSEAL_KEY` | Clave de apertura | `abrir.sh` |
| `OPENBAO_ROOT_TOKEN` | Token de administrador: puede hacer cualquier cosa en OpenBao | `nuevo-token.sh` |
| `OPENBAO_TOKEN` | Token de solo lectura del backend | El backend en Docker, el backup, `abrir.sh` |

## Reglas para el equipo

- ⚠️ **El `.env` es el archivo más delicado del proyecto:** tiene la llave de todo. Nunca se sube ni se comparte.
- ⚠️ **`docker compose down -v` borra el volumen de OpenBao.** Las claves siguen en el `.env`, así que se recupera volviendo a correr `inicializar.sh` (previo borrar las líneas `OPENBAO_*` del `.env`).
- **`TRAMA_CRYPTO_KEY` no se cambia nunca sola:** tiene que ser la misma en el `.env` y en OpenBao. Si difieren, el backend del IDE y el de Docker cifran con claves distintas y no pueden leer los datos del otro.
- **Las claves nunca pasan como argumento de un comando:** los scripts las mandan por la entrada estándar, así no quedan en el historial ni en la lista de procesos.

## Modo local vs. producción

| | Local | Producción (P21) |
|---|---|---|
| Conexión | HTTP (`config.hcl`) | **HTTPS** (`config-prod.hcl`), con una CA propia de TRAMA |
| Cómo se levanta | `docker compose --profile app up -d` | `docker compose -f docker-compose.yml -f docker-compose.prod.yml --profile app up -d` |
| Clave de apertura | En el `.env` (modo práctico) | **En ningún archivo del servidor**: la tiene una persona en un gestor de contraseñas y `abrir.sh` la pide |
| Token de administrador | En el `.env` | Fuera del servidor. `actualizar-secretos.sh` y `nuevo-token.sh` lo piden (o lo leen de `OPENBAO_ROOT_TOKEN` en el entorno) |
| Claves de apertura | Una (`-key-shares=1`) | Una. Repartirla entre varias personas (por ejemplo, 3 de 5) queda como mejora |

### Producción, paso a paso

Una sola vez, en el servidor:

1. En el `.env`: `OPENBAO_ADDR=https://127.0.0.1:8200`. Lo usan los scripts de `openbao/`.
2. Certificados: `sh openbao/generar-certificado.sh`. Crea en `openbao/tls/` (ignorada por git, carpeta solo para el dueño):
   - `ca.crt` y `ca.key`: la CA de TRAMA, 10 años. **`ca.key` se guarda fuera del servidor** y se borra de ahí; solo hace falta para renovar.
   - `openbao.crt` y `openbao.key`: el certificado de OpenBao, 2 años, para `openbao` (red de Docker), `localhost` y `127.0.0.1`.
   - `truststore.p12`: la CA en el formato de Java, para el backend.

   No hace falta una CA pública: OpenBao no se publica a internet (P5), solo lo usan los contenedores y los scripts del servidor.
3. `docker compose -f docker-compose.yml -f docker-compose.prod.yml --profile app up -d openbao`
4. `sh openbao/inicializar.sh --produccion`: muestra **una sola vez** la clave de apertura y el token de administrador, para guardarlos en el gestor de contraseñas. En el `.env` solo queda el token de solo lectura del backend.
5. `docker compose -f docker-compose.yml -f docker-compose.prod.yml --profile app up -d`

Cada vez que se reinicia el servidor o el contenedor: `sh openbao/abrir.sh` pide la clave de apertura sin mostrarla en pantalla.

Qué cambia `docker-compose.prod.yml`:

| Servicio | Cambio |
|---|---|
| `openbao` | Monta `config-prod.hcl` en lugar de `config.hcl`, y los certificados. `bao` (healthcheck) usa `https://` y la CA |
| `backend` | `OPENBAO_URI=https://openbao:8200` y el truststore para Spring Cloud Vault. Su contraseña es fija: el truststore solo tiene el certificado público de la CA |
| `backup` | `OPENBAO_URI=https://openbao:8200`, y `curl` verifica con la CA (`CURL_CA_BUNDLE`) |

Para renovar el certificado (vence a los 2 años): poner `ca.key` de vuelta en `openbao/tls/`, borrar `openbao.crt`, correr `generar-certificado.sh` y recrear `openbao` y `backend`.

## Cambios respecto de la propuesta original

| Propuesta | Implementación | Por qué |
|---|---|---|
| Almacenamiento `file` | `raft` | OpenBao 2 eliminó `file` |
| `spring.config.import: vault://` | `vault://secret/trama` | Con la ruta genérica Spring también pedía `secret/trama/prod`, y el token (con permiso mínimo) recibía 403 |
| Clave de apertura en un gestor de contraseñas | En el `.env` (modo práctico) | Decisión del equipo para entornos locales |
| Renovación del token por Spring | Por `abrir.sh` | Spring no renueva un token fijo |

## Cómo se probó

- El backend en Docker arranca **sin `TRAMA_CRYPTO_KEY` en su entorno**, cifra un aporte al guardarlo y lo descifra al leerlo. En MySQL el contenido queda ilegible.
- Con OpenBao sellado el backend no arranca y lo explica; al abrirlo, arranca solo.
- El token del backend lee `secret/trama`, pero no puede escribir ni ver otras rutas. `abrir.sh` lo renueva a 32 días; `nuevo-token.sh` crea uno nuevo y anula el anterior.
- El backup se cifra con la clave de OpenBao y se restaura con el contenido idéntico. Con OpenBao sellado no se hace y no deja archivos a medias.
- `./mvnw test`: pasan los 102 tests (OpenBao apagado fuera de `prod`).
- **P21, HTTPS (con el compose de producción, en una Mac):** OpenBao rechaza HTTP y a quien no confía en la CA. `abrir.sh` lo abre por HTTPS y, con un `.env` sin la clave de apertura, la pide y abre con la clave ingresada (sin clave, se niega y lo dice). El backend arranca contra `https://openbao:8200` con el truststore y el login funciona. El backup y `actualizar-secretos.sh` también funcionan por HTTPS. Volviendo al compose normal, todo sigue por HTTP como antes.
- **P21:** con `JWT_SECRET` cargado por `actualizar-secretos.sh`, el backend en Docker arranca sin `JWT_SECRET`, `SPRING_MAIL_PASSWORD` ni `TRAMA_CRYPTO_KEY` en su entorno. El login devuelve un token que el mismo backend acepta (200), y un token con otra firma recibe 401. Suite completa: 518 tests.

## Posibles mejoras

- Rotar `TRAMA_CRYPTO_KEY`: requiere volver a cifrar los datos existentes con la clave nueva. Es una historia propia.
