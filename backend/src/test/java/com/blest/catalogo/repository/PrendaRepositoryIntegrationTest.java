package com.blest.catalogo.repository;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;

import org.hibernate.SessionFactory;
import org.hibernate.stat.Statistics;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jdbc.test.autoconfigure.AutoConfigureTestDatabase;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.context.annotation.Import;
import org.springframework.jdbc.core.JdbcTemplate;

import com.blest.TestcontainersConfiguration;
import com.blest.catalogo.domain.Categoria;
import com.blest.catalogo.domain.Color;
import com.blest.catalogo.domain.FotoPrenda;
import com.blest.catalogo.domain.Prenda;
import com.blest.catalogo.domain.Talle;
import com.blest.catalogo.domain.Variante;

/**
 * Las entidades de la prenda contra Postgres real: el cascade, el orphanRemoval y el detalle
 * en una sola consulta. Usa los datos iniciales de la V3 (Tops, S, M, Negro, Blanco...).
 *
 * TestEntityManager.flush() manda los INSERT/UPDATE pendientes a la base, y clear() vacía la memoria
 * de Hibernate: así lo que se lee después viene de verdad de la base y no de lo que ya tenía cargado.
 */
@DataJpaTest
@AutoConfigureTestDatabase(replace = AutoConfigureTestDatabase.Replace.NONE)
@Import(TestcontainersConfiguration.class)
class PrendaRepositoryIntegrationTest {

    private static final Instant AHORA = Instant.parse("2026-12-17T15:00:00Z");

    @Autowired
    private PrendaRepository repository;

    @Autowired
    private TestEntityManager em;

    @Autowired
    private JdbcTemplate jdbc;

    private <T> T buscar(Class<T> tipo, String nombre) {
        return em.getEntityManager()
                .createQuery("SELECT x FROM " + tipo.getSimpleName() + " x WHERE x.nombre = :nombre", tipo)
                .setParameter("nombre", nombre)
                .getSingleResult();
    }

    /** "Top morley" (ejemplo de la spec) con 3 variantes y 2 fotos, ya guardada y con la memoria limpia. */
    private Long guardarTopMorley() {
        Talle s = buscar(Talle.class, "S");
        Talle m = buscar(Talle.class, "M");
        Color negro = buscar(Color.class, "Negro");
        Color blanco = buscar(Color.class, "Blanco");

        Prenda top = new Prenda("Top morley", "Morley de algodón", 18000, buscar(Categoria.class, "Tops"), AHORA);
        top.agregarVariante(new Variante(s, negro, 3));
        top.agregarVariante(new Variante(m, negro, 0));
        top.agregarVariante(new Variante(m, blanco, 5));
        top.agregarFoto(new FotoPrenda("foto-espalda", 2)); // se agregan desordenadas a propósito
        top.agregarFoto(new FotoPrenda("foto-frente", 1));

        Long id = repository.save(top).getId(); // un solo save: variantes y fotos se guardan por el cascade
        em.flush();
        em.clear();
        return id;
    }

    private int contar(String tabla, Long prendaId) {
        return jdbc.queryForObject("SELECT count(*) FROM " + tabla + " WHERE prenda_id = ?", Integer.class, prendaId);
    }

    @Test
    void guardarLaPrendaGuardaSusVariantesYFotos() {
        Long id = guardarTopMorley();

        assertThat(contar("variante", id)).isEqualTo(3);
        assertThat(contar("foto_prenda", id)).isEqualTo(2);
    }

    @Test
    void unaPrendaNuevaNaceInactivaConSusFechas() {
        Prenda top = repository.findById(guardarTopMorley()).orElseThrow();

        assertThat(top.isActiva()).isFalse();
        assertThat(top.getCreadoEn()).isEqualTo(AHORA);
        assertThat(top.getActualizadoEn()).isEqualTo(AHORA);
    }

    @Test
    void elDetalleTraeTodoEnUnaSolaConsulta() {
        Long id = guardarTopMorley();
        Statistics estadisticas = em.getEntityManager().getEntityManagerFactory()
                .unwrap(SessionFactory.class).getStatistics();
        estadisticas.setStatisticsEnabled(true);
        estadisticas.clear();

        try {
            Prenda top = repository.findDetalleById(id).orElseThrow();
            em.clear(); // desconecta la prenda: si algo no vino en la consulta, leerlo ahora daría LazyInitializationException

            assertThat(top.getCategoria().getNombre()).isEqualTo("Tops");
            assertThat(top.getVariantes()).hasSize(3)
                    .extracting(v -> v.getTalle().getNombre() + " " + v.getColor().getNombre() + " (" + v.getStock() + ")")
                    .containsExactly("S Negro (3)", "M Negro (0)", "M Blanco (5)");
            assertThat(top.getFotos())
                    .extracting(FotoPrenda::getClave)
                    .containsExactly("foto-frente", "foto-espalda"); // ordenadas por "orden": la portada primero
            assertThat(estadisticas.getPrepareStatementCount()).isEqualTo(1);
        } finally {
            estadisticas.setStatisticsEnabled(false);
        }
    }

    @Test
    void quitarUnaVarianteLaBorraDeLaBase() { // orphanRemoval
        Long id = guardarTopMorley();
        Prenda top = repository.findDetalleById(id).orElseThrow();
        Variante mNegro = top.getVariantes().stream()
                .filter(v -> v.getStock() == 0)
                .findFirst().orElseThrow();

        top.quitarVariante(mNegro); // sin delete(): sacarla del Set alcanza
        em.flush();

        assertThat(contar("variante", id)).isEqualTo(2);
    }

    @Test
    void borrarLaPrendaBorraSusVariantesYFotos() { // cascade
        Long id = guardarTopMorley();

        repository.deleteById(id);
        em.flush();

        assertThat(repository.findById(id)).isEmpty();
        assertThat(contar("variante", id)).isZero();
        assertThat(contar("foto_prenda", id)).isZero();
    }

    @Test
    void losMetodosAyudantesEnganchanLosDosLados() {
        Prenda top = new Prenda("Top", null, 1000, buscar(Categoria.class, "Tops"), AHORA);
        Variante variante = new Variante(buscar(Talle.class, "S"), buscar(Color.class, "Negro"), 1);

        top.agregarVariante(variante);
        assertThat(top.getVariantes()).containsExactly(variante);
        assertThat(variante.getPrenda()).isSameAs(top);

        top.quitarVariante(variante);
        assertThat(top.getVariantes()).isEmpty();
        assertThat(variante.getPrenda()).isNull();
    }
}
