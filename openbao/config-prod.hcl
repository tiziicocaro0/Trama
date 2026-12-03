# Servidor OpenBao de TRAMA en producción (P21): igual que config.hcl, pero con HTTPS.
# Lo monta docker-compose.prod.yml. Los certificados los crea openbao/generar-certificado.sh
# en openbao/tls/ (carpeta ignorada por git). Ver docs/plan-openbao.md.

storage "raft" {
  path    = "/openbao/file"
  node_id = "trama-openbao"
}

# HTTPS: el backend, el backup y los scripts verifican el certificado con la CA de TRAMA.
listener "tcp" {
  address         = "0.0.0.0:8200"
  tls_cert_file   = "/openbao/tls/openbao.crt"
  tls_key_file    = "/openbao/tls/openbao.key"
  tls_min_version = "tls12"
}

api_addr     = "https://openbao:8200"
cluster_addr = "https://openbao:8201"

ui = false
