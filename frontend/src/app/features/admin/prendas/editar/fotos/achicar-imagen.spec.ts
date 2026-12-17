import { medidasAchicadas } from './achicar-imagen';

describe('medidasAchicadas', () => {
  it('una foto vertical del celular queda con el lado largo en 1600 px, sin deformarse', () => {
    expect(medidasAchicadas(3024, 4032)).toEqual({ ancho: 1200, alto: 1600 });
  });

  it('una foto horizontal también', () => {
    expect(medidasAchicadas(4000, 3000)).toEqual({ ancho: 1600, alto: 1200 });
  });

  it('una foto más chica no se agranda', () => {
    expect(medidasAchicadas(800, 600)).toEqual({ ancho: 800, alto: 600 });
  });
});
