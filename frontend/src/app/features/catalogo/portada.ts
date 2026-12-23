/**
 * La portada del inicio (RN-1 del rediseño visual): la foto, los textos y a qué categoría lleva, en un solo lugar.
 * Hoy se cambia acá; que la dueña la edite desde el panel es la 008.
 */
export const PORTADA = {
  /** Provisoria: una imagen lisa. Falta la foto que confirme la dueña (vertical, de 1200 px de ancho o más). */
  imagen: '/portada.svg',
  /** Qué se ve en la foto, para el lector de pantalla. Vacío mientras sea una imagen lisa. */
  descripcion: '',
  /** El salto de línea se respeta. */
  titulo: 'Noches\nde encaje',
  enlace: 'Ver vestidos',
  /** Por nombre y no por id: el id puede ser otro en producción. */
  categoria: 'Vestidos',
} as const;
