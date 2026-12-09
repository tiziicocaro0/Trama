package com.trama.datosprueba;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.util.List;
import java.util.Map;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.annotation.Profile;
import org.springframework.context.event.EventListener;
import org.springframework.core.io.ClassPathResource;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.User;
import org.springframework.stereotype.Component;

import com.trama.tpo.demo.entity.proyecto.Proyecto;
import com.trama.tpo.demo.entity.usuario.Usuario;
import com.trama.tpo.demo.repository.ProyectoRepository;
import com.trama.tpo.demo.repository.UsuarioRepository;
import com.trama.tpo.demo.service.FotoService;

// Fotos de perfil de la red de Valen y la foto de Valen (imágenes ficticias, en
// src/test/resources/datosprueba/fotos). Se suben con el mismo FotoService que usa la app,
// así quedan cifradas como cualquier foto real.
//
// Corre cuando la app ya arrancó, después de CargadorDatosDePrueba, y solo completa a quien
// no tiene foto: sirve para una base recién cargada y para una que ya tenía los datos de antes.
// Busca a cada persona por nombre y apellido, así también funciona con las cuentas reales
// de DATOS_PRUEBA_EMAIL_* (que conservan los nombres de las user personas).
@Component
@Profile("datosprueba")
public class FotosDeValen {

    private static final Logger log = LoggerFactory.getLogger(FotosDeValen.class);

    private static final Map<String, String> FOTOS = Map.of(
            "Laura Ruiz", "laura",
            "Pablo Gómez", "pablo",
            "Elena Sosa", "elena",
            "María Díaz", "maria",
            "Diego Torres", "diego",
            "Sofía Ramos", "sofia");

    private final UsuarioRepository usuarioRepository;
    private final ProyectoRepository proyectoRepository;
    private final FotoService fotoService;

    public FotosDeValen(UsuarioRepository usuarioRepository, ProyectoRepository proyectoRepository,
            FotoService fotoService) {
        this.usuarioRepository = usuarioRepository;
        this.proyectoRepository = proyectoRepository;
        this.fotoService = fotoService;
    }

    @EventListener(ApplicationReadyEvent.class)
    public void cargar() {
        List<Usuario> red = usuarioRepository.findAll().stream()
                .filter(usuario -> FOTOS.containsKey(nombreCompleto(usuario)))
                .toList();
        int subidas = 0;
        try {
            for (Usuario usuario : red) {
                if (usuario.getFotoRuta() == null) {
                    comoUsuario(usuario);
                    fotoService.subirFotoUsuario(foto(FOTOS.get(nombreCompleto(usuario))));
                    subidas++;
                }
            }

            // La foto del niño la sube un tutor admin: Laura
            Proyecto valen = proyectoRepository.findAll().stream()
                    .filter(p -> "Valentina".equals(p.getNombre()) && "Ruiz".equals(p.getApellido()))
                    .findFirst().orElse(null);
            Usuario laura = red.stream().filter(u -> "laura".equals(FOTOS.get(nombreCompleto(u))))
                    .findFirst().orElse(null);
            if (valen != null && laura != null && valen.getFotoArchivoId() == null) {
                comoUsuario(laura);
                fotoService.subirFotoProyecto(valen.getId(), foto("valentina"));
                subidas++;
            }
        } finally {
            SecurityContextHolder.clearContext();
        }
        if (subidas > 0) {
            log.info("Datos de prueba: {} fotos de perfil cargadas", subidas);
        }
    }

    private static String nombreCompleto(Usuario usuario) {
        return usuario.getNombre() + " " + usuario.getApellido();
    }

    private static MockMultipartFile foto(String nombre) {
        String archivo = nombre + ".jpg";
        try (InputStream entrada = new ClassPathResource("datosprueba/fotos/" + archivo).getInputStream()) {
            return new MockMultipartFile("archivo", archivo, "image/jpeg", entrada.readAllBytes());
        } catch (IOException e) {
            throw new UncheckedIOException("No se encontró la foto de prueba " + archivo, e);
        }
    }

    private static void comoUsuario(Usuario usuario) {
        User principal = new User(usuario.getId().toString(), "", List.of());
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(principal, null, principal.getAuthorities()));
    }
}
