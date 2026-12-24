import { TestBed } from '@angular/core/testing';

import { Miniatura } from './miniatura';

describe('Miniatura', () => {
  it('muestra la imagen con sus atributos cuando hay url', async () => {
    const fixture = TestBed.createComponent(Miniatura);
    fixture.componentRef.setInput('url', '/api/public/fotos/abc-min.jpg');
    await fixture.whenStable();

    const img = fixture.nativeElement.querySelector('img') as HTMLImageElement | null;
    expect(img).not.toBeNull();
    expect(img!.getAttribute('src')).toBe('/api/public/fotos/abc-min.jpg');
    expect(img!.getAttribute('width')).toBe('72');
    expect(img!.getAttribute('height')).toBe('90');
    expect(img!.getAttribute('loading')).toBe('lazy');
    expect(img!.getAttribute('alt')).toBe('');
    expect(fixture.nativeElement.textContent).not.toContain('Sin foto');
  });

  it('muestra "Sin foto" cuando la url es null', async () => {
    const fixture = TestBed.createComponent(Miniatura);
    fixture.componentRef.setInput('url', null);
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('img')).toBeNull();
    expect(fixture.nativeElement.textContent).toContain('Sin foto');
  });

  it.each(['chica', 'grande', 'completa'] as const)(
    'en tamaño %s, el lugar sin foto mide lo mismo que la foto',
    async (tamanio) => {
      const medidas = (elemento: Element | null) =>
        [...elemento!.classList].filter((clase) => /^(h|w|aspect)-/.test(clase)).sort();
      const fixture = TestBed.createComponent(Miniatura);
      fixture.componentRef.setInput('tamanio', tamanio);
      fixture.componentRef.setInput('url', '/api/public/fotos/abc-min.jpg');
      await fixture.whenStable();
      const conFoto = medidas(fixture.nativeElement.querySelector('img'));

      fixture.componentRef.setInput('url', null);
      await fixture.whenStable();

      expect(conFoto).toHaveLength(2);
      expect(medidas(fixture.nativeElement.querySelector('div'))).toEqual(conFoto);
    },
  );
});
