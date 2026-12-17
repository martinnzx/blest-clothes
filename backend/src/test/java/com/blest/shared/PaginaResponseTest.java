package com.blest.shared;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;

class PaginaResponseTest {

    @Test
    void copiaLosDatosDeUnaPaginaIntermedia() {
        // página 1 (la segunda) de a 2, con 5 elementos en total: quedan más
        var page = new PageImpl<>(List.of("c", "d"), PageRequest.of(1, 2), 5);

        PaginaResponse<String> pagina = PaginaResponse.de(page);

        assertThat(pagina.contenido()).containsExactly("c", "d");
        assertThat(pagina.pagina()).isEqualTo(1);
        assertThat(pagina.tamanio()).isEqualTo(2);
        assertThat(pagina.totalElementos()).isEqualTo(5);
        assertThat(pagina.ultima()).isFalse();
    }

    @Test
    void marcaLaUltimaPagina() {
        var page = new PageImpl<>(List.of("e"), PageRequest.of(2, 2), 5);

        assertThat(PaginaResponse.de(page).ultima()).isTrue();
    }
}
