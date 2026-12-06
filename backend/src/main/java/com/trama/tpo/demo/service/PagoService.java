package com.trama.tpo.demo.service;

import com.fasterxml.jackson.databind.JsonNode;
import com.trama.tpo.demo.config.MercadoPagoConfig;
import com.trama.tpo.demo.entity.dto.pago.EstadoPagoResponse;
import com.trama.tpo.demo.entity.dto.pago.PreferenciaPagoRequest;
import com.trama.tpo.demo.entity.dto.pago.PreferenciaPagoResponse;
import com.trama.tpo.demo.entity.plan.EstadoPago;
import com.trama.tpo.demo.entity.plan.Pago;
import com.trama.tpo.demo.entity.plan.Paquete;
import com.trama.tpo.demo.entity.usuario.TipoCuenta;
import com.trama.tpo.demo.exceptions.ApiException;
import com.trama.tpo.demo.repository.*;

import lombok.RequiredArgsConstructor;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestClientException;

import java.math.BigDecimal;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@RequiredArgsConstructor
public class PagoService {

    private final PagoRepository pagoRepository;
    private final PaqueteRepository paqueteRepository;
    private final UsuarioRepository usuarioRepository;
    private final MembresiaRepository membresiaRepository;
    private final InstitucionRepository institucionRepository;
    private final UsuarioActual usuarioActual;
    private final MercadoPagoClient mercadoPagoClient;
    private final MercadoPagoConfig mercadoPagoConfig;

    @Transactional
    public PreferenciaPagoResponse crearPreferencia(
            PreferenciaPagoRequest request
    ) {

        UUID usuarioId = usuarioActual.obtenerId();

        if (!request.isDestinoValido()) {
            throw new ApiException(
                    "DESTINO_PAGO_INVALIDO",
                    "Debe seleccionar un plan válido",
                    HttpStatus.BAD_REQUEST
            );
        }

        validarConfiguracion();

        Pago pago = Pago.builder()
                .usuarioId(usuarioId)
                .estado(EstadoPago.PENDIENTE)
                .moneda("ARS")
                .build();

        String concepto;

        if (request.periodo() != null) {

            validarProfesional(usuarioId);

            pago.setPeriodo(request.periodo());

            pago.setImporte(
                    BigDecimal.valueOf(
                            request.periodo().getPrecioArs()
                    )
            );

            concepto = "TRAMA - Suscripción "
                    + request.periodo().name();

        } else {

            Paquete paquete = paqueteRepository
                    .findById(request.paqueteId())
                    .orElseThrow(() -> new ApiException(
                            "PAQUETE_NO_ENCONTRADO",
                            "No encontramos ese paquete",
                            HttpStatus.NOT_FOUND
                    ));

            institucionRepository
                    .findByResponsableId(usuarioId)
                    .ifPresent(institucion -> {

                        if (!institucion.getPaquete()
                                .getId().equals(paquete.getId())
                                || !institucion.getNombre().equals(
                                    request.nombreInstitucion().trim()
                                )) {

                            throw new ApiException(
                                    "PAQUETE_INSTITUCIONAL_INVALIDO",
                                    "Los datos no coinciden con tu institución",
                                    HttpStatus.CONFLICT
                            );
                        }
                    });

            pago.setPaquete(paquete);
            pago.setNombreInstitucion(
                    request.nombreInstitucion().trim()
            );
            pago.setImporte(paquete.getPrecio());

            concepto = "TRAMA - Paquete "
                    + paquete.getNombre();
        }

        pago = pagoRepository.saveAndFlush(pago);

        Map<String, Object> datos =
                construirPreferencia(pago, concepto);

        JsonNode respuesta;

        try {
            respuesta = mercadoPagoClient
                    .crearPreferencia(datos);

        } catch (RestClientException |
                 IllegalStateException exception) {

            throw new ApiException(
                    "ERROR_MERCADO_PAGO",
                    "No pudimos crear la preferencia de pago",
                    HttpStatus.BAD_GATEWAY
            );
        }

        String preferenciaId =
                respuesta.path("id").asText("");

        String initPoint =
                respuesta.path("init_point").asText("");

        String sandboxInitPoint =
                respuesta.path("sandbox_init_point").asText("");

        if (preferenciaId.isBlank()
                || initPoint.isBlank()) {

            throw new ApiException(
                    "PREFERENCIA_INVALIDA",
                    "Mercado Pago devolvió una respuesta inválida",
                    HttpStatus.BAD_GATEWAY
            );
        }

        pago.setPreferenciaId(preferenciaId);

        pagoRepository.save(pago);

        return new PreferenciaPagoResponse(
                pago.getId(),
                preferenciaId,
                initPoint,
                sandboxInitPoint,
                pago.getImporte(),
                pago.getMoneda()
        );
    }

    @Transactional(readOnly = true)
    public EstadoPagoResponse obtenerEstado(UUID pagoId) {

        UUID usuarioId = usuarioActual.obtenerId();

        Pago pago = pagoRepository
                .findByIdAndUsuarioId(pagoId, usuarioId)
                .orElseThrow(() -> new ApiException(
                        "PAGO_NO_ENCONTRADO",
                        "No encontramos ese pago",
                        HttpStatus.NOT_FOUND
                ));

        return new EstadoPagoResponse(
                pago.getId(),
                pago.getEstado(),
                pago.getImporte(),
                pago.getMoneda(),
                pago.estaAplicado(),
                pago.getCreadoEn(),
                pago.getAprobadoEn()
        );
    }

    private void validarProfesional(UUID usuarioId) {

        boolean esProfesional = usuarioRepository
                .findById(usuarioId)
                .map(usuario ->
                        usuario.getTipoCuenta()
                                == TipoCuenta.PROFESIONAL
                )
                .orElse(false)

                || membresiaRepository
                .existsByUsuarioIdAndRolIn(
                        usuarioId,
                        PlanService.ROLES_PROFESIONALES
                );

        if (!esProfesional) {
            throw new ApiException(
                    "PLAN_NO_PERMITIDO",
                    "El plan está destinado a profesionales",
                    HttpStatus.FORBIDDEN
            );
        }
    }

    private void validarConfiguracion() {

        if (mercadoPagoConfig.getAccessToken() == null
                || mercadoPagoConfig.getAccessToken().isBlank()
                || mercadoPagoConfig.getWebhookSecret() == null
                || mercadoPagoConfig.getWebhookSecret().isBlank()
                || mercadoPagoConfig.getNotificationUrl() == null
                || mercadoPagoConfig.getNotificationUrl().isBlank()) {

            throw new ApiException(
                    "MERCADO_PAGO_NO_CONFIGURADO",
                    "El servicio de pagos no está disponible",
                    HttpStatus.SERVICE_UNAVAILABLE
            );
        }
    }

    private Map<String, Object> construirPreferencia(
            Pago pago,
            String concepto
    ) {

        Map<String, Object> item = Map.of(
                "id", pago.getId().toString(),
                "title", concepto,
                "quantity", 1,
                "currency_id", pago.getMoneda(),
                "unit_price", pago.getImporte()
        );

        Map<String, Object> datos =
                new LinkedHashMap<>();

        datos.put("items", List.of(item));

        datos.put(
                "external_reference",
                pago.getId().toString()
        );

        datos.put(
                "notification_url",
                mercadoPagoConfig.getNotificationUrl()
        );

        Map<String, String> backUrls =
                new LinkedHashMap<>();

        agregarUrl(
                backUrls,
                "success",
                mercadoPagoConfig.getSuccessUrl()
        );

        agregarUrl(
                backUrls,
                "failure",
                mercadoPagoConfig.getFailureUrl()
        );

        agregarUrl(
                backUrls,
                "pending",
                mercadoPagoConfig.getPendingUrl()
        );

        if (backUrls.size() == 3) {
            datos.put("back_urls", backUrls);
        }

        return datos;
    }

    private void agregarUrl(
            Map<String, String> urls,
            String clave,
            String valor
    ) {

        if (valor != null && !valor.isBlank()) {
            urls.put(clave, valor);
        }
    }
}