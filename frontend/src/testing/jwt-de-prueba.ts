/**
 * Arma un JWT "de juguete" para los tests: el contenido es real (se puede leer),
 * pero la firma es inventada. Alcanza para el frontend, que solo LEE el vencimiento.
 */
export function jwtDePrueba(venceEnSegundos: number, email = 'admin@blest.local'): string {
  const base64url = (objeto: object) =>
    btoa(JSON.stringify(objeto)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const exp = Math.floor(Date.now() / 1000) + venceEnSegundos;
  return `${base64url({ alg: 'HS256' })}.${base64url({ sub: email, exp })}.firma-de-mentira`;
}
