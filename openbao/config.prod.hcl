# OpenBao - configuracion exclusiva de produccion.
# Los certificados se montan desde el servidor; no se guardan en Git.

storage "raft" {
  path    = "/openbao/file"
  node_id = "trama-openbao"
}

listener "tcp" {
  address       = "0.0.0.0:8200"
  tls_disable   = false
  tls_cert_file = "/openbao/tls/server.crt"
  tls_key_file  = "/openbao/tls/server.key"
  tls_min_version = "tls12"
}

api_addr     = "https://openbao:8200"
cluster_addr = "https://openbao:8201"

ui = false
