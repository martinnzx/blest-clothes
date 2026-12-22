const ZONA_ARGENTINA = 'America/Argentina/Buenos_Aires';

const formatoIsoArgentina = new Intl.DateTimeFormat('en-CA', {
  timeZone: ZONA_ARGENTINA,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

/**
 * Devuelve "hoy" en formato ISO ("2026-12-21") usando la zona horaria de Argentina.
 * Evita que a partir de las 21:00 AR figure el día siguiente (RN-6).
 */
export function hoyEnArgentina(ahora: Date = new Date()): string {
  const partes = formatoIsoArgentina.formatToParts(ahora);
  const anio = partes.find((p) => p.type === 'year')!.value;
  const mes = partes.find((p) => p.type === 'month')!.value;
  const dia = partes.find((p) => p.type === 'day')!.value;
  return `${anio}-${mes}-${dia}`;
}

/**
 * Convierte "2026-12-21" en "21/12/2026" partiendo el texto.
 * No usa new Date("2026-12-21") porque JS lo interpreta como UTC y en Argentina muestra el día anterior.
 */
export function formatearFecha(iso: string): string {
  const [anio, mes, dia] = iso.split('-');
  if (!anio || !mes || !dia) {
    return iso;
  }
  return `${dia}/${mes}/${anio}`;
}
