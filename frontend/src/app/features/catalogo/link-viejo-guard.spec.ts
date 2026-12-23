import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { linkViejoGuard } from './link-viejo-guard';

@Component({ template: '' })
class Pantalla {}

describe('linkViejoGuard', () => {
  async function abrir(direccion: string): Promise<string> {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: '', pathMatch: 'full', component: Pantalla, canActivate: [linkViejoGuard] },
          { path: 'prendas', component: Pantalla },
        ]),
      ],
    });
    await RouterTestingHarness.create(direccion);
    return TestBed.inject(Router).url;
  }

  it('un link viejo con filtros va al catálogo con todos ellos (CA-20)', async () => {
    expect(await abrir('/?categoriaId=3&orden=precio-asc')).toBe(
      '/prendas?categoriaId=3&orden=precio-asc',
    );
  });

  it.each(['q=top', 'talleId=1&talleId=2', 'colorId=4'])('reconoce "%s"', async (filtro) => {
    expect(await abrir(`/?${filtro}`)).toBe(`/prendas?${filtro}`);
  });

  it('lo que suman Instagram o Facebook abre el inicio (CA-21)', async () => {
    expect(await abrir('/?fbclid=abc')).toBe('/?fbclid=abc');
  });

  it('con filtros y fbclid juntos va al catálogo, sin perder ninguno', async () => {
    expect(await abrir('/?fbclid=abc&categoriaId=3')).toBe('/prendas?fbclid=abc&categoriaId=3');
  });

  it('sin parámetros abre el inicio', async () => {
    expect(await abrir('/')).toBe('/');
  });
});
