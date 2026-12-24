import { Location } from '@angular/common';
import { Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter, withRouterConfig } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { simularDialogo } from '../../../testing/dialogo-de-prueba';
import { DESDE_LA_LISTA, VolverALista } from '../../features/admin/layout/volver-a-lista';
import { atrasCierraHoja } from './atras-cierra-hoja';
import { Confirmacion, HojaConfirmacion } from './confirmacion';
import { Hoja } from './hoja';

@Component({ template: '' })
class InicioFalso {}

@Component({
  imports: [Hoja, HojaConfirmacion],
  template: `
    <app-hoja #filtros titulo="t"><h2 id="t">Filtros</h2></app-hoja>
    <app-confirmacion />
  `,
})
class PrendasFalsa {
  readonly filtros = viewChild.required<Hoja>('filtros');
}

describe('El Atrás con una hoja abierta', () => {
  let harness: RouterTestingHarness;
  let router: Router;

  beforeAll(simularDialogo);

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [
            {
              path: '',
              canActivateChild: [atrasCierraHoja],
              children: [
                { path: '', pathMatch: 'full', component: InicioFalso },
                {
                  path: 'prendas',
                  runGuardsAndResolvers: 'always',
                  component: PrendasFalsa,
                },
              ],
            },
          ],
          withRouterConfig({ canceledNavigationResolution: 'computed' }),
        ),
      ],
    });
  });

  async function abrir(...urls: string[]) {
    harness = await RouterTestingHarness.create();
    router = TestBed.inject(Router);
    router.setUpLocationChangeListener(); // en la app lo hace el arranque: sin esto no se entera del Atrás
    for (const url of urls) await router.navigateByUrl(url);
    await harness.fixture.whenStable();
    return harness.routeDebugElement!.componentInstance as PrendasFalsa;
  }

  const atras = async () => {
    TestBed.inject(Location).back();
    await new Promise((r) => setTimeout(r, 30));
    await harness.fixture.whenStable();
  };
  const direccion = () => [router.url, TestBed.inject(Location).path()];

  it('cierra solo la hoja, y el Atrás siguiente sí cambia de pantalla', async () => {
    const pantalla = await abrir('/', '/prendas');
    pantalla.filtros().abrir();

    await atras();
    expect(pantalla.filtros().estaAbierta()).toBe(false);
    expect(direccion()).toEqual(['/prendas', '/prendas']);

    await atras();
    expect(router.url).toBe('/');
  });

  it('también si atrás está la misma pantalla con otros filtros', async () => {
    const pantalla = await abrir('/prendas?categoriaId=3', '/prendas');
    pantalla.filtros().abrir();

    await atras();

    expect(pantalla.filtros().estaAbierta()).toBe(false);
    expect(direccion()).toEqual(['/prendas', '/prendas']);
  });

  it('en una confirmación, la respuesta es que no', async () => {
    await abrir('/', '/prendas');
    const respuesta = TestBed.inject(Confirmacion).preguntar({
      titulo: '¿Salir?',
      accion: 'Salir',
    });
    await harness.fixture.whenStable();

    await atras();

    expect(await respuesta).toBe(false);
    expect(direccion()).toEqual(['/prendas', '/prendas']);
  });

  it('volver a la lista desde el código no se confunde con el Atrás: cierra la hoja y vuelve', async () => {
    const pantalla = await abrir('/');
    await router.navigateByUrl('/prendas', { state: DESDE_LA_LISTA });
    await harness.fixture.whenStable();
    expect(pantalla).toBeInstanceOf(InicioFalso);
    (harness.routeDebugElement!.componentInstance as PrendasFalsa).filtros().abrir();

    TestBed.inject(VolverALista).ir('/otra'); // por ejemplo, la prenda se terminó de borrar

    await vi.waitFor(() => expect(router.url).toBe('/'));
  });

  it('si no es el Atrás, cambia de pantalla aunque haya una hoja abierta', async () => {
    const pantalla = await abrir('/', '/prendas');
    pantalla.filtros().abrir();

    await router.navigateByUrl('/');

    expect(router.url).toBe('/');
  });
});
