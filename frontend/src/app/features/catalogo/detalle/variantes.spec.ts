import { variante } from '../../../../testing/prenda-catalogo-de-prueba';
import { coloresDe, quedanPocas, tallesDe } from './variantes';

describe('Elegir talle y color', () => {
  // M negro agotado, L negro con stock, M blanco con pocas, S blanco agotado
  const variantes = [
    variante('L', 'Negro', true),
    variante('M', 'Negro', false),
    variante('M', 'Blanco', true, true),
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

  it('avisa que quedan pocas solo con talle y color elegidos', () => {
    expect(quedanPocas(variantes, 2, 21)).toBe(true); // M blanco
    expect(quedanPocas(variantes, 3, 20)).toBe(false); // L negro tiene bastantes
    expect(quedanPocas(variantes, 2, null)).toBe(false);
    expect(quedanPocas(variantes, null, 21)).toBe(false);
  });
});
