import { formatearPrecio } from '../../shared/precio';

/**
 * El armado de los mensajes y links de WhatsApp (feature 004), como funciones puras sin Angular,
 * así se prueban solas (RN-6). El número, los textos y la URL viven acá en un solo lugar (RN-1).
 */

/** Número de Blest (+54 9 3885 25-5830) en formato wa.me: solo dígitos, con código de país y 9 (RN-1). */
export const NUMERO_WHATSAPP = '5493885255830';

/** Mensaje del link general del catálogo (CA-10). */
export const MENSAJE_GENERAL = '¡Hola! Tengo una consulta.';

export interface DatosMensaje {
  nombre: string;
  precio: number;
  url: string;
  sinStock: boolean;
  talle: string | null;
  color: string | null;
}

/**
 * Arma el mensaje prearmado para una prenda según si tiene stock y qué eligió la clienta
 * (CA-3, CA-4, CA-6 a CA-8, RN-4 y RN-5).
 */
export function mensajePrenda(datos: DatosMensaje): string {
  if (datos.sinStock) {
    return [
      '¡Hola! Vi esta prenda sin stock:',
      `*${datos.nombre}*`,
      '¿Va a volver a entrar?',
      datos.url,
    ].join('\n');
  }

  const lineas = [
    '¡Hola! Me interesa esta prenda:',
    `*${datos.nombre}* - ${formatearPrecio(datos.precio)}`,
  ];

  if (datos.talle && datos.color) {
    lineas.push(`Talle: ${datos.talle} · Color: ${datos.color}`);
  } else if (datos.talle) {
    lineas.push(`Talle: ${datos.talle}`, '¿En qué colores la tienen?');
  } else if (datos.color) {
    lineas.push(`Color: ${datos.color}`, '¿En qué talles la tienen?');
  } else {
    lineas.push('¿Qué talles y colores tienen?');
  }

  lineas.push(datos.url);
  return lineas.join('\n');
}

/** Arma el link a wa.me con el mensaje codificado para URL (RN-2). */
export function linkWhatsApp(mensaje: string): string {
  return `https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent(mensaje)}`;
}
