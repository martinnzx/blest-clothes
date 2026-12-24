import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';

import { DESDE_LA_LISTA, VolverA, VolverALista } from './volver-a-lista';

@Component({ selector: 'test-otra', template: '' })
class OtraFalsa {}

@Component({
  selector: 'test-prenda',
  imports: [VolverA],
  template: '<a appVolverA="/admin/prendas">Volver a Prendas</a>',
})
class PrendaFalsa {}

@Component({
  selector: 'test-venta',
  imports: [VolverA],
  template: '<a appVolverA="/admin/ventas">Volver a Ventas</a>',
})
class VentaFalsa {}

const FILTRADA = '/admin/prendas?categoriaId=3&estado=activas';

describe('Volver a la lista del panel', () => {
  /** Como si se cortara la señal al descargar la pantalla de la lista. */
  let sinSenal: boolean;
  let harness: RouterTestingHarness;
  let router: Router;

  beforeEach(() => {
    sinSenal = false;
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'admin', component: OtraFalsa },
          { path: 'admin/prendas', component: OtraFalsa },
          { path: 'admin/prendas/:id', component: PrendaFalsa },
          {
            path: 'admin/ventas',
            loadComponent: () =>
              sinSenal ? Promise.reject(new Error('sin señal')) : Promise.resolve(OtraFalsa),
          },
          { path: 'admin/ventas/:id', component: VentaFalsa },
        ]),
      ],
    });
  });

  async function abrir(...urls: [string, object?][]) {
    harness = await RouterTestingHarness.create();
    router = TestBed.inject(Router);
    router.setUpLocationChangeListener(); // en la app lo hace el arranque: sin esto no se entera del Atrás
    for (const [url, state] of urls) await router.navigateByUrl(url, { state });
    await harness.fixture.whenStable();
  }

  const flecha = () => harness.routeNativeElement!.querySelector('a')!;

  it('si entró desde la lista, vuelve con los mismos filtros (CA-57)', async () => {
    await abrir([FILTRADA], ['/admin/prendas/7', DESDE_LA_LISTA]);
    expect(flecha().getAttribute('href')).toBe('/admin/prendas');

    flecha().click();

    await vi.waitFor(() => expect(router.url).toBe(FILTRADA));
  });

  it('un doble toque no saca también de la lista', async () => {
    await abrir(['/admin'], [FILTRADA], ['/admin/prendas/7', DESDE_LA_LISTA]);
    const link = flecha();

    link.click();
    link.click();

    await vi.waitFor(() => expect(router.url).toBe(FILTRADA));
    await harness.fixture.whenStable();
    expect(router.url).toBe(FILTRADA);
  });

  it('si entró desde el inicio del panel, va a la lista y no al inicio', async () => {
    await abrir(['/admin'], ['/admin/prendas/7']);

    flecha().click();

    await vi.waitFor(() => expect(router.url).toBe('/admin/prendas'));
  });

  it('al crear una prenda, la que reemplaza al formulario también vuelve a la lista filtrada', async () => {
    await abrir([FILTRADA], ['/admin/prendas/nueva', DESDE_LA_LISTA]);
    await router.navigate(['/admin/prendas', 7], {
      replaceUrl: true,
      state: TestBed.inject(VolverALista).estado(),
    });
    await harness.fixture.whenStable();

    TestBed.inject(VolverALista).ir('/admin/prendas');

    await vi.waitFor(() => expect(router.url).toBe(FILTRADA));
  });

  it('si no se pudo volver porque se cortó la señal, se puede tocar de nuevo', async () => {
    await abrir(['/admin/ventas/5']);
    sinSenal = true;
    const fallo = vi.fn();
    const original = router.navigateByUrl.bind(router);
    vi.spyOn(router, 'navigateByUrl').mockImplementation(async (...datos) => {
      try {
        return await original(...datos);
      } catch {
        fallo(); // en la app, el error termina en la consola
        return false;
      }
    });

    flecha().click();
    await vi.waitFor(() => expect(fallo).toHaveBeenCalled());
    expect(router.url).toBe('/admin/ventas/5');

    sinSenal = false;
    flecha().click();
    await vi.waitFor(() => expect(router.url).toBe('/admin/ventas'));
  });

  it('con Ctrl no navega acá: el navegador lo abre en otra pestaña', async () => {
    await abrir([FILTRADA], ['/admin/prendas/7', DESDE_LA_LISTA]);
    const evento = new MouseEvent('click', { ctrlKey: true, bubbles: true, cancelable: true });
    let frenado = true;
    // jsdom no abre pestañas: se mira si el click quedó en manos del navegador
    harness.fixture.nativeElement.addEventListener('click', (e: Event) => {
      frenado = e.defaultPrevented;
      e.preventDefault();
    });

    flecha().dispatchEvent(evento);

    expect(frenado).toBe(false);
    expect(router.url).toBe('/admin/prendas/7');
  });
});
