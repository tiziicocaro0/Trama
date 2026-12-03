#!/bin/sh
# Crea los certificados para OpenBao con HTTPS (P21), en openbao/tls/ (ignorada por git):
#
#   sh openbao/generar-certificado.sh
#
# - ca.crt / ca.key: una CA propia de TRAMA, válida 10 años. ca.key solo se usa acá: guardala
#   fuera del servidor (gestor de contraseñas) y borrala de openbao/tls/ si no vas a renovar.
# - openbao.crt / openbao.key: el certificado del servidor, válido 2 años, para "openbao"
#   (red de Docker), "localhost" y 127.0.0.1 (scripts en el servidor).
# - truststore.p12: la CA en el formato que lee Java (Spring Cloud Vault, en el backend).
#
# Como OpenBao no se publica a internet (solo 127.0.0.1 y la red de Docker), no hace falta
# un certificado de una CA pública. Para renovar: borrar openbao.crt y volver a correrlo.
set -eu

cd "$(dirname "$0")"
mkdir -p tls
cd tls

if [ -f openbao.crt ]; then
    echo "Ya existe openbao/tls/openbao.crt. Para renovarlo, borralo y volvé a correr este script." >&2
    exit 1
fi

umask 077
if [ ! -f ca.crt ]; then
    echo "1/3 Creando la CA de TRAMA..."
    openssl req -x509 -newkey rsa:4096 -sha256 -days 3650 -nodes \
        -keyout ca.key -out ca.crt -subj "/O=TRAMA/CN=TRAMA CA OpenBao" 2>/dev/null
else
    echo "1/3 Usando la CA que ya estaba (ca.crt)..."
    [ -f ca.key ] || { echo "Falta ca.key para firmar el certificado nuevo." >&2; exit 1; }
fi

echo "2/3 Creando el certificado de OpenBao..."
openssl req -newkey rsa:2048 -sha256 -nodes \
    -keyout openbao.key -out openbao.csr -subj "/O=TRAMA/CN=openbao" 2>/dev/null
printf 'subjectAltName=DNS:openbao,DNS:localhost,IP:127.0.0.1\nextendedKeyUsage=serverAuth\n' > extensiones.cnf
openssl x509 -req -in openbao.csr -CA ca.crt -CAkey ca.key -CAcreateserial \
    -out openbao.crt -days 730 -sha256 -extfile extensiones.cnf 2>/dev/null
rm -f openbao.csr extensiones.cnf ca.srl

echo "3/3 Armando el truststore del backend..."
rm -f truststore.p12
# keytool de la misma imagen que usa el backend: no hace falta Java en el servidor
docker run --rm -q -v "$(pwd)":/tls eclipse-temurin:21-jre keytool -importcert -noprompt \
    -alias trama-ca -file /tls/ca.crt -keystore /tls/truststore.p12 \
    -storetype PKCS12 -storepass trama-ca-publica > /dev/null

# Los contenedores leen los archivos con su propio usuario (OpenBao corre como uid 100), así que
# tienen que poder leerse. La carpeta queda solo para el dueño: en el servidor, ningún otro
# usuario llega a la clave. ca.key, además, solo la lee el dueño.
chmod 644 ca.crt openbao.crt truststore.p12 openbao.key
chmod 600 ca.key
chmod 700 .

echo "Listo: certificados en openbao/tls/. Válidos hasta: $(openssl x509 -in openbao.crt -noout -enddate | cut -d= -f2)"
