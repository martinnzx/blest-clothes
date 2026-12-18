import { PrendaDetalle } from '../app/features/admin/prendas/prendas-api';

/** Una prenda guardada, como la devuelve el backend. Se le pueden pisar los campos que haga falta. */
export function prendaDePrueba(cambios: Partial<PrendaDetalle> = {}): PrendaDetalle {
  return {
    id: 7,
    nombre: 'Top morley',
    descripcion: null,
    precio: 18000,
    categoria: { id: 1, nombre: 'Tops' },
    activa: false,
    creadoEn: '2026-12-17T10:00:00Z',
    actualizadoEn: '2026-12-17T10:00:00Z',
    variantes: [],
    fotos: [],
    ...cambios,
  };
}
