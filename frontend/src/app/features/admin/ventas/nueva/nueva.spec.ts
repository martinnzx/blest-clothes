import { Location } from '@angular/common';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { prendaDePrueba } from '../../../../../testing/prenda-de-prueba';
import { Pagina } from '../../../../core/api/pagina';
import { AccionesFijas } from '../../../../shared/ui/accion-fija';
import { Avisos } from '../../../../shared/ui/aviso';
import { Confirmacion } from '../../../../shared/ui/confirmacion';
import { EncabezadoPropio } from '../../layout/encabezado-propio';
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

  const foto = { id: 1, orden: 1, url: '/f.jpg', urlMiniatura: '/f-min.jpg' };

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

  /** Un botón que solo tiene ícono, o cuyo nombre es más largo que lo que se ve. */
  const botonDe = (etiqueta: string) =>
    pantalla().querySelector<HTMLButtonElement>(`button[aria-label="${etiqueta}"]`)!;
  const campo = () => pantalla().querySelector<HTMLInputElement>('#buscar-prenda');
  const url = () => router.url;
  /** El historial avisa que cambió un instante después. */
  const volverConAtras = async () => {
    TestBed.inject(Location).back();
    await alCerrarse();
  };
  const alCerrarse = async () => {
    await esperar(0);
    await estable();
  };

  /** Abre el buscador, que arranca con todas las prendas. */
  async function abrirBuscador(tarjetas: PrendaTarjeta[]) {
    boton('Agregar prenda').click();
    await estable();
    const pedido = backend.expectOne((r) => r.url === '/api/admin/prendas');
    expect(pedido.request.params.has('q')).toBe(false);
    pedido.flush(paginaDe(tarjetas));
    await estable();
  }

  async function buscar(consulta: string, tarjetas: PrendaTarjeta[]) {
    campo()!.value = consulta;
    campo()!.dispatchEvent(new Event('input'));
    await esperar(350);
    await estable();

    const reqLista = backend.expectOne((r) => r.url === '/api/admin/prendas');
    expect(reqLista.request.params.get('q')).toBe(consulta);
    expect(reqLista.request.params.has('activa')).toBe(false); // RN-5: no filtra por activas
    reqLista.flush(paginaDe(tarjetas));
    await estable();
  }

  async function abrirPrenda(tarjeta: PrendaTarjeta, detalle: PrendaDetalle) {
    boton(tarjeta.nombre).click();
    await estable();
    backend.expectOne(`/api/admin/prendas/${tarjeta.id}`).flush(detalle);
    await estable();
  }

  async function agregar(tarjeta: PrendaTarjeta, detalle: PrendaDetalle, talleYColor: string) {
    await abrirBuscador([tarjeta]);
    await abrirPrenda(tarjeta, detalle);
    botonDe(`Agregar ${tarjeta.nombre}, ${talleYColor}`).click();
    await alCerrarse();
  }

  async function responder(respuesta: boolean) {
    TestBed.inject(Confirmacion).responder(respuesta);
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
    router.initialNavigation(); // para que escuche al Atrás
    // Todo de verdad, menos ir a la lista de ventas, que acá no existe
    const navegar = router.navigateByUrl.bind(router);
    vi.spyOn(router, 'navigateByUrl').mockImplementation((destino, extras) =>
      destino === '/admin/ventas' ? Promise.resolve(true) : navegar(destino, extras),
    );

    fixture = TestBed.createComponent(Nueva);
    await estable();
  });

  afterEach(() => backend.verify());

  it('arranca sin líneas y con Confirmar deshabilitado; al agregar una prenda, la fecha es hoy', async () => {
    expect(boton('Confirmar venta').disabled).toBe(true);
    expect(texto()).toContain('Agregá las prendas que vendiste');
    expect(pantalla().querySelector('#total')).toBeNull();

    await agregar(tarjetaTop, detalleTop, 'M negro, quedan 3');
    expect(boton('Confirmar venta por $ 18.000').disabled).toBe(false);
    const fecha = pantalla().querySelector<HTMLInputElement>('#fecha')!;
    expect(fecha.value).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(fecha.max).toBe(fecha.value);
  });

  it('busca por nombre, muestra lo agotado deshabilitado, y al elegir una con stock la agrega y vuelve a la venta (CA-51 del rediseño)', async () => {
    await abrirBuscador([tarjetaTop, tarjetaVestido]);
    expect(document.activeElement).toBe(campo());
    await buscar('top', [tarjetaTop]);
    await abrirPrenda(tarjetaTop, { ...detalleTop, fotos: [foto] });

    expect(botonDe('Agregar Top Morley, L blanco, agotado').disabled).toBe(true);
    botonDe('Agregar Top Morley, M negro, quedan 3').click();
    await alCerrarse();

    expect(campo()).toBeNull();
    expect(url()).toBe('/');
    expect(avisos.mensaje()).toBe('Agregaste Top Morley, M negro');
    expect(document.activeElement).toBe(boton('Agregar prenda'));
    const linea = pantalla().querySelector('li')!;
    expect(linea.textContent).toContain('Top Morley');
    expect(linea.textContent).toContain('M, negro');
    expect(linea.textContent).toContain('$ 18.000');
    expect(linea.querySelector('img')!.getAttribute('src')).toBe('/f-min.jpg');
    expect(boton('Confirmar venta').disabled).toBe(false);
  });

  it('arma una venta con dos prendas, total editado y medio de pago y confirma', async () => {
    await agregar(tarjetaTop, detalleTop, 'M negro, quedan 3');
    await agregar(tarjetaVestido, detalleVestido, 'S rojo, quedan 2');

    const inputTotal = pantalla().querySelector<HTMLInputElement>('#total')!;
    expect(inputTotal.value).toBe('53000');

    // Editamos el total (descuento) y elegimos Transferencia
    inputTotal.value = '50.000';
    inputTotal.dispatchEvent(new Event('input'));
    boton('Transferencia').click();
    await estable();
    expect(texto()).toContain('Las prendas suman $ 53.000.');

    boton('Confirmar venta por $ 50.000').click();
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
    await agregar(tarjetaTop, detalleTop, 'M negro, quedan 3');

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
    await agregar(tarjetaTop, detalleTop, 'M negro, quedan 3');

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
    await agregar(tarjetaTop, detalleTop, 'M negro, quedan 3');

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
    await agregar(tarjetaTop, detalleTop, 'M negro, quedan 3');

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
    await agregar(tarjetaTop, detalleTop, 'M negro, quedan 3');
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
    await agregar(tarjetaTop, detalleTop, 'M negro, quedan 3');
    const primero = await confirmarYEsperar();

    expect(fieldset().disabled).toBe(true);
    boton('Efectivo').click(); // antes cambiaba la clave con el pedido en vuelo
    botonDe('Quitar Top Morley, M negro').click();
    boton('Agregar prenda').click();
    primero.error(new ProgressEvent('error'));
    await estable();

    expect(fieldset().disabled).toBe(true); // resultado incierto: sigue bloqueada
    expect(campo()).toBeNull(); // y no deja abrir el buscador
    boton('Transferencia').click();
    await estable();

    const segundo = await confirmarYEsperar('Volver a confirmar');
    expect(segundo.request.body).toEqual(primero.request.body);
    segundo.flush({ id: 1 });
    await estable();
  });

  it('un 500 y un 401 al reintentar también son inciertos; un 409 vuelve a dejar editar', async () => {
    await agregar(tarjetaTop, detalleTop, 'M negro, quedan 3');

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
    await agregar(tarjetaTop, detalleTop, 'M negro, quedan 3');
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
    await agregar(tarjetaTop, detalleTop, 'M negro, quedan 3');
    const post = await confirmarYEsperar();
    expect(localStorage.length).toBe(1);
    post.flush({ detail: 'No alcanza.' }, { status: 409, statusText: 'Conflict' });
    await estable();
    expect(localStorage.length).toBe(0);
  });

  it('permite descartar la venta incierta, después de confirmarlo, y empezar otra', async () => {
    await agregar(tarjetaTop, detalleTop, 'M negro, quedan 3');
    (await confirmarYEsperar()).error(new ProgressEvent('error'));
    await estable();

    boton('Descartar').click();
    expect(TestBed.inject(Confirmacion).pregunta()?.detalle).toContain('en "Todas"');
    await responder(false);
    expect(fieldset().disabled).toBe(true);

    boton('Descartar').click();
    await responder(true);
    expect(fieldset().disabled).toBe(false);
    expect(texto()).not.toContain('Top Morley');
    expect(localStorage.length).toBe(0);
  });

  it('una vez registrada no ofrece volver a confirmar mientras se abre la lista', async () => {
    await agregar(tarjetaTop, detalleTop, 'M negro, quedan 3');
    (await confirmarYEsperar()).flush({ id: 1 });
    await estable();

    expect(boton('Volver a confirmar')).toBeUndefined();
    expect(boton('Venta registrada').disabled).toBe(true);
  });

  it('al agregar de nuevo con el stock en el tope avisa y conserva el total escrito', async () => {
    const unaUnidad = { ...detalleTop, variantes: [{ ...detalleTop.variantes[0], stock: 1 }] };
    await agregar(tarjetaTop, unaUnidad, 'M negro, queda 1');
    const total = pantalla().querySelector<HTMLInputElement>('#total')!;
    total.value = '15000';
    total.dispatchEvent(new Event('input'));
    await estable();

    await agregar(tarjetaTop, unaUnidad, 'M negro, queda 1');

    // Sigue en el buscador, con el porqué al lado de lo que tocó
    expect(texto()).toContain('Ya agregaste todo el stock de Top Morley, M negro.');
    await volverConAtras();
    expect(pantalla().querySelector<HTMLInputElement>('#total')!.value).toBe('15000');
    const post = await confirmarYEsperar();
    expect((post.request.body as PedidoVenta).total).toBe(15000);
    post.flush({ id: 1 });
    await estable();
  });

  it('"Ver más" suma la página siguiente de la búsqueda', async () => {
    await abrirBuscador([]);
    campo()!.value = 'top';
    campo()!.dispatchEvent(new Event('input'));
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
      fixture.destroy(); // la del beforeEach de afuera
      vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-12-21T23:00:00Z') });
      fixture = TestBed.createComponent(Nueva);
      await estable();
      await agregar(tarjetaTop, detalleTop, 'M negro, quedan 3');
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

  describe('el buscador a pantalla completa (CA-51 del rediseño visual)', () => {
    const encabezado = () => TestBed.inject(EncabezadoPropio).actual();

    it('el Atrás del celular lo cierra y vuelve a la venta, con todo lo que ya había', async () => {
      await agregar(tarjetaTop, detalleTop, 'M negro, quedan 3');
      boton('Efectivo').click();
      await abrirBuscador([tarjetaVestido]);
      expect(url()).toBe('/?agregar=1');
      expect(encabezado()?.titulo).toBe('Agregar prenda');
      expect(texto()).not.toContain('Confirmar venta');
      expect(TestBed.inject(AccionesFijas).hay()).toBe(true); // la barra tampoco está

      await volverConAtras();

      expect(campo()).toBeNull();
      expect(encabezado()).toBeNull();
      expect(texto()).toContain('Top Morley');
      expect(boton('Efectivo').getAttribute('aria-pressed')).toBe('true');
    });

    it('un doble toque en un talle agrega una sola unidad y no sale de la venta', async () => {
      const volver = vi.spyOn(TestBed.inject(Location), 'back');
      await abrirBuscador([tarjetaTop]);
      await abrirPrenda(tarjetaTop, detalleTop);
      const talle = botonDe('Agregar Top Morley, M negro, quedan 3');
      talle.click();
      talle.click();
      await alCerrarse();

      expect(volver).toHaveBeenCalledTimes(1);
      const post = await confirmarYEsperar();
      expect((post.request.body as PedidoVenta).lineas).toEqual([{ varianteId: 11, cantidad: 1 }]);
      post.flush({ id: 1 });
      await estable();
    });

    it('al recargar con el buscador abierto sigue abierto, y la flecha vuelve a la venta sin salir', async () => {
      fixture.destroy();
      await router.navigateByUrl('/?agregar=1'); // entró directo: no hay una venta atrás en el historial
      const volver = vi.spyOn(TestBed.inject(Location), 'back');
      fixture = TestBed.createComponent(Nueva);
      await estable();
      backend.expectOne((r) => r.url === '/api/admin/prendas').flush(paginaDe([]));
      expect(campo()).not.toBeNull();

      encabezado()!.volver();
      await estable();

      expect(volver).not.toHaveBeenCalled();
      expect(url()).toBe('/');
      expect(campo()).toBeNull();
    });

    it('con una venta sin confirmar no se abre, ni después de descartarla', async () => {
      await agregar(tarjetaTop, detalleTop, 'M negro, quedan 3');
      (await confirmarYEsperar()).error(new ProgressEvent('error'));
      fixture.destroy();
      await router.navigateByUrl('/?agregar=1');

      fixture = TestBed.createComponent(Nueva);
      await estable();
      expect(campo()).toBeNull();
      expect(texto()).toContain('Quedó esta venta sin saber si se registró');
      expect(url()).toBe('/');

      boton('Descartar').click();
      await responder(true);
      expect(campo()).toBeNull();
    });

    it('si falla la búsqueda o el detalle, se puede reintentar', async () => {
      const falla = { status: 500, statusText: 'Error' };
      boton('Agregar prenda').click();
      await estable();
      backend.expectOne((r) => r.url === '/api/admin/prendas').flush(null, falla);
      await estable();
      expect(texto()).toContain('No pudimos buscar las prendas');

      boton('Reintentar').click();
      await estable();
      backend.expectOne((r) => r.url === '/api/admin/prendas').flush(paginaDe([tarjetaTop]));
      await estable();
      boton('Top Morley').click();
      await estable();
      backend.expectOne('/api/admin/prendas/7').flush(null, falla);
      await estable();
      expect(texto()).toContain('No pudimos cargar los talles y colores');

      boton('Reintentar').click();
      backend.expectOne('/api/admin/prendas/7').flush(detalleTop);
      await estable();
      expect(botonDe('Agregar Top Morley, M negro, quedan 3')).toBeTruthy();
    });
  });

  describe('si la dueña sale con el pedido en vuelo', () => {
    it('avisa que se registró, sin sacarla de donde está', async () => {
      await agregar(tarjetaTop, detalleTop, 'M negro, quedan 3');
      const post = await confirmarYEsperar();
      fixture.destroy();
      post.flush({ id: 1 });

      expect(avisos.mensaje()).toBe('Venta registrada');
      expect(router.navigateByUrl).not.toHaveBeenCalledWith('/admin/ventas');
    });

    it('avisa si se rechazó', async () => {
      await agregar(tarjetaTop, detalleTop, 'M negro, quedan 3');
      const post = await confirmarYEsperar();
      fixture.destroy();
      post.flush({ detail: 'No alcanza el stock.' }, { status: 409, statusText: 'Conflict' });

      expect(avisos.errores()).toEqual(['La venta no se registró. No alcanza el stock.']);
    });

    it('avisa si no se sabe', async () => {
      await agregar(tarjetaTop, detalleTop, 'M negro, quedan 3');
      const post = await confirmarYEsperar();
      fixture.destroy();
      post.error(new ProgressEvent('error'));

      expect(avisos.errores()[0]).toContain('Entrá a "Nueva venta" y tocá "Volver a confirmar"');
    });

    it('cuenta como salir aunque la otra pantalla se esté descargando', async () => {
      await agregar(tarjetaTop, detalleTop, 'M negro, quedan 3');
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
