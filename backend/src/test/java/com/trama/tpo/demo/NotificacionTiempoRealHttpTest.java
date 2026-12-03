package com.trama.tpo.demo;

import com.trama.tpo.demo.config.JwtService;
import com.trama.tpo.demo.entity.usuario.Usuario;
import com.trama.tpo.demo.repository.UsuarioRepository;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.Timeout;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.util.ReflectionTestUtils;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.UUID;
import java.io.BufferedReader;
import java.io.InputStream;
import java.io.InputStreamReader;
import java.nio.charset.StandardCharsets;

import static org.junit.jupiter.api.Assertions.*;

@SpringBootTest(
        webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT
)
@ActiveProfiles("test")
@DirtiesContext(
        classMode = DirtiesContext.ClassMode.AFTER_CLASS
)
class NotificacionTiempoRealHttpTest {

    @LocalServerPort
    private int puerto;

    @Autowired
    private JwtService jwtService;

    @Autowired
    private UsuarioRepository usuarioRepository;

    private UUID usuarioId;

    private final HttpClient cliente = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();

    @BeforeEach
    void prepararUsuario() {

        Usuario usuario = usuarioRepository.save(
                Usuario.builder()
                        .nombre("Usuario")
                        .apellido("Prueba HTTP SSE")
                        .email(
                                "notif.http."
                                        + UUID.randomUUID()
                                        + "@example.com"
                        )
                        .passwordHash(
                                "no-se-usa-en-estos-tests"
                        )
                        .build()
        );

        usuarioId = usuario.getId();
    }

    @AfterEach
    void limpiarUsuario() {

        if (usuarioId != null) {
            usuarioRepository.findById(usuarioId)
                    .ifPresent(usuarioRepository::delete);
        }
    }

    private String generarTokenTemporal(long duracionMs) {

        String token = ReflectionTestUtils.invokeMethod(
                jwtService,
                "buildToken",
                usuarioId,
                duracionMs
        );

        assertNotNull(token);

        return token;
    }

    private HttpResponse<String> conectar(String token)
            throws Exception {

        HttpRequest.Builder builder = HttpRequest.newBuilder()
                .uri(URI.create(
                        "http://localhost:"
                                + puerto
                                + "/api/notificaciones/stream"
                ))
                .timeout(Duration.ofSeconds(75))
                .header("Accept", "text/event-stream")
                .GET();

        if (token != null) {
            builder.header(
                    "Authorization",
                    "Bearer " + token
            );
        }

        return cliente.send(
                builder.build(),
                HttpResponse.BodyHandlers.ofString()
        );
    }

    @Test
    @Timeout(20)
    void conexionFinalizaCorrectamenteAlVencerJwt()
            throws Exception {

        String token = generarTokenTemporal(5_000L);

        HttpResponse<String> respuesta = conectar(token);

        assertEquals(200, respuesta.statusCode());

        assertTrue(
                respuesta.body().contains("event:conectado")
        );

        assertTrue(
                respuesta.body().contains("data:actualizar")
        );
    }

    @Test
    @Timeout(20)
    void tokenVencidoNoPermiteNuevaConexion()
            throws Exception {

        String token = generarTokenTemporal(5_000L);

        HttpResponse<String> primeraRespuesta =
                conectar(token);

        assertEquals(200, primeraRespuesta.statusCode());

        // Asegurar que se alcanzo el vencimiento del JWT.
        Thread.sleep(1_100L);

        HttpResponse<String> segundaRespuesta =
                conectar(token);

        assertEquals(401, segundaRespuesta.statusCode());

        assertTrue(
                segundaRespuesta.body()
                        .contains("NO_AUTENTICADO")
        );
    }

    @Test
    @Timeout(50)
    void conexionesFinalizadasLiberanElCupo()
            throws Exception {

        // El limite es de cinco conexiones simultaneas.
        // Se realizan seis conexiones consecutivas.
        for (int i = 0; i < 6; i++) {

            String token = generarTokenTemporal(5_000L);

            HttpResponse<String> respuesta =
                    conectar(token);

            assertEquals(
                    200,
                    respuesta.statusCode(),
                    "La conexion " + (i + 1)
                            + " deberia estar permitida"
            );

            assertTrue(
                    respuesta.body()
                            .contains("event:conectado")
            );
        }
    }

    @Test
    @Timeout(10)
    void conexionSinJwtDevuelve401()
            throws Exception {

        HttpResponse<String> respuesta = conectar(null);

        assertEquals(401, respuesta.statusCode());
    }

    @Test
    @Timeout(10)
    void conexionConJwtInvalidoDevuelve401()
            throws Exception {

        HttpResponse<String> respuesta =
                conectar("token-invalido");

        assertEquals(401, respuesta.statusCode());
    }

    @Test
    @Timeout(25)
    void desconexionAnticipadaPermiteVolverAConectar()
            throws Exception {

        String token = generarTokenTemporal(10_000L);

        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(
                        "http://localhost:"
                                + puerto
                                + "/api/notificaciones/stream"
                ))
                .timeout(Duration.ofSeconds(15))
                .header("Accept", "text/event-stream")
                .header("Authorization", "Bearer " + token)
                .GET()
                .build();

        HttpResponse<InputStream> respuesta = cliente.send(
                request,
                HttpResponse.BodyHandlers.ofInputStream()
        );

        assertEquals(200, respuesta.statusCode());

        // Recibir el evento inicial y cerrar anticipadamente
        // la conexion, simulando el cierre del navegador.
        try (BufferedReader lector = new BufferedReader(
                new InputStreamReader(
                        respuesta.body(),
                        StandardCharsets.UTF_8
                )
        )) {

            assertEquals(
                    "event:conectado",
                    lector.readLine()
            );

            assertEquals(
                    "data:actualizar",
                    lector.readLine()
            );
        }

        // Una desconexion no debe impedir que el usuario
        // vuelva a establecer una conexion autenticada.
        String nuevoToken = generarTokenTemporal(5_000L);

        HttpResponse<String> nuevaRespuesta =
                conectar(nuevoToken);

        assertEquals(200, nuevaRespuesta.statusCode());

        assertTrue(
                nuevaRespuesta.body()
                        .contains("event:conectado")
        );
    }
}