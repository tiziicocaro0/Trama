#!/bin/sh
# Backup cifrado de TRAMA (0.3): la base y los archivos adjuntos juntos, en un solo
# archivo cifrado con AES-256 (gpg). Corre dentro del servicio "backup" del compose:
#
#   docker compose --profile backup run --rm backup
#
# Deja el resultado en backups/trama-AAAAMMDD-HHMMSS.tar.gz.gpg (en la raíz del repo).
# Guarda solo los últimos 7 (BACKUPS_A_MANTENER) y, si BACKUP_COPIA_DIR está en el .env,
# copia cada backup también ahí: otro disco o una carpeta sincronizada fuera del servidor (P4).
set -eu

: "${MYSQL_PASSWORD:?Falta MYSQL_PASSWORD}"
. /scripts/clave.sh

FECHA=$(date -u +%Y%m%d-%H%M%S)
DESTINO="/backups/trama-$FECHA.tar.gz.gpg"

# Carpeta de trabajo temporal: se borra siempre al terminar, aunque algo falle,
# para que no quede ninguna copia sin cifrar.
TMP=$(mktemp -d)
trap 'rm -rf "$TMP"' EXIT
chmod 700 "$TMP"

echo "Copiando la base trama..."
MYSQL_PWD="$MYSQL_PASSWORD" mysqldump \
    -h mysql -u trama \
    --single-transaction --no-tablespaces --triggers \
    trama > "$TMP/base.sql"

echo "Copiando los archivos adjuntos..."
mkdir -p "$TMP/uploads"
cp -a /uploads/. "$TMP/uploads/"

echo "Cifrando con AES-256..."
mkdir -m 700 "$TMP/gnupg"
printf '%s' "$TRAMA_BACKUP_KEY" > "$TMP/clave"
chmod 600 "$TMP/clave"

tar -czf - -C "$TMP" base.sql uploads \
    | GNUPGHOME="$TMP/gnupg" gpg --batch --yes --quiet \
        --pinentry-mode loopback --passphrase-file "$TMP/clave" \
        --symmetric --cipher-algo AES256 \
        --output "$DESTINO"

ARCHIVOS=$(find "$TMP/uploads" -type f | wc -l)
echo "Backup listo: backups/$(basename "$DESTINO") ($ARCHIVOS archivos adjuntos)"

# Rotación (P4): cada backup copia todos los adjuntos, así que sin borrar los viejos el disco
# se llena. Solo se toca después de un backup exitoso, y solo los trama-*.tar.gz.gpg (no las
# carpetas restauracion-* de restaurar.sh). El nombre lleva la fecha: ordenarlo es ordenar por fecha.
MANTENER="${BACKUPS_A_MANTENER:-7}"
case "$MANTENER" in ''|*[!0-9]*|0) echo "BACKUPS_A_MANTENER tiene que ser un número mayor que 0" >&2; exit 1 ;; esac

rotar() {
    ls "$1"/trama-*.tar.gz.gpg 2>/dev/null | sort -r | tail -n +"$((MANTENER + 1))" \
        | while read -r VIEJO; do
            rm -f "$VIEJO"
            echo "Borrado por antiguo: $VIEJO"
        done
}
rotar /backups

# Copia fuera del servidor (P4). Si falla, el backup local ya quedó: se avisa con error
# para que cron lo registre.
if [ -n "${BACKUP_COPIA:-}" ]; then
    COPIA="/copia/$(basename "$DESTINO")"
    if cp "$DESTINO" /copia/ \
            && [ "$(sha256sum < "$DESTINO")" = "$(sha256sum < "$COPIA")" ]; then
        echo "Copia lista en $BACKUP_COPIA"
        rotar /copia
    else
        echo "No se pudo copiar el backup a $BACKUP_COPIA. ¿Está montado ese disco?" >&2
        exit 1
    fi
fi
