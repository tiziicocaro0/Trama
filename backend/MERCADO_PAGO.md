# Historia 11.1 — Integración con Mercado Pago

## 1. Implementación

El backend integra Mercado Pago mediante Checkout Pro para gestionar los pagos de suscripciones profesionales e institucionales.

La activación o renovación se realiza únicamente después de verificar un pago aprobado mediante el webhook.

## 2. Endpoints

### POST /api/pagos/preferencia

Requiere autenticación JWT.

**Suscripción profesional mensual:**

```json
{
  "periodo": "MENSUAL"
}
```

**Suscripción profesional semestral:**

```json
{
  "periodo": "SEMESTRAL"
}
```

**Suscripción institucional:**

```json
{
  "paqueteId": "UUID_DEL_PAQUETE",
  "nombreInstitucion": "Escuela de prueba"
}
```

Respuesta HTTP 201:

```json
{
  "pagoId": "UUID_DEL_PAGO",
  "preferenciaId": "ID_MERCADO_PAGO",
  "initPoint": "URL_CHECKOUT",
  "sandboxInitPoint": "URL_CHECKOUT_PRUEBA",
  "importe": 4500,
  "moneda": "ARS"
}
```

El frontend debe utilizar la URL de checkout correspondiente al entorno de prueba. Los importes se determinan en el backend.

### GET /api/pagos/{pagoId}

Requiere autenticación JWT. Solamente el propietario puede consultar su pago.

Ejemplo de respuesta:

```json
{
  "pagoId": "UUID_DEL_PAGO",
  "estado": "APROBADO",
  "importe": 4500,
  "moneda": "ARS",
  "aplicado": true,
  "creadoEn": "2026-12-02T18:00:00",
  "aprobadoEn": "2026-12-02T18:01:00"
}
```

Estados posibles:

- PENDIENTE
- APROBADO
- RECHAZADO
- CANCELADO
- REEMBOLSADO
- CONTRACARGO

La pantalla de confirmación debe consultar el estado del pago. La redirección desde Mercado Pago no garantiza por sí sola que el pago haya sido aprobado.

### POST /api/pagos/webhook

Endpoint destinado a las notificaciones de Mercado Pago.

No requiere JWT, pero valida la firma HMAC-SHA256 mediante los encabezados `x-signature` y `x-request-id` y el parámetro `data.id`.

El backend consulta directamente la API de Mercado Pago y verifica el identificador, importe, moneda y referencia de la orden.

Un pago aprobado activa o renueva la suscripción una sola vez.

## 3. Variables de entorno

Configurar en el archivo `.env` local:

```dotenv
MERCADO_PAGO_ACCESS_TOKEN=
MERCADO_PAGO_WEBHOOK_SECRET=
MERCADO_PAGO_API_URL=https://api.mercadopago.com
MERCADO_PAGO_NOTIFICATION_URL=
MERCADO_PAGO_SUCCESS_URL=
MERCADO_PAGO_FAILURE_URL=
MERCADO_PAGO_PENDING_URL=
```

Utilizar exclusivamente credenciales y cuentas de prueba durante la demostración.

La URL de notificación debe ser accesible públicamente mediante HTTPS y apuntar a `/api/pagos/webhook`.

No subir credenciales ni archivos `.env` al repositorio.

## 4. Endpoints anteriores

Los endpoints de contratación simulada ya no activan suscripciones directamente.

- POST /api/suscripcion
- POST /api/institucion

El frontend debe utilizar el nuevo endpoint de creación de preferencias.

## 5. Persistencia

Se incorporaron dos tablas mediante Flyway:

- `pago`: órdenes de pago.
- `intento_pago`: intentos registrados por Mercado Pago.

También se incorporaron fechas de vigencia para las instituciones.

## 6. Seguridad

- Autenticación JWT.
- Validación HMAC-SHA256.
- Validación de importe, moneda y referencia.
- Control de propiedad de los pagos.
- Bloqueo pesimista.
- Idempotencia en la activación.
- Credenciales mediante variables de entorno.
- No se almacenan datos de tarjetas.

## 7. Pruebas

Suite completa del backend: 594 tests aprobados, sin fallos ni errores.

Se incluyen pruebas unitarias, de controladores y de integración interna del webhook con MySQL y respuestas simuladas de Mercado Pago.

## 8. Pendientes de integración

- Configuración de la aplicación Checkout Pro y credenciales de prueba.
- Integración con el frontend.
- Validación de pagos aprobados y rechazados contra Mercado Pago.
- Confirmación de las reglas comerciales de reembolsos, contracargos y cambios de paquete durante pagos pendientes.

La integración externa todavía no fue validada. No habilitar cobros reales.