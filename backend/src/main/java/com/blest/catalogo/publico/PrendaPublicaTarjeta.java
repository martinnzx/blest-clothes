package com.blest.catalogo.publico;

/**
 * Una prenda en la grilla del catálogo público (HU-003.1). La usa el listado (T02).
 * Sin stock, sin categoría y sin fechas: solo lo que muestra la tarjeta (RN-2).
 *
 * @param portadaUrl la foto mediana de la primera foto (una prenda activa siempre tiene al menos una)
 * @param sinStock   true si ninguna variante tiene stock: la tarjeta lleva la etiqueta "Sin stock" (CA-4)
 */
public record PrendaPublicaTarjeta(Long id, String nombre, int precio, String portadaUrl, boolean sinStock) {
}
