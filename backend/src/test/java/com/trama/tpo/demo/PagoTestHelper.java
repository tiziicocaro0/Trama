package com.trama.tpo.demo;

import java.math.BigDecimal;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Component;
import org.springframework.boot.test.context.TestComponent;
import org.springframework.jdbc.core.JdbcTemplate;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.trama.tpo.demo.entity.plan.Pago;
import com.trama.tpo.demo.entity.plan.Paquete;
import com.trama.tpo.demo.entity.plan.PeriodoSuscripcion;
import com.trama.tpo.demo.repository.PagoRepository;
import com.trama.tpo.demo.service.ProcesamientoPagoService;

@TestComponent
public class PagoTestHelper {

    @Autowired
    private PagoRepository pagoRepository;

    @Autowired
    private ProcesamientoPagoService procesamientoPagoService;

    @Autowired
    private JdbcTemplate jdbc;

    private final ObjectMapper mapper = new ObjectMapper();

    public ObjectNode aprobarSuscripcion(
            UUID usuarioId,
            PeriodoSuscripcion periodo) {

        Pago pago = pagoRepository.saveAndFlush(
                Pago.builder()
                        .usuarioId(usuarioId)
                        .periodo(periodo)
                        .importe(BigDecimal.valueOf(
                                periodo.getPrecioArs()))
                        .build());

        return aprobar(pago);
    }

    public ObjectNode aprobarInstitucion(
            UUID usuarioId,
            Paquete paquete,
            String nombre) {

        Pago pago = pagoRepository.saveAndFlush(
                Pago.builder()
                        .usuarioId(usuarioId)
                        .paquete(paquete)
                        .nombreInstitucion(nombre)
                        .importe(paquete.getPrecio())
                        .build());

        return aprobar(pago);
    }

    private ObjectNode aprobar(Pago pago) {

        ObjectNode respuesta = mapper.createObjectNode();

        respuesta.put("id", UUID.randomUUID().toString());
        respuesta.put("external_reference",
                pago.getId().toString());
        respuesta.put("currency_id", pago.getMoneda());
        respuesta.put("transaction_amount", pago.getImporte());
        respuesta.put("status", "approved");
        respuesta.put("live_mode", false);

        procesamientoPagoService.procesar(respuesta);

        return respuesta;
    }

    public void reprocesar(ObjectNode respuesta) {
        procesamientoPagoService.procesar(respuesta);
    }

    public void limpiarPagos(UUID usuarioId) {

        jdbc.update("""
                DELETE ip FROM intento_pago ip
                INNER JOIN pago p ON ip.pago_id = p.id
                WHERE p.usuario_id = UUID_TO_BIN(?)
                """, usuarioId.toString());

        jdbc.update("""
                DELETE FROM pago
                WHERE usuario_id = UUID_TO_BIN(?)
                """, usuarioId.toString());
    }
}