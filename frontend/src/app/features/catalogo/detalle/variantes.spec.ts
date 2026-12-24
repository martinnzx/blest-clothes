import { variante } from '../../../../testing/prenda-catalogo-de-prueba';
import { avisoDe, coloresDe, tallesDe } from './variantes';

describe('Elegir talle y color', () => {
  // M negro agotado, L negro con 2, M blanco con 1, S blanco agotado
  const variantes = [
    variante('L', 'Negro', true, 'ULTIMAS_UNIDADES'),
    variante('M', 'Negro', false),
    variante('M', 'Blanco', true, 'ULTIMA_UNIDAD'),
    variante('S', 'Blanco', false),
  ];

  it('los talles van en su orden, sin repetir, y sin color elegido vale cualquier stock', () => {
    expect(tallesDe(variantes, null)).toEqual([
      { id: 1, nombre: 'S', elegible: false }, // ningún S tiene stock
      { id: 2, nombre: 'M', elegible: true }, // M blanco tiene
      { id: 3, nombre: 'L', elegible: true },
    ]);
  });

  it('con un color elegido se tachan los talles sin stock en ese color', () => {
    const conNegro = tallesDe(variantes, 20);

    expect(conNegro.find((t) => t.nombre === 'M')!.elegible).toBe(false); // M negro agotado
    expect(conNegro.find((t) => t.nombre === 'L')!.elegible).toBe(true);
  });

  it('con un talle elegido se tachan los colores sin stock en ese talle', () => {
    expect(coloresDe(variantes, null).map((c) => [c.nombre, c.elegible])).toEqual([
      ['Blanco', true],
      ['Negro', true],
    ]);
    expect(coloresDe(variantes, 2).map((c) => [c.nombre, c.elegible])).toEqual([
      ['Blanco', true],
      ['Negro', false],
    ]);
  });

  it('una prenda sin stock tiene todo tachado', () => {
    const agotada = [variante('M', 'Negro', false), variante('L', 'Blanco', false)];

    expect(tallesDe(agotada, null).every((t) => !t.elegible)).toBe(true);
    expect(coloresDe(agotada, null).every((c) => !c.elegible)).toBe(true);
  });

  it('avisa con talle y color elegidos: "Última unidad" con 1, "Últimas unidades" con 2', () => {
    expect(avisoDe(variantes, 2, 21)).toBe('Última unidad en este talle y color'); // M blanco
    expect(avisoDe(variantes, 3, 20)).toBe('Últimas unidades en este talle y color'); // L negro
    expect(avisoDe(variantes, 2, 20)).toBeNull(); // M negro: agotado, no hay nada que avisar
    expect(avisoDe(variantes, 2, null)).toBeNull();
    expect(avisoDe(variantes, null, 21)).toBeNull();
  });

  it('sin aviso del backend no avisa nada', () => {
    expect(avisoDe([variante('M', 'Negro', true)], 2, 20)).toBeNull();
  });
});
