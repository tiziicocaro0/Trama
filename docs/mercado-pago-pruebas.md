# Pruebas de Mercado Pago en TRAMA (Historia 11.1)

Esta guía documenta cómo configurar las **cuentas de prueba**, usar las **tarjetas de prueba oficiales** de Mercado Pago Checkout Pro y validar el flujo completo (pago aprobado, rechazado y pendiente) en desarrollo o demo sin realizar cobros reales.

> **Importante:** Usar exclusivamente credenciales y cuentas de prueba (`TEST-...`). Nunca commitear el archivo `.env` ni tokens en el código.

---

## 1. Crear cuentas de prueba (vendedor y comprador)

1. Ingresar al [Panel de desarrolladores de Mercado Pago](https://www.mercadopago.com.ar/developers/panel/app).
2. Crear una aplicación (o abrir la de TRAMA) eligiendo **Pagos online → Checkout Pro**.
3. En la sección **Cuentas de prueba**, crear dos cuentas en **Argentina**:
   - **Vendedor de prueba** (por ejemplo, `TRAMA Vendedor Test`): será quien recibe el pago.
   - **Comprador de prueba** (por ejemplo, `TRAMA Comprador Test`): será quien paga desde el checkout.
4. Iniciar sesión en Mercado Pago (en una ventana de incógnito) con el **vendedor de prueba**, abrir su aplicación en el panel de desarrolladores y copiar sus **Credenciales de prueba**:
   - `Access Token` (`TEST-...`) → va en `MERCADO_PAGO_ACCESS_TOKEN`.
5. En el panel del vendedor, ir a **Webhooks → Configurar notificaciones**:
   - URL de prueba: `https://<tu-url-ngrok>/api/pagos/webhook`
   - Evento: **Pagos** (`payment`).
   - Copiar la **clave secreta** generada → va en `MERCADO_PAGO_WEBHOOK_SECRET`.

---

## 2. Configurar el archivo `.env` local

En la raíz del repositorio (tomando como base `.env.example`):

```dotenv
MERCADO_PAGO_ACCESS_TOKEN=TEST-tu-access-token-del-vendedor-de-prueba
MERCADO_PAGO_WEBHOOK_SECRET=tu-clave-secreta-de-webhook
MERCADO_PAGO_API_URL=https://api.mercadopago.com
MERCADO_PAGO_NOTIFICATION_URL=https://<tu-url-ngrok>/api/pagos/webhook
MERCADO_PAGO_SUCCESS_URL=http://localhost:5173/pagos/aprobado
MERCADO_PAGO_FAILURE_URL=http://localhost:5173/pagos/rechazado
MERCADO_PAGO_PENDING_URL=http://localhost:5173/pagos/pendiente
```

Si la demostración se realiza con el perfil `demo` de Docker / ngrok, reemplazar `http://localhost:5173` por la URL pública HTTPS de ngrok en las tres URLs de retorno.

> **Nota sobre Checkout Pro:** En entorno de prueba, el frontend redirige automáticamente a `sandboxInitPoint` (con fallback a `initPoint`). Al volver de Mercado Pago, la pantalla consulta `GET /api/pagos/{pagoId}` para verificar el estado real procesado por el webhook antes de confirmar la activación.

---

## 3. Tarjetas de prueba oficiales de Mercado Pago (Argentina)

Estas son las tarjetas públicas provistas por la documentación oficial de Mercado Pago para pruebas en Checkout Pro. **No corresponden a personas ni cuentas reales.**

| Medio de pago | Número de tarjeta | Código de seguridad | Vencimiento |
|---|---|---|---|
| Visa Crédito | `4509 9535 6623 3704` | `123` | Cualquier fecha futura (ej. `11/2030`) |
| Mastercard Crédito | `5031 7557 3453 0604` | `123` | Cualquier fecha futura (ej. `11/2030`) |
| American Express | `3711 8030 5040 442` | `1234` | Cualquier fecha futura (ej. `11/2030`) |
| Visa Débito | `4517 6601 0900 1004` | `123` | Cualquier fecha futura (ej. `11/2030`) |

Documento de prueba: **DNI `12345678`**.

### Cómo forzar cada resultado con el nombre del titular

En Checkout Pro, el **nombre y apellido del titular** de la tarjeta define el estado que devuelve Mercado Pago:

| Resultado a probar | Nombre del titular | Qué debe pasar en TRAMA |
|---|---|---|
| **Pago aprobado** | `APRO` | Redirige a `/pagos/aprobado`, el webhook activa o renueva la suscripción/paquete y la pantalla muestra **«¡Pago aprobado!»** con el resumen. |
| **Pago pendiente** | `CONT` | Redirige a `/pagos/pendiente` y la pantalla muestra **«Pago pendiente de confirmación»** con botón para actualizar el estado. |
| **Rechazado (error general)** | `OTHE` | Redirige a `/pagos/rechazado` y muestra **«Pago rechazado»** sin activar el plan, con botón **«Intentar nuevamente»**. |
| **Rechazado (fondos insuficientes)** | `FUND` | Redirige a `/pagos/rechazado` y mantiene el plan sin cambios. |
| **Rechazado (código de seguridad)** | `SECU` | Redirige a `/pagos/rechazado` y mantiene el plan sin cambios. |
| **Rechazado (tarjeta vencida)** | `EXPI` | Redirige a `/pagos/rechazado` y mantiene el plan sin cambios. |
| **Rechazado (error de formulario)** | `FORM` | Redirige a `/pagos/rechazado` y mantiene el plan sin cambios. |
| **Rechazado (requiere autorización)** | `CALL` | Redirige a `/pagos/rechazado` y mantiene el plan sin cambios. |

---

## 4. Recorrido de verificación end-to-end

1. **Suscripción profesional (`/cuenta/plan`):**
   - Ingresar con una cuenta profesional.
   - Elegir **Suscripción mensual** (o semestral), tocar **Pagar cuota** y luego **Pagar con Mercado Pago**.
   - Iniciar sesión en Checkout Pro con el **comprador de prueba** (nunca con el vendedor de prueba).
   - Pagar con tarjeta de prueba + titular `APRO` → verificar pantalla **¡Pago aprobado!** y vigencia actualizada en `/cuenta/plan`.
   - Repetir con titular `OTHE` → verificar pantalla **Pago rechazado** y opción **Intentar nuevamente**.
   - Con plan activo, probar **Renovar cuota** para pagar el mes siguiente.
2. **Paquete institucional (`/institucion`):**
   - Ingresar el nombre de la institución, tocar **Contratar Inicial** (o Intermedio / Red) y **Pagar con Mercado Pago**.
   - Completar con `APRO` → verificar activación y vigencia en `/institucion`.
   - Con el paquete activo, probar **Renovar cuota** para extender la vigencia un mes más.
