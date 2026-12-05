package com.trama.tpo.demo.service;

import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionTemplate;

import com.trama.tpo.demo.entity.dto.AsociarProfesionalRequest;
import com.trama.tpo.demo.entity.dto.ContratarPaqueteRequest;
import com.trama.tpo.demo.entity.dto.InstitucionResponse;
import com.trama.tpo.demo.entity.notificacion.TipoNotificacion;
import com.trama.tpo.demo.entity.dto.PaginaInstitucionResponse;
import com.trama.tpo.demo.entity.dto.PaqueteResponse;
import com.trama.tpo.demo.entity.plan.Institucion;
import com.trama.tpo.demo.entity.plan.LicenciaProfesional;
import com.trama.tpo.demo.entity.plan.MotivoCambioPaquete;
import com.trama.tpo.demo.entity.plan.Paquete;
import com.trama.tpo.demo.entity.usuario.Usuario;
import com.trama.tpo.demo.entity.plan.Pago;
import com.trama.tpo.demo.exceptions.ApiException;
import com.trama.tpo.demo.repository.InstitucionRepository;
import com.trama.tpo.demo.repository.LicenciaProfesionalRepository;
import com.trama.tpo.demo.repository.PaqueteRepository;
import com.trama.tpo.demo.repository.UsuarioRepository;

/**
 * * 9.2: gestión de paquetes institucionales.
 * 11.1: contratación y renovación mediante Mercado Pago.
 * Todo opera sobre la institución del usuario logueado (se busca por responsable_id), así que
 * nadie puede ver ni tocar la de otro. El responsable no recibe ningún dato de los niños.
 */
@Service
public class InstitucionService {

    private static final Logger log = LoggerFactory.getLogger(InstitucionService.class);

    private final InstitucionRepository institucionRepository;
    private final PaqueteRepository paqueteRepository;
    private final LicenciaProfesionalRepository licenciaRepository;
    private final UsuarioRepository usuarioRepository;
    private final UsuarioActual usuarioActual;
    private final NotificacionService notificacionService;
    // P20: cada revisión de cupos después de aceptar una invitación va en su propia transacción
    private final TransactionTemplate transaccionNueva;

    public InstitucionService(
            InstitucionRepository institucionRepository,
            PaqueteRepository paqueteRepository,
            LicenciaProfesionalRepository licenciaRepository,
            UsuarioRepository usuarioRepository,
            UsuarioActual usuarioActual,
            NotificacionService notificacionService,
            PlatformTransactionManager transactionManager) {
        this.institucionRepository = institucionRepository;
        this.paqueteRepository = paqueteRepository;
        this.licenciaRepository = licenciaRepository;
        this.usuarioRepository = usuarioRepository;
        this.usuarioActual = usuarioActual;
        this.notificacionService = notificacionService;
        this.transaccionNueva = new TransactionTemplate(transactionManager);
        this.transaccionNueva.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    @Transactional(readOnly = true)
    public PaginaInstitucionResponse obtenerPagina() {
        InstitucionResponse institucion = institucionRepository.findByResponsableId(usuarioActual.obtenerId())
                .map(this::respuesta)
                .orElse(null);
        List<PaqueteResponse> paquetes = paqueteRepository.findAllByOrderByPrecioAsc().stream()
                .map(PaqueteResponse::from)
                .toList();
        return new PaginaInstitucionResponse(institucion, paquetes);
    }

    @Transactional
    public InstitucionResponse contratar(ContratarPaqueteRequest request) {

        throw new ApiException(
                "PAGO_REQUERIDO",
                "Debés completar el pago mediante Mercado Pago",
                HttpStatus.PAYMENT_REQUIRED
        );
    }
    @Transactional
    public void activarPorPago(Pago pago) {

        if (!pago.estaAprobado()
                || !pago.esInstitucional()
                || pago.getUsuarioId() == null
                || pago.getPaquete() == null
                || pago.getNombreInstitucion() == null
                || pago.getNombreInstitucion().isBlank()) {

            throw new ApiException(
                    "PAGO_INVALIDO",
                    "El pago no permite activar la institución",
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

        Institucion institucion = institucionRepository
                .findByResponsableId(usuarioId)
                .orElseGet(() -> Institucion.builder()
                        .responsableId(usuarioId)
                        .nombre(pago.getNombreInstitucion().trim())
                        .paquete(pago.getPaquete())
                        .build());

        if (!institucion.getPaquete().getId()
                .equals(pago.getPaquete().getId())) {

            throw new ApiException(
                    "PAQUETE_MODIFICADO",
                    "El paquete actual no coincide con el pago",
                    HttpStatus.CONFLICT
            );
        }

        LocalDate base = hoy;

        if (institucion.vigenteEn(hoy)
                && institucion.getHasta() != null) {

            base = institucion.getHasta();

        } else {

            institucion.setDesde(hoy);
        }

        institucion.setHasta(base.plusMonths(1));

        institucionRepository.save(institucion);
    }

    @Transactional
    public InstitucionResponse asociar(AsociarProfesionalRequest request) {
        // P20: primera lectura y con bloqueo, para que dos altas a la vez se cuenten en orden
        Institucion institucion = institucionRepository.findByResponsableIdParaActualizar(usuarioActual.obtenerId())
                .orElseThrow(() -> new ApiException("SIN_INSTITUCION",
                        "No sos responsable de ninguna institución", HttpStatus.NOT_FOUND));
        String email = request.email().trim().toLowerCase(Locale.ROOT);

        Usuario profesional = usuarioRepository.findByEmail(email)
                .orElseThrow(() -> new ApiException("EMAIL_NO_REGISTRADO",
                        "Ese email no está registrado en Trama: pedile que cree su cuenta primero",
                        HttpStatus.NOT_FOUND));

        if (licenciaRepository.existsByInstitucionIdAndUsuarioId(institucion.getId(), profesional.getId())) {
            throw new ApiException("YA_ASOCIADO",
                    "Ese profesional ya está asociado a la institución", HttpStatus.CONFLICT);
        }

        licenciaRepository.saveAndFlush(LicenciaProfesional.builder()
                .institucion(institucion)
                .usuario(profesional)
                .desde(LocalDate.now())
                .build());

        revisarCupos(institucion);
        return respuesta(institucion);
    }

    @Transactional
    public InstitucionResponse quitar(UUID licenciaId) {
        Institucion institucion = miInstitucion();
        LicenciaProfesional licencia = licenciaRepository.findByIdAndInstitucionId(licenciaId, institucion.getId())
                .orElseThrow(() -> new ApiException("LICENCIA_NO_ENCONTRADA",
                        "Ese profesional no está asociado a tu institución", HttpStatus.NOT_FOUND));
        licenciaRepository.delete(licencia);
        licenciaRepository.flush();
        return respuesta(institucion);
    }

    // 9.3: un profesional con licencia sumó un niño (aceptó una invitación): se revisan los
    // cupos de cada institución que lo cubre.
    // P20: se revisa cuando la aceptación ya quedó guardada, cada institución en una transacción
    // nueva que empieza bloqueándola. Así cuenta también las altas que llegaron a la vez.
    public void revisarCuposDe(UUID profesionalId) {
        List<UUID> instituciones = licenciaRepository.vigentesDe(profesionalId, LocalDate.now()).stream()
                .map(licencia -> licencia.getInstitucion().getId())
                .distinct()
                .toList();
        // La invitación ya está aceptada: si la revisión falla, queda en el log y no se le
        // devuelve un error a quien aceptó. La próxima alta de esa institución la vuelve a revisar.
        Runnable revisar = () -> instituciones.forEach(id -> {
            try {
                transaccionNueva.executeWithoutResult(estado ->
                        institucionRepository.findByIdParaActualizar(id).ifPresent(this::revisarCupos));
            } catch (RuntimeException e) {
                log.error("No se pudieron revisar los cupos de la institución {}", id, e);
            }
        });

        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    revisar.run();
                }
            });
        } else {
            revisar.run();
        }
    }

    // 9.3: si se supera el cupo de niños o de profesionales, la institución pasa sola al
    // paquete siguiente (por precio) hasta que entre. El último paquete no tiene límite.
    private void revisarCupos(Institucion institucion) {
        LocalDate hoy = LocalDate.now();
        long profesionales = licenciaRepository.contarProfesionales(institucion.getId(), hoy);
        long ninos = contarNinos(institucion.getId(), hoy);
        Paquete original = institucion.getPaquete();
        MotivoCambioPaquete motivo = motivo(original, ninos, profesionales);
        if (motivo == null) {
            return;
        }

        List<Paquete> paquetes = paqueteRepository.findAllByOrderByPrecioAsc();
        Paquete paquete = original;
        while (motivo(paquete, ninos, profesionales) != null) {
            int siguiente = indiceDe(paquetes, paquete) + 1;
            if (siguiente >= paquetes.size()) {
                break;
            }
            paquete = paquetes.get(siguiente);
        }

        institucion.setPaquete(paquete);
        institucionRepository.save(institucion);

        // 6.0: el responsable se entera por una notificación (antes era un cartel de prueba).
        notificacionService.notificar(
                List.of(institucion.getResponsableId()),
                TipoNotificacion.CAMBIO_PAQUETE.name(),
                "Superaste " + (motivo == MotivoCambioPaquete.NINOS
                        ? "el cupo de niños" : "el cupo de profesionales")
                        + " del paquete " + original.getNombre()
                        + ": tu institución pasó al paquete " + paquete.getNombre() + ".",
                "/institucion");
    }

    private static MotivoCambioPaquete motivo(Paquete paquete, long ninos, long profesionales) {
        if (Paquete.supera(paquete.getCupoProfesionales(), profesionales)) {
            return MotivoCambioPaquete.PROFESIONALES;
        }
        if (Paquete.supera(paquete.getCupoNinos(), ninos)) {
            return MotivoCambioPaquete.NINOS;
        }
        return null;
    }

    private static int indiceDe(List<Paquete> paquetes, Paquete paquete) {
        for (int i = 0; i < paquetes.size(); i++) {
            if (paquetes.get(i).getId().equals(paquete.getId())) {
                return i;
            }
        }
        return paquetes.size();
    }

    private Institucion miInstitucion() {
        return institucionRepository.findByResponsableId(usuarioActual.obtenerId())
                .orElseThrow(() -> new ApiException("SIN_INSTITUCION",
                        "No sos responsable de ninguna institución", HttpStatus.NOT_FOUND));
    }

    private long contarNinos(UUID institucionId, LocalDate hoy) {
        return licenciaRepository.contarNinos(institucionId, hoy, PlanService.ROLES_PROFESIONALES);
    }

    private InstitucionResponse respuesta(Institucion institucion) {

        LocalDate hoy = LocalDate.now();

        List<InstitucionResponse.ProfesionalAsociado> profesionales =
                licenciaRepository.listarDeInstitucion(institucion.getId())
                        .stream()
                        .map(l -> new InstitucionResponse.ProfesionalAsociado(
                                l.getId(),
                                l.getUsuario().getNombre(),
                                l.getUsuario().getApellido(),
                                l.getUsuario().getEmail(),
                                l.getDesde()))
                        .toList();

        return new InstitucionResponse(
                institucion.getId(),
                institucion.getNombre(),
                PaqueteResponse.from(institucion.getPaquete()),
                contarNinos(institucion.getId(), hoy),
                licenciaRepository.contarProfesionales(
                        institucion.getId(), hoy),
                profesionales,
                institucion.getDesde(),
                institucion.getHasta(),
                institucion.vigenteEn(hoy));
    }
}
