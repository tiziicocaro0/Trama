package com.trama.tpo.demo.service;

import java.time.LocalDate;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.trama.tpo.demo.entity.plan.PeriodoSuscripcion;
import com.trama.tpo.demo.entity.plan.Pago;
import com.trama.tpo.demo.entity.dto.MiPlanResponse;
import com.trama.tpo.demo.entity.dto.SuscribirseRequest;
import com.trama.tpo.demo.entity.plan.Institucion;
import com.trama.tpo.demo.entity.plan.Suscripcion;
import com.trama.tpo.demo.entity.usuario.TipoCuenta;
import com.trama.tpo.demo.exceptions.ApiException;
import com.trama.tpo.demo.repository.InstitucionRepository;
import com.trama.tpo.demo.repository.MembresiaRepository;
import com.trama.tpo.demo.repository.SuscripcionRepository;
import com.trama.tpo.demo.repository.UsuarioRepository;

/**
 * 9.1: gestión de la suscripción del profesional.
 * 11.1: activación y renovación mediante pagos aprobados
 * por Mercado Pago.
 * Cancelar la suscripción devuelve al profesional al límite
 * gratuito, gestionado por PermisoService y PlanService.
 */
@Service
public class SuscripcionService {

    private final SuscripcionRepository suscripcionRepository;
    private final MembresiaRepository membresiaRepository;
    private final InstitucionRepository institucionRepository;
    private final UsuarioRepository usuarioRepository;
    private final PlanService planService;
    private final UsuarioActual usuarioActual;

    public SuscripcionService(
            SuscripcionRepository suscripcionRepository,
            MembresiaRepository membresiaRepository,
            InstitucionRepository institucionRepository,
            UsuarioRepository usuarioRepository,
            PlanService planService,
            UsuarioActual usuarioActual) {
        this.suscripcionRepository = suscripcionRepository;
        this.membresiaRepository = membresiaRepository;
        this.institucionRepository = institucionRepository;
        this.usuarioRepository = usuarioRepository;
        this.planService = planService;
        this.usuarioActual = usuarioActual;
    }

    @Transactional(readOnly = true)
    public MiPlanResponse obtener() {
        return respuesta(usuarioActual.obtenerId());
    }

    @Transactional(readOnly = true)
    public MiPlanResponse suscribirse(SuscribirseRequest request) {

        UUID usuarioId = usuarioActual.obtenerId();
        LocalDate hoy = LocalDate.now();

        boolean tieneSuscripcionVigente = suscripcionRepository
                .findById(usuarioId)
                .map(s -> s.vigenteEn(hoy))
                .orElse(false);

        if (tieneSuscripcionVigente) {
                throw new ApiException(
                        "YA_SUSCRIPTO",
                        "Ya tenés una suscripción activa",
                        HttpStatus.CONFLICT
                );
        }

        throw new ApiException(
                "PAGO_REQUERIDO",
                "Debés completar el pago mediante Mercado Pago",
                HttpStatus.PAYMENT_REQUIRED
        );
        }
    @Transactional
        public void activarPorPago(Pago pago) {

        if (!pago.estaAprobado()
                || pago.esInstitucional()
                || pago.getPeriodo() == null
                || pago.getUsuarioId() == null) {

                throw new ApiException(
                        "PAGO_INVALIDO",
                        "El pago no permite activar la suscripción",
                        HttpStatus.UNPROCESSABLE_ENTITY
                );
        }

        UUID usuarioId = pago.getUsuarioId();

        usuarioRepository.findByIdForUpdate(usuarioId)
                .orElseThrow(() -> new ApiException(
                        "USUARIO_NO_ENCONTRADO",
                        "No encontramos el usuario",
                        HttpStatus.NOT_FOUND
                ));

        LocalDate hoy = LocalDate.now();

        PeriodoSuscripcion periodo = pago.getPeriodo();

        Suscripcion suscripcion = suscripcionRepository
                .findById(usuarioId)
                .orElseGet(() -> Suscripcion.builder()
                        .usuarioId(usuarioId)
                        .build());

        boolean vigente = suscripcion.getDesde() != null
                && suscripcion.vigenteEn(hoy);

        LocalDate base = hoy;

        if (vigente && suscripcion.getHasta() != null) {

                base = suscripcion.getHasta();

        } else {

                suscripcion.setDesde(hoy);
        }

        suscripcion.setActiva(true);
        suscripcion.setPeriodo(periodo);
        suscripcion.setHasta(
                base.plusMonths(periodo.getMeses())
        );

        suscripcionRepository.save(suscripcion);
        }

    @Transactional
    public MiPlanResponse cancelar() {
        UUID usuarioId = usuarioActual.obtenerId();
        LocalDate hoy = LocalDate.now();

        Suscripcion suscripcion = suscripcionRepository.findById(usuarioId)
                .filter(s -> s.vigenteEn(hoy))
                .orElseThrow(() -> new ApiException("SIN_SUSCRIPCION",
                        "No tenés una suscripción activa", HttpStatus.NOT_FOUND));

        suscripcion.setActiva(false);
        suscripcion.setHasta(hoy);
        suscripcionRepository.save(suscripcion);

        return respuesta(usuarioId);
    }

    // Orden: suscripción propia vigente → licencia institucional (9.2) → plan gratuito.
    private MiPlanResponse respuesta(UUID usuarioId) {
        // 9.4: profesional por lo que declaró al registrarse o por trabajar como tal en algún niño.
        boolean esProfesional = usuarioRepository.findById(usuarioId)
                .map(u -> u.getTipoCuenta() == TipoCuenta.PROFESIONAL).orElse(false)
                || membresiaRepository.existsByUsuarioIdAndRolIn(usuarioId, PlanService.ROLES_PROFESIONALES);
        boolean esResponsable = institucionRepository.existsByResponsableId(usuarioId);
        String institucion = planService.institucionQueLoCubre(usuarioId)
                .map(Institucion::getNombre).orElse(null);

        return suscripcionRepository.findById(usuarioId)
                .filter(s -> s.vigenteEn(LocalDate.now()))
                .map(s -> MiPlanResponse.de(esProfesional, esResponsable, s.getPeriodo().name(),
                        s.getDesde(), s.getHasta(), institucion))
                .orElseGet(() -> MiPlanResponse.de(esProfesional, esResponsable,
                        institucion != null ? "INSTITUCIONAL" : "GRATUITO", null, null, institucion));
    }
}
