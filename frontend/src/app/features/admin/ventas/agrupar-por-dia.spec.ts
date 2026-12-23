import { agruparPorDia } from './agrupar-por-dia';
import { VentaTarjeta } from './ventas-api';

describe('agruparPorDia', () => {
  const HOY = '2026-12-21';
  const venta = (id: number, fecha: string): VentaTarjeta => ({
    id,
    fecha,
    total: 1000,
    unidades: 1,
    anulada: false,
  });
  const titulos = (ventas: VentaTarjeta[], hoy = HOY) =>
    agruparPorDia(ventas, hoy).map((dia) => `${dia.titulo}: ${dia.ventas.map((v) => v.id)}`);

  it('dice "Hoy", "Ayer" y después la fecha', () => {
    expect(
      titulos([
        venta(5, '2026-12-21'),
        venta(4, '2026-12-21'),
        venta(3, '2026-12-20'),
        venta(2, '2026-12-19'),
      ]),
    ).toEqual(['Hoy: 5,4', 'Ayer: 3', 'Sábado 19 de diciembre: 2']);
  });

  it('suma el año si no es el actual', () => {
    expect(titulos([venta(1, '2025-12-19')])).toEqual(['Viernes 19 de diciembre de 2025: 1']);
  });

  it('el 1 de enero, ayer es del año pasado', () => {
    expect(titulos([venta(1, '2026-12-31')], '2027-01-01')).toEqual(['Ayer: 1']);
  });

  it('un día cortado por "Ver más" no se repite', () => {
    const primera = [venta(4, '2026-12-20'), venta(3, '2026-12-19')];
    const segunda = [venta(2, '2026-12-19'), venta(1, '2026-12-18')];
    expect(titulos([...primera, ...segunda])).toEqual([
      'Ayer: 4',
      'Sábado 19 de diciembre: 3,2',
      'Viernes 18 de diciembre: 1',
    ]);
  });

  it('sin ventas no hay días', () => {
    expect(agruparPorDia([], HOY)).toEqual([]);
  });
});
