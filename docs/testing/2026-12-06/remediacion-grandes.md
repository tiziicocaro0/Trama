# Cómo arreglar las vulnerabilidades (cambios grandes)

[← Volver al resumen](README.md) · Estado y etapas 1 y 2: [remediacion.md](remediacion.md)

## Etapa 3: cambios grandes

### Dependencias: actualizar Spring Boot

Resuelve la mayoría de las 13 críticas y 39 altas del backend de una vez (Tomcat, Spring Framework, Spring Security, Jackson).

1. **Rama propia.** Pasar primero a la última versión de la línea 3.x y después evaluar la 4.x, que tiene más cambios.
2. **Spring Cloud tiene que acompañar.** La versión de `spring-cloud-dependencies` (hoy 2022.0.5, que es la de Boot 3.0 y 3.1) tiene que ser la que corresponde a la nueva versión de Spring Boot, según la tabla de compatibilidad de Spring Cloud.
3. **Revisar avisos de compilación y tests:** `./mvnw -B clean test`.
4. **Repetir Trivy** sobre la imagen nueva y **repetir estas pruebas de carga**: cambian Hibernate y Tomcat, y con ellos el rendimiento.

La versión exacta conviene elegirla al momento de hacerlo, con la que tenga soporte vigente en [spring.io](https://spring.io/projects/spring-boot#support).

**Frontend:** reconstruir la imagen con una versión actual de `nginx:<versión>-alpine` y correr `npm audit fix`, que resuelve `follow-redirects`.

### Archivos por partes

El arreglo de fondo del problema de memoria: que `ArchivoService` nunca tenga el archivo entero en un solo arreglo de bytes.

```java
// Subir: del pedido al disco, cifrando de a pedazos
try (InputStream entrada = archivo.getInputStream();
     OutputStream salida = cryptoService.cifrarHacia(Files.newOutputStream(destino))) {
    entrada.transferTo(salida);
}
```

`cifrarHacia` escribiría primero el IV de 12 bytes y devolvería un `CipherOutputStream` con AES-GCM, **manteniendo el mismo formato que hoy** (`[IV][texto cifrado + tag]`), así los archivos que ya existen se siguen leyendo.

Para descargar hay un detalle: Java, al descifrar AES-GCM, retiene todo el contenido hasta verificar la etiqueta final. Igual se gana mucho, porque desaparece el buffer de memoria directa que causaba los `500`; para archivos de hasta 5 MB alcanza. Si en el futuro se permiten archivos grandes, conviene cifrar por bloques independientes.

**Verificar:** repetir `./limites.sh` con archivos y mirar con JFR que no aparezcan `OutOfMemoryError`.

### C4 · Título del aporte cifrado

1. Una migración nueva cambia `aporte.titulo` y `aporte_version.titulo` a un tipo binario (como `contenido`).
2. `@Convert(converter = CifradoConverter.class)` en los dos campos.
3. **Migrar los títulos que ya existen**: Flyway con SQL no puede cifrar con la clave de OpenBao, así que hace falta una migración en Java o una tarea única que lea, cifre y guarde.

No hay ninguna consulta que filtre o busque por título, así que no se rompe ninguna búsqueda. **Para decidir con el equipo:** es un cambio de esquema con migración de datos.

### C5 · Cerrar sesiones al cambiar la contraseña

> ⚠️ **A medias:** la columna `token_version` ya existe (paso 1, con otro nombre). Faltan: incrementarla al restablecer la contraseña, incluirla en el JWT al generarlo y compararla en `JwtAuthenticationFilter`.

1. Migración: columna `credenciales_cambiadas_en` en `usuario`, que se actualiza al restablecer la contraseña.
2. En `JwtAuthenticationFilter`, rechazar el token si su fecha de emisión (`iat`) es anterior a esa columna. El usuario ya se busca en cada pedido, así que no agrega consultas.

De paso, el filtro puede parsear el token **una sola vez** (hoy lo hace tres) y leer `subject` y `expiration` del mismo resultado.

### C9 · Mails en segundo plano

`@EnableAsync` y `@Async` en los métodos de `EmailService`, con un grupo de hilos chico propio. Hay que cuidar que el mail se mande **después del commit** (ya existe ese patrón en `AvisoPorEmailService`), y registrar los envíos fallidos sin el contenido del mail.

### D4 · Contenedores sin root

> ⚠️ **A medias:** el backend ya usa `USER`; falta el frontend.

En `backend/Dockerfile`, en la etapa final:

```dockerfile
RUN useradd --system --uid 10001 trama && chown -R trama /app
USER trama
```

Para el frontend, la variante `nginx-unprivileged` escucha en el 8080 sin root; hay que ajustar el puerto en el compose.

### C7 · Código de recuperación

Con el límite por IP (C2) el riesgo baja mucho. Si además se quiere reforzar: códigos de 8 dígitos y un máximo de intentos **por cuenta y por día**, no solo por código.

## Arreglos nuevos (diciembre)

### N1 · Antigüedad de las notificaciones de Mercado Pago

En `MercadoPagoFirmaService.validar`, después de leer `ts`, rechazar las notificaciones viejas:

```java
long antiguedadSegundos = Math.abs(Instant.now().getEpochSecond() - Long.parseLong(ts) / 1000);
if (antiguedadSegundos > 300) {   // 5 minutos
    throw firmaInvalida();
}
```

Verificar en la documentación de Mercado Pago si `ts` viene en segundos o milisegundos. Y confirmar que procesar dos veces el mismo pago no tenga efecto (guardar los `data.id` ya procesados).

### N2 · Exportaciones simultáneas

Limitar cuántas exportaciones a PDF corren a la vez, por ejemplo con un semáforo en `ExportacionService`:

```java
private final Semaphore exportaciones = new Semaphore(2);   // 2 a la vez en todo el servidor

if (!exportaciones.tryAcquire(10, TimeUnit.SECONDS)) {
    throw new ApiException("EXPORTACION_OCUPADA",
            "Hay otras exportaciones en curso. Probá de nuevo en un momento.", HttpStatus.TOO_MANY_REQUESTS);
}
try { /* generar el PDF */ } finally { exportaciones.release(); }
```

Para perfiles grandes, lo ideal es generarlas en segundo plano y avisar por la campana cuando estén listas.

### Reconstruir la imagen del frontend

Cambiar `FROM nginx:1.27-alpine` por la versión estable actual de `nginx:<versión>-alpine` en `frontend/Dockerfile` y reconstruir. Conviene hacerlo **todos los meses**, aunque el código no cambie: en noviembre la imagen tenía 63 vulnerabilidades críticas y altas, y en diciembre, sin tocar nada, 80.

## Cómo saber que quedó arreglado

| Hallazgo | Prueba que lo encontró | Resultado esperado después |
|---|---|---|
| D1 | `nc` desde otra máquina | Puerto cerrado |
| D2 | Login con la cuenta fija | `401` |
| C2 | `limites.sh … logins` | `429` desde una IP y el backend sigue respondiendo |
| Archivos | `limites.sh … edicion textos archivos` | Subidas `201` después del pico |
| *Deadlocks* | `limites.sh … edicion` | `409` en lugar de `500`, versiones intactas |
| C1 | 20 + 20 logins midiendo el tiempo | Medianas parecidas |
| C3 | Error forzado en un test | Aparece en el log, sin datos del niño |
| Dependencias | Trivy | Sin críticas aplicables |
| Rendimiento | `correr.sh` en 1 CPU · 2 GB | Techo igual o mejor que 162 pedidos/s |
