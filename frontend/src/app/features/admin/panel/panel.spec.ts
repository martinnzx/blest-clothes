import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { PrendasApi } from '../prendas/prendas-api';
import { VentasApi } from '../ventas/ventas-api';
import { Dashboard } from './dashboard-api';
import { Panel } from './panel';

describe('Panel de inicio', () => {
  let fixture: ComponentFixture<Panel>;
  let backend: HttpTestingController;

  const dashboard = (cambios: Partial<Dashboard> = {}): Dashboard => ({
    alertas: [],
    hoy: { cantidad: 2, total: 48000 },
    mes: { cantidad: 1, total: 18000 },
    masVendidas: [],
    ...cambios,
  });

  const pantalla = () => fixture.nativeElement as HTMLElement;
  const texto = () => pantalla().textContent ?? '';
  const estable = () => fixture.whenStable();

  const tieneBotonesPrincipales = () => {
    const links = [...pantalla().querySelectorAll('a')].map((a) => ({
      texto: a.textContent?.trim(),
      href: a.getAttribute('href'),
    }));
    expect(links).toContainEqual({ texto: 'Nueva venta', href: '/admin/ventas/nueva' });
    expect(links).toContainEqual({ texto: 'Cargar una prenda', href: '/admin/prendas/nueva' });
    expect(texto()).not.toContain('Ver mis prendas');
  };

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    backend = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
    backend.verify();
  });

  async function crear() {
    fixture = TestBed.createComponent(Panel);
    await estable();
  }

  it('muestra "Cargando…" al entrar con un solo pedido y los botones ya disponibles', async () => {
    await crear();

    expect(pantalla().querySelector('h1')!.textContent).toBe('Hoy');
    expect(texto()).not.toContain('$ 0'); // el dato todavía no llegó (CA-39)
    expect(texto()).toContain('Cargando…');
    tieneBotonesPrincipales();

    const req = backend.expectOne('/api/admin/dashboard');
    req.flush(dashboard());
    await estable();

    expect(texto()).not.toContain('Cargando…');
    expect(texto()).toContain('$ 48.000');
    expect(texto()).toContain('2 ventas');
    expect(texto()).toContain('$ 18.000');
    expect(texto()).toContain('1 venta');
    tieneBotonesPrincipales();

    const tarjetaHoy = pantalla().querySelector('a[href="/admin/ventas?periodo=hoy"]');
    const tarjetaMes = pantalla().querySelector('a[href="/admin/ventas?periodo=mes"]');
    expect(tarjetaHoy).not.toBeNull();
    expect(tarjetaMes).not.toBeNull();
  });

  it('si no hubo ventas muestra "$ 0" y "0 ventas"', async () => {
    await crear();
    backend
      .expectOne('/api/admin/dashboard')
      .flush(dashboard({ hoy: { cantidad: 0, total: 0 }, mes: { cantidad: 0, total: 0 } }));
    await estable();

    expect(texto()).toContain('$ 0');
    expect(texto()).toContain('0 ventas');
  });

  it('si falla la carga inicial muestra error sin ceros y "Reintentar" vuelve a pedir', async () => {
    await crear();
    backend.expectOne('/api/admin/dashboard').flush(null, { status: 500, statusText: 'Error' });
    await estable();

    expect(texto()).toContain('No pudimos cargar el inicio. Revisá la conexión y probá de nuevo.');
    expect(texto()).not.toContain('$ 0');
    expect(texto()).not.toContain('No hay nada para reponer.');
    tieneBotonesPrincipales();

    pantalla().querySelector<HTMLButtonElement>('[role="alert"] button')!.click();
    await estable();
    expect(texto()).toContain('Cargando…');

    backend.expectOne('/api/admin/dashboard').flush(dashboard());
    await estable();
    expect(pantalla().querySelector('[role="alert"]')).toBeNull();
    expect(texto()).toContain('$ 48.000');
  });

  it('al volver a ser visible recarga sin borrar los datos anteriores y al ocultarse no pide nada', async () => {
    await crear();
    backend
      .expectOne('/api/admin/dashboard')
      .flush(dashboard({ hoy: { cantidad: 1, total: 10000 } }));
    await estable();

    const espia = vi.spyOn(document, 'visibilityState', 'get');
    espia.mockReturnValue('hidden');
    document.dispatchEvent(new Event('visibilitychange'));
    await estable();
    backend.expectNone('/api/admin/dashboard');

    espia.mockReturnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    await estable();

    // Mientras viaja la recarga siguen visibles los datos viejos, sin "Cargando…"
    expect(texto()).toContain('$ 10.000');
    expect(texto()).not.toContain('Cargando…');

    backend
      .expectOne('/api/admin/dashboard')
      .flush(dashboard({ hoy: { cantidad: 3, total: 65000 } }));
    await estable();
    expect(texto()).toContain('$ 65.000');
    expect(texto()).toContain('3 ventas');
  });

  it('la fecha es la de los datos: cambia recién cuando llegan los del día nuevo (CA-37)', async () => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-23T02:30:00Z') }); // 23:30 en Argentina
    await crear();
    backend.expectOne('/api/admin/dashboard').flush(dashboard());
    await estable();
    expect(texto()).toContain('martes 22 de diciembre');

    vi.setSystemTime(new Date('2026-12-23T12:00:00Z'));
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    backend.expectOne('/api/admin/dashboard').flush(null, { status: 500, statusText: 'Error' });
    await estable();
    expect(texto()).toContain('martes 22 de diciembre'); // siguen siendo los datos de ayer

    pantalla().querySelector<HTMLButtonElement>('[role="alert"] button')!.click();
    backend.expectOne('/api/admin/dashboard').flush(dashboard());
    await estable();
    expect(texto()).toContain('miércoles 23 de diciembre');
  });

  it('si falla una recarga conserva los datos con aviso y "Reintentar" actualiza', async () => {
    await crear();
    backend
      .expectOne('/api/admin/dashboard')
      .flush(dashboard({ hoy: { cantidad: 1, total: 15000 } }));
    await estable();

    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    backend.expectOne('/api/admin/dashboard').flush(null, { status: 500, statusText: 'Error' });
    await estable();

    expect(texto()).toContain('No pudimos actualizar: estos datos pueden estar viejos.');
    expect(texto()).toContain('$ 15.000');
    tieneBotonesPrincipales();

    pantalla().querySelector<HTMLButtonElement>('[role="alert"] button')!.click();
    await estable();
    // Mientras viaja, los datos siguen viejos: el aviso no se va
    expect(texto()).toContain('estos datos pueden estar viejos');
    const boton = pantalla().querySelector<HTMLButtonElement>('[role="alert"] button')!;
    expect(boton.textContent).toContain('Actualizando…');
    expect(boton.disabled).toBe(true);

    backend
      .expectOne('/api/admin/dashboard')
      .flush(dashboard({ hoy: { cantidad: 2, total: 30000 } }));
    await estable();

    expect(pantalla().querySelector('[role="alert"]')).toBeNull();
    expect(texto()).toContain('$ 30.000');
  });

  it('dos recargas seguidas cancelan el primer pedido', async () => {
    await crear();
    backend.expectOne('/api/admin/dashboard').flush(dashboard());
    await estable();

    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    const primero = backend.expectOne('/api/admin/dashboard');

    document.dispatchEvent(new Event('visibilitychange'));
    const segundo = backend.expectOne('/api/admin/dashboard');

    expect(primero.cancelled).toBe(true);
    segundo.flush(dashboard({ hoy: { cantidad: 5, total: 99000 } }));
    await estable();
    expect(texto()).toContain('$ 99.000');
  });

  it('se recarga si termina una venta mientras el inicio está abierto', async () => {
    await crear();
    backend.expectOne('/api/admin/dashboard').flush(dashboard({ hoy: { cantidad: 0, total: 0 } }));
    await estable();

    TestBed.inject(VentasApi)
      .registrar({ clave: 'c', fecha: '2026-12-22', total: 20000, medioPago: null, lineas: [] })
      .subscribe({ error: () => undefined });
    backend
      .expectOne({ method: 'POST', url: '/api/admin/ventas' })
      .error(new ProgressEvent('error'));
    await estable();

    backend
      .expectOne('/api/admin/dashboard')
      .flush(dashboard({ hoy: { cantidad: 1, total: 20000 } }));
    await estable();
    expect(texto()).toContain('$ 20.000');
  });

  it('se recarga si el stock se termina de guardar con el inicio ya abierto (CA-8)', async () => {
    // La dueña escribe el stock y toca "Inicio": el PUT sale antes y termina después que el GET
    TestBed.inject(PrendasApi).cambiarStock(7, 3, 5, 1).subscribe();
    const guardado = backend.expectOne('/api/admin/prendas/7/variantes/3');
    await crear();
    const alerta = {
      prendaId: 7,
      nombre: 'Top Morley',
      portadaUrl: null,
      variantes: [{ talle: 'S', color: 'Negro', stock: 1 }],
    };
    backend.expectOne('/api/admin/dashboard').flush(dashboard({ alertas: [alerta] }));
    await estable();
    expect(texto()).toContain('S negro: queda 1');

    guardado.flush({});
    await estable();

    backend.expectOne('/api/admin/dashboard').flush(dashboard({ alertas: [] }));
    await estable();
    expect(texto()).toContain('No hay nada para reponer.');
  });

  it('al destruir el componente visibilitychange ya no pide nada', async () => {
    await crear();
    backend.expectOne('/api/admin/dashboard').flush(dashboard());
    await estable();

    fixture.destroy();

    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('visible');
    document.dispatchEvent(new Event('visibilitychange'));
    backend.expectNone('/api/admin/dashboard');
  });

  it('muestra las más vendidas en orden, con "Inactiva", singular/plural y enlace a la prenda', async () => {
    await crear();
    backend.expectOne('/api/admin/dashboard').flush(
      dashboard({
        masVendidas: [
          {
            prendaId: 7,
            nombre: 'Top Morley',
            portadaUrl: '/api/public/fotos/top-min.jpg',
            activa: true,
            unidades: 12,
          },
          {
            prendaId: 9,
            nombre: 'Body Satin',
            portadaUrl: null,
            activa: false,
            unidades: 1,
          },
        ],
      }),
    );
    await estable();

    const items = [...pantalla().querySelectorAll('ol li')];
    expect(items).toHaveLength(2);
    expect(items[0].querySelector('a')!.getAttribute('href')).toBe('/admin/prendas/7');
    expect(items[0].textContent).toContain('Top Morley');
    expect(items[0].textContent).toContain('12 unidades');
    expect(items[0].textContent).not.toContain('Inactiva');

    expect(items[1].querySelector('a')!.getAttribute('href')).toBe('/admin/prendas/9');
    expect(items[1].textContent).toContain('Body Satin');
    expect(items[1].textContent).toContain('1 unidad');
    expect(items[1].textContent).toContain('Inactiva');
  });

  it('sin ventas este mes muestra el mensaje en más vendidas y respeta el orden de las secciones (CA-37)', async () => {
    await crear();
    backend.expectOne('/api/admin/dashboard').flush(dashboard({ masVendidas: [] }));
    await estable();

    const contenido = texto();
    expect(contenido).toContain('Todavía no hay ventas este mes.');

    const posiciones = [
      contenido.indexOf('Hoy'),
      contenido.indexOf('Nueva venta'),
      contenido.indexOf('Para reponer'),
      contenido.indexOf('Este mes'),
      contenido.indexOf('Más vendidas del mes'),
      contenido.indexOf('Cargar una prenda'),
    ];
    expect(posiciones.every((i) => i >= 0)).toBe(true);
    expect(posiciones).toEqual([...posiciones].sort((a, b) => a - b));
  });
});
