import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import { Avisos } from '../../../../shared/ui/aviso';
import { Confirmacion } from '../../../../shared/ui/confirmacion';
import { VentaDetalle } from '../ventas-api';
import { Detalle } from './detalle';

describe('Detalle de venta', () => {
  let fixture: ComponentFixture<Detalle>;
  let backend: HttpTestingController;
  let avisos: Avisos;

  const ventaBase = (cambios: Partial<VentaDetalle> = {}): VentaDetalle => ({
    id: 42,
    fecha: '2026-12-21',
    creadoEn: '2026-12-21T18:00:00Z',
    subtotal: 36000,
    total: 36000,
    medioPago: 'TRANSFERENCIA',
    anuladaEn: null,
    lineas: [
      {
        prendaId: 7,
        prenda: 'Top Morley',
        talle: 'M',
        color: 'Negro',
        precioUnitario: 18000,
        cantidad: 2,
        portadaUrl: '/api/public/fotos/f1-min.jpg',
      },
    ],
    ...cambios,
  });

  const pantalla = () => fixture.nativeElement as HTMLElement;
  const texto = () => pantalla().textContent ?? '';
  const estable = () => fixture.whenStable();

  async function responder(respuesta: boolean) {
    TestBed.inject(Confirmacion).responder(respuesta);
    await estable();
  }

  function crear(id = '42') {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: { snapshot: { paramMap: convertToParamMap({ id }) } },
        },
      ],
    });
    backend = TestBed.inject(HttpTestingController);
    avisos = TestBed.inject(Avisos);
    fixture = TestBed.createComponent(Detalle);
  }

  afterEach(() => {
    vi.restoreAllMocks();
    backend.verify();
  });

  it('muestra líneas, total, medio de pago y oculta Subtotal si coincide con el total', async () => {
    crear('42');
    await estable();
    backend.expectOne('/api/admin/ventas/42').flush(ventaBase());
    await estable();

    expect(pantalla().querySelector('h1')!.textContent).toContain('$ 36.000'); // CA-49 del rediseño
    expect(texto()).toContain('Lunes 21 de diciembre');
    expect(texto()).toContain('Cobrado por transferencia');
    expect(texto()).toContain('Top Morley');
    expect(texto()).toContain('M, negro');
    expect(texto()).toContain('2 unidades de $ 18.000');
    expect(pantalla().querySelector('li img')!.getAttribute('src')).toBe(
      '/api/public/fotos/f1-min.jpg',
    );
    expect(texto()).not.toContain('Las prendas sumaban');
    expect(texto()).toContain('Anular venta');
  });

  it('si el total difiere del subtotal muestra ambos y dice si no tiene medio de pago', async () => {
    crear('42');
    await estable();
    backend
      .expectOne('/api/admin/ventas/42')
      .flush(ventaBase({ subtotal: 36000, total: 30000, medioPago: null }));
    await estable();

    expect(pantalla().querySelector('h1')!.textContent).toContain('$ 30.000');
    expect(texto()).toContain('Las prendas sumaban $ 36.000');
    expect(texto()).toContain('Medio de pago sin especificar');
  });

  it('anula la venta al aceptar la confirmación, actualiza el estado y avisa (CA-21)', async () => {
    crear('42');
    await estable();
    backend.expectOne('/api/admin/ventas/42').flush(ventaBase());
    await estable();

    const botonAnular = [...pantalla().querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Anular venta'),
    )!;
    botonAnular.click();
    await estable();

    expect(TestBed.inject(Confirmacion).pregunta()).toMatchObject({
      titulo: '¿Anular esta venta?',
      detalle: 'El stock vuelve a las prendas y no se puede deshacer.',
    });
    await responder(true);
    backend
      .expectOne({ method: 'POST', url: '/api/admin/ventas/42/anulacion' })
      .flush(ventaBase({ anuladaEn: '2026-12-21T19:00:00Z' }));
    await estable();

    expect(avisos.mensaje()).toBe('Venta anulada');
    expect(texto()).toContain('Anulada. El stock volvió a las prendas.');
    expect(pantalla().querySelector('h1')!.classList).toContain('line-through');
    expect(texto()).not.toContain('Anular venta');
  });

  it('si cancela la confirmación no llama al backend', async () => {
    crear('42');
    await estable();
    backend.expectOne('/api/admin/ventas/42').flush(ventaBase());
    await estable();

    const botonAnular = [...pantalla().querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Anular venta'),
    )!;
    botonAnular.click();
    await estable();
    await responder(false);

    backend.expectNone('/api/admin/ventas/42/anulacion');
    expect(texto()).toContain('Anular venta');
  });

  it('si anular devuelve 409 muestra el mensaje del backend (CA-22)', async () => {
    crear('42');
    await estable();
    backend.expectOne('/api/admin/ventas/42').flush(ventaBase());
    await estable();

    const botonAnular = [...pantalla().querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Anular venta'),
    )!;
    botonAnular.click();
    await estable();
    await responder(true);

    backend
      .expectOne({ method: 'POST', url: '/api/admin/ventas/42/anulacion' })
      .flush({ detail: 'Esta venta ya está anulada.' }, { status: 409, statusText: 'Conflict' });
    // Vuelve a pedir la venta y muestra cómo quedó
    backend
      .expectOne('/api/admin/ventas/42')
      .flush(ventaBase({ anuladaEn: '2026-12-21T19:00:00Z' }));
    await estable();

    expect(texto()).toContain('Anulada');
    expect(texto()).not.toContain('Anular venta');
  });

  describe('si se corta la conexión al anular', () => {
    const anular = async () => {
      crear('42');
      await estable();
      backend.expectOne('/api/admin/ventas/42').flush(ventaBase());
      await estable();
      [...pantalla().querySelectorAll('button')]
        .find((b) => b.textContent?.includes('Anular venta'))!
        .click();
      await estable();
      await responder(true);
      return backend.expectOne({ method: 'POST', url: '/api/admin/ventas/42/anulacion' });
    };
    const corte = () => new ProgressEvent('error');

    it('muestra que se anuló si el backend llegó a hacerlo', async () => {
      (await anular()).error(corte());
      backend
        .expectOne('/api/admin/ventas/42')
        .flush(ventaBase({ anuladaEn: '2026-12-21T19:00:00Z' }));
      await estable();

      expect(avisos.mensaje()).toBe('Venta anulada');
      expect(texto()).not.toContain('Anular venta');
    });

    it('dice que no se anuló si la venta sigue igual', async () => {
      (await anular()).error(corte());
      backend.expectOne('/api/admin/ventas/42').flush(ventaBase());
      await estable();

      expect(texto()).toContain('No se pudo anular la venta');
      expect(texto()).toContain('Anular venta');
    });

    it('si tampoco puede consultarla, avisa que no se sabe', async () => {
      (await anular()).error(corte());
      backend.expectOne('/api/admin/ventas/42').error(corte());
      await estable();

      expect(texto()).toContain('No sabemos si la venta se anuló');
      expect(texto()).toContain('Reintentar');
    });

    it('si ya salió de la pantalla, el aviso queda visible', async () => {
      const post = await anular();
      fixture.destroy();
      post.error(corte());

      expect(avisos.errores()[0]).toContain('No sabemos si la venta se anuló');
    });
  });

  it('si el backend responde 404 muestra que la venta no existe', async () => {
    crear('999');
    await estable();
    backend
      .expectOne('/api/admin/ventas/999')
      .flush({ detail: 'No existe la venta' }, { status: 404, statusText: 'Not Found' });
    await estable();

    expect(texto()).toContain('No encontramos esta venta.');
  });
});
