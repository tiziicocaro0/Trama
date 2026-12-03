package com.trama.tpo.demo.service;

import com.trama.tpo.demo.config.MercadoPagoConfig;
import com.trama.tpo.demo.exceptions.ApiException;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class MercadoPagoFirmaService {

    private final MercadoPagoConfig config;

    public void validar(
            String firma,
            String requestId,
            String dataId
    ) {

        String secreto = config.getWebhookSecret();

        if (secreto == null || secreto.isBlank()) {

            throw new ApiException(
                    "WEBHOOK_NO_CONFIGURADO",
                    "El webhook no está configurado",
                    HttpStatus.SERVICE_UNAVAILABLE
            );
        }

        if (firma == null || firma.isBlank()
                || requestId == null || requestId.isBlank()
                || dataId == null || dataId.isBlank()) {

            throw firmaInvalida();
        }

        String ts = null;
        String v1 = null;

        for (String parte : firma.split(",")) {

            String[] valores = parte.trim().split("=", 2);

            if (valores.length != 2) {
                continue;
            }

            String clave = valores[0].trim();
            String valor = valores[1].trim();

            if ("ts".equals(clave)) {

                if (ts != null) {
                    throw firmaInvalida();
                }

                ts = valor;
            }

            if ("v1".equals(clave)) {

                if (v1 != null) {
                    throw firmaInvalida();
                }

                v1 = valor;
            }
        }

        if (ts == null || !ts.matches("[0-9]+")
                || v1 == null
                || !v1.matches("[a-fA-F0-9]{64}")) {

            throw firmaInvalida();
        }

        String manifest =
                "id:" + dataId.toLowerCase(Locale.ROOT)
                + ";request-id:" + requestId
                + ";ts:" + ts + ";";

        try {

            Mac mac = Mac.getInstance("HmacSHA256");

            SecretKeySpec clave = new SecretKeySpec(
                    secreto.getBytes(StandardCharsets.UTF_8),
                    "HmacSHA256"
            );

            mac.init(clave);

            byte[] firmaCalculada = mac.doFinal(
                    manifest.getBytes(StandardCharsets.UTF_8)
            );

            byte[] firmaRecibida =
                    HexFormat.of().parseHex(v1);

            if (!MessageDigest.isEqual(
                    firmaCalculada,
                    firmaRecibida
            )) {

                throw firmaInvalida();
            }

        } catch (GeneralSecurityException exception) {

            throw new ApiException(
                    "ERROR_VALIDACION_FIRMA",
                    "No se pudo validar la firma del webhook",
                    HttpStatus.INTERNAL_SERVER_ERROR
            );
        }
    }

    private ApiException firmaInvalida() {

        return new ApiException(
                "FIRMA_INVALIDA",
                "La firma del webhook no es válida",
                HttpStatus.UNAUTHORIZED
        );
    }
}