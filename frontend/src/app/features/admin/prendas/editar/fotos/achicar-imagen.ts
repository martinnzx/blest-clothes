import { Service } from '@angular/core';

/** El lado más largo de la foto que se sube. El backend guarda la grande con esta misma medida. */
export const LADO_MAXIMO = 1600;
/** Calidad del JPEG (0 a 1): 0,85 se ve igual a simple vista y pesa mucho menos. */
const CALIDAD = 0.85;

export const NO_SE_PUDO_LEER = 'No pudimos leer esa foto. Probá con otra (JPEG o PNG).';

/**
 * Las medidas para que el lado más largo no pase de `maximo`, sin deformar la foto.
 * Si ya es más chica, queda igual (nunca se agranda).
 */
export function medidasAchicadas(
  ancho: number,
  alto: number,
  maximo = LADO_MAXIMO,
): { ancho: number; alto: number } {
  const escala = Math.min(1, maximo / Math.max(ancho, alto));
  return { ancho: Math.round(ancho * escala), alto: Math.round(alto * escala) };
}

/**
 * Achica una foto en el navegador antes de subirla, y la convierte a JPEG.
 *
 * - Una foto de 4 MB del celular viaja en unos 300 KB: rinde con datos móviles.
 * - Cualquier formato que el navegador sepa abrir (HEIC en iPhone, WebP) sale como JPEG, que es lo
 *   que acepta el backend (ver MEMORY.md).
 * - createImageBitmap lee la orientación EXIF: la foto sacada con el celular de costado sale derecha.
 *
 * Es un servicio (y no una función suelta) para poder reemplazarlo en los tests: el navegador de los
 * tests (jsdom) no tiene canvas de verdad.
 */
@Service()
export class AchicarImagen {
  async achicar(archivo: Blob): Promise<Blob> {
    let imagen: ImageBitmap;
    try {
      imagen = await createImageBitmap(archivo, { imageOrientation: 'from-image' });
    } catch {
      throw new Error(NO_SE_PUDO_LEER); // no es una imagen, o es un formato que este navegador no abre
    }
    const { ancho, alto } = medidasAchicadas(imagen.width, imagen.height);
    const canvas = document.createElement('canvas');
    canvas.width = ancho;
    canvas.height = alto;
    const lienzo = canvas.getContext('2d')!;
    lienzo.fillStyle = '#FFFFFF'; // un PNG transparente queda con fondo blanco, no negro
    lienzo.fillRect(0, 0, ancho, alto);
    lienzo.drawImage(imagen, 0, 0, ancho, alto);
    imagen.close();

    return new Promise((resolver, rechazar) =>
      canvas.toBlob(
        (jpeg) => (jpeg ? resolver(jpeg) : rechazar(new Error(NO_SE_PUDO_LEER))),
        'image/jpeg',
        CALIDAD,
      ),
    );
  }
}
