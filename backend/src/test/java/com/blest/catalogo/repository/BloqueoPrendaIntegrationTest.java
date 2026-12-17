package com.blest.catalogo.repository;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.concurrent.CompletableFuture;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataAccessException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.support.TransactionTemplate;

import com.blest.TestcontainersConfiguration;

/**
 * PrendaRepository.bloquear de verdad bloquea la fila en Postgres: mientras una transacción la tiene,
 * otra no puede tomarla. Es lo que evita que dos pedidos simultáneos sobre la misma prenda (dos subidas
 * de fotos, quitar la última variante mientras se activa) se pisen las reglas.
 *
 * No es @Transactional: la prenda se inserta y se confirma antes, para que la otra conexión la vea.
 */
@SpringBootTest
@Import(TestcontainersConfiguration.class)
class BloqueoPrendaIntegrationTest {

    @Autowired
    private PrendaRepository repository;

    @Autowired
    private JdbcTemplate jdbc;

    @Autowired
    private TransactionTemplate transaccion;

    private Long prendaId;

    @BeforeEach
    void crearPrenda() {
        prendaId = jdbc.queryForObject("""
                INSERT INTO prenda (nombre, precio, categoria_id, creado_en, actualizado_en)
                VALUES ('Top bloqueado', 1000, (SELECT id FROM categoria WHERE nombre = 'Tops'), now(), now())
                RETURNING id
                """, Long.class);
    }

    @AfterEach
    void borrarPrenda() {
        jdbc.update("DELETE FROM prenda WHERE id = ?", prendaId);
    }

    /** Lo que haría un segundo pedido a la vez: intentar tomar la misma fila, sin esperar (NOWAIT). */
    private void tomarDesdeOtraConexion() {
        CompletableFuture.runAsync(() -> jdbc.queryForObject(
                "SELECT id FROM prenda WHERE id = ? FOR UPDATE NOWAIT", Long.class, prendaId)).join();
    }

    @Test
    void mientrasUnaTransaccionLaTieneBloqueadaOtraNoPuedeTomarla() {
        transaccion.executeWithoutResult(estado -> {
            assertThat(repository.bloquear(prendaId)).contains(prendaId);

            assertThatThrownBy(this::tomarDesdeOtraConexion)
                    .hasCauseInstanceOf(DataAccessException.class); // "could not obtain lock on row"
        });
    }

    @Test
    void alTerminarLaTransaccionSeLibera() {
        transaccion.executeWithoutResult(estado -> repository.bloquear(prendaId));

        tomarDesdeOtraConexion(); // ya no está bloqueada: no falla
    }

    @Test
    void unaPrendaQueNoExisteDevuelveVacio() {
        transaccion.executeWithoutResult(estado -> assertThat(repository.bloquear(999_999L)).isEmpty());
    }
}
