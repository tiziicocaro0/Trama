#!/bin/sh
# Alerta de disco lleno (P3): si el disco donde TRAMA guarda sus datos pasa el umbral,
# manda un mail a ALERTA_DISCO_EMAIL con el SMTP del .env. Con el disco lleno, MySQL
# se queda esperando espacio y TRAMA no se recupera sola: el aviso llega antes.
#
# Corre en el servidor, desde cron. Por ejemplo, cada hora:
#   0 * * * * sh /ruta/a/trama/scripts/alerta-disco.sh >> /var/log/trama-disco.log 2>&1
#
# Revisa el disco de Docker (base, archivos adjuntos y logs) y el del repo (backups/).
# UMBRAL cambia el porcentaje (80 por defecto). Devuelve 0 si está bien y 1 si avisó.
set -eu

cd "$(dirname "$0")/.."      # raíz del repo, donde está el .env
UMBRAL=${UMBRAL:-80}

# Una variable del entorno o, si no está, del .env (sin el \r de los .env editados en Windows)
leer() {
    eval "VALOR=\${$1:-}"
    if [ -z "$VALOR" ] && [ -f .env ]; then
        VALOR=$(grep "^$1=" .env | head -1 | cut -d= -f2- | tr -d '\r')
    fi
    printf '%s' "$VALOR"
}

# Dónde guarda Docker los volúmenes. Si Docker no responde, se revisa la raíz.
DOCKER=$(docker info -f '{{.DockerRootDir}}' 2>/dev/null || echo /)
[ -d "$DOCKER" ] || DOCKER=/

AVISOS=""
REVISADOS=""
for RUTA in "$DOCKER" "$(pwd)/backups" "$(pwd)"; do
    [ -d "$RUTA" ] || continue
    # df -P: una línea por disco, con el uso en la columna 5 y el punto de montaje en la 6
    LINEA=$(df -P "$RUTA" | tail -1)
    MONTAJE=$(echo "$LINEA" | awk '{print $6}')
    case " $REVISADOS " in *" $MONTAJE "*) continue ;; esac
    REVISADOS="$REVISADOS $MONTAJE"

    USO=$(echo "$LINEA" | awk '{gsub("%", "", $5); print $5}')
    LIBRE=$(df -Ph "$RUTA" | tail -1 | awk '{print $4}')
    echo "$(date '+%Y-%m-%d %H:%M') $MONTAJE: $USO % usado, $LIBRE libres"
    if [ "$USO" -ge "$UMBRAL" ]; then
        AVISOS="$AVISOS- $MONTAJE: $USO % usado, quedan $LIBRE libres.
"
    fi
done

[ -z "$AVISOS" ] && exit 0

DESTINO=$(leer ALERTA_DISCO_EMAIL)
if [ -z "$DESTINO" ]; then
    echo "ALERTA: disco por encima del $UMBRAL %, pero ALERTA_DISCO_EMAIL está vacío en el .env." >&2
    exit 1
fi

HOST=$(leer SPRING_MAIL_HOST)
PUERTO=$(leer SPRING_MAIL_PORT)
USUARIO=$(leer SPRING_MAIL_USERNAME)
CLAVE=$(leer SPRING_MAIL_PASSWORD)
REMITENTE=$(leer MAIL_FROM)
REMITENTE=${REMITENTE:-$USUARIO}
# Igual que Spring: 465 es TLS directo y, si SPRING_MAIL_SMTP_STARTTLS es true, se exige
# pasar a TLS (Gmail, puerto 587). Sin TLS solo queda Mailpit, para probar en local.
TLS=""
case "$PUERTO" in
    465) URL="smtps://$HOST:$PUERTO" ;;
    *) URL="smtp://$HOST:${PUERTO:-587}"
       [ "$(leer SPRING_MAIL_SMTP_STARTTLS)" = true ] && TLS="--ssl-reqd" ;;
esac

TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
chmod 700 "$TMP"

# El usuario y la clave van en un archivo de configuración de curl, no en la línea de
# comandos: así no aparecen en la lista de procesos.
if [ -n "$USUARIO" ]; then
    CREDENCIAL=$(printf '%s:%s' "$USUARIO" "$CLAVE" | sed 's/\\/\\\\/g; s/"/\\"/g')
    printf 'user = "%s"\n' "$CREDENCIAL" > "$TMP/curl.conf"
else
    : > "$TMP/curl.conf"
fi

cat > "$TMP/mail.txt" <<FIN
From: TRAMA <$REMITENTE>
To: $DESTINO
Subject: TRAMA: el disco del servidor pasa el $UMBRAL %
Content-Type: text/plain; charset=UTF-8

El disco del servidor de TRAMA ($(hostname)) está casi lleno:

$AVISOS
Si se llena, la base deja de guardar y TRAMA se cae. Qué revisar:
- Backups viejos en backups/ (deberían quedar solo los últimos 7).
- Imágenes de Docker que ya no se usan: docker image prune.
- El tamaño de la base y de los archivos adjuntos: docker system df -v.
FIN

if curl -sS $TLS --url "$URL" -K "$TMP/curl.conf" \
        --mail-from "$REMITENTE" --mail-rcpt "$DESTINO" \
        --upload-file "$TMP/mail.txt"; then
    echo "Aviso enviado a $DESTINO."
else
    echo "ALERTA: disco por encima del $UMBRAL %, y no se pudo mandar el mail." >&2
fi
exit 1
