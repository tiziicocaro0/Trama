package com.trama.tpo.demo;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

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

import com.jayway.jsonpath.JsonPath;
import com.trama.tpo.demo.config.JwtService;
import com.trama.tpo.demo.entity.membresia.Membresia;
import com.trama.tpo.demo.entity.membresia.Rol;
import com.trama.tpo.demo.entity.proyecto.Proyecto;
import com.trama.tpo.demo.entity.usuario.Usuario;
import com.trama.tpo.demo.repository.AporteRepository;
import com.trama.tpo.demo.repository.AporteVersionRepository;
import com.trama.tpo.demo.repository.MembresiaRepository;
import com.trama.tpo.demo.repository.ProyectoRepository;
import com.trama.tpo.demo.repository.UsuarioRepository;

/**
 * P20: bloqueo optimista del aporte. Cada aporte trae su versión; si al editar se manda la
 * versión que se tenía abierta y otra pestaña o dispositivo ya guardó, se responde 409 en lugar
 * de pisar el cambio. Sin versión, la edición funciona como antes (el front la suma después).
 */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class VersionAporteTest {

    @Autowired private MockMvc mockMvc;
    @Autowired private JwtService jwtService;
    @Autowired private UsuarioRepository usuarioRepository;
    @Autowired private ProyectoRepository proyectoRepository;
    @Autowired private MembresiaRepository membresiaRepository;
    @Autowired private AporteRepository aporteRepository;
    @Autowired private AporteVersionRepository aporteVersionRepository;

    private Usuario tutora;
    private Usuario ajena;
    private Proyecto proyecto;

    @BeforeEach
    void prepararDatos() {
        tutora = crearUsuario("TutoraVersion");
        ajena = crearUsuario("AjenaVersion");
        proyecto = proyectoRepository.save(Proyecto.builder()
                .nombre("Niño").apellido("Ficticio")
                .fechaNacimiento(LocalDate.of(2017, 1, 1))
                .escuela("Escuela de prueba").grado("3.º grado")
                .consentimientoFecha(Instant.now())
                .build());
        membresiaRepository.save(Membresia.builder()
                .usuario(tutora).proyecto(proyecto).rol(Rol.TUTOR).esAdmin(true).build());
    }

    @AfterEach
    void limpiarDatos() {
        aporteVersionRepository.eliminarPorProyectoId(proyecto.getId());
        aporteRepository.deleteAll(
                aporteRepository.findByProyectoIdAndArchivadoOrderByCreadoEnDesc(proyecto.getId(), false));
        membresiaRepository.deleteAll(membresiaRepository.findByProyectoId(proyecto.getId()));
        proyectoRepository.delete(proyecto);
        usuarioRepository.delete(tutora);
        usuarioRepository.delete(ajena);
    }

    @Test
    void editarConLaVersionAbiertaGuardaYSubeLaVersion() throws Exception {
        String aporteId = crearAporte();

        editar(tutora, aporteId, "Le gusta pintar", 0L)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.titulo").value("Le gusta pintar"))
                .andExpect(jsonPath("$.version").value(1));
    }

    @Test
    void editarUnaVersionViejaResponde409YNoPisaElCambio() throws Exception {
        String aporteId = crearAporte();
        // Pestaña A guarda primero
        editar(tutora, aporteId, "Cambio de la pestaña A", 0L).andExpect(status().isOk());

        // Pestaña B todavía tenía abierta la versión 0
        editar(tutora, aporteId, "Cambio de la pestaña B", 0L)
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.codigo").value("EDICION_EN_CONFLICTO"));

        assertThat(aporteRepository.findById(UUID.fromString(aporteId)).orElseThrow().getTitulo())
                .isEqualTo("Cambio de la pestaña A");
    }

    @Test
    void sinVersionLaEdicionSigueFuncionandoComoAntes() throws Exception {
        String aporteId = crearAporte();
        editar(tutora, aporteId, "Primer cambio", null).andExpect(status().isOk());

        editar(tutora, aporteId, "Segundo cambio", null)
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.version").value(2));
    }

    @Test
    void alguienAjenoAlProyectoRecibe403AunqueMandeLaVersion() throws Exception {
        String aporteId = crearAporte();

        editar(ajena, aporteId, "Intento ajeno", 0L).andExpect(status().isForbidden());
    }

    private String crearAporte() throws Exception {
        String json = mockMvc.perform(post(ruta())
                        .header("Authorization", token(tutora))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(aporteJson("Le gusta dibujar", null)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.version").value(0))
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(json, "$.id");
    }

    private ResultActions editar(Usuario quien, String aporteId, String titulo, Long version) throws Exception {
        return mockMvc.perform(put(ruta() + "/" + aporteId)
                .header("Authorization", token(quien))
                .contentType(MediaType.APPLICATION_JSON)
                .content(aporteJson(titulo, version)));
    }

    private String aporteJson(String titulo, Long version) {
        return """
                {
                  "tipo": "FORTALEZA",
                  "titulo": "%s",
                  "contenido": "Dibuja animales",
                  "datos": "{\\"contexto\\":\\"ESCUELA\\"}",
                  "visibilidad": "TODOS"%s
                }
                """.formatted(titulo, version == null ? "" : ",\n  \"version\": " + version);
    }

    private Usuario crearUsuario(String nombre) {
        return usuarioRepository.save(Usuario.builder()
                .nombre(nombre).apellido("Prueba")
                .email(nombre.toLowerCase() + "." + UUID.randomUUID() + "@example.com")
                .passwordHash("no-se-usa-en-estos-tests")
                .build());
    }

    private String ruta() {
        return "/api/proyectos/" + proyecto.getId() + "/aportes";
    }

    private String token(Usuario usuario) {
        return "Bearer " + jwtService.generateToken(usuario.getId());
    }
}
