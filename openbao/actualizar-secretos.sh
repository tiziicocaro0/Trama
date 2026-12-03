#!/bin/sh
# Carga o actualiza en OpenBao los secretos del backend que no son claves de cifrado (P21):
# JWT_SECRET y, si está en el .env, SPRING_MAIL_PASSWORD. El backend en Docker (perfil prod)
# los lee de secret/trama, no de su entorno.
#
#   sh openbao/actualizar-secretos.sh
#
# Se corre una vez en los entornos que ya tenían OpenBao, y cada vez que cambie uno de esos
# secretos en el .env. Después: docker compose --profile app up -d --force-recreate backend
#
# Nunca toca TRAMA_CRYPTO_KEY ni TRAMA_BACKUP_KEY: si cambiaran, los datos y los backups ya
# cifrados quedarían ilegibles.
set -eu

cd "$(dirname "$0")/.."      # raíz del repo, donde está el .env

leer() { grep "^$1=" .env | head -1 | cut -d= -f2- | tr -d '\r'; }
# Para armar el JSON: escapa la barra invertida y las comillas
json() { printf '%s' "$1" | sed 's/\\/\\\\/g; s/"/\\"/g'; }

# P21: http en local; en producción, OPENBAO_ADDR=https://127.0.0.1:8200 (en el .env o el entorno)
# y curl verifica el certificado con la CA de TRAMA.
DIRECCION=${OPENBAO_ADDR:-$(leer OPENBAO_ADDR)}
DIRECCION=${DIRECCION:-http://127.0.0.1:8200}
case "$DIRECCION" in https://*) export CURL_CA_BUNDLE="$(pwd)/openbao/tls/ca.crt" ;; esac
API=$DIRECCION/v1

ROOT=${OPENBAO_ROOT_TOKEN:-$(leer OPENBAO_ROOT_TOKEN)}
JWT=$(leer JWT_SECRET)
CORREO=$(leer SPRING_MAIL_PASSWORD)
# En producción el token de administrador no está en el .env (P21): se toma de OPENBAO_ROOT_TOKEN
# en el entorno o se pide sin mostrarlo.
if [ -z "$ROOT" ] && [ -t 0 ]; then
    printf 'Token de administrador de OpenBao: ' >&2
    stty -echo; read -r ROOT || true; stty echo; echo >&2
fi
[ -n "$ROOT" ] || { echo "Falta el token de administrador (OPENBAO_ROOT_TOKEN). ¿Corriste openbao/inicializar.sh?" >&2; exit 1; }
[ -n "$JWT" ] || { echo "Falta JWT_SECRET en el .env" >&2; exit 1; }

DATOS="\"JWT_SECRET\":\"$(json "$JWT")\""
CARGADOS="quedó JWT_SECRET"
if [ -n "$CORREO" ]; then
    DATOS="$DATOS,\"SPRING_MAIL_PASSWORD\":\"$(json "$CORREO")\""
    CARGADOS="quedaron JWT_SECRET y SPRING_MAIL_PASSWORD"
fi

# "patch" suma o reemplaza solo estas claves y deja las de cifrado como están.
# Va por la entrada estándar: los secretos no quedan en ningún argumento ni historial.
printf '{%s}' "$DATOS" \
    | docker exec -i -e BAO_TOKEN="$ROOT" trama-openbao bao kv patch secret/trama - > /dev/null \
    || { echo "No se pudieron guardar. ¿OpenBao está abierto? Corré: sh openbao/abrir.sh" >&2; exit 1; }

if [ "${1:-}" != "--sin-verificar" ]; then
    # El token del backend (solo lectura) tiene que leer el mismo JWT_SECRET
    TOKEN=$(leer OPENBAO_TOKEN)
    LEIDO=$(printf 'X-Vault-Token: %s\n' "$TOKEN" \
        | curl -sf -H @- "$API/secret/data/trama" \
        | sed -n 's/.*"JWT_SECRET":"\([^"]*\)".*/\1/p') || true
    [ "$LEIDO" = "$(json "$JWT")" ] \
        || { echo "Se guardaron, pero el token del backend no los lee igual" >&2; exit 1; }
fi

echo "Listo: $CARGADOS en OpenBao (secret/trama)."
case "$DIRECCION" in
    https://*) COMPOSE="docker compose -f docker-compose.yml -f docker-compose.prod.yml" ;;
    *) COMPOSE="docker compose" ;;
esac
echo "Recreá el backend para que los tome: $COMPOSE --profile app up -d --force-recreate backend"
