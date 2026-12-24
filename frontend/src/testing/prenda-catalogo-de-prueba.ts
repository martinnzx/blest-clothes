import {
  AvisoStock,
  PrendaCatalogo,
  VarianteCatalogo,
} from '../app/features/catalogo/catalogo-api';

/** Una prenda del catálogo para los tests, con lo que se le cambie. */
export function prendaCatalogo(cambios: Partial<PrendaCatalogo> = {}): PrendaCatalogo {
  return {
    id: 7,
    nombre: 'Top morley',
    descripcion: 'De algodón con lycra.',
    categoriaId: 3,
    categoria: 'Tops',
    precio: 18000,
    fotos: [
      {
        id: 1,
        orden: 1,
        url: '/api/public/fotos/a.jpg',
        urlMiniatura: '/api/public/fotos/a-min.jpg',
      },
      {
        id: 2,
        orden: 2,
        url: '/api/public/fotos/b.jpg',
        urlMiniatura: '/api/public/fotos/b-min.jpg',
      },
    ],
    variantes: [],
    sinStock: false,
    ...cambios,
  };
}

/** Una variante: S, M o L, en Negro o Blanco. */
export function variante(
  talle: string,
  color: string,
  disponible: boolean,
  aviso: AvisoStock | null = null,
): VarianteCatalogo {
  const talles: Record<string, number> = { S: 1, M: 2, L: 3 };
  const colores: Record<string, number> = { Negro: 20, Blanco: 21 };
  return {
    talleId: talles[talle],
    talle,
    talleOrden: talles[talle],
    colorId: colores[color],
    color,
    muestra: color === 'Negro' ? '#000000' : '#FFFFFF',
    disponible,
    aviso,
  };
}
