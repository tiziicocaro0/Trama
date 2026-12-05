# Obtiene TRAMA_BACKUP_KEY desde OpenBao.
# Compatible con desarrollo y produccion.

: "${OPENBAO_URI:?Falta OPENBAO_URI}"
: "${OPENBAO_TOKEN:?Falta OPENBAO_TOKEN}"

OPENBAO_BACKUP_PATH="${OPENBAO_BACKUP_PATH:-secret/data/trama}"

TRAMA_BACKUP_KEY=$(printf 'X-Vault-Token: %s\n' "$OPENBAO_TOKEN" \
    | curl -sf -H @- "$OPENBAO_URI/v1/$OPENBAO_BACKUP_PATH" \
    | sed -n 's/.*"TRAMA_BACKUP_KEY":"\([^"]*\)".*/\1/p') || true

[ -n "$TRAMA_BACKUP_KEY" ] || {
    echo "No se pudo leer TRAMA_BACKUP_KEY de OpenBao." >&2
    exit 1
}
