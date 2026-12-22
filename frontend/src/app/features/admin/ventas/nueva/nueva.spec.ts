import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { prendaDePrueba } from '../../../../../testing/prenda-de-prueba';
import { Pagina } from '../../../../core/api/pagina';
import { Avisos } from '../../../../shared/ui/aviso';
import { PrendaDetalle, PrendaTarjeta } from '../../prendas/prendas-api';
import { PedidoVenta } from '../ventas-api';
import { Nueva } from './nueva';

describe('Pantalla Nueva venta', () => {
  let fixture: ComponentFixture<Nueva>;
  let backend: HttpTestingController;
  let router: Router;
  let avisos: Avisos;

  const tarjetaTop: PrendaTarjeta = {
    id: 7,
    nombre: 'Top Morley',
    categoria: 'Tops',
    precio: 18000,
    activa: false, // inactiva: igual se puede vender (RN-5)
    stockTotal: 3,
    portadaUrl: null,
  };

  const detalleTop: PrendaDetalle = prendaDePrueba({
    id: 7,
    nombre: 'Top Morley',
    precio: 18000,
    activa: false,
    variantes: [
      { id: 11, talle: { id: 1, nombre: 'M' }, color: { id: 1, nombre: 'Negro', hex: '#000000' }, stock: 3 },
      { id: 12, talle: { id: 2, nombre: 'L' }, color: { id: 2, nombre: 'Blanco', hex: '#FFFFFF' }, stock: 0 },
    ],
  });

  const tarjetaVestido: PrendaTarjeta = {
    id: 9,
    nombre: 'Vestido Satin',
    categoria: 'Vestidos',
    precio: 35000,
    activa: true,
    stockTotal: 2,
    portadaUrl: null,
  };

  const detalleVestido: PrendaDetalle = prendaDePrueba({
    id: 9,
    nombre: 'Vestido Satin',
    precio: 35000,
    activa: true,
    variantes: [
      { id: 21, talle: { id: 1, nombre: 'S' }, color: { id: 3, nombre: 'Rojo', hex: '#CC0000' }, stock: 2 },
    ],
  });

  const paginaDe = (contenido: PrendaTarjeta[]): Pagina<PrendaTarjeta> => ({
    contenido,
    pagina: 0,
    tamanio: 20,
    totalElementos: contenido.length,
    ultima: true,
  });

  const pantalla = () => fixture.nativeElement as HTMLElement;
  const texto = () => pantalla().textContent ?? '';
  const estable = () => fixture.whenStable();
  const esperar = (ms: number) => new Promise((r) => setTimeout(r, ms));

  const boton = (etiqueta: string) =>
    [...pantalla().querySelectorAll('button')].find((b) => b.textContent?.includes(etiqueta))!;

  async function buscarYAgregar(
    consulta: string,
    tarjeta: PrendaTarjeta,
    detalle: PrendaDetalle,
    chipTexto: string,
  ) {
    const buscador = pantalla().querySelector<HTMLInputElement>('#buscar-prenda')!;
    buscador.value = consulta;
    buscador.dispatchEvent(new Event('input'));
    await esperar(350);
    await estable();

    const reqLista = backend.expectOne((r) => r.url === '/api/admin/prendas');
    expect(reqLista.request.params.get('q')).toBe(consulta);
    expect(reqLista.request.params.has('activa')).toBe(false); // RN-5: no filtra por activas
    reqLista.flush(paginaDe([tarjeta]));
    await estable();

    boton(tarjeta.nombre).click();
    await estable();
    backend.expectOne(`/api/admin/prendas/${tarjeta.id}`).flush(detalle);
    await estable();

    boton(chipTexto).click();
    await estable();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])],
    });
    backend = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
    avisos = TestBed.inject(Avisos);
    vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);

    fixture = TestBed.createComponent(Nueva);
    await estable();
  });

  afterEach(() => backend.verify());

  it('arranca sin líneas con Confirmar deshabilitado y fecha en hoy', () => {
    expect(boton('Confirmar venta').disabled).toBe(true);
    const fecha = pantalla().querySelector<HTMLInputElement>('#fecha')!;
    expect(fecha.value).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(fecha.max).toBe(fecha.value);
  });

  it('muestra combinaciones sin stock tachadas y deshabilitadas, y al elegir una con stock la agrega y limpia el buscador', async () => {
    const buscador = pantalla().querySelector<HTMLInputElement>('#buscar-prenda')!;
    buscador.value = 'top';
    buscador.dispatchEvent(new Event('input'));
    await esperar(350);
    await estable();

    backend.expectOne((r) => r.url === '/api/admin/prendas').flush(paginaDe([tarjetaTop]));
    await estable();

    boton('Top Morley').click();
    await estable();
    backend.expectOne('/api/admin/prendas/7').flush(detalleTop);
    await estable();

    const chipSinStock = boton('L · Blanco · Sin stock');
    expect(chipSinStock.disabled).toBe(true);

    boton('M · Negro · 3').click();
    await estable();

    expect(buscador.value).toBe('');
    expect(texto()).toContain('Top Morley');
    expect(texto()).toContain('M · Negro · $ 18.000');
    expect(boton('Confirmar venta').disabled).toBe(false);
  });

  it('arma una venta con dos prendas, total editado y medio de pago y confirma', async () => {
    await buscarYAgregar('top', tarjetaTop, detalleTop, 'M · Negro · 3');
    await buscarYAgregar('vestido', tarjetaVestido, detalleVestido, 'S · Rojo · 2');

    const inputTotal = pantalla().querySelector<HTMLInputElement>('#total')!;
    expect(inputTotal.value).toBe('53000');

    // Editamos el total (descuento) y elegimos Transferencia
    inputTotal.value = '50.000';
    inputTotal.dispatchEvent(new Event('input'));
    boton('Transferencia').click();
    await estable();

    boton('Confirmar venta').click();
    await estable();

    const post = backend.expectOne({ method: 'POST', url: '/api/admin/ventas' });
    const cuerpo = post.request.body as PedidoVenta;
    expect(cuerpo.clave).toBeTruthy();
    expect(cuerpo.total).toBe(50000);
    expect(cuerpo.medioPago).toBe('TRANSFERENCIA');
    expect(cuerpo.lineas).toEqual([
      { varianteId: 11, cantidad: 1 },
      { varianteId: 21, cantidad: 1 },
    ]);

    post.flush({ id: 1 });
    await estable();

    expect(avisos.mensaje()).toBe('Venta registrada');
    expect(router.navigateByUrl).toHaveBeenCalledWith('/admin/ventas');
  });

  it('deshabilita Confirmar mientras viaja el pedido y un doble toque manda un solo POST (CA-8)', async () => {
    await buscarYAgregar('top', tarjetaTop, detalleTop, 'M · Negro · 3');

    const confirmar = boton('Confirmar venta');
    confirmar.click();
    await estable();
    expect(confirmar.disabled).toBe(true);

    confirmar.click();
    await estable();

    const post = backend.expectOne({ method: 'POST', url: '/api/admin/ventas' });
    post.flush({ id: 1 });
    await estable();
  });

  it('ante un 409 muestra el error y conserva las líneas cargadas (CA-13)', async () => {
    await buscarYAgregar('top', tarjetaTop, detalleTop, 'M · Negro · 3');

    boton('Confirmar venta').click();
    await estable();

    backend
      .expectOne({ method: 'POST', url: '/api/admin/ventas' })
      .flush(
        { detail: 'No alcanza el stock de Top Morley (M · Negro): quedan 0.' },
        { status: 409, statusText: 'Conflict' },
      );
    await estable();

    expect(texto()).toContain('No alcanza el stock de Top Morley (M · Negro): quedan 0.');
    expect(texto()).toContain('Top Morley');
    expect(boton('Confirmar venta').disabled).toBe(false);
  });

  it('ante un error de red muestra el aviso de reintento y reintenta con la misma clave', async () => {
    await buscarYAgregar('top', tarjetaTop, detalleTop, 'M · Negro · 3');

    boton('Confirmar venta').click();
    await estable();

    const primerPost = backend.expectOne({ method: 'POST', url: '/api/admin/ventas' });
    const primeraClave = (primerPost.request.body as PedidoVenta).clave;
    primerPost.error(new ProgressEvent('error'));
    await estable();

    expect(texto()).toContain(
      'No sabemos si la venta se registró. Volvé a tocar Confirmar: no se va a duplicar.',
    );

    // Reintentamos sin cambiar nada: debe viajar exactamente la misma clave
    boton('Confirmar venta').click();
    await estable();

    const segundoPost = backend.expectOne({ method: 'POST', url: '/api/admin/ventas' });
    expect((segundoPost.request.body as PedidoVenta).clave).toBe(primeraClave);
    segundoPost.flush({ id: 99 });
    await estable();
  });

  it('al volver a tocar el medio de pago elegido lo saca', async () => {
    await buscarYAgregar('top', tarjetaTop, detalleTop, 'M · Negro · 3');

    const efectivo = boton('Efectivo');
    efectivo.click();
    await estable();
    expect(efectivo.getAttribute('aria-pressed')).toBe('true');

    efectivo.click();
    await estable();
    expect(efectivo.getAttribute('aria-pressed')).toBe('false');

    boton('Confirmar venta').click();
    await estable();

    const post = backend.expectOne({ method: 'POST', url: '/api/admin/ventas' });
    expect((post.request.body as PedidoVenta).medioPago).toBeNull();
    post.flush({ id: 2 });
    await estable();
  });

  it('muestra el aviso de stock solo cuando se elige una fecha anterior a hoy (CA-27, RN-10)', async () => {
    const avisoTexto =
      'Si ya bajaste el stock a mano por esta venta, volvé a subirlo antes de confirmar.';
    expect(texto()).not.toContain(avisoTexto);

    const inputFecha = pantalla().querySelector<HTMLInputElement>('#fecha')!;
    inputFecha.value = '2026-01-01';
    inputFecha.dispatchEvent(new Event('input'));
    await estable();

    expect(texto()).toContain(avisoTexto);

    inputFecha.value = inputFecha.max;
    inputFecha.dispatchEvent(new Event('input'));
    await estable();

    expect(texto()).not.toContain(avisoTexto);
  });
});
