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
      {
        id: 11,
        talle: { id: 1, nombre: 'M' },
        color: { id: 1, nombre: 'Negro', hex: '#000000' },
        stock: 3,
      },
      {
        id: 12,
        talle: { id: 2, nombre: 'L' },
        color: { id: 2, nombre: 'Blanco', hex: '#FFFFFF' },
        stock: 0,
      },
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
      {
        id: 21,
        talle: { id: 1, nombre: 'S' },
        color: { id: 3, nombre: 'Rojo', hex: '#CC0000' },
        stock: 2,
      },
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
    localStorage.clear();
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
      'No sabemos si la venta se registró. Tocá "Volver a confirmar": no se va a duplicar.',
    );

    boton('Volver a confirmar').click();
    await estable();

    const segundoPost = backend.expectOne({ method: 'POST', url: '/api/admin/ventas' });
    expect((segundoPost.request.body as PedidoVenta).clave).toBe(primeraClave);
    expect(segundoPost.request.body).toEqual(primerPost.request.body);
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

  // ---- Hallazgos del code review (T10) ----

  const fieldset = () => pantalla().querySelector('fieldset')!;
  const confirmarYEsperar = async (etiqueta = 'Confirmar venta') => {
    boton(etiqueta).click();
    await estable();
    return backend.expectOne({ method: 'POST', url: '/api/admin/ventas' });
  };

  it('no deja editar mientras viaja el pedido, y si se corta reenvía exactamente el mismo', async () => {
    await buscarYAgregar('top', tarjetaTop, detalleTop, 'M · Negro · 3');
    const primero = await confirmarYEsperar();

    expect(fieldset().disabled).toBe(true);
    boton('Efectivo').click(); // antes cambiaba la clave con el pedido en vuelo
    boton('Quitar').click();
    primero.error(new ProgressEvent('error'));
    await estable();

    expect(fieldset().disabled).toBe(true); // resultado incierto: sigue bloqueada
    boton('Transferencia').click();
    await estable();

    const segundo = await confirmarYEsperar('Volver a confirmar');
    expect(segundo.request.body).toEqual(primero.request.body);
    segundo.flush({ id: 1 });
    await estable();
  });

  it('un 500 y un 401 al reintentar también son inciertos; un 409 vuelve a dejar editar', async () => {
    await buscarYAgregar('top', tarjetaTop, detalleTop, 'M · Negro · 3');

    (await confirmarYEsperar()).flush(null, { status: 500, statusText: 'Error' });
    await estable();
    expect(fieldset().disabled).toBe(true);

    (await confirmarYEsperar('Volver a confirmar')).flush(null, { status: 401, statusText: 'No' });
    await estable();
    expect(fieldset().disabled).toBe(true);
    expect(avisos.errores()[0]).toContain('No sabemos si la venta se registró'); // sobrevive al login

    (await confirmarYEsperar('Volver a confirmar')).flush(
      { detail: 'No alcanza el stock.' },
      { status: 409, statusText: 'Conflict' },
    );
    await estable();
    expect(fieldset().disabled).toBe(false);
    expect(boton('Confirmar venta').disabled).toBe(false);
  });

  it('si se recarga la página con un resultado incierto, la venta sigue ahí con la misma clave', async () => {
    await buscarYAgregar('top', tarjetaTop, detalleTop, 'M · Negro · 3');
    const total = pantalla().querySelector<HTMLInputElement>('#total')!;
    total.value = '15000';
    total.dispatchEvent(new Event('input'));
    await estable();
    const primero = await confirmarYEsperar();

    fixture.destroy(); // la pestaña se descarta antes de la respuesta
    fixture = TestBed.createComponent(Nueva);
    await estable();

    expect(fieldset().disabled).toBe(true);
    expect(texto()).toContain('Quedó esta venta sin saber si se registró');
    expect(texto()).toContain('Top Morley');
    expect(pantalla().querySelector<HTMLInputElement>('#total')!.value).toBe('15000');
    const segundo = await confirmarYEsperar('Volver a confirmar');
    expect(segundo.request.body).toEqual(primero.request.body);
    segundo.flush({ id: 1 });
    primero.flush({ id: 1 });
    await estable();
    expect(localStorage.length).toBe(0);
  });

  it('un rechazo no deja nada guardado', async () => {
    await buscarYAgregar('top', tarjetaTop, detalleTop, 'M · Negro · 3');
    const post = await confirmarYEsperar();
    expect(localStorage.length).toBe(1);
    post.flush({ detail: 'No alcanza.' }, { status: 409, statusText: 'Conflict' });
    await estable();
    expect(localStorage.length).toBe(0);
  });

  it('permite descartar la venta incierta, después de confirmarlo, y empezar otra', async () => {
    await buscarYAgregar('top', tarjetaTop, detalleTop, 'M · Negro · 3');
    (await confirmarYEsperar()).error(new ProgressEvent('error'));
    await estable();

    const preguntar = vi.spyOn(window, 'confirm').mockReturnValue(false);
    boton('Descartar').click();
    await estable();
    expect(fieldset().disabled).toBe(true);

    preguntar.mockReturnValue(true);
    boton('Descartar').click();
    await estable();
    expect(fieldset().disabled).toBe(false);
    expect(texto()).not.toContain('Top Morley');
    expect(localStorage.length).toBe(0);
    preguntar.mockRestore();
  });

  it('una vez registrada no ofrece volver a confirmar mientras se abre la lista', async () => {
    await buscarYAgregar('top', tarjetaTop, detalleTop, 'M · Negro · 3');
    (await confirmarYEsperar()).flush({ id: 1 });
    await estable();

    expect(boton('Volver a confirmar')).toBeUndefined();
    expect(boton('Venta registrada').disabled).toBe(true);
  });

  it('al agregar de nuevo con el stock en el tope avisa y conserva el total escrito', async () => {
    const unaUnidad = { ...detalleTop, variantes: [{ ...detalleTop.variantes[0], stock: 1 }] };
    await buscarYAgregar('top', tarjetaTop, unaUnidad, 'M · Negro · 1');
    const total = pantalla().querySelector<HTMLInputElement>('#total')!;
    total.value = '15000';
    total.dispatchEvent(new Event('input'));
    await estable();

    await buscarYAgregar('top', tarjetaTop, unaUnidad, 'M · Negro · 1');

    expect(texto()).toContain('Ya agregaste todo el stock de Top Morley (M · Negro).');
    expect(total.value).toBe('15000');
    const post = await confirmarYEsperar();
    expect((post.request.body as PedidoVenta).total).toBe(15000);
    post.flush({ id: 1 });
    await estable();
  });

  it('"Ver más" suma la página siguiente de la búsqueda', async () => {
    const buscador = pantalla().querySelector<HTMLInputElement>('#buscar-prenda')!;
    buscador.value = 'top';
    buscador.dispatchEvent(new Event('input'));
    await esperar(350);
    await estable();
    backend
      .expectOne((q) => q.url === '/api/admin/prendas')
      .flush({ ...paginaDe([tarjetaTop]), totalElementos: 2, ultima: false });
    await estable();

    boton('Ver más').click();
    await estable();
    const segunda = backend.expectOne((q) => q.url === '/api/admin/prendas');
    expect(segunda.request.params.get('page')).toBe('1');
    expect(segunda.request.params.get('q')).toBe('top');
    segunda.flush({ ...paginaDe([tarjetaVestido]), pagina: 1 });
    await estable();

    expect(texto()).toContain('Top Morley');
    expect(texto()).toContain('Vestido Satin');
    expect(boton('Ver más')).toBeUndefined();
  });

  describe('si la pantalla queda abierta de un día para el otro', () => {
    const inputFecha = () => pantalla().querySelector<HTMLInputElement>('#fecha')!;

    beforeEach(async () => {
      // Solo se controla la fecha: los temporizadores (debounce) siguen siendo los de verdad
      vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-21T23:00:00Z') });
      fixture = TestBed.createComponent(Nueva);
      await estable();
      vi.setSystemTime(new Date('2026-12-22T12:00:00Z'));
    });

    afterEach(() => vi.useRealTimers());

    it('actualiza la fecha al volver a la pestaña', async () => {
      expect(inputFecha().value).toBe('2026-12-21');
      document.dispatchEvent(new Event('visibilitychange'));
      await estable();

      expect(inputFecha().value).toBe('2026-12-22');
      expect(inputFecha().max).toBe('2026-12-22');
    });

    it('la actualiza también al confirmar', async () => {
      vi.useRealTimers(); // con la fecha congelada, el debounce del buscador no se cumple nunca
      await buscarYAgregar('top', tarjetaTop, detalleTop, 'M · Negro · 3');
      vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-22T12:00:00Z') });

      const post = await confirmarYEsperar();
      expect((post.request.body as PedidoVenta).fecha).toBe('2026-12-22');
      post.flush({ id: 1 });
      await estable();
    });

    it('no toca la fecha que eligió la dueña', async () => {
      inputFecha().value = '2026-12-20';
      inputFecha().dispatchEvent(new Event('input'));
      document.dispatchEvent(new Event('visibilitychange'));
      await estable();

      expect(inputFecha().value).toBe('2026-12-20');
      expect(inputFecha().max).toBe('2026-12-22');
    });
  });

  describe('si la dueña sale con el pedido en vuelo', () => {
    it('avisa que se registró, sin sacarla de donde está', async () => {
      await buscarYAgregar('top', tarjetaTop, detalleTop, 'M · Negro · 3');
      const post = await confirmarYEsperar();
      fixture.destroy();
      post.flush({ id: 1 });

      expect(avisos.mensaje()).toBe('Venta registrada');
      expect(router.navigateByUrl).not.toHaveBeenCalled();
    });

    it('avisa si se rechazó', async () => {
      await buscarYAgregar('top', tarjetaTop, detalleTop, 'M · Negro · 3');
      const post = await confirmarYEsperar();
      fixture.destroy();
      post.flush({ detail: 'No alcanza el stock.' }, { status: 409, statusText: 'Conflict' });

      expect(avisos.errores()).toEqual(['La venta no se registró. No alcanza el stock.']);
    });

    it('avisa si no se sabe', async () => {
      await buscarYAgregar('top', tarjetaTop, detalleTop, 'M · Negro · 3');
      const post = await confirmarYEsperar();
      fixture.destroy();
      post.error(new ProgressEvent('error'));

      expect(avisos.errores()[0]).toContain('Entrá a "Nueva venta" y tocá "Volver a confirmar"');
    });

    it('cuenta como salir aunque la otra pantalla se esté descargando', async () => {
      await buscarYAgregar('top', tarjetaTop, detalleTop, 'M · Negro · 3');
      const post = await confirmarYEsperar();
      // Una navegación que no termina: la pantalla lazy tarda en bajar
      vi.mocked(router.navigateByUrl).mockRestore();
      router.resetConfig([{ path: 'lenta', loadComponent: () => new Promise<never>(() => {}) }]);
      void router.navigateByUrl('/lenta');
      const navegar = vi.spyOn(router, 'navigateByUrl').mockResolvedValue(true);
      expect(router.currentNavigation()).not.toBeNull();

      post.flush({ detail: 'No alcanza el stock.' }, { status: 409, statusText: 'Conflict' });
      expect(avisos.errores()).toEqual(['La venta no se registró. No alcanza el stock.']);

      fixture.detectChanges(); // sin whenStable: la navegación pendiente nunca se estabiliza
      boton('Confirmar venta').click();
      backend.expectOne({ method: 'POST', url: '/api/admin/ventas' }).flush({ id: 1 });
      expect(navegar).not.toHaveBeenCalled();
    });
  });
});
