package com.blest.catalogo.dto;

import com.blest.catalogo.domain.FotoPrenda;
import com.blest.catalogo.foto.FotoUrls;

/**
 * Una foto de una prenda, con sus dos URLs públicas (CA-22).
 *
 * @param orden        su lugar en la lista; la de orden 1 es la portada
 * @param url          la versión grande (hasta 1600 px), para la pantalla de la prenda
 * @param urlMiniatura la versión chica (hasta 400 px), para las tarjetas y las listas
 */
public record FotoResponse(Long id, int orden, String url, String urlMiniatura) {

    public static FotoResponse de(FotoPrenda foto) {
        return new FotoResponse(foto.getId(), foto.getOrden(),
                FotoUrls.urlGrande(foto.getClave()), FotoUrls.urlMiniatura(foto.getClave()));
    }
}
