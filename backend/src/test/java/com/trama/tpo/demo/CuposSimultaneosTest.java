package com.trama.tpo.demo;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.context.annotation.Import;

import com.trama.tpo.demo.config.JwtService;
import com.trama.tpo.demo.entity.invitacion.EstadoInvitacion;
import com.trama.tpo.demo.entity.invitacion.Invitacion;
import com.trama.tpo.demo.entity.membresia.Membresia;
import com.trama.tpo.demo.entity.membresia.Rol;
import com.trama.tpo.demo.entity.plan.Paquete;
import com.trama.tpo.demo.entity.proyecto.Proyecto;
import com.trama.tpo.demo.entity.usuario.Usuario;
import com.trama.tpo.demo.repository.InstitucionRepository;
import com.trama.tpo.demo.repository.InvitacionRepository;
import com.trama.tpo.demo.repository.MembresiaRepository;
import com.trama.tpo.demo.repository.PaqueteRepository;
import com.trama.tpo.demo.repository.ProyectoRepository;
import com.trama.tpo.demo.repository.UsuarioRepository;

/**
 * P20: dos altas a la vez no pueden dejar a la institución pasada de su cupo. Antes, cada una
 * contaba sin ver la otra y ninguna cambiaba el paquete. Ahora se cuentan una detrás de otra,
 * con la fila de la institución bloqueada. Paquete Inicial: 5 profesionales y 15 niños.
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(PagoTestHelper.class)
class CuposSimultaneosTest {

    private static final String RUTA = "/api/institucion";

    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @Autowired private UsuarioRepository usuarioRepository;
    @Autowired private ProyectoRepository proyectoRepository;
    @Autowired private MembresiaRepository membresiaRepository;
    @Autowired private InvitacionRepository invitacionRepository;
    @Autowired private InstitucionRepository institucionRepository;
    @Autowired private PaqueteRepository paqueteRepository;
    @Autowired private PagoTestHelper pagoTestHelper;

    private Usuario responsable;
    private Usuario tutora;
    private final List<Usuario> usuarios = new ArrayList<>();
    private final List<Proyecto> proyectos = new ArrayList<>();

    @BeforeEach
    void prepararDatos() {
        responsable = crearUsuario("ResponsableSimultaneo");
        tutora = crearUsuario("TutoraSimultanea");
    }

    @AfterEach
    void limpiarDatos() {
        institucionRepository.findByResponsableId(responsable.getId()).ifPresent(institucionRepository::delete);
        pagoTestHelper.limpiarPagos(responsable.getId());
        for (Proyecto proyecto : proyectos) {
            invitacionRepository.deleteAll(invitacionRepository.findAll().stream()
                    .filter(i -> i.getProyecto().getId().equals(proyecto.getId())).toList());
            membresiaRepository.deleteAll(membresiaRepository.findByProyectoId(proyecto.getId()));
            proyectoRepository.delete(proyecto);
        }
        usuarioRepository.deleteAll(usuarios);
    }

    @Test
    void seisProfesionalesAsociadosALaVezCambianElPaqueteUnaSolaVez() throws Exception {
        contratar("Inicial");
        List<MockHttpServletRequestBuilder> altas = new ArrayList<>();
        for (int i = 0; i < 6; i++) {
            Usuario profesional = profesionalConNinos("ProfSimultaneo" + i, 1);
            altas.add(post(RUTA + "/profesionales")
                    .header("Authorization", token(responsable))
                    .contentType(MediaType.APPLICATION_JSON)
                    .content("{\"email\":\"" + profesional.getEmail() + "\"}"));
        }

        assertThat(todosALaVez(altas)).containsOnly(200);

        mockMvc.perform(get(RUTA).header("Authorization", token(responsable)))
                .andExpect(jsonPath("$.institucion.profesionalesUsados").value(6))
                .andExpect(jsonPath("$.institucion.paquete.nombre").value("Intermedio"));
        notificacionesDelResponsable().andExpect(jsonPath("$.length()").value(1));
    }

    @Test
    void dosNinosSumadosALaVezCambianElPaquete() throws Exception {
        contratar("Inicial");
        Usuario docenteA = profesionalConNinos("DocenteSimultaneoA", 7);
        Usuario docenteB = profesionalConNinos("DocenteSimultaneoB", 7);
        asociar(docenteA);
        asociar(docenteB);

        // Con 14 niños, cada docente acepta un niño nuevo al mismo tiempo: quedan 16 (cupo: 15)
        List<MockHttpServletRequestBuilder> aceptaciones = List.of(
                post("/api/invitaciones/{token}/aceptar", invitar(docenteA, crearProyecto("NinoNuevoA")))
                        .header("Authorization", token(docenteA)),
                post("/api/invitaciones/{token}/aceptar", invitar(docenteB, crearProyecto("NinoNuevoB")))
                        .header("Authorization", token(docenteB)));

        assertThat(todosALaVez(aceptaciones)).containsOnly(201);

        mockMvc.perform(get(RUTA).header("Authorization", token(responsable)))
                .andExpect(jsonPath("$.institucion.ninosUsados").value(16))
                .andExpect(jsonPath("$.institucion.paquete.nombre").value("Intermedio"));
        notificacionesDelResponsable().andExpect(jsonPath("$.length()").value(1));
    }

    // Larga todos los pedidos juntos y devuelve sus estados HTTP
    private List<Integer> todosALaVez(List<MockHttpServletRequestBuilder> pedidos) throws Exception {
        CountDownLatch largada = new CountDownLatch(1);
        ExecutorService hilos = Executors.newFixedThreadPool(pedidos.size());
        try {
            List<Future<Integer>> resultados = new ArrayList<>();
            for (MockHttpServletRequestBuilder pedido : pedidos) {
                Callable<Integer> tarea = () -> {
                    largada.await();
                    return mockMvc.perform(pedido).andReturn().getResponse().getStatus();
                };
                resultados.add(hilos.submit(tarea));
            }
            largada.countDown();
            List<Integer> estados = new ArrayList<>();
            for (Future<Integer> resultado : resultados) {
                estados.add(resultado.get(60, TimeUnit.SECONDS));
            }
            return estados;
        } finally {
            hilos.shutdownNow();
        }
    }

    private void contratar(String paquete) {

        Paquete paqueteSeleccionado = paqueteRepository
                .findAllByOrderByPrecioAsc()
                .stream()
                .filter(p -> p.getNombre().equals(paquete))
                .findFirst()
                .orElseThrow();

        pagoTestHelper.aprobarInstitucion(
                responsable.getId(),
                paqueteSeleccionado,
                "Centro Ficticio"
        );

        assertThat(
                institucionRepository.findByResponsableId(
                        responsable.getId()
                )
        ).isPresent();
    }

    private void asociar(Usuario profesional) throws Exception {
        mockMvc.perform(post(RUTA + "/profesionales")
                        .header("Authorization", token(responsable))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + profesional.getEmail() + "\"}"))
                .andExpect(status().isOk());
    }

    private ResultActions notificacionesDelResponsable() throws Exception {
        return mockMvc.perform(get("/api/notificaciones").header("Authorization", token(responsable)))
                .andExpect(status().isOk());
    }

    /** Un profesional de educación que ya trabaja en «cantidad» niños. */
    private Usuario profesionalConNinos(String nombre, int cantidad) {
        Usuario profesional = crearUsuario(nombre);
        for (int i = 0; i < cantidad; i++) {
            membresiaRepository.save(Membresia.builder()
                    .usuario(profesional).proyecto(crearProyecto(nombre + "Nino" + i)).rol(Rol.EDUCACION).build());
        }
        return profesional;
    }

    private String invitar(Usuario profesional, Proyecto proyecto) throws Exception {
        String token = "token-" + UUID.randomUUID();
        byte[] hash = MessageDigest.getInstance("SHA-256").digest(token.getBytes(StandardCharsets.UTF_8));
        invitacionRepository.saveAndFlush(Invitacion.builder()
                .proyecto(proyecto)
                .invitadoPor(tutora)
                .email(profesional.getEmail())
                .rol(Rol.EDUCACION)
                .tokenHash(HexFormat.of().formatHex(hash))
                .venceEn(Instant.now().plus(1, ChronoUnit.DAYS))
                .estado(EstadoInvitacion.PENDIENTE)
                .build());
        return token;
    }

    private Proyecto crearProyecto(String nombre) {
        Proyecto proyecto = proyectoRepository.save(Proyecto.builder()
                .nombre(nombre).apellido("Ficticio")
                .fechaNacimiento(LocalDate.of(2016, 9, 1))
                .escuela("Escuela de prueba").grado("5.º grado")
                .consentimientoFecha(Instant.now())
                .build());
        proyectos.add(proyecto);
        membresiaRepository.save(Membresia.builder()
                .usuario(tutora).proyecto(proyecto).rol(Rol.TUTOR).esAdmin(true).build());
        return proyecto;
    }

    private Usuario crearUsuario(String nombre) {
        Usuario usuario = usuarioRepository.save(Usuario.builder()
                .nombre(nombre).apellido("Prueba")
                .email(nombre.toLowerCase() + "." + UUID.randomUUID() + "@example.com")
                .passwordHash("no-se-usa-en-estos-tests")
                .build());
        usuarios.add(usuario);
        return usuario;
    }

    private String token(Usuario usuario) {
        return "Bearer " + jwtService.generateToken(usuario.getId());
    }
}
