#!/bin/sh
# Abre (unseal) OpenBao después de cada reinicio del contenedor y renueva el
# token del backend por 32 días más (0.3).
# En local usa OPENBAO_UNSEAL_KEY del .env (modo práctico). En producción la clave de apertura
# no está en ningún archivo del servidor: si falta en el .env, la pide y no se muestra (P21).
#
#   sh openbao/abrir.sh
set -eu

cd "$(dirname "$0")/.."      # raíz del repo, donde está el .env

leer() { grep "^$1=" .env | head -1 | cut -d= -f2- | tr -d '\r'; }

# P21: http en local; en producción, OPENBAO_ADDR=https://127.0.0.1:8200 (en el .env o el entorno)
# y curl verifica el certificado con la CA de TRAMA.
DIRECCION=${OPENBAO_ADDR:-$(leer OPENBAO_ADDR)}
DIRECCION=${DIRECCION:-http://127.0.0.1:8200}
case "$DIRECCION" in https://*) export CURL_CA_BUNDLE="$(pwd)/openbao/tls/ca.crt" ;; esac
API=$DIRECCION/v1

CLAVE=$(leer OPENBAO_UNSEAL_KEY)
TOKEN=$(leer OPENBAO_TOKEN)
[ -n "$TOKEN" ] \
    || { echo "Falta OPENBAO_TOKEN en el .env. ¿Corriste openbao/inicializar.sh?" >&2; exit 1; }

ESTADO=$(curl -sf "$API/sys/seal-status") \
    || { echo "OpenBao no responde. Levantalo con: docker compose --profile app up -d openbao" >&2; exit 1; }

case "$ESTADO" in
    *'"initialized":false'*)
        echo "OpenBao no está inicializado. Corré: sh openbao/inicializar.sh" >&2; exit 1 ;;
    *'"sealed":true'*)
        if [ -z "$CLAVE" ]; then
            # Producción: la persona la pega desde su gestor de contraseñas, sin eco en pantalla
            if [ -t 0 ]; then
                printf 'Clave de apertura de OpenBao: ' >&2
                stty -echo; read -r CLAVE || true; stty echo; echo >&2
            else
                read -r CLAVE || true
            fi
            [ -n "$CLAVE" ] || { echo "No se ingresó la clave de apertura." >&2; exit 1; }
        fi
        # Por la entrada estándar: la clave no queda en ningún argumento ni historial.
        printf '{"key":"%s"}' "$CLAVE" \
            | curl -sf -X PUT --data @- "$API/sys/unseal" > /dev/null \
            || { echo "No se pudo abrir OpenBao: la clave de apertura no coincide." >&2; exit 1; }
        echo "OpenBao abierto." ;;
    *)
        echo "OpenBao ya estaba abierto." ;;
esac

# El token del backend vence si pasan 32 días sin renovarlo: cada apertura lo renueva.
# Se renueva a sí mismo, sin el token de administrador. Va por la entrada estándar.
printf 'X-Vault-Token: %s\n' "$TOKEN" \
    | curl -sf -X POST -H @- "$API/auth/token/renew-self" > /dev/null \
    || { echo "El token del backend venció o no es válido. Corré: sh openbao/nuevo-token.sh" >&2; exit 1; }

echo "Token del backend renovado por 32 días."
